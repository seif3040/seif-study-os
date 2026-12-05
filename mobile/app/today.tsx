import { useAppTheme } from "@/lib/app-theme";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { DailyPrayers } from "@/components/daily-prayers";
import { DailyQuran } from "@/components/daily-quran";
import { TodayNotices } from "@/components/today-notices";
import { DayStudy } from "@/components/day-study";
import { TodayAssessments } from "@/components/today-assessments";

const target = Date.parse("2027-05-01T00:00:00Z");
export default function TodayScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const summary = trpc.dashboard.summary.useQuery();
  const homeworkQuery = trpc.tasks.list.useQuery();
  const video = trpc.video.open.useQuery();
  const weekDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const weekData = trpc.dashboard.weeklyStudy.useQuery({ day: weekDay });
  const weekSave = trpc.dashboard.saveWeeklyStudy.useMutation({ onSuccess: () => weekData.refetch() });
  const reviews = trpc.studyPlan.examReviews.useQuery();
  const complete = trpc.tasks.complete.useMutation({ onSuccess: () => { void utils.dashboard.summary.invalidate(); void utils.tasks.list.invalidate(); } });
  const reopen = trpc.tasks.reopen.useMutation({ onSuccess: () => utils.dashboard.summary.invalidate() });
  const review = trpc.studyPlan.review.useMutation({ onSuccess: () => utils.studyPlan.examReviews.invalidate() });
  const data = summary.data;
  const homework = (homeworkQuery.data ?? []).filter(task => task.category === "واجب" && task.status === "open").sort((a, b) => (a.deadline?.getTime() ?? Infinity) - (b.deadline?.getTime() ?? Infinity) || a.id - b.id);
  const tasks = data?.todaysTasks ?? [];
  const finished = tasks.filter(task => task.status === "completed").length;
  const progress = tasks.length ? Math.round(finished * 100 / tasks.length) : 0;
  const day = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(part => [part.type, part.value]));
  const remaining = Math.ceil((target - Date.parse(`${day.year}-${day.month}-${day.day}T00:00:00Z`)) / 86_400_000);
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <View style={styles.hero}><Text style={styles.heroDate}>{new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "full" }).format(new Date())}</Text><Text style={styles.heroTitle}>النهارده</Text><Text style={styles.heroHint}>إنجاز اليوم: {progress}% · {finished} من {tasks.length} مهام خلصت</Text><Action label={data?.ongoingPomodoro ? "كمّل جلسة التركيز" : "ابدأ بومودورو"} onPress={() => router.push("/(tabs)/focus")} /></View>
    {video.data?.[0] ? <View style={styles.card}><Text style={styles.cardTitle}>كمّل آخر درس بدأت فيه</Text><Text style={styles.muted}>{video.data[0].lessonTitle}</Text><Action label="كمّل المذاكرة" onPress={() => router.push({ pathname: "/video", params: { subject: video.data![0].subject, lesson: video.data![0].lessonTitle } } as never)} /></View> : null}
    <View style={styles.card}><Text style={styles.cardTitle}>خطة المذاكرة الأسبوعية</Text>{weekData.isLoading ? <ActivityIndicator color={colors.primary} /> : weekData.data ? <><Text style={styles.muted}>مستوى المجهود: {weekData.data.effort === "light" ? "خفيف" : weekData.data.effort === "focused" ? "مكثف" : "عادي"}</Text><View style={styles.actions}>{(["light", "normal", "focused"] as const).map(effort => <Action key={effort} label={effort === "light" ? "خفيف" : effort === "focused" ? "مكثف" : "عادي"} disabled={weekSave.isPending} onPress={() => weekSave.mutate({ week: weekData.data!.week, effort })} />)}</View>{weekData.data.suggestions.slice(0, 3).map(item => <Text key={String(item.id)} style={styles.muted}>{item.title} · {item.minutes} دقيقة</Text>)}</> : <Action label="إعادة تحميل الخطة الأسبوعية" onPress={() => weekData.refetch()} />}</View>
    {summary.isLoading ? <ActivityIndicator color={colors.primary} /> : summary.isError ? <Action label="إعادة تحميل اليوم" onPress={() => summary.refetch()} /> : <>
      <View style={styles.card}><Text style={styles.cardTitle}>نهاية رحلة البكالوريا</Text><Text style={styles.muted}>التاريخ المستهدف: ١ مايو ٢٠٢٧</Text><Text style={styles.strong}>{remaining > 0 ? `باقي ${remaining} يوم` : remaining === 0 ? "وصلنا للتاريخ المستهدف" : "العد التنازلي انتهى"}</Text></View>
      <View style={styles.metrics}><Metric label="وقت المذاكرة" value={`${data?.metrics.studyMinutes ?? 0} دقيقة`} /><Metric label="دروس مكتملة" value={String(data?.metrics.lessonsCompleted ?? 0)} /><Metric label="سلسلة المذاكرة" value={`${data?.metrics.currentStreak ?? 0} يوم`} /><Metric label="رصيد Coins" value={String(data?.coins.balance ?? 0)} /></View>
      <Text style={styles.section}>الواجبات القادمة</Text>
      {homeworkQuery.isLoading ? <ActivityIndicator color={colors.primary} /> : homeworkQuery.isError ? <Action label="إعادة تحميل الواجبات" onPress={() => void homeworkQuery.refetch()} /> : !homework.length ? <Text style={styles.empty}>الواجب هيظهر هنا أول ما تسجّل حضور حصة.</Text> : homework.map(task => { const parts = (task.description ?? "").split("\n"); const last = parts[parts.length - 1] ?? ""; const candidate = last.startsWith("رابط الواجب: ") ? last.slice("رابط الواجب: ".length).trim() : task.title.startsWith("شاهد محاضرة الأونلاين · ") ? last.trim() : ""; const url = /^https?:\/\/[^\s]+$/i.test(candidate) ? candidate : null; return <View key={task.id} style={styles.card}><Text style={styles.cardTitle}>{task.title}</Text>{task.description ? <Text style={styles.muted}>{url ? parts.slice(0, -1).join("\n") : task.description}</Text> : null}{task.deadline ? <Text style={styles.muted}>{new Date(task.deadline).getTime() < Date.now() ? "متأخر · " : "التسليم · "}{new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" }).format(new Date(task.deadline))}</Text> : <Text style={styles.muted}>ميعاد التسليم لسه مش محدد</Text>}<View style={styles.actions}>{url ? <Action label="افتح الواجب" onPress={() => void Linking.openURL(url)} /> : null}<Action label="تعديل التسليم" onPress={() => router.push({ pathname: "/task/[id]", params: { id: String(task.id) } })} /><Action label="خلصت" disabled={complete.isPending} onPress={() => complete.mutate({ taskId: task.id })} /></View></View>; })}
      <Action label="جدول الحصص" onPress={() => router.push("/lesson-sources")} />
      <TodayNotices day={weekDay} />
      <DayStudy day={weekDay} />
      <TodayAssessments day={weekDay} />
      <DailyQuran day={weekDay} />
      <DailyPrayers day={weekDay} />
      <Text style={styles.section}>مهام النهارده</Text>
      {!tasks.length ? <Text style={styles.empty}>مفيش مهام مجدولة النهارده.</Text> : tasks.map(task => <View key={task.id} style={styles.task}><View style={styles.taskBody}><Text style={[styles.taskTitle, task.status === "completed" && styles.done]}>{task.title}</Text>{task.priority === "urgent" ? <Text style={styles.urgent}>عاجلة</Text> : null}</View><Action label={task.status === "completed" ? "إلغاء الإكمال" : "خلصت"} disabled={complete.isPending || reopen.isPending} onPress={() => task.status === "completed" ? reopen.mutate({ taskId: task.id }) : complete.mutate({ taskId: task.id })} /></View>)}
      <Action label="افتح التقويم" onPress={() => router.push("/calendar")} />
      <Text style={styles.section}>الامتحان الجاي</Text>
      <View style={styles.card}>{data?.upcomingExams[0] ? <><Text style={styles.cardTitle}>{data.upcomingExams[0].title}</Text><Text style={styles.muted}>{data.upcomingExams[0].subject ?? "بدون مادة"}</Text></> : <Text style={styles.muted}>مفيش امتحان متحدد له معاد.</Text>}<Action label="كل الامتحانات" onPress={() => router.push("/exams-flashcards")} /></View>
    </>}
    <Text style={styles.section}>المراجعات المستحقة</Text>
    {reviews.isLoading ? <ActivityIndicator color={colors.primary} /> : reviews.isError ? <Action label="إعادة تحميل المراجعات" onPress={() => reviews.refetch()} /> : !reviews.data?.length ? <Text style={styles.empty}>مفيش دروس مكتملة محتاجة مراجعة لامتحان جاي.</Text> : reviews.data.map(item => <View key={item.id} style={styles.card}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{item.subject} · {item.examTitle}</Text><Action label="راجعت الدرس" disabled={review.isPending} onPress={() => review.mutate({ lessonId: item.id })} /></View>)}
    <Action label="كتبي ومصادر المذاكرة" onPress={() => router.push("/study-library")} />
  </ScrollView></ScreenContainer>;
}
function Metric({ label, value }: { label: string; value: string }) { return <View style={styles.metric}><Text style={styles.muted}>{label}</Text><Text style={styles.strong}>{value}</Text></View>; }
function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, disabled && styles.disabled]}><Text style={styles.actionText}>{label}</Text></Pressable>; }
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, hero: { backgroundColor: colors.primarySoft, borderRadius: 24, padding: 23, gap: 12 }, heroDate: { color: colors.muted, textAlign: "right" }, heroTitle: { color: colors.foreground, fontSize: 33, fontWeight: "900", textAlign: "right" }, heroHint: { color: colors.muted, textAlign: "right" },
  section: { color: colors.foreground, textAlign: "right", fontSize: 19, fontWeight: "900", marginTop: 16 }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 16, gap: 9 }, cardTitle: { color: colors.foreground, fontWeight: "800", textAlign: "right", fontSize: 16 }, muted: { color: colors.muted, textAlign: "right" }, strong: { color: colors.primary, fontWeight: "900", fontSize: 18, textAlign: "right", marginTop: 5 },
  actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, metrics: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, metric: { width: "48%", flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12 }, task: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12, flexDirection: "row-reverse", gap: 10, alignItems: "center" }, taskBody: { flex: 1 }, taskTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, done: { color: colors.muted, textDecorationLine: "line-through" }, urgent: { color: colors.error, textAlign: "right" },
  action: { backgroundColor: colors.primarySoft, borderRadius: 21, padding: 11, alignItems: "center" }, actionText: { color: colors.primary, fontWeight: "800" }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center", padding: 20 },
}); }
