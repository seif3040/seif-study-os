import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { nawafil } from "@shared/nawafil";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

function cairoMinutes() {
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

export function DailyPrayers({ day }: { day: string }) {
  useAppTheme();
  const styles = buildStyles();
  const utils = trpc.useUtils();
  const [now, setNow] = useState(cairoMinutes);
  const query = trpc.prayers.today.useQuery(undefined, { refetchInterval: 60_000 });
  const planner = trpc.planner.list.useQuery();
  const refresh = () => Promise.all([utils.prayers.today.invalidate(), utils.planner.list.invalidate(), utils.coins.ledger.invalidate(), utils.dashboard.summary.invalidate()]);
  const log = trpc.prayers.log.useMutation({ onSuccess: async () => { await refresh(); }, onError: cause => Alert.alert("تعذّر تسجيل الصلاة", cause.message) });
  const setNafl = trpc.prayers.setNafl.useMutation({ onSuccess: async () => { await refresh(); }, onError: cause => Alert.alert("تعذّر حفظ النافلة", cause.message) });
  useEffect(() => { const timer = setInterval(() => setNow(cairoMinutes()), 60_000); return () => clearInterval(timer); }, []);
  return <View style={styles.card}>
    <Text style={styles.heading}>مواقيت الصلاة · القاهرة</Text>
    <Text style={styles.note}>الفجر لحد الظهر، وباقي الصلوات خلال ساعة من الأذان. عند تعارض الحصة يمتد التسجيل لآخر اليوم.</Text>
    {query.isLoading ? <ActivityIndicator color={colors.primary} /> : query.isError ? <Pressable onPress={() => void query.refetch()}><Text style={styles.link}>تعذّر تحميل المواقيت · جرّب تاني</Text></Pressable> : null}
    {query.data?.awarded ? <Text style={styles.note}>نقاط صلاة اليوم اتحسبت.</Text> : null}
    {query.data?.day === day ? query.data.prayers.map(item => {
      const [hour, minute] = (item.time ?? "").split(":").map(Number);
      const start = Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : null;
      const end = item.endMinute;
      const canLog = start !== null && end !== null && now >= start && now < end;
      return <View key={item.prayer} style={styles.row}>
        <Text style={styles.label}>{item.name}</Text>
        <Text style={styles.note}>{item.time && end !== null ? `${item.time} – ${end === 1440 ? "آخر اليوم" : `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`}` : "الموعد غير متاح"}</Text>
        <Pressable disabled={item.done || !canLog || log.isPending} style={[styles.action, (item.done || !canLog || log.isPending) && styles.disabled]} onPress={() => Alert.alert("تأكيد الصلاة", item.prayer === "Fajr" ? "صلّيت الفجر في البيت؟" : "نزلت وصلّيت الصلاة دي في الجامع؟", [{ text: "لأ", style: "cancel" }, { text: "أيوه، سجّل الصلاة", onPress: () => log.mutate({ day, prayer: item.prayer, location: item.prayer === "Fajr" ? "home" : "mosque" }) }])}><Text style={styles.actionText}>{item.done ? "اتسجّلت" : canLog ? "سجّل الصلاة" : end !== null && now >= end ? "انتهى وقت النقاط" : "لسه معادها مجاش"}</Text></Pressable>
      </View>;
    }) : null}
    <Text style={styles.heading}>النوافل والسنن</Text>
    <View style={styles.choices}>{nawafil.map(name => { const checked = planner.data?.nawafilByDay?.[day]?.includes(name) ?? false; return <Pressable key={name} disabled={!planner.data || setNafl.isPending || query.data?.awarded} style={[styles.action, checked && styles.checked, (!planner.data || setNafl.isPending || query.data?.awarded) && styles.disabled]} onPress={() => setNafl.mutate({ day, name, done: !checked })}><Text style={checked ? styles.checkedText : styles.actionText}>{checked ? "✓ " : ""}{name}</Text></Pressable>; })}</View>
  </View>;
}

function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 16, gap: 11 },
  row: { borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 10, gap: 6 },
  heading: { color: colors.foreground, fontSize: 17, fontWeight: "800", textAlign: "right" },
  label: { color: colors.foreground, fontWeight: "700", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 22 },
  link: { color: colors.primary, textAlign: "right" },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  action: { backgroundColor: colors.primarySoft, borderRadius: 16, padding: 9, alignItems: "center" },
  checked: { backgroundColor: colors.primary },
  actionText: { color: colors.primary, fontWeight: "700" },
  checkedText: { color: colors.buttonForeground, fontWeight: "800" },
  disabled: { opacity: 0.5 },
}); }
