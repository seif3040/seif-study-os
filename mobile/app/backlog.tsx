import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

const budgets = [15, 25, 45, 60, 90, 120, 180];
export default function BacklogScreen() {
  const utils = trpc.useUtils();
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [budget, setBudget] = useState(45);
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refresh = () => Promise.all([utils.planner.list.invalidate(), utils.studyPlan.list.invalidate()]);
  const mark = trpc.planner.markBacklog.useMutation({ onSuccess: refresh, onError: failed });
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
        {suggestion.map(({ row, minutes }) => <View key={row.lesson!.id} style={styles.card}><Text style={styles.cardTitle}>{row.lesson!.title}</Text><Text style={styles.muted}>{row.subject.title} · {row.chapter?.title} · {minutes} دقيقة{minutes < row.lesson!.estimatedMinutes ? " (جزء من الدرس)" : ""}</Text><View style={styles.choices}><Action label="افتح الخطة" onPress={() => router.push("/plan")} /><Action label="خلصت" disabled={complete.isPending} onPress={() => complete.mutate({ lessonId: row.lesson!.id })} /><Action label="إزالة من المتراكم" disabled={mark.isPending} onPress={() => mark.mutate({ lessonIds: [row.lesson!.id], marked: false })} /></View></View>)}
      </>}
      <Text style={styles.section}>علّم درسًا مكتملًا كمتراكم</Text>
      {(plan.data?.rows ?? []).filter(row => row.lesson && row.progress?.status === "completed" && !planner.data?.backlog?.includes(row.lesson.id)).slice(0, 20).map(row => <View key={row.lesson!.id} style={styles.card}><Text style={styles.cardTitle}>{row.lesson!.title}</Text><Action label="أضف للمتراكم" disabled={mark.isPending} onPress={() => mark.mutate({ lessonIds: [row.lesson!.id], marked: true })} /></View>)}
    </>}
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right" }, section: { color: colors.foreground, fontSize: 18, fontWeight: "900", textAlign: "right", marginTop: 17 },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, fontWeight: "900", textAlign: "right" }, muted: { color: colors.muted, textAlign: "right" }, action: { backgroundColor: colors.primarySoft, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: "#fff" }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right" },
});
