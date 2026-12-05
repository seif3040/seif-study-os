import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { localUuid } from "@/lib/local-id";
import { bookBacklogLessons, buildYearReviews, yearReviewDate, type BookBacklogMode } from "@shared/studyResources";

type Section = "books" | "homework" | "mistakes" | "year";
type ReviewRow = { subject: { id: number; title: string }; chapter: { title: string } | null; lesson: { id: number; title: string } | null; progress: { status: string; completedAt: Date | null } | null };
const sections: { id: Section; label: string }[] = [{ id: "books", label: "الكتب" }, { id: "homework", label: "الواجبات" }, { id: "mistakes", label: "كشكول الأخطاء" }, { id: "year", label: "مراجعة آخر السنة" }];

export default function StudyLibraryScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const params = useLocalSearchParams<{ section?: Section }>();
  const [section, setSection] = useState<Section>(sections.some(item => item.id === params.section) ? params.section! : "books");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [lessonId, setLessonId] = useState<number | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [editingBook, setEditingBook] = useState<string | null>(null);
  const [bookThrough, setBookThrough] = useState<number | null>(null);
  const [bookMode, setBookMode] = useState<BookBacklogMode>("automatic");
  const [manualBacklog, setManualBacklog] = useState<number[]>([]);
  const [branchThrough, setBranchThrough] = useState<Record<string, number>>({});
  const [homeworkPrompt, setHomeworkPrompt] = useState("");
  const [editingHomework, setEditingHomework] = useState<string | null>(null);
  const [bookId, setBookId] = useState<string | null>(null);
  const [pages, setPages] = useState("");
  const [platform, setPlatform] = useState("");
  const [onlineUrl, setOnlineUrl] = useState("");
  const [revealed, setRevealed] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [editingMistake, setEditingMistake] = useState<string | null>(null);
  const [error, setError] = useState("");
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const utils = trpc.useUtils();
  const save = trpc.planner.saveStudyResource.useMutation({
    onSuccess: async () => { setError(""); setBookTitle(""); setEditingBook(null); setBookThrough(null); setBookMode("automatic"); setManualBacklog([]); setBranchThrough({}); setHomeworkPrompt(""); setEditingHomework(null); setBookId(null); setPages(""); setPlatform(""); setOnlineUrl(""); setQuestion(""); setAnswer(""); setEditingMistake(null); await utils.planner.list.invalidate(); },
    onError: cause => setError(cause.message),
  });
  const finishYear = trpc.planner.finishYearReview.useMutation({
    onSuccess: () => utils.planner.list.invalidate(),
    onError: cause => setError(cause.message),
  });
  const resources = planner.data?.resources;
  const rows = plan.data?.rows ?? [];
  const subjects = [...new Map(rows.map(row => [row.subject.id, row.subject.title])).entries()];
  const lessons = rows.filter(row => row.lesson && (!subjectId || row.subject.id === subjectId));
  const books = resources?.books ?? [];
  const selectedBook = books.find(book => book.id === bookId) ?? books.find(book => book.subjectId === subjectId);

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>مكتبة المذاكرة</Text>
    <View style={styles.choices}>{sections.map(item => <Action key={item.id} label={item.label} selected={section === item.id} onPress={() => setSection(item.id)} />)}</View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {planner.isLoading || plan.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError || plan.isError ? <Action label="إعادة تحميل المكتبة" onPress={() => { planner.refetch(); plan.refetch(); }} /> : <>
      {section === "books" ? <>
        <Text style={styles.section}>{editingBook ? "تعديل الكتاب" : "كتاب جديد"}</Text>
        <View style={styles.choices}>{subjects.map(([id, title]) => <Action key={id} label={title} selected={subjectId === id} onPress={() => setSubjectId(id)} />)}</View>
        <TextInput value={bookTitle} onChangeText={setBookTitle} maxLength={180} placeholder="اسم الكتاب" placeholderTextColor={colors.muted} style={styles.input} />
        {subjectId ? <><Text style={styles.muted}>طريقة حساب المتراكم في الكتاب</Text><View style={styles.choices}>{([{ id: "automatic", label: "تلقائي للمادة كلها" }, { id: "branches", label: "تلقائي حسب الوحدات" }, { id: "manual", label: "تحديد يدوي" }] as const).map(mode => <Action key={mode.id} label={mode.label} selected={bookMode === mode.id} onPress={() => setBookMode(mode.id)} />)}</View></> : null}
        {editingBook && subjectId && bookMode === "automatic" ? <><Text style={styles.muted}>آخر درس وصلت له في الكتاب</Text><View style={styles.choices}><Action label="لسه مبدأتش" selected={bookThrough === null} onPress={() => setBookThrough(null)} />{rows.filter(row => row.subject.id === subjectId && row.lesson).map(row => <Action key={row.lesson!.id} label={row.lesson!.title} selected={bookThrough === row.lesson!.id} onPress={() => setBookThrough(row.lesson!.id)} />)}</View></> : null}
        {subjectId && bookMode === "branches" ? [...new Map<number, string>(rows.filter(row => row.subject.id === subjectId && row.chapter && row.lesson).map(row => [row.chapter!.id, row.chapter!.title] as const))].map(([chapterId, chapterTitle]) => <View key={chapterId} style={styles.card}><Text style={styles.cardTitle}>{chapterTitle}</Text><View style={styles.choices}><Action label="لسه مبدأتش" selected={!branchThrough[String(chapterId)]} onPress={() => setBranchThrough(previous => { const next = { ...previous }; delete next[String(chapterId)]; return next; })} />{rows.filter(row => row.chapter?.id === chapterId && row.lesson).map(row => <Action key={row.lesson!.id} label={row.lesson!.title} selected={branchThrough[String(chapterId)] === row.lesson!.id} onPress={() => setBranchThrough(previous => ({ ...previous, [String(chapterId)]: row.lesson!.id }))} />)}</View></View>) : null}
        {subjectId && bookMode === "manual" ? <><Text style={styles.muted}>اختار الدروس المتراكمة في الكتاب</Text><View style={styles.choices}>{rows.filter(row => row.subject.id === subjectId && row.lesson).map(row => <Action key={row.lesson!.id} label={row.lesson!.title} selected={manualBacklog.includes(row.lesson!.id)} onPress={() => setManualBacklog(previous => previous.includes(row.lesson!.id) ? previous.filter(id => id !== row.lesson!.id) : [...previous, row.lesson!.id])} />)}</View></> : null}
        <Action label={editingBook ? "حفظ تعديل الكتاب" : "إضافة الكتاب"} disabled={!subjectId || !bookTitle.trim() || save.isPending} onPress={() => { if (!subjectId) return; const previous = books.find(book => book.id === editingBook); save.mutate({ type: "book", item: { id: editingBook ?? localUuid(), title: bookTitle.trim(), subjectId, through: editingBook ? bookThrough : null, backlog: manualBacklog, backlogMode: bookMode, branchThrough } }); }} />
        {editingBook ? <Action label="إلغاء تعديل الكتاب" onPress={() => { setEditingBook(null); setBookTitle(""); setBookThrough(null); setBookMode("automatic"); setManualBacklog([]); setBranchThrough({}); }} /> : null}
        <Text style={styles.section}>كتبي</Text>
        {books.filter(book => !subjectId || book.subjectId === subjectId).map(book => <View key={book.id + "-progress"} style={styles.card}>
          <Text style={styles.cardTitle}>{book.title} · تقدم الكتاب</Text>
          <Text style={styles.muted}>{book.backlogMode === "manual" ? "متراكم يدوي" : book.backlogMode === "branches" ? "تلقائي حسب الوحدات" : "تلقائي للمادة كلها"} · {bookBacklogLessons(book, rows).length} دروس متراكمة</Text>
          <Text style={styles.muted}>آخر درس وصلت له: {rows.find(row => row.lesson?.id === book.through)?.lesson?.title ?? "لسه مبدأتش"}</Text>
          <Action label="تعديل الكتاب" onPress={() => { setEditingBook(book.id); setSubjectId(book.subjectId); setBookTitle(book.title); setBookThrough(book.through); setBookMode(book.backlogMode ?? "automatic"); setManualBacklog(book.backlog ?? []); setBranchThrough(book.branchThrough ?? {}); }} />
          <Text style={styles.muted}>الدروس المحلولة: {book.solvedLessonIds?.length ?? 0} / {rows.filter(row => row.subject.id === book.subjectId && row.lesson).length}</Text>
          {rows.filter(row => row.subject.id === book.subjectId && row.lesson).map(row => <View key={row.lesson!.id} style={styles.choices}><Text style={styles.muted}>{row.chapter?.title} · {row.lesson!.title}</Text><Action label={book.solvedLessonIds?.includes(row.lesson!.id) ? "تم الحل" : "تحديد كمحلول"} disabled={save.isPending || book.solvedLessonIds?.includes(row.lesson!.id)} onPress={() => save.mutate({ type: "solveBookLesson", id: book.id, lessonId: row.lesson!.id })} /></View>)}
        </View>)}
        {!books.length ? <Text style={styles.empty}>لسه مفيش كتب.</Text> : null}
      </> : section === "homework" ? <>
        <Text style={styles.section}>واجبات الدروس</Text>
        <View style={styles.choices}>{subjects.map(([id, title]) => <Action key={id} label={title} selected={subjectId === id} onPress={() => { setSubjectId(id); setLessonId(null); }} />)}</View>
        <View style={styles.choices}>{lessons.map(row => <Action key={row.lesson!.id} label={row.lesson!.title} selected={lessonId === row.lesson!.id} onPress={() => setLessonId(row.lesson!.id)} />)}</View>
        <TextInput value={homeworkPrompt} onChangeText={setHomeworkPrompt} maxLength={900} placeholder="تفاصيل الواجب" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={pages} onChangeText={setPages} maxLength={120} placeholder="الصفحات المطلوبة" placeholderTextColor={colors.muted} style={styles.input} />
        <Action label={editingHomework ? "حفظ تعديل الواجب" : "إضافة واجب الكتاب"} disabled={!lessonId || !selectedBook || !pages.trim() || save.isPending} onPress={() => lessonId && selectedBook && save.mutate({ type: "homework", item: { id: editingHomework ?? localUuid(), kind: "book", lessonId, bookId: selectedBook.id, pages: pages.trim(), prompt: homeworkPrompt.trim() } })} />
        <Text style={styles.section}>واجبات أونلاين</Text>
        <TextInput value={platform} onChangeText={setPlatform} maxLength={180} placeholder="اسم المنصة" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={onlineUrl} onChangeText={setOnlineUrl} maxLength={2000} autoCapitalize="none" keyboardType="url" placeholder="https://..." placeholderTextColor={colors.muted} style={styles.input} />
        <Action label={editingHomework ? "حفظ تعديل الواجب" : "حفظ الواجب الإلكتروني"} disabled={!lessonId || !platform.trim() || !/^https?:\/\/[^\s]+$/i.test(onlineUrl.trim()) || save.isPending} onPress={() => lessonId && save.mutate({ type: "homework", item: { id: editingHomework ?? localUuid(), kind: "online", lessonId, platform: platform.trim(), url: onlineUrl.trim(), prompt: homeworkPrompt.trim() } })} />
        {editingHomework ? <Action label="إلغاء تعديل الواجب" onPress={() => { setEditingHomework(null); setBookId(null); setHomeworkPrompt(""); setPages(""); setPlatform(""); setOnlineUrl(""); }} /> : null}
        {!resources?.homework.length ? <Text style={styles.empty}>لسه مفيش واجبات.</Text> : resources.homework.map(item => <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{rows.find(row => row.lesson?.id === item.lessonId)?.lesson?.title ?? "واجب درس"}</Text>
          {item.kind === "online" ? <Action label={item.platform} onPress={() => Linking.openURL(item.url)} /> : <Text style={styles.muted}>{books.find(book => book.id === item.bookId)?.title ?? "الكتاب"} · صفحات {item.pages}</Text>}
          {item.prompt ? <Text style={styles.muted}>{item.prompt}</Text> : null}
          <Action label="تعديل الواجب" onPress={() => { setEditingHomework(item.id); setLessonId(item.lessonId); setSubjectId(rows.find(row => row.lesson?.id === item.lessonId)?.subject.id ?? null); setHomeworkPrompt(item.prompt); if (item.kind === "online") { setBookId(null); setPlatform(item.platform); setOnlineUrl(item.url); setPages(""); } else { setBookId(item.bookId); setPages(item.pages); setPlatform(""); setOnlineUrl(""); } }} />
        </View>)}
      </> : section === "mistakes" ? <>
        <Text style={styles.section}>سؤال جديد في كشكول الأخطاء</Text>
        <View style={styles.choices}>{subjects.map(([id, title]) => <Action key={id} label={title} selected={subjectId === id} onPress={() => setSubjectId(id)} />)}</View>
        <TextInput value={question} onChangeText={setQuestion} maxLength={1500} multiline placeholder="اكتب السؤال" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={answer} onChangeText={setAnswer} maxLength={1200} multiline placeholder="الإجابة الصحيحة" placeholderTextColor={colors.muted} style={styles.input} />
        <Action label={editingMistake ? "حفظ تعديل السؤال" : "حفظ السؤال"} disabled={!subjectId || !question.trim() || save.isPending} onPress={() => { if (!subjectId) return; const previous = resources?.mistakes.find(item => item.id === editingMistake); save.mutate({ type: "mistake", item: { id: editingMistake ?? localUuid(), subjectId, question: question.trim(), answer: answer.trim(), kind: previous?.kind ?? "essay", options: previous?.options ?? [], ...(previous?.lessonId ? { lessonId: previous.lessonId } : {}) } }); }} />
        {editingMistake ? <Action label="إلغاء التعديل" onPress={() => { setEditingMistake(null); setQuestion(""); setAnswer(""); }} /> : null}
        {!resources?.mistakes.length ? <Text style={styles.empty}>لسه مفيش أسئلة.</Text> : resources.mistakes.map(item => <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.question}</Text><Text style={styles.muted}>{subjects.find(([id]) => id === item.subjectId)?.[1] ?? "مادة"} · سلسلة {item.streak}</Text>
          <Action label={revealed === item.id ? "إخفاء الإجابة" : "إظهار الإجابة"} onPress={() => setRevealed(revealed === item.id ? null : item.id)} />
          {revealed === item.id && item.answer ? <Text style={styles.muted}>الإجابة: {item.answer}</Text> : null}
          <View style={styles.choices}><Action label="تعديل" onPress={() => { setEditingMistake(item.id); setSubjectId(item.subjectId); setQuestion(item.question); setAnswer(item.answer); }} /><Action label="صح" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: item.id, correct: true })} /><Action label="غلط" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: item.id, correct: false })} /><Action label="حذف" disabled={save.isPending} onPress={() => Alert.alert("حذف السؤال؟", item.question, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => save.mutate({ type: "deleteMistake", id: item.id }) }])} /></View>
        </View>)}
      </> : <YearReviews rows={rows} completed={planner.data?.completedYearReviews ?? []} pending={finishYear.isPending} onFinish={(subjectId, day) => finishYear.mutate({ subjectId, day })} />}
    </>}
  </ScrollView></ScreenContainer>;
}
function YearReviews({ rows, completed, pending, onFinish }: { rows: ReviewRow[]; completed: string[]; pending: boolean; onFinish: (subjectId: number, day: string) => void }) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const groups = [...new Map(rows.map(row => [row.subject.id, rows.filter(item => item.subject.id === row.subject.id && item.lesson)])).values()];
  const previews = groups.flatMap(group => {
    if (!group.length || group.some(row => row.progress?.status !== "completed" || !row.progress.completedAt)) return [];
    const date = Math.max(...group.map(row => +new Date(row.progress!.completedAt!)));
    return buildYearReviews(yearReviewDate(date), group.length, today).map(item => ({ ...item, subjectId: group[0].subject.id, subject: group[0].subject.title, rows: group }));
  }).sort((a, b) => a.day.localeCompare(b.day));
  return <><Text style={styles.section}>جلسات المراجعة القادمة</Text><Text style={styles.muted}>بتبدأ بعد آخر درس مكتمل بأسبوع.</Text>
    {!previews.length ? <Text style={styles.empty}>أول ما تخلّص مادة، مواعيد مراجعتها هتظهر هنا.</Text> : previews.map(item => <View key={item.subjectId + ":" + item.day} style={styles.card}>
      <Text style={styles.cardTitle}>{item.subject} · {item.title}</Text>
      <Text style={styles.muted}>{item.day} · {item.to - item.from + 1} درس</Text>
      {item.rows.slice(item.from - 1, item.to).map(row => <Text key={row.lesson!.id} style={styles.muted}>{row.chapter?.title} · {row.lesson!.title}</Text>)}
      {completed.includes(item.subjectId + ":" + item.day) ? <Text style={styles.muted}>تمت المراجعة</Text> : item.day <= today ? <Action label="خلصت المراجعة" disabled={pending} onPress={() => onFinish(item.subjectId, item.day)} /> : null}
    </View>)}
  </>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 14 }, section: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right", marginTop: 15 },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, action: { backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 12, paddingVertical: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right", minHeight: 48 }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, fontWeight: "800", textAlign: "right" }, muted: { color: colors.muted, textAlign: "right", lineHeight: 22 }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right" },
}); }
