import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { assessmentCatalog } from "@shared/assessments";
import { buildYearReviews, yearReviewDate } from "@shared/studyResources";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

export function TodayAssessments({ day }: { day: string }) {
  useAppTheme();
  const styles = buildStyles();
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const utils = trpc.useUtils();
  const finish = trpc.planner.finishYearReview.useMutation({ onSuccess: () => utils.planner.list.invalidate() });
  const statuses = planner.data?.assessments ?? {};
  const backlog = assessmentCatalog.filter(item => statuses[item.id] === "backlog");
  const completed = assessmentCatalog.filter(item => statuses[item.id] === "completed").length;
  const rows = plan.data?.rows ?? [];
  const subjectIds = [...new Set(rows.filter(row => row.lesson).map(row => row.subject.id))];
  const reviews = subjectIds.flatMap(subjectId => {
    const lessons = rows.filter(row => row.subject.id === subjectId && row.lesson);
    if (!lessons.length || lessons.some(row => row.progress?.status !== "completed" || !row.progress.completedAt)) return [];
    const last = Math.max(...lessons.map(row => +new Date(row.progress!.completedAt!)));
    return buildYearReviews(yearReviewDate(last), lessons.length, day).map(item => ({ ...item, subjectId, subject: lessons[0].subject.title }));
  }).sort((a, b) => a.day.localeCompare(b.day));
  return <>
    <View style={styles.card}><Text style={styles.heading}>التقييمات</Text>
      {planner.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError ? <Pressable onPress={() => void planner.refetch()}><Text style={styles.link}>تعذّر تحميل التقييمات · جرّب تاني</Text></Pressable> : <><Text style={styles.note}>{backlog.length} تقييم متراكم · {completed} مكتمل</Text>{backlog.slice(0, 3).map(item => <Text key={item.id} style={styles.note}>{item.subject} · {item.title}</Text>)}</>}
      <Pressable onPress={() => router.push("/assessments")}><Text style={styles.link}>افتح التقييمات</Text></Pressable>
    </View>
    <View style={styles.card}><Text style={styles.heading}>مراجعة آخر السنة</Text>
      {plan.isLoading ? <ActivityIndicator color={colors.primary} /> : plan.isError ? <Pressable onPress={() => void plan.refetch()}><Text style={styles.link}>تعذّر تحميل المراجعات · جرّب تاني</Text></Pressable> : !reviews.length ? <Text style={styles.note}>أول ما تخلّص مادة، مواعيد مراجعتها هتظهر هنا.</Text> : reviews.slice(0, 3).map(item => <View key={`${item.subjectId}:${item.day}`} style={styles.row}><Text style={styles.label}>{item.subject} · {item.title}</Text><Text style={styles.note}>{item.day} · {item.to - item.from + 1} درس</Text>{item.day <= day && !planner.data?.completedYearReviews?.includes(`${item.subjectId}:${item.day}`) ? <Pressable disabled={finish.isPending} onPress={() => finish.mutate({ subjectId: item.subjectId, day: item.day })}><Text style={styles.link}>خلصت المراجعة</Text></Pressable> : null}</View>)}
      <Pressable onPress={() => router.push({ pathname: "/study-library", params: { section: "year" } })}><Text style={styles.link}>كل جلسات المراجعة</Text></Pressable>
    </View>
  </>;
}

function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 16, gap: 10 },
  row: { borderColor: colors.border, borderTopWidth: 1, paddingTop: 9, gap: 5 },
  heading: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 18 },
  label: { color: colors.foreground, textAlign: "right", fontWeight: "700" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 21 },
  link: { color: colors.primary, textAlign: "right", fontWeight: "800" },
}); }
