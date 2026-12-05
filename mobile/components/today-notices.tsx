import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { sleepDuration, sleepTargetMinutes } from "@shared/sleep";
import { shiftPlannerDay } from "@shared/studyPlanner";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

const dateInCairo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const clockInCairo = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
const minutesLabel = (value: number) => `${Math.floor(value / 60)} س و${value % 60} د`;

export function TodayNotices({ day }: { day: string }) {
  useAppTheme();
  const styles = buildStyles();
  const planner = trpc.planner.list.useQuery();
  const analytics = trpc.analytics.overview.useQuery();
  const subjects = trpc.analytics.subjects.useQuery();
  const utils = trpc.useUtils();
  const sleep = planner.data?.sleepLogs?.[day];
  const [editing, setEditing] = useState(false);
  const [bed, setBed] = useState("");
  const [wake, setWake] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (sleep && !editing) { setBed(sleep.bed); setWake(sleep.wake); } }, [sleep?.bed, sleep?.wake, editing]);
  const save = trpc.planner.logSleep.useMutation({ onSuccess: async () => { setEditing(false); setError(""); await Promise.all([utils.planner.list.invalidate(), utils.analytics.overview.invalidate()]); }, onError: cause => setError(cause.message) });
  const duration = sleep ? sleepDuration(sleep) : null;
  const entered = /^([01]\d|2[0-3]):[0-5]\d$/.test(bed) && /^([01]\d|2[0-3]):[0-5]\d$/.test(wake) ? sleepDuration({ bed, wake }) : 0;
  const late = clockInCairo() >= "18:00";
  const focusDay = late ? day : shiftPlannerDay(day, -1);
  const focus = analytics.data ? Number((analytics.data.daily ?? []).find(row => String(row.day).slice(0, 10) === focusDay)?.minutes ?? 0) : null;
  const focusSubject = subjects.data?.filter(item => item.id !== null && item.trackedMinutes >= 180 && item.attempts >= 2 && item.averageScore !== null && item.averageScore < 65).sort((a, b) => (a.averageScore ?? 100) - (b.averageScore ?? 100))[0];
  return <View style={styles.card}>
    <Text style={styles.heading}>تنبيهات النهارده</Text>
    {planner.isLoading || analytics.isLoading || subjects.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
    {planner.isError || analytics.isError || subjects.isError ? <Text style={styles.warning}>تعذّر تحميل بعض تنبيهات اليوم.</Text> : null}
    {duration !== null && duration < sleepTargetMinutes ? <Text style={styles.warning}>نومك أقل من هدفك: {minutesLabel(duration)}. خفّف خطة النهارده لو تركيزك أقل من المعتاد.</Text> : null}
    {focus !== null && focus < 60 ? <Text style={styles.note}>وقت المذاكرة {late ? "النهارده" : "امبارح"} أقل من ساعة: {minutesLabel(focus)}. ابدأ بجلسة قصيرة على أقرب درس أو واجب.</Text> : null}
    {focusSubject ? <View style={styles.highlight}><Text style={styles.label}>ركّز على {focusSubject.title}</Text><Text style={styles.note}>{minutesLabel(focusSubject.trackedMinutes)} مذاكرة · متوسط الدرجات {focusSubject.averageScore}% من {focusSubject.attempts} محاولة.</Text><Pressable onPress={() => router.push({ pathname: "/study-library", params: { section: "mistakes" } })}><Text style={styles.link}>افتح كشكول الأخطاء</Text></Pressable></View> : null}
    {sleep && duration !== null && duration >= sleepTargetMinutes && focus !== null && focus >= 60 && !focusSubject ? <Text style={styles.note}>وصلت لهدف النوم، وسجّلت {minutesLabel(focus)} مذاكرة {late ? "النهارده" : "امبارح"}.</Text> : null}
    <View style={styles.highlight}><Text style={styles.label}>نوم الليلة اللي فاتت</Text><Text style={styles.note}>{sleep && duration !== null ? `${sleep.bed} ← ${sleep.wake} · ${minutesLabel(duration)}` : "لسه ما سجلتش نومك."}</Text><Pressable disabled={day !== dateInCairo()} onPress={() => setEditing(true)}><Text style={styles.link}>{sleep ? "عدّل النوم" : "سجّل النوم"}</Text></Pressable></View>
    {editing ? <View style={styles.highlight}><Text style={styles.label}>نمت وصحيت الساعة كام؟</Text><TextInput accessibilityLabel="وقت النوم" value={bed} onChangeText={setBed} placeholder="وقت النوم HH:mm" placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" maxLength={5} style={styles.input} /><TextInput accessibilityLabel="وقت الاستيقاظ" value={wake} onChangeText={setWake} placeholder="وقت الاستيقاظ HH:mm" placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" maxLength={5} style={styles.input} />{entered > 0 ? <Text style={styles.note}>مدة النوم: {minutesLabel(entered)}</Text> : null}{error ? <Text accessibilityRole="alert" style={styles.warning}>{error}</Text> : null}<View style={styles.actions}><Pressable disabled={entered <= 0 || entered >= 1200 || save.isPending} onPress={() => save.mutate({ day, bed, wake })} style={styles.button}><Text style={styles.buttonText}>احفظ نوم النهارده</Text></Pressable><Pressable disabled={save.isPending} onPress={() => { setEditing(false); setError(""); }} style={styles.button}><Text style={styles.buttonText}>إلغاء</Text></Pressable></View></View> : null}
  </View>;
}

function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 16, gap: 12 },
  heading: { color: colors.foreground, fontSize: 18, fontWeight: "800", textAlign: "right" },
  label: { color: colors.foreground, fontWeight: "700", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 22 },
  warning: { color: colors.error, textAlign: "right", lineHeight: 22 },
  highlight: { backgroundColor: colors.primarySoft, padding: 12, borderRadius: 16, gap: 7 },
  link: { color: colors.primary, textAlign: "right", fontWeight: "700" },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 12, textAlign: "right", color: colors.foreground, backgroundColor: colors.surface },
  actions: { flexDirection: "row-reverse", gap: 8, flexWrap: "wrap" },
  button: { backgroundColor: colors.primary, borderRadius: 14, padding: 10 },
  buttonText: { color: colors.buttonForeground, fontWeight: "800" },
}); }
