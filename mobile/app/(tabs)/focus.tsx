import { useAppTheme } from "@/lib/app-theme";
import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useKeepAwake } from "expo-keep-awake";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

const SETTINGS_KEY = "seif-study-mobile-preferences-v1";
const BREAK_SECONDS = 15 * 60;
const formatTime = (value: number) => `${Math.floor(value / 60).toString().padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;

export default function FocusScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  useKeepAwake();
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<"idle" | "focus" | "break">("idle");
  const [focusMinutes, setFocusMinutes] = useState(45);
  const focusSeconds = focusMinutes * 60;
  const [remaining, setRemaining] = useState(45 * 60);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const deadline = useRef<number | null>(null);
  const alertId = useRef<string | null>(null);
  async function cancelAlert() { if (!alertId.current) return; const id = alertId.current; alertId.current = null; await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined); }
  async function alertAfter(seconds: number, title: string, body: string) {
    await cancelAlert();
    if (seconds < 1) return;
    const permission = await Notifications.requestPermissionsAsync().catch(() => null);
    if (permission?.granted) alertId.current = await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds } }).catch(() => null);
  }
  const start = trpc.pomodoro.start.useMutation();
  const pause = trpc.pomodoro.setPaused.useMutation();
  const complete = trpc.pomodoro.complete.useMutation();
  useEffect(() => { AsyncStorage.getItem(SETTINGS_KEY).then(raw => { if (!raw) return; const minutes = Number(JSON.parse(raw).focusMinutes); if ([25, 45, 50, 60].includes(minutes)) { setFocusMinutes(minutes); setRemaining(minutes * 60); } }).catch(() => undefined); }, []);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setRemaining(Math.max(0, Math.ceil(((deadline.current ?? Date.now()) - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (!running || remaining > 0) return;
    if (phase === "focus") {
      void cancelAlert();
      if (sessionId) complete.mutate({ sessionId });
      const breakSeconds = Math.max(0, BREAK_SECONDS - Math.max(0, Math.floor((Date.now() - (deadline.current ?? Date.now())) / 1000)));
      if (!breakSeconds) { deadline.current = null; setPhase("idle"); setRunning(false); setRemaining(focusSeconds); return; }
      deadline.current = Date.now() + breakSeconds * 1000;
      void alertAfter(breakSeconds, "خلصت الاستراحة", "ارجع لخطة المذاكرة لما تكون جاهز.");
      setPhase("break"); setRemaining(breakSeconds);
    } else if (phase === "break") {
      void cancelAlert(); deadline.current = null;
      setPhase("idle"); setRunning(false); setRemaining(focusSeconds);
    }
  }, [remaining, running, phase, sessionId, focusSeconds]);
  async function startFocus() {
    const result = await start.mutateAsync({ plannedMinutes: focusMinutes });
    deadline.current = Date.now() + focusSeconds * 1000;
    await alertAfter(focusSeconds, "خلصت جلسة التركيز", "استراحة 15 دقيقة يا بطل — اتحرك واشرب مية.");
    setSessionId(result.id); setPhase("focus"); setRemaining(focusSeconds); setRunning(true);
  }
  async function togglePause() {
    if (!sessionId) return;
    await pause.mutateAsync({ sessionId, paused: running });
    if (running) { setRemaining(Math.max(0, Math.ceil(((deadline.current ?? Date.now()) - Date.now()) / 1000))); deadline.current = null; await cancelAlert(); }
    else { deadline.current = Date.now() + remaining * 1000; await alertAfter(remaining, "خلصت جلسة التركيز", "استراحة 15 دقيقة يا بطل — اتحرك واشرب مية."); }
    setRunning(!running);
  }
  const label = phase === "break" ? "استراحة مستحقة" : phase === "focus" ? "وقت التركيز" : "جاهز تبدأ؟";
  return <ScreenContainer style={styles.container}><Text style={styles.title}>استوديو التركيز</Text><Text style={styles.subtitle}>{focusMinutes} دقيقة تركيز · 15 دقيقة راحة</Text><View style={styles.timer}><Text style={styles.phase}>{label}</Text><Text style={styles.time}>{formatTime(remaining)}</Text><Text style={styles.tip}>{phase === "break" ? "قوم اتحرك واشرب مية، وارجع أقوى." : "اقفل المشتتات وخلي الجلسة دي ليك."}</Text></View>{phase === "idle" ? <Pressable disabled={start.isPending} onPress={startFocus} style={styles.primary}>{start.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>ابدأ {focusMinutes} دقيقة</Text>}</Pressable> : phase === "break" ? <Text style={styles.breakNotice}>المؤقت هيبدأ جلسة جديدة بعد الاستراحة.</Text> : <Pressable onPress={togglePause} style={styles.secondary}><Text style={styles.secondaryText}>{running ? "إيقاف مؤقت" : "كمّل الجلسة"}</Text></Pressable>}</ScreenContainer>;
}

let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ container: { padding: 20, alignItems: "center" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "center", marginTop: 30 }, subtitle: { color: colors.muted, marginTop: 7 }, timer: { width: "100%", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 28, alignItems: "center", paddingVertical: 42, marginTop: 30, marginBottom: 20 }, phase: { color: colors.primary, fontWeight: "800", fontSize: 17 }, time: { color: colors.foreground, fontSize: 64, fontWeight: "900", marginVertical: 14, fontVariant: ["tabular-nums"] }, tip: { color: colors.muted, textAlign: "center", paddingHorizontal: 25 }, primary: { width: "100%", backgroundColor: colors.primary, padding: 16, borderRadius: 21, alignItems: "center" }, primaryText: { color: colors.buttonForeground, fontWeight: "900", fontSize: 17 }, secondary: { width: "100%", backgroundColor: colors.primarySoft, padding: 16, borderRadius: 21, alignItems: "center" }, secondaryText: { color: colors.primary, fontWeight: "900", fontSize: 17 }, breakNotice: { color: colors.success, fontWeight: "800" },
}); }
