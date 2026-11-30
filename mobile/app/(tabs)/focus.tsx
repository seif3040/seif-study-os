import {rememberFocus} from "@/lib/resume-focus";
import {useFocusEffect} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { AppState, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { remainingSeconds, restTarget } from "@/lib/focus-time";
type Timer = { phase: "idle" | "focus" | "break"; sessionId: number | null; target: number | null; left: number; notification?: string; plannedMinutes?: number };
const idle: Timer = { phase: "idle", sessionId: null, target: null, left: 2700 };
const key = "seif-native-focus-v2";
const clock = (seconds: number) => Math.floor(seconds / 60).toString().padStart(2, "0") + ":" + (seconds % 60).toString().padStart(2, "0");
export default function FocusScreen() {
 const { colors } = useTheme(); const s = buildStyles(colors);

  const [timer, setTimer] = useState<Timer>(idle);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const finishing = useRef(false);
  const utils = trpc.useUtils();
  const start = trpc.pomodoro.start.useMutation();
  const pause = trpc.pomodoro.setPaused.useMutation();
  const complete = trpc.pomodoro.complete.useMutation();
  const left = remainingSeconds(timer.target, timer.left, now);
  useFocusEffect(useCallback(() => {
    let live = true;
    setHydrated(false);
    AsyncStorage.getItem(key).then(raw => {
      if (!raw || !live) return;
      try { const value = JSON.parse(raw) as Timer;
        if (["idle","focus","break"].includes(value.phase) && Number.isFinite(value.left) && (value.target === null || Number.isFinite(value.target))) setTimer(value);
      } catch {}
    }).catch(() => {}).finally(() => { if (live) setHydrated(true); });
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const listener = AppState.addEventListener("change", () => setNow(Date.now()));
    return () => { live = false; clearInterval(tick); listener.remove(); };
  }, []));
  useEffect(() => { if (hydrated) void AsyncStorage.setItem(key, JSON.stringify(timer)); }, [timer, hydrated]);
  useEffect(() => {
    if (timer.target) void activateKeepAwakeAsync("seif-native-focus");
    else void deactivateKeepAwake("seif-native-focus");
    return () => { void deactivateKeepAwake("seif-native-focus"); };
  }, [timer.target]);
  async function notify(seconds: number, body: string) {
    try {
      await Notifications.setNotificationChannelAsync("study", { name: "جلسات المذاكرة", importance: Notifications.AndroidImportance.HIGH });
      const permission = await Notifications.requestPermissionsAsync();
      if (permission.status !== "granted") return;
      return await Notifications.scheduleNotificationAsync({ content: { title: "سيف ستودي", body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: "study" } });
    } catch { return undefined; }
  }
  async function cancelNotice() { if (timer.notification) await Notifications.cancelScheduledNotificationAsync(timer.notification).catch(() => {}); }
  async function finish() {
    if (finishing.current || timer.phase !== "focus" || !timer.sessionId) return;
    finishing.current = true; setBusy(true);
    try {
      await complete.mutateAsync({ sessionId: timer.sessionId });
      await cancelNotice();
      const target = restTarget(timer.target, Date.now());
      const seconds = remainingSeconds(target, 900, Date.now());
      if (seconds > 0) {
        const notification = await notify(seconds, "خلصت الاستراحة. جاهز للجلسة الجاية؟");
        setTimer({ phase: "break", sessionId: null, target, left: seconds, notification });
      } else setTimer(idle);
      void utils.invalidate();
    } catch { setTimer(value => ({ ...value, target: null, left: 0 })); }
    finally { finishing.current = false; setBusy(false); }
  }
  useEffect(() => {
    if (!hydrated || !timer.target || left > 0) return;
    if (timer.phase === "focus") void finish();
    else if (timer.phase === "break") setTimer(idle);
  }, [left, hydrated, timer.phase, timer.target]);
  async function begin() {
    if (busy || !hydrated) return; setBusy(true);
    try {
      const result = await start.mutateAsync({ plannedMinutes: 45 });
      const resumed=await rememberFocus(result);
      const notification = resumed.target ? await notify(Math.max(1,resumed.left), "خلصت جلسة التركيز. خد استراحة 15 دقيقة.") : undefined;
      setTimer({...resumed,notification});
      setNow(Date.now());
    } finally { setBusy(false); }
  }
  async function toggle() {
    if (busy || !timer.sessionId) return; setBusy(true);
    try {
      await pause.mutateAsync({ sessionId: timer.sessionId, paused: timer.target !== null });
      await cancelNotice();
      if (timer.target) setTimer(value => ({ ...value, target: null, left, notification: undefined }));
      else {
        const notification = await notify(Math.max(1, left), "خلصت جلسة التركيز.");
        setTimer(value => ({ ...value, target: Date.now() + left * 1000, notification }));
      }
      setNow(Date.now());
    } finally { setBusy(false); }
  }
  return <ScreenContainer style={s.content}>
    <Text style={s.title}>وقت التركيز</Text><Text style={s.subtitle}>{timer.plannedMinutes ?? 45} دقيقة مذاكرة · 15 دقيقة استراحة</Text>
    <View style={s.timer}><Text style={s.phase}>{timer.phase === "break" ? "استراحة مستحقة" : timer.phase === "focus" ? "جلسة مذاكرة" : "جاهز تبدأ؟"}</Text><Text testID="focus-clock" style={s.time}>{clock(left)}</Text><Text style={s.subtitle}>{timer.target ? "وقتك محفوظ حتى لو خرجت من التطبيق" : "اختار وقتك وخد خطوة"}</Text></View>
    <Pressable accessibilityRole="button" disabled={busy || !hydrated} style={s.button} onPress={() => { void (timer.phase === "idle" ? begin() : timer.phase === "break" ? (async () => { await cancelNotice(); setTimer(idle); })() : left === 0 ? finish() : toggle()).catch(() => {}); }}><Text style={s.buttonText}>{busy ? "جارٍ الحفظ…" : timer.phase === "idle" ? "ابدأ 45 دقيقة" : timer.phase === "break" ? "إنهاء الاستراحة" : left === 0 ? "حفظ الجلسة" : timer.target ? "إيقاف مؤقت" : "كمّل الجلسة"}</Text></Pressable>
    {timer.phase === "focus" && <Text style={s.subtitle}>الجلسة بتتسجّل على نفس حساب الويب عند اكتمالها.</Text>}
  </ScreenContainer>;
}
const buildStyles = (colors: ThemeColors) => StyleSheet.create({ content: { padding: 20, justifyContent: "center", gap: 18 }, title: { color: colors.foreground, textAlign: "center", fontWeight: "900", fontSize: 30 }, subtitle: { color: colors.muted, textAlign: "center", lineHeight: 23 }, timer: { padding: 28, backgroundColor: colors.surface, borderRadius: 28, alignItems: "center", gap: 12 }, phase: { color: colors.primary, fontSize: 18, fontWeight: "800" }, time: { color: colors.foreground, fontSize: 60, fontWeight: "900", fontVariant: ["tabular-nums"] }, button: { backgroundColor: colors.primary, padding: 16, borderRadius: 14, alignItems: "center", minHeight: 50 }, buttonText: { color: colors.primaryForeground, fontWeight: "800", fontSize: 17 } });
