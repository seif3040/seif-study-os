import { useAppTheme } from "@/lib/app-theme";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { VideoView, useVideoPlayer } from "expo-video";
import AsyncStorage from "@react-native-async-storage/async-storage";

const subjects = [
  { id: "arabic", label: "العربي" }, { id: "history", label: "التاريخ" }, { id: "english", label: "الإنجليزي" },
  { id: "programming_ai", label: "البرمجة والذكاء الاصطناعي" }, { id: "german", label: "الألماني" }, { id: "other", label: "مواد أخرى" },
] as const;
type Subject = (typeof subjects)[number]["id"];
const clock = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export default function VideoScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [focusPhase, setFocusPhase] = useState<"idle" | "study" | "break">("idle");
  const [focusLeft, setFocusLeft] = useState(45 * 60);
  const [focusMinutes, setFocusMinutes] = useState(45);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusStart = trpc.pomodoro.start.useMutation();
  const focusPause = trpc.pomodoro.setPaused.useMutation();
  const focusComplete = trpc.pomodoro.complete.useMutation();
  useEffect(() => { AsyncStorage.getItem("seif-study-mobile-preferences-v1").then(raw => {
    const minutes = raw ? Number(JSON.parse(raw).focusMinutes) : 45;
    if ([25, 45, 50, 60].includes(minutes)) { setFocusMinutes(minutes); setFocusLeft(minutes * 60); }
  }).catch(() => undefined); }, []);
  const params = useLocalSearchParams<{ subject?: string; lesson?: string }>();
  const initialSubject = subjects.find(item => item.id === params.subject)?.id ?? "other";
  const [subject, setSubject] = useState<Subject>(initialSubject);
  const [url, setUrl] = useState("");
  const [lessonTitle, setLessonTitle] = useState(params.lesson ?? "");
  const [error, setError] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingContent, setEditingContent] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<"started" | "middle" | "finished" | "reviewed">("started");
  const utils = trpc.useUtils();
  const open = trpc.video.open.useQuery();
  const currentQuery = trpc.video.current.useQuery({ subject });
  const history = trpc.video.history.useQuery();
  const breakQuery = trpc.planner.studyBreak.useQuery();
  const breakDuration = breakQuery.data ? Math.max(1, Math.round((breakQuery.data.targetAt - breakQuery.data.startedAt) / 60000)) : 15;
  const session = currentQuery.data;
  const refresh = async () => Promise.all([utils.video.open.invalidate(), utils.video.current.invalidate(), utils.video.history.invalidate()]);
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر تنفيذ الطلب.");
  const start = trpc.video.start.useMutation({ onSuccess: async () => { setError(""); await refresh(); }, onError: failed });
  const end = trpc.video.end.useMutation({ onSuccess: refresh, onError: failed });
  const resume = trpc.video.resume.useMutation({ onSuccess: refresh, onError: failed });
  const timer = trpc.video.setExternalTimer.useMutation({ onSuccess: () => setError(""), onError: failed });
  const updateProgress = trpc.video.setProgress.useMutation({ onSuccess: refresh, onError: failed });
  const createNote = trpc.video.createNote.useMutation({ onSuccess: async () => { setNoteTitle(""); setNoteContent(""); setError(""); await refresh(); }, onError: failed });
  const updateNote = trpc.video.updateNote.useMutation({ onSuccess: refresh, onError: failed });
  const deleteNote = trpc.video.deleteNote.useMutation({ onSuccess: refresh, onError: failed });
  const saveBreak = trpc.planner.setStudyBreak.useMutation({ onSuccess: () => { void breakQuery.refetch(); }, onError: failed });
  useEffect(() => { if (!running) return; const id = setInterval(() => setElapsed(value => value + 1), 1000); return () => clearInterval(id); }, [running]);
  useEffect(() => { if (!focusRunning) return; const id = setInterval(() => setFocusLeft(value => Math.max(0, value - 1)), 1000); return () => clearInterval(id); }, [focusRunning]);
  useEffect(() => { if (focusLeft !== 0 || !focusRunning) return; if (focusPhase === "study") { if (focusId) focusComplete.mutate({ sessionId: focusId }); setFocusPhase("break"); setFocusLeft(breakDuration * 60); } else if (focusPhase === "break") { setFocusPhase("idle"); setFocusRunning(false); } }, [focusLeft, focusRunning, focusPhase, focusId, breakDuration]);
  async function chooseLocalVideo() {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: "video/*", copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      const extension = asset.name.match(/\.(mp4|mov|m4v|webm)$/i)?.[1]?.toLowerCase() ?? "mp4";
      const destination = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}study-${Date.now()}.${extension}` : asset.uri;
      if (destination !== asset.uri) await FileSystem.copyAsync({ from: asset.uri, to: destination });
      setLocalUri(destination);
      setLessonTitle(value => value || asset.name);
    } catch (cause) { failed(cause); }
  }
  async function startFocusHere() {
    try { const result = await focusStart.mutateAsync({ plannedMinutes: focusMinutes }); setFocusId(result.id); setFocusLeft(focusMinutes * 60); setFocusPhase("study"); setFocusRunning(true); }
    catch (cause) { failed(cause); }
  }
  async function toggleFocusHere() {
    if (!focusId || focusPhase !== "study") return;
    try { await focusPause.mutateAsync({ sessionId: focusId, paused: focusRunning }); setFocusRunning(!focusRunning); }
    catch (cause) { failed(cause); }
  }
  useEffect(() => { if (session) { setElapsed(session.activeSeconds); setProgress(session.manualProgress); setRunning(session.phase === "watching"); } else { setElapsed(0); setRunning(false); } }, [session?.id, session?.activeSeconds, session?.phase]);
  const past = history.data ?? [];
  const currentNotes = past.find(item => item.id === session?.id)?.notes ?? [];

  const localError = useMemo(() => url.trim() && !/^https?:\/\/\S+$/i.test(url.trim()) ? "استخدم رابطًا يبدأ بـ http:// أو https://." : "", [url]);
  const visibleSubjects = subjects.filter(item => item.id !== "german" || Boolean(open.data?.some(entry => entry.subject === "german")));

  async function startSession() {
    if (localError) { setError(localError); return; }
    if (!url.trim()) return;
    try {
      const safeUrl = new URL(url.trim());
      if (safeUrl.protocol !== "http:" && safeUrl.protocol !== "https:") throw new Error("استخدم رابط ويب صالحًا.");
      await start.mutateAsync({ videoUrl: safeUrl.toString(), lessonTitle: lessonTitle.trim() || undefined, requestedMode: "external", subject });
      const opened = await Linking.openURL(safeUrl.toString()).then(() => true).catch(() => false);
      if (!opened) setError("بدأت الجلسة، لكن تعذر فتح الرابط على الجهاز.");
    } catch (cause) { failed(cause); }
  }
  async function toggleTimer() {
    if (!session) return;
    const next = !running;
    setRunning(next);
    await timer.mutateAsync({ sessionId: session.id, running: next, elapsedMinutes: Math.floor(elapsed / 60) });
  }
  async function finish() {
    if (!session) return;
    setRunning(false);
    await end.mutateAsync({ sessionId: session.id });
    setError("");
  }

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>فيديو المذاكرة + التركيز</Text>
    <Text style={styles.subtitle}>شغّل الدرس، احتفظ بملاحظاته، وسجّل تقدّمك من نفس الشاشة.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <View style={styles.card}><Text style={styles.section}>فيديو من الجهاز</Text><Action label="اختيار ملف فيديو" onPress={() => void chooseLocalVideo()} />{localUri ? <LocalVideo uri={localUri} /> : null}</View>
    <View style={styles.card}><Text style={styles.section}>مؤقّت المذاكرة والبريك</Text><Text style={styles.time}>{clock(focusLeft)}</Text><Text style={styles.muted}>{focusPhase === "study" ? "مذاكرة" : focusPhase === "break" ? "استراحة 15 دقيقة" : "جاهز للبدء"}</Text>{focusPhase === "idle" ? <Action label={`ابدأ ${focusMinutes} دقيقة`} disabled={focusStart.isPending || !!session} onPress={() => void startFocusHere()} /> : focusPhase === "study" ? <Action label={focusRunning ? "إيقاف مؤقت" : "استكمال"} disabled={focusPause.isPending} onPress={() => void toggleFocusHere()} /> : null}</View>
    <View style={styles.card}><Text style={styles.section}>جلسات المواد</Text><View style={styles.choices}>{visibleSubjects.map(item => (
        <Action key={item.id} label={item.label} selected={item.id === subject} onPress={() => setSubject(item.id)} />
      ))}</View></View>
    {open.isLoading || currentQuery.isLoading ? <ActivityIndicator color={colors.primary} /> : open.isError || currentQuery.isError ? <Action label="إعادة تحميل الجلسات" onPress={() => { open.refetch(); currentQuery.refetch(); }} /> : <>
      {!session ? <View style={styles.card}>
        <Text style={styles.section}>جلسة جديدة · {subjects.find(item => item.id === subject)?.label}</Text>
        <TextInput value={lessonTitle} onChangeText={setLessonTitle} maxLength={220} placeholder="عنوان الدرس (اختياري)" placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput value={url} onChangeText={setUrl} maxLength={2000} autoCapitalize="none" keyboardType="url" placeholder="رابط YouTube أو منصة الدرس" placeholderTextColor={colors.muted} style={[styles.input, styles.ltr]} />
        {localError ? <Text style={styles.error}>{localError}</Text> : null}
        <Action label={start.isPending ? "جارٍ بدء الجلسة…" : "ابدأ جلسة الفيديو"} disabled={!url.trim() || !!localError || start.isPending} onPress={startSession} />
      </View> : <>
        <View style={styles.card}>
          <Text style={styles.section}>{session.lessonTitle || session.videoUrl}</Text>
          <Text style={styles.muted}>الجلسة الخارجية · {session.manualProgress === "finished" ? "انتهى الشرح" : "جلسة مستمرة"}</Text>
          <View style={styles.timer}><Text style={styles.time}>{clock(elapsed)}</Text><Text style={styles.muted}>الوقت المسجل للجلسة</Text></View>
          <View style={styles.choices}><Action label={running ? "إيقاف المؤقت" : "استكمال المؤقت"} disabled={timer.isPending} onPress={toggleTimer} /><Action label="فتح الفيديو" onPress={() => Linking.openURL(session.videoUrl)} /></View>
          <Text style={styles.label}>حالة الدرس</Text><View style={styles.choices}>{(["started", "middle", "finished", "reviewed"] as const).map(value => <Action key={value} label={value === "started" ? "لسه بادئ" : value === "middle" ? "في النص" : value === "finished" ? "خلصت الشرح" : "راجعت الواجب"} selected={session.manualProgress === value} onPress={() => { setProgress(value); updateProgress.mutate({ sessionId: session.id, progress: value }); }} />)}</View>
          <Action label="إنهاء الجلسة" disabled={end.isPending} onPress={() => Alert.alert("إنهاء الجلسة؟", "سيتم حفظ الوقت المسجل وإغلاق الجلسة.", [{ text: "رجوع", style: "cancel" }, { text: "إنهاء", onPress: finish }])} />
        </View>
        <View style={styles.card}><Text style={styles.section}>استراحة المذاكرة</Text><Text style={styles.muted}>الاستراحة الحالية: {breakDuration} دقيقة</Text><View style={styles.choices}>{[5, 10, 15, 20].map(value => <Action key={value} label={`${value} دقيقة`} selected={breakDuration === value} onPress={() => saveBreak.mutate({ minutes: value })} />)}</View><Action label="افتح مؤقت التركيز" onPress={() => router.push("/(tabs)/focus")} /></View>
        <View style={styles.card}><Text style={styles.section}>ملاحظات الجلسة</Text><TextInput value={noteTitle} onChangeText={setNoteTitle} maxLength={220} placeholder="عنوان الملاحظة" placeholderTextColor={colors.muted} style={styles.input} /><TextInput value={noteContent} onChangeText={setNoteContent} maxLength={30000} multiline placeholder="اكتب ملاحظتك" placeholderTextColor={colors.muted} style={[styles.input, styles.multiline]} /><Action label="حفظ الملاحظة" disabled={!noteTitle.trim() || !noteContent.trim() || createNote.isPending} onPress={() => createNote.mutate({ sessionId: session.id, title: noteTitle.trim(), content: noteContent.trim() })} />
          {!currentNotes.length ? <Text style={styles.empty}>لا توجد ملاحظات محفوظة لهذه الجلسة.</Text> : currentNotes.map(note => <View key={note.id} style={styles.note}>{editingNoteId === note.id ? <><TextInput value={editingTitle} onChangeText={setEditingTitle} maxLength={220} placeholder="عنوان الملاحظة" placeholderTextColor={colors.muted} style={styles.input} /><TextInput value={editingContent} onChangeText={setEditingContent} maxLength={30000} multiline placeholder="محتوى الملاحظة" placeholderTextColor={colors.muted} style={[styles.input, styles.multiline]} /><View style={styles.choices}><Action label="حفظ" disabled={!editingTitle.trim() || !editingContent.trim() || updateNote.isPending} onPress={() => updateNote.mutate({ noteId: note.id, title: editingTitle.trim(), content: editingContent.trim() }, { onSuccess: () => setEditingNoteId(null) })} /><Action label="إلغاء" onPress={() => setEditingNoteId(null)} /></View></> : <><Text style={styles.cardTitle}>{note.title}</Text><Text style={styles.body}>{note.content}</Text><View style={styles.choices}><Action label="تعديل" onPress={() => { setEditingNoteId(note.id); setEditingTitle(note.title); setEditingContent(note.content); }} /><Action label="حذف" onPress={() => Alert.alert("حذف الملاحظة؟", note.title, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => deleteNote.mutate({ noteId: note.id }) }])} /></View></>}</View>)}
        </View>
      </>}
    </>}
    <View style={styles.card}><Text style={styles.section}>سجل الجلسات</Text>{history.isLoading ? <ActivityIndicator color={colors.primary} /> : !past.length ? <Text style={styles.empty}>ستظهر الجلسات السابقة هنا.</Text> : past.slice(0, 15).map(item => <View key={item.id} style={styles.history}><Text style={styles.cardTitle}>{item.lessonTitle || item.videoUrl}</Text><Text style={styles.muted}>{subjects.find(value => value.id === item.subject)?.label ?? "مادة أخرى"} · {Math.floor(item.activeSeconds / 60)} دقيقة · {item.manualProgress === "reviewed" ? "تمت المراجعة" : item.manualProgress === "finished" ? "انتهى الشرح" : "جلسة"}</Text></View>)}</View>
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>; }
function LocalVideo({ uri }: { uri: string }) { const player = useVideoPlayer(uri); return <VideoView player={player} nativeControls allowsFullscreen style={{ width: "100%", height: 230 }} />; }
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 11 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 21 }, section: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 18 }, label: { color: colors.foreground, textAlign: "right", fontWeight: "800" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 14, gap: 10 }, choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, action: { backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 11, paddingVertical: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 }, input: { borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right" }, ltr: { textAlign: "left" }, multiline: { minHeight: 90, textAlignVertical: "top" },
  timer: { backgroundColor: colors.primarySoft, borderRadius: 21, padding: 16, alignItems: "center" }, time: { color: colors.primary, fontSize: 35, fontWeight: "900", fontVariant: ["tabular-nums"] }, muted: { color: colors.muted, textAlign: "right", lineHeight: 21 }, error: { color: colors.error, textAlign: "right" }, empty: { color: colors.muted, textAlign: "center", padding: 12 }, note: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 7 }, cardTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, body: { color: colors.foreground, textAlign: "right", lineHeight: 22 }, history: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, gap: 4 },
}); }
