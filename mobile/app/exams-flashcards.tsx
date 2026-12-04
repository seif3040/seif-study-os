import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function ExamsFlashcardsScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const exams = trpc.exams.list.useQuery();
  const decks = trpc.flashcards.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [repeatWeekly, setRepeatWeekly] = useState(false);
  const [duringClass, setDuringClass] = useState(false);
  const [searchExam, setSearchExam] = useState("");
  const [editingExamId, setEditingExamId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [newSubjectId, setNewSubjectId] = useState<number | null>(null);
  const [newLessonIds, setNewLessonIds] = useState<number[]>([]);
  const [attemptDifficulty, setAttemptDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [attemptDate, setAttemptDate] = useState("");
  const [missedTopics, setMissedTopics] = useState("");
  const [deckTitle, setDeckTitle] = useState("");
  const [selectedDeck, setSelectedDeck] = useState<number | null>(null);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState<number | null>(null);
  const [attemptExam, setAttemptExam] = useState<number | null>(null);
  const [total, setTotal] = useState("");
  const [correct, setCorrect] = useState("");
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refreshExams = () => utils.exams.list.invalidate();
  const refreshDecks = () => utils.flashcards.list.invalidate();
  const createExam = trpc.exams.create.useMutation({ onSuccess: async () => { setExamTitle(""); setExamDate(""); setNewLessonIds([]); setError(""); await refreshExams(); }, onError: failed });
  const createDeck = trpc.flashcards.createDeck.useMutation({ onSuccess: async () => { setDeckTitle(""); setError(""); await refreshDecks(); }, onError: failed });
  const createCard = trpc.flashcards.create.useMutation({ onSuccess: async () => { setPrompt(""); setAnswer(""); setError(""); await refreshDecks(); }, onError: failed });
  const review = trpc.flashcards.review.useMutation({ onSuccess: async () => { setRevealed(null); await refreshDecks(); }, onError: failed });
  const attempt = trpc.exams.completeAttempt.useMutation({ onSuccess: async () => { setAttemptExam(null); setTotal(""); setCorrect(""); setMissedTopics(""); setError(""); await refreshExams(); }, onError: failed });
  const updateExam = trpc.exams.update.useMutation({ onSuccess: async () => { setEditingExamId(null); await refreshExams(); }, onError: failed });
  const archive = trpc.exams.setArchived.useMutation({ onSuccess: refreshExams, onError: failed });
  const subjects = [...new Map((plan.data?.rows ?? []).map(row => [row.subject.id, row.subject.title])).entries()];
  const availableLessons = (plan.data?.rows ?? []).filter(row => row.lesson && row.subject.id === newSubjectId);
  const validTotal = Number(total);
  const validCorrect = Number(correct);
  const validAttempt = /^\d+$/.test(total) && /^\d+$/.test(correct) && validTotal >= 1 && validTotal <= 500 && validCorrect <= validTotal;

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>الامتحانات والفلاش كاردز</Text>
    <Text style={styles.subtitle}>أنشئ امتحانًا، سجّل نتيجتك، وراجع البطاقات بنفس بيانات الموقع.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Action label="استيراد نتائج من CSV أو صورة" onPress={() => router.push("/exam-results-import" as never)} />
    <Text style={styles.section}>امتحان جديد</Text>
    <Create value={examTitle} onChange={setExamTitle} placeholder="عنوان الامتحان" action="إضافة امتحان" disabled={!examTitle.trim() || createExam.isPending} onPress={() => createExam.mutate({ title: examTitle.trim(), subjectId: newSubjectId ?? undefined, lessonIds: newLessonIds, scheduledAt: /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? new Date(examDate + "T12:00:00") : undefined, scheduleOptions: /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? { kind: newLessonIds.length ? "lesson" : "comprehensive", repeatWeekly, duringClass, durationMinutes: 45 } : undefined })} />
    <Text style={styles.muted}>اختر المادة والدروس لحساب الجاهزية</Text><View style={styles.actions}>{subjects.map(([id, title]) => <Action key={id} label={title} onPress={() => { setNewSubjectId(id); setNewLessonIds([]); }} />)}</View>{newSubjectId ? <View style={styles.actions}>{availableLessons.map(row => <Action key={row.lesson!.id} label={(newLessonIds.includes(row.lesson!.id) ? "✓ " : "") + row.lesson!.title} onPress={() => setNewLessonIds(current => current.includes(row.lesson!.id) ? current.filter(id => id !== row.lesson!.id) : [...current, row.lesson!.id])} />)}</View> : null}
<TextInput value={examDate} onChangeText={setExamDate} placeholder="تاريخ الامتحان YYYY-MM-DD (اختياري)" style={styles.input} /><View style={styles.actions}><Action label={repeatWeekly ? "✓ يتكرر أسبوعيًا" : "تكرار أسبوعي"} onPress={() => setRepeatWeekly(value => !value)} /><Action label={duringClass ? "✓ داخل الحصة" : "داخل الحصة"} onPress={() => setDuringClass(value => !value)} /></View><TextInput value={searchExam} onChangeText={setSearchExam} placeholder="ابحث عن امتحان" style={styles.input} />
    {exams.isLoading ? <ActivityIndicator color={colors.primary} /> : exams.isError ? <Action label="إعادة تحميل الامتحانات" onPress={() => exams.refetch()} /> : !exams.data?.length ? <Text style={styles.empty}>لا توجد امتحانات بعد.</Text> : exams.data.filter(item => item.exam.title.toLowerCase().includes(searchExam.trim().toLowerCase())).map(item => <View key={item.exam.id} style={styles.card}>
      <Text style={styles.cardTitle}>{item.exam.title}</Text><Text style={styles.muted}>{item.subject ?? "بدون مادة"} · الاستعداد {item.readiness.score}%{item.attempts.length ? ` · آخر نتيجة ${item.attempts[0].score}%` : ""}</Text>
      <View style={styles.actions}><Action label="تعديل الامتحان" onPress={() => { setEditingExamId(item.exam.id); setEditTitle(item.exam.title); setEditDate(item.exam.scheduledAt ? new Date(item.exam.scheduledAt).toISOString().slice(0, 10) : ""); }} /><Action label="تحضير الامتحان" onPress={() => router.push({ pathname: "/exam-prep/[id]", params: { id: String(item.exam.id) } } as never)} /><Action label="تسجيل نتيجة" disabled={!!item.exam.archivedAt} onPress={() => { setAttemptExam(item.exam.id); setTotal(""); setCorrect(""); }} /><Action label={item.exam.archivedAt ? "إعادة التفعيل" : "أرشفة"} disabled={archive.isPending} onPress={() => archive.mutate({ examId: item.exam.id, archived: !item.exam.archivedAt })} /></View>
<View style={styles.actions}>{editingExamId === item.exam.id ? <><TextInput value={editTitle} onChangeText={setEditTitle} placeholder="عنوان الامتحان" style={styles.input} /><TextInput value={editDate} onChangeText={setEditDate} placeholder="تاريخ YYYY-MM-DD" style={styles.input} /><Action label="حفظ" disabled={!editTitle.trim() || updateExam.isPending} onPress={() => updateExam.mutate({ examId: item.exam.id, title: editTitle.trim(), scheduledAt: /^\d{4}-\d{2}-\d{2}$/.test(editDate) ? new Date(editDate + "T12:00:00") : null, lessonIds: item.lessons.map(lesson => lesson.id) })} /><Action label="إلغاء" onPress={() => setEditingExamId(null)} /></> : null}</View>
      {attemptExam === item.exam.id ? <View style={styles.form}>
        <TextInput value={total} onChangeText={setTotal} keyboardType="number-pad" maxLength={3} placeholder="عدد الأسئلة" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={correct} onChangeText={setCorrect} keyboardType="number-pad" maxLength={3} placeholder="الإجابات الصحيحة" placeholderTextColor={colors.muted} style={styles.input} />
<TextInput value={attemptDate} onChangeText={setAttemptDate} placeholder="تاريخ الأداء YYYY-MM-DD (اختياري)" style={styles.input} /><TextInput value={missedTopics} onChangeText={setMissedTopics} placeholder="موضوعات الأخطاء، افصل بينها بفاصلة" style={styles.input} /><View style={styles.actions}>{(["easy", "medium", "hard"] as const).map(value => <Action key={value} label={value} onPress={() => setAttemptDifficulty(value)} />)}</View>
        <View style={styles.actions}><Action label="حفظ النتيجة" disabled={!validAttempt || attempt.isPending} onPress={() => attempt.mutate({ examId: item.exam.id, totalQuestions: validTotal, correctAnswers: validCorrect, difficulty: attemptDifficulty, missedTopics: missedTopics.split(/[،,\n]/).map(value => value.trim()).filter(Boolean).slice(0, 40), takenOn: /^\d{4}-\d{2}-\d{2}$/.test(attemptDate) ? attemptDate : undefined })} /><Action label="إلغاء" onPress={() => setAttemptExam(null)} /></View>
      </View> : null}
    </View>)}
    <Text style={styles.section}>مجموعات البطاقات</Text>
    <Create value={deckTitle} onChange={setDeckTitle} placeholder="اسم المجموعة" action="إضافة مجموعة" disabled={!deckTitle.trim() || createDeck.isPending} onPress={() => createDeck.mutate({ title: deckTitle.trim() })} />
    {decks.isLoading ? <ActivityIndicator color={colors.primary} /> : decks.isError ? <Action label="إعادة تحميل البطاقات" onPress={() => decks.refetch()} /> : !decks.data?.length ? <Text style={styles.empty}>لا توجد مجموعات بعد.</Text> : decks.data.map(deck => <View key={deck.id} style={styles.card}>
      <Pressable onPress={() => { setSelectedDeck(deck.id); setRevealed(null); }}><Text style={[styles.cardTitle, selectedDeck === deck.id && styles.active]}>{deck.title} {selectedDeck === deck.id ? "✓" : ""}</Text></Pressable>
      <Text style={styles.muted}>{deck.stats.total} بطاقة · جديدة {deck.stats.new} · متقنة {deck.stats.mastered}</Text>
      {selectedDeck === deck.id ? <>
        <TextInput value={prompt} onChangeText={setPrompt} maxLength={10000} placeholder="السؤال" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={answer} onChangeText={setAnswer} maxLength={10000} placeholder="الإجابة" placeholderTextColor={colors.muted} style={styles.input} />
        <Action label="إضافة بطاقة للمجموعة" disabled={!prompt.trim() || !answer.trim() || createCard.isPending} onPress={() => createCard.mutate({ deckId: deck.id, prompt: prompt.trim(), answer: answer.trim() })} />
        {deck.cards.map(card => <View key={card.id} style={styles.flashcard}>
          <Text style={styles.cardTitle}>{card.prompt}</Text>
          {revealed === card.id ? <><Text style={styles.answer}>{card.answer}</Text><View style={styles.actions}>{(["again", "good", "mastered"] as const).map(result => <Action key={result} label={result === "again" ? "أعيدها" : result === "good" ? "عرفتها" : "أتقنتها"} disabled={review.isPending} onPress={() => review.mutate({ cardId: card.id, result })} />)}</View></> : <Action label="إظهار الإجابة" onPress={() => setRevealed(card.id)} />}
        </View>)}
      </> : null}
    </View>)}
  </ScrollView></ScreenContainer>;
}
function Create({ value, onChange, placeholder, action, disabled, onPress }: { value: string; onChange: (value: string) => void; placeholder: string; action: string; disabled: boolean; onPress: () => void }) {
  return <View style={styles.form}><TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} style={styles.input} /><Action label={action} disabled={disabled} onPress={onPress} /></View>;
}
function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, disabled && styles.disabled]}><Text style={styles.actionText}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right" }, section: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right", marginTop: 20 },
  form: { gap: 8 }, input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right" }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, fontWeight: "900", textAlign: "right", fontSize: 16 }, active: { color: colors.primary }, muted: { color: colors.muted, textAlign: "right", fontSize: 12 }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, action: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 21 }, actionText: { color: colors.primary, fontWeight: "800" }, disabled: { opacity: 0.45 }, flashcard: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, gap: 8 }, answer: { color: colors.foreground, textAlign: "right", lineHeight: 23 }, empty: { color: colors.muted, textAlign: "center", padding: 18 }, error: { color: colors.error, textAlign: "right" },
}); }
