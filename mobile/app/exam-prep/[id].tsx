import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function ExamPrepScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const { id } = useLocalSearchParams<{ id: string }>();
  const examId = Number(id);
  const exams = trpc.exams.list.useQuery();
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const utils = trpc.useUtils();
  const [seen, setSeen] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState("");
  const save = trpc.planner.saveStudyResource.useMutation({
    onSuccess: async (_, variables) => { if (variables.type === "check") setSeen(previous => [...previous, variables.id]); setAnswer(""); setRevealed(false); await utils.planner.list.invalidate(); },
    onError: cause => setError(cause.message),
  });
  const item = exams.data?.find(entry => entry.exam.id === examId);
  const lessons = item?.lessons ?? [];
  const mistakes = planner.data?.resources?.mistakes ?? [];
  const lessonIds = new Set(lessons.map(lesson => lesson.id));
  const subjectNames = new Set(lessons.map(lesson => lesson.subjectTitle));
  if (item?.subject) subjectNames.add(item.subject);
  const subjectIds = new Set((plan.data?.rows ?? []).filter(row => subjectNames.has(row.subject.title)).map(row => row.subject.id));
  const questions = mistakes.filter(question => question.answer && (question.lessonId ? lessonIds.has(question.lessonId) : subjectIds.has(question.subjectId))).sort((a, b) => a.due.localeCompare(b.due));
  const current = questions.find(question => !seen.includes(question.id));
  const chapters = [...new Set(lessons.map(lesson => lesson.chapterTitle))];
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>الامتحانات</Text></Pressable>
    {exams.isLoading || planner.isLoading ? <ActivityIndicator color={colors.primary} /> : exams.isError || planner.isError ? <Action label="إعادة تحميل المراجعة" onPress={() => { exams.refetch(); planner.refetch(); }} /> : !item ? <Text style={styles.empty}>الامتحان غير موجود.</Text> : <>
      <Text style={styles.title}>امتحاني قرب</Text><Text style={styles.subtitle}>{item.exam.title}</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <View style={styles.card}><Text style={styles.section}>خريطة الجاهزية · {item.readiness.score}%</Text>
        {(["choice", "essay"] as const).map(kind => { const checked = mistakes.filter(question => question.kind === kind && question.lastCorrect !== undefined && lessons.some(lesson => lesson.id === question.lessonId)); const correct = checked.filter(question => question.lastCorrect).length; return <Text key={kind} style={styles.muted}>{kind === "choice" ? "الاختياري" : "المقالي"} · {checked.length ? `${correct} من ${checked.length} صح` : "لسه مفيش إجابات مسجلة"}</Text>; })}
        {!lessons.length ? <Text style={styles.muted}>اربط دروس بالامتحان عشان يظهر تقدمك هنا.</Text> : chapters.map(chapter => <View key={chapter} style={styles.chapter}><Text style={styles.cardTitle}>{chapter}</Text>{lessons.filter(lesson => lesson.chapterTitle === chapter).map(lesson => {
          const needsPractice = mistakes.some(question => question.lessonId === lesson.id && question.lastCorrect === false);
          const status = needsPractice ? "محتاج تدريب" : lesson.status === "completed" && lesson.lastReviewedAt ? "مكتمل ومراجع" : lesson.status === "completed" ? "محتاج مراجعة" : "لسه ناقص";
          return <Pressable key={lesson.id} onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: String(lesson.id) } } as never)} style={styles.lesson}><Text style={styles.lessonText}>{lesson.title}</Text><Text style={styles.muted}>{status}</Text></Pressable>;
        })}</View>)}
      </View>
      <View style={styles.card}><Text style={styles.section}>تدريب من كشكول الأخطاء</Text>
        {plan.isLoading ? <ActivityIndicator color={colors.primary} /> : plan.isError ? <Action label="إعادة تحميل الأسئلة" onPress={() => plan.refetch()} /> : !current ? <Text style={styles.muted}>{seen.length ? "خلصت أسئلة التدريب المتاحة." : "لسه مفيش أسئلة محفوظة لمواد الامتحان."}</Text> : <>
          <Text style={styles.cardTitle}>{current.question}</Text>
          {current.kind === "choice" ? <View style={styles.choices}>{current.options.map(option => <Action key={option} label={option} selected={answer === option} onPress={() => setAnswer(option)} />)}</View> : <TextInput value={answer} onChangeText={setAnswer} multiline placeholder="إجابتك" placeholderTextColor={colors.muted} style={styles.input} />}
          {!revealed ? <Action label="شوف الإجابة" disabled={!answer.trim()} onPress={() => setRevealed(true)} /> : <>
            <Text style={styles.muted}>الإجابة الصحيحة · {current.answer}</Text>
            {current.kind === "choice" ? <Action label="احفظ وكمل" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: current.id, examId, correct: answer === current.answer })} /> : <View style={styles.choices}><Action label="إجابتي صح" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: current.id, examId, correct: true })} /><Action label="محتاج أتدرب عليها" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: current.id, examId, correct: false })} /></View>}
          </>}
        </>}
        <Action label="كشكول الأخطاء" onPress={() => router.push({ pathname: "/study-library", params: { section: "mistakes" } } as never)} />
      </View>
      <Action label="سجّل نتيجتك من صفحة الامتحانات" onPress={() => router.push("/exams-flashcards")} />
    </>}
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>; }
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 14 }, subtitle: { color: colors.muted, textAlign: "right" }, section: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right" }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 15, gap: 10 }, chapter: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, gap: 6 }, lesson: { flexDirection: "row-reverse", justifyContent: "space-between", gap: 8 }, lessonText: { color: colors.foreground, fontWeight: "700", textAlign: "right", flex: 1 }, cardTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, muted: { color: colors.muted, textAlign: "right" }, choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, input: { borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12, textAlign: "right", color: colors.foreground, minHeight: 70 }, action: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 21 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right" },
}); }
