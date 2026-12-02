import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

const subjects = [
  { id: "arabic", label: "العربي" }, { id: "history", label: "التاريخ" }, { id: "english", label: "الإنجليزي" },
  { id: "programming_ai", label: "البرمجة والذكاء الاصطناعي" }, { id: "german", label: "الألماني" }, { id: "other", label: "مواد أخرى" },
] as const;
type Subject = (typeof subjects)[number]["id"];
const clock = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export default function VideoScreen() {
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
  useEffect(() => { if (session) { setElapsed(session.activeSeconds); setProgress(session.manualProgress); setRunning(session.phase === "watching"); } else { setElapsed(0); setRunning(false); } }, [session?.id, session?.activeSeconds, session?.phase]);
  const past = history.data ?? [];
  const currentNotes = past.find(item => item.id === session?.id)?.notes ?? [];
  const breakDuration = breakQuery.data ? Math.max(1, Math.round((breakQuery.data.targetAt - breakQuery.data.startedAt) / 60000)) : 15;
  const localError = useMemo(() => url.trim() && !/^https?:\/\/\S+$/i.test(url.trim()) ? "استخدم رابطًا يبدأ بـ http:// أو https://." : "", [url]);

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
    <View style={styles.card}><Text style={styles.section}>جلسات المواد</Text><View style={styles.choices}>{subjects.filter(item => item.id !== "german" || open.data?.some(entry => entry.subject === "german")).map(item => <Action key={it