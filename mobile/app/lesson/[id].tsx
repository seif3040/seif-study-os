import { useAppTheme } from "@/lib/app-theme";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function LessonJourneyScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const { id } = useLocalSearchParams<{ id: string }>();
  const lessonId = Number(id);
  const plan = trpc.studyPlan.list.useQuery();
  const planner = trpc.planner.list.useQuery();
  const exams = trpc.exams.list.useQuery();
  const row = plan.data?.rows.find(item => item.lesson?.id === lessonId);
  const lesson = row?.lesson;
  const chapterRows = plan.data?.rows.filter(item => item.chapter?.id === row?.chapter?.id && item.lesson) ?? [];
  const completed = chapterRows.filter(item => item.progress?.status === "completed").length;
  const homework = planner.data?.resources?.homework.filter(item => item.lessonId === lessonId) ?? [];
  const relatedExams = exams.data?.filter(item => item.lessons.some(entry => entry.id === lessonId)) ?? [];
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>خطة المنهج</Text></Pressable>
    {plan.isLoading ? <ActivityIndicator color={colors.primary} /> : plan.isError ? <Action label="إعادة تحميل الدرس" onPress={() => plan.refetch()} /> : !lesson ? <Text style={styles.empty}>الدرس غير موجود. ارجع لخطة المنهج واختار درس.</Text> : <>
      <Text style={styles.title}>{lesson.title}</Text>
      <Text style={styles.muted}>{row?.subject.title} · {row?.chapter?.title}</Text>
      <View style={styles.card}>
        {lesson.description ? <Text style={styles.body}>{lesson.description}</Text> : null}
        <Text style={styles.cardTitle}>{row?.progress?.status === "completed" ? "الدرس مكتمل" : "تقدم الدرس"} · {row?.progress?.progress ?? 0}%</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${row?.progress?.progress ?? 0}%` as `${number}%` }]} /></View>
        {lesson.notes ? <Text style={styles.muted}>{lesson.notes}</Text> : null}
        <Action label="ابدأ مذاكرة" onPress={() => router.push({ pathname: "/video", params: { subject: "other", lesson: lesson.title } } as never)} />
      </View>
      <Text style={styles.section}>واجب الدرس</Text>
      {planner.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError ? <Action label="إعادة تحميل الواجبات" onPress={() => planner.refetch()} /> : !homework.length ? <Text style={styles.empty}>لسه مفيش واجب مرتبط بالدرس.</Text> : homework.map(item => <View key={item.id} style={styles.card}>
        {item.kind === "online" ? <Action label={item.platform} onPress={() => Linking.openURL(item.url)} /> : <Text style={styles.cardTitle}>{planner.data?.resources?.books.find(book => book.id === item.bookId)?.title ?? "الكتاب"} · صفحات {item.pages}</Text>}
        {item.prompt ? <Text style={styles.body}>{item.prompt}</Text> : null}
      </View>)}
      <Text style={styles.section}>امتحانات الدرس</Text>
      {exams.isLoading ? <ActivityIndicator color={colors.primary} /> : exams.isError ? <Action label="إعادة تحميل الامتحانات" onPress={() => exams.refetch()} /> : !relatedExams.length ? <Text style={styles.empty}>لسه مفيش امتحان مربوط بالدرس.</Text> : relatedExams.map(item => <View key={item.exam.id} style={styles.card}><Text style={styles.cardTitle}>{item.exam.title}</Text>{item.attempts[0] ? <Text style={styles.muted}>آخر درجة {item.attempts[0].score}%</Text> : null}</View>)}
      <Action label="افتح الامتحانات" onPress={() => router.push("/exams-flashcards")} />
      <Action label="Review mistakes for this lesson" onPress={() => router.push({ pathname: "/study-library", params: { section: "mistakes" } } as never)} />
      <View style={styles.card}><Text style={styles.section}>تقدم الفصل</Text><Text style={styles.muted}>{completed} من {chapterRows.length} دروس مكتملة</Text><View style={styles.track}><View style={[styles.fill, { width: `${chapterRows.length ? Math.round(completed * 100 / chapterRows.length) : 0}%` as `${number}%` }]} /></View></View>
    </>}
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}><Text style={styles.actionText}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right", marginTop: 14 }, section: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right", marginTop: 14 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 }, cardTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, body: { color: colors.foreground, textAlign: "right", lineHeight: 22 }, muted: { color: colors.muted, textAlign: "right", lineHeight: 22 }, track: { height: 8, backgroundColor: colors.primarySoft, borderRadius: 4, overflow: "hidden" }, fill: { height: 8, backgroundColor: colors.primary }, action: { backgroundColor: colors.primarySoft, borderRadius: 10, padding: 12, alignItems: "center" }, actionText: { color: colors.primary, fontWeight: "800" }, empty: { color: colors.muted, textAlign: "center", padding: 20 },
}); }
