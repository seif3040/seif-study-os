import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { localUuid } from "@/lib/local-id";

const budgets = [15, 25, 45, 60, 90, 120, 180];
const cairoDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const mins = (value: string) => { const [h, m] = value.split(":").map(Number); return h * 60 + m; };
const clock = (value: number) => String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
export default function BacklogScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const planner = trpc.planner.list.useQuery();
  const today = cairoDay();
  const dayStart = new Date(today + "T00:00:00");
  const calendar = trpc.calendar.list.useQuery({ from: dayStart, to: new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate() + 1) });
  const plan = trpc.studyPlan.list.useQuery();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [budget, setBudget] = useState(45);
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refresh = () => Promise.all([utils.planner.list.invalidate(), utils.studyPlan.list.invalidate()]);
  const mark = trpc.planner.markBacklog.useMutation({ onSuccess: refresh, onError: failed });
  const saveStudy = trpc.planner.saveStudy.useMutation({ onSuccess: refresh, onError: failed });
  const complete = trpc.studyPlan.complete.useMutation({ onSuccess: refresh, onError: failed });
  const waiting = (plan.data?.rows ?? []).filter(row => row.lesson && planner.data?.backlog?.includes(row.lesson.id) && row.progress?.status !== "completed");
  const subjects = [...new Map(waiting.map(row => [row.subject.id, row.subject.title])).entries()];
  const selected = subjectId === null ? waiting : waiting.filter(row => row.subject.id === subjectId);
  let available = budget;
  const suggestion = selected.flatMap(row => {
    if (available <= 0) return [];
    const minutes = Math.min(available, Math.max(1, row.lesson!.estimatedMinutes));
    available -= minutes;
    return [{ row, minutes }];
  });

  const weekday = new Date(today + "T12:00:00").getDay();
  const occupied = [
    ...(planner.data?.slots ?? []).filter(slot => slot.onlyDay ? slot.onlyDay === today : slot.weekday === weekday && slot.dateOverrides?.[today] !== false && (!slot.everyOtherWeekFrom || (Date.parse(today) - Date.parse(slot.everyOtherWeekFrom)) >= 0 && Math.floor((Date.parse(today) - Date.parse(slot.everyOtherWeekFrom)) / 604800000) % 2 === 0)).map(slot => [mins(slot.start), mins(slot.end)] as [number, number]),
    ...(planner.data?.studySessions ?? []).filter(item => item.day === today && !item.done).map(item => [mins(item.start), mins(item.end)] as [number, number]),
    ...(calendar.data?.events ?? []).map(event => { const start = new Date(event.startsAt); const end = event.endsAt ? new Date(event.endsAt) : new Date(start.getTime() + 60 * 60_000); return [start.getHours() * 60 + start.getMinutes(), end.getHours() * 60 + end.getMinutes()] as [number, number]; }),
    ...(calendar.data?.exams ?? []).map(exam => { const start = new Date(exam.scheduledAt); return [start.getHours() * 60 + start.getMinutes(), start.getHours() * 60 + start.getMinutes() + 90] as [number, number]; }),
  ];
  const cursorStart = Math.max(7 * 60, new Date().getHours() * 60 + new Date().getMinutes());
  let cursor = cursorStart; let nextFree: [number, number] | null = null;
  for (const [from, to] of [...occupied, [23 * 60, 24 * 60] as [number, number]].sort((a, b) => a[0] - b[0])) { if (from - cursor >= 15) { nextFree = [cursor, from]; break; } cursor = Math.max(cursor, to); }
  if (!nextFree && 23 * 60 - cursor >= 15) nextFree = [cursor, 23 * 60];
  const scheduleNext = (row: typeof waiting[number]) => { if (!nextFree || !row.lesson) return; const end = Math.min(nextFree[1], nextFree[0] + row.lesson.estimatedMinutes); saveStudy.mutate({ id: localUuid(), day: today, start: clock(nextFree[0]), end: clock(end), title: row.lesson.title, kind: "backlog", lessonId: row.lesson.id }); };
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>الدروس المتراكمة</Text>
    <Text style={styles.subtitle}>اختار وقتًا للمذاكرة وشوف الدروس اللي تقدر تبدأها.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {planner.isLoading || plan.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError || plan.isError ? <Action label="إعادة تحميل المتراكم" onPress={() => { planner.refetch(); plan.refetch(); }} /> : <>
      {!waiting.length ? <Text style={styles.empty}>علّم أي درس كمتراكم من دروس الخطة عشان يظهر هنا.</Text> : <>
        <Text style={styles.section}>المادة</Text>
        <View style={styles.choices}><Action label="الكل" selected={subjectId === null} onPress={() => setSubjectId(null)} />{subjects.map(([id, title]) => <Action key={id} label={title} selected={subjectId === id} onPress={() => setSubjectId(id)} />)}</View>
        <Text style={styles.section}>معاك وقت قد إيه؟</Text>
        <View style={styles.choices}>{budgets.map(value => <Action key={value} label={`${value} د`} selected={budget === value} onPress={() => setBudget(value)} />)}</View>
        <Text style={styles.section}>اقتراح للمذاكرة</Text>
        {suggestion.map(({ row, minutes }) => <View key={row.lesson!.id} style={styles.card}><Text style={styles.cardTitle}>{row.lesson!.title}</Text><Text style={styles.muted}>{row.subject.title} · {row.chapter?.title} · {minutes} دقيقة{minutes < row.lesson!.estimatedMinutes ? " (جزء من الدرس)" : ""}</Text><View style={styles.choices}><Action label="Schedule in next free slot" disabled={!nextFree || saveStudy.isPending || calendar.isLoading} onPress={() => scheduleNext(row)} /><Action label="افتح الخطة" onPress={() => router.push("/plan")} /><Action label="خلصت" disabled={complete.isPending} onPress={() => complete.mutate({ lessonId: row.lesson!.id })} /><Action label="إزالة من المتراكم" disabled={mark.isPending} onPress={() => mark.mutate({ lessonIds: [row.lesson!.id], marked: false })} /></View></View>)}
      </>}
      <Text style={styles.section}>علّم درسًا مكتملًا كمتراكم</Text>
      {(plan.data?.rows ?? []).filter(row => row.lesson && row.progress?.status === "completed" && !planner.data?.backlog?.includes(row.lesson.id)).slice(0, 20).map(row => <View key={row.lesson!.id} style={styles.card}><Text style={styles.cardTitle}>{row.lesson!.title}</Text><Action label="أضف للمتراكم" disabled={mark.isPending} onPress={() => mark.mutate({ lessonIds: [row.lesson!.id], marked: true })} /></View>)}
    </>}
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right" }, section: { color: colors.foreground, fontSize: 18, fontWeight: "900", textAlign: "right", marginTop: 17 },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, fontWeight: "900", textAlign: "right" }, muted: { color: colors.muted, textAlign: "right" }, action: { backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 12, paddingVertical: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right" },
}); }
