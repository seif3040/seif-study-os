import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function PlanScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const plan = trpc.studyPlan.list.useQuery();
  const params = useLocalSearchParams<{ subject?: string }>();
  const [subjectId, setSubjectId] = useState<number | null>(params.subject ? Number(params.subject) : null);
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [subjectTitle, setSubjectTitle] = useState("");
  const [chapterTitle, setChapterTitle] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [editing, setEditing] = useState<{ kind: "subject" | "chapter" | "lesson"; id: number; title: string; estimatedMinutes?: number; description?: string; notes?: string } | null>(null);
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refresh = () => utils.studyPlan.list.invalidate();
  const createSubject = trpc.studyPlan.createSubject.useMutation({ onSuccess: async () => { setSubjectTitle(""); setError(""); await refresh(); }, onError: failed });
  const createChapter = trpc.studyPlan.createChapter.useMutation({ onSuccess: async () => { setChapterTitle(""); setError(""); await refresh(); }, onError: failed });
  const createLesson = trpc.studyPlan.createLesson.useMutation({ onSuccess: async () => { setLessonTitle(""); setError(""); await refresh(); }, onError: failed });
  const saved = async () => { setEditing(null); setError(""); await refresh(); };
  const updateSubject = trpc.studyPlan.updateSubject.useMutation({ onSuccess: saved, onError: failed });
  const updateChapter = trpc.studyPlan.updateChapter.useMutation({ onSuccess: saved, onError: failed });
  const updateLesson = trpc.studyPlan.updateLesson.useMutation({ onSuccess: saved, onError: failed });
  const reopen = trpc.studyPlan.reopen.useMutation({ onSuccess: refresh, onError: failed });
  const planner = trpc.planner.list.useQuery();
  const markBacklog = trpc.planner.markBacklog.useMutation({ onSuccess: () => utils.planner.list.invalidate(), onError: failed });
  const progress = trpc.studyPlan.updateProgress.useMutation({ onSuccess: refresh, onError: failed });
  const complete = trpc.studyPlan.complete.useMutation({ onSuccess: refresh, onError: failed });
  const review = trpc.studyPlan.review.useMutation({ onSuccess: refresh, onError: failed });
  const deleteLesson = trpc.studyPlan.deleteLesson.useMutation({ onSuccess: refresh, onError: failed });
  const rows = plan.data?.rows ?? [];
  const subjects = rows.filter((row, index) => row.subject && rows.findIndex(other => other.subject?.id === row.subject?.id) === index).map(row => row.subject!);
  const chapters = rows.filter((row, index) => row.chapter?.subjectId === subjectId && rows.findIndex(other => other.chapter?.id === row.chapter?.id) === index).map(row => row.chapter!);
  const lessons = rows.filter(row => row.chapter?.id === chapterId && row.lesson);
  const chosenSubject = subjects.find(item => item.id === subjectId);
  const chosenChapter = chapters.find(item => item.id === chapterId);
  const saveEdit = () => {
    if (!editing?.title.trim()) return;
    if (editing.kind === "subject") updateSubject.mutate({ subjectId: editing.id, title: editing.title.trim() });
    else if (editing.kind === "chapter") updateChapter.mutate({ chapterId: editing.id, title: editing.title.trim() });
    else updateLesson.mutate({ lessonId: editing.id, title: editing.title.trim(), estimatedMinutes: editing.estimatedMinutes ?? 45, description: editing.description, notes: editing.notes });
  };

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>الخطة الدراسية</Text>
    <Text style={styles.subtitle}>اختر المادة والفصل قبل إضافة الدرس. تقدّمك محفوظ على حسابك.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {editing ? <View style={styles.form}><TextInput value={editing.title} onChangeText={title => setEditing({ ...editing, title })} maxLength={200} style={styles.input} /><View style={styles.actions}><Action label="حفظ التعديل" disabled={!editing.title.trim() || updateSubject.isPending || updateChapter.isPending || updateLesson.isPending} onPress={saveEdit} /><Action label="إلغاء" onPress={() => setEditing(null)} /></View></View> : null}
    <Create label="اسم المادة" value={subjectTitle} onChange={setSubjectTitle} action="إضافة مادة" disabled={!subjectTitle.trim() || createSubject.isPending} onPress={() => createSubject.mutate({ title: subjectTitle.trim() })} />
    {plan.isLoading ? <ActivityIndicator color={colors.primary} /> : plan.isError ? <Pressable onPress={() => plan.refetch()}><Text style={styles.error}>تعذر تحميل الخطة. اضغط لإعادة المحاولة.</Text></Pressable> : <>
      <Text style={styles.section}>المواد</Text>
      {!subjects.length ? <Text style={styles.empty}>أضف مادة لتبدأ خطتك.</Text> : subjects.map(item => <View key={item.id} style={styles.card}><Choice title={item.title} active={subjectId === item.id} onPress={() => { setSubjectId(item.id); setChapterId(null); }} /><Action label="تعديل المادة" onPress={() => setEditing({ kind: "subject", id: item.id, title: item.title })} /></View>)}
      {chosenSubject ? <>
        <Text style={styles.section}>فصول {chosenSubject.title}</Text>
        <Create label="اسم الفصل" value={chapterTitle} onChange={setChapterTitle} action="إضافة فصل" disabled={!chapterTitle.trim() || createChapter.isPending} onPress={() => createChapter.mutate({ subjectId: chosenSubject.id, title: chapterTitle.trim() })} />
        {!chapters.length ? <Text style={styles.empty}>لا توجد فصول لهذه المادة بعد.</Text> : chapters.map(item => <View key={item.id} style={styles.card}><Choice title={item.title} active={chapterId === item.id} onPress={() => setChapterId(item.id)} /><Action label="تعديل الفصل" onPress={() => setEditing({ kind: "chapter", id: item.id, title: item.title })} /></View>)}
      </> : null}
      {chosenChapter ? <>
        <Text style={styles.section}>دروس {chosenChapter.title}</Text>
        <Create label="اسم الدرس" value={lessonTitle} onChange={setLessonTitle} action="إضافة درس" disabled={!lessonTitle.trim() || createLesson.isPending} onPress={() => createLesson.mutate({ chapterId: chosenChapter.id, title: lessonTitle.trim(), estimatedMinutes: 45 })} />
        {!lessons.length ? <Text style={styles.empty}>لا توجد دروس في هذا الفصل بعد.</Text> : lessons.map(row => <View key={row.lesson!.id} style={styles.card}>
          <Text style={styles.cardTitle}>{row.lesson!.title}</Text>
          <Text style={styles.muted}>{row.lesson!.estimatedMinutes} دقيقة · التقدم {row.progress?.progress ?? 0}%</Text>
          <View style={styles.actions}>
            <Action label="افتح الدرس" onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: String(row.lesson!.id) } } as never)} />
            {row.progress?.status === "completed" ? <><Action label="راجعت الدرس" disabled={review.isPending} onPress={() => review.mutate({ lessonId: row.lesson!.id })} /><Action label="إعادة فتح الدرس" disabled={reopen.isPending} onPress={() => reopen.mutate({ lessonId: row.lesson!.id })} /></> : <>
              <Action label="+10%" disabled={progress.isPending} onPress={() => progress.mutate({ lessonId: row.lesson!.id, progress: Math.min(99, (row.progress?.progress ?? 0) + 10) })} />
              <Action label="اكتمل" disabled={complete.isPending} onPress={() => complete.mutate({ lessonId: row.lesson!.id })} />
            </>}
            <Action label="تعديل" onPress={() => setEditing({ kind: "lesson", id: row.lesson!.id, title: row.lesson!.title, estimatedMinutes: row.lesson!.estimatedMinutes, description: row.lesson!.description ?? undefined, notes: row.lesson!.notes ?? undefined })} />
            <Action label={planner.data?.backlog?.includes(row.lesson!.id) ? "إزالة من المتراكم" : "علّم كمتراكم"} disabled={markBacklog.isPending} onPress={() => markBacklog.mutate({ lessonIds: [row.lesson!.id], marked: !planner.data?.backlog?.includes(row.lesson!.id) })} />
            <Action label="حذف" onPress={() => Alert.alert("حذف الدرس؟", `سيتم حذف «${row.lesson!.title}» نهائيًا.`, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => deleteLesson.mutate({ lessonId: row.lesson!.id }) }])} />
          </View>
        </View>)}
      </> : null}
    </>}
  </ScrollView></ScreenContainer>;
}

function Create({ label, value, onChange, action, disabled, onPress }: { label: string; value: string; onChange: (value: string) => void; action: string; disabled: boolean; onPress: () => void }) {
  return <View style={styles.form}><TextInput value={value} onChangeText={onChange} maxLength={200} placeholder={label} placeholderTextColor={colors.muted} style={styles.input} /><Action label={action} disabled={disabled} onPress={onPress} /></View>;
}
function Choice({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.choice, active && styles.selected]}><Text style={[styles.choiceText, active && styles.selectedText]}>{title}</Text></Pressable>;
}
function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 9 }, back: { color: colors.primary, fontWeight: "800", textAlign: "right", fontSize: 16 }, title: { color: colors.foreground, fontSize: 30, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 22, marginBottom: 10 },
  section: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 19, marginTop: 16 }, form: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 }, input: { borderColor: colors.border, borderWidth: 1, borderRadius: 11, padding: 12, color: colors.foreground, textAlign: "right" },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, backgroundColor: colors.surface }, selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft }, choiceText: { color: colors.foreground, textAlign: "right", fontWeight: "700" }, selectedText: { color: colors.primary },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 17, padding: 14, gap: 7 }, cardTitle: { color: colors.foreground, fontWeight: "900", textAlign: "right", fontSize: 16 }, muted: { color: colors.muted, textAlign: "right", fontSize: 12 }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  button: { backgroundColor: colors.primarySoft, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, alignItems: "center" }, buttonText: { color: colors.primary, fontWeight: "800" }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: "#b91c1c", textAlign: "right", padding: 10 },
}); }
