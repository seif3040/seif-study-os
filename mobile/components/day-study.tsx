import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { slotOccurs, studySlots } from "@shared/studyPlanner";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { localUuid } from "@/lib/local-id";
import { trpc } from "@/lib/trpc";

type StudyEditor = { id: string; day: string; title: string; start: string; end: string; kind: "study" | "homework" | "review" | "backlog"; lessonId?: number };
const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function DayStudy({ day }: { day: string }) {
  useAppTheme();
  const styles = buildStyles();
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const sources = trpc.lessonSources.list.useQuery();
  const utils = trpc.useUtils();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [editor, setEditor] = useState<StudyEditor | null>(null);
  const [error, setError] = useState("");
  const refresh = () => utils.planner.list.invalidate();
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذّر حفظ خطة المذاكرة.");
  const save = trpc.planner.saveStudy.useMutation({ onSuccess: async () => { setEditor(null); setError(""); await refresh(); }, onError: failed });
  const finish = trpc.planner.finishStudy.useMutation({ onSuccess: refresh, onError: failed });
  const reopen = trpc.planner.reopenStudy.useMutation({ onSuccess: refresh, onError: failed });
  const remove = trpc.planner.removeStudy.useMutation({ onSuccess: refresh, onError: failed });
  const fill = trpc.planner.fillStudyDay.useMutation({ onSuccess: async () => { setSubjectId(null); setError(""); await refresh(); }, onError: failed });
  const state = planner.data;
  const sessions = state ? studySlots(state, day).sort((a, b) => a.start.localeCompare(b.start)) : [];
  const classes = (state?.slots ?? []).filter(slot => slot.subjectId && slotOccurs(slot, day)).sort((a, b) => a.start.localeCompare(b.start));
  const subjects = [...new Map<number, string>((plan.data?.rows ?? []).map(row => [row.subject.id, row.subject.title] as const))];
  const busy = save.isPending || finish.isPending || reopen.isPending || remove.isPending || fill.isPending;
  return <View style={styles.card}>
    <Text style={styles.heading}>حصص ومذاكرة النهارده</Text>
    {planner.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError ? <Pressable onPress={() => void planner.refetch()}><Text style={styles.link}>تعذّر تحميل اليوم · جرّب تاني</Text></Pressable> : null}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Text style={styles.subheading}>عندي حصة</Text>
    {!classes.length ? <Text style={styles.note}>مفيش حصص النهارده.</Text> : classes.map(slot => { const source = sources.data?.find(item => item.id === slot.sourceId); const attended = state?.attendance.filter(item => item.slotId === slot.id && item.day === day) ?? []; return <View key={slot.id} style={styles.row}><Text style={styles.label}>{slot.title} · {slot.start}–{slot.end}</Text>{source ? <Text style={styles.note}>{source.teacherName} · {source.platform}</Text> : null}{source?.url && /^https?:\/\/[^\s]+$/i.test(source.url) ? <Pressable onPress={() => void Linking.openURL(source.url!)}><Text style={styles.link}>افتح الحصة أو التسجيل</Text></Pressable> : null}{attended.length ? <Text style={styles.note}>حضرت · {attended.map(item => item.lessonTitle).join("، ")}</Text> : null}</View>; })}
    <Pressable onPress={() => router.push("/lesson-sources")}><Text style={styles.link}>جدول الأسبوع وتسجيل الحضور</Text></Pressable>
    <Text style={styles.subheading}>هذاكر النهارده</Text>
    <Text style={styles.note}>مادة لباقي الوقت الفاضي</Text><View style={styles.choices}>{subjects.map(([id, title]) => <Action key={id} label={title} selected={subjectId === id} disabled={busy} onPress={() => setSubjectId(id)} />)}</View>
    <Action label="احجز الوقت الفاضي" disabled={!subjectId || busy} onPress={() => { if (subjectId) fill.mutate({ day, subjectId }); }} />
    {!sessions.length ? <Text style={styles.note}>لسه مفيش مذاكرة متخططة لليوم ده.</Text> : sessions.map(item => <View key={item.id} style={styles.row}><Text style={styles.label}>{item.title}</Text><Text style={styles.note}>{item.start}–{item.end}{item.done ? " · خلصت" : ""}</Text><View style={styles.choices}>{item.done ? <Action label="إلغاء الإكمال" disabled={busy} onPress={() => reopen.mutate({ id: item.id })} /> : <><Action label="خلصت المذاكرة" disabled={busy} onPress={() => finish.mutate({ id: item.id })} /><Action label="نقل أو تعديل" disabled={busy} onPress={() => setEditor({ id: item.id, day, title: item.title, start: item.start, end: item.end, kind: item.kind, ...(item.lessonId ? { lessonId: item.lessonId } : {}) })} /><Action label="شيل من الخطة" disabled={busy} onPress={() => Alert.alert("إزالة من الخطة", item.title, [{ text: "إلغاء", style: "cancel" }, { text: "إزالة", style: "destructive", onPress: () => remove.mutate({ id: item.id }) }])} /></>}</View></View>)}
    <Action label="ضيف للمذاكرة" disabled={busy} onPress={() => setEditor({ id: localUuid(), day, title: "", start: "17:00", end: "17:30", kind: "study" })} />
    {editor ? <View style={styles.row}><Text style={styles.subheading}>ميعاد مذاكرة</Text><TextInput accessibilityLabel="هتذاكر إيه؟" placeholder="هتذاكر إيه؟" placeholderTextColor={colors.muted} value={editor.title} onChangeText={title => setEditor({ ...editor, title })} maxLength={200} style={styles.input} /><TextInput accessibilityLabel="من الساعة" placeholder="من الساعة HH:mm" placeholderTextColor={colors.muted} value={editor.start} onChangeText={start => setEditor({ ...editor, start })} maxLength={5} keyboardType="numbers-and-punctuation" style={styles.input} /><TextInput accessibilityLabel="إلى الساعة" placeholder="إلى الساعة HH:mm" placeholderTextColor={colors.muted} value={editor.end} onChangeText={end => setEditor({ ...editor, end })} maxLength={5} keyboardType="numbers-and-punctuation" style={styles.input} /><View style={styles.choices}><Action label="حفظ الميعاد" disabled={busy || !editor.title.trim() || !validTime(editor.start) || !validTime(editor.end) || editor.end <= editor.start} onPress={() => save.mutate({ ...editor, title: editor.title.trim() })} /><Action label="إلغاء" disabled={busy} onPress={() => setEditor(null)} /></View></View> : null}
  </View>;
}

function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  const styles = buildStyles();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={selected ? styles.selectedText : styles.actionText}>{label}</Text></Pressable>;
}
function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 16, gap: 12 },
  heading: { color: colors.foreground, fontWeight: "900", fontSize: 19, textAlign: "right" },
  subheading: { color: colors.foreground, fontWeight: "800", fontSize: 17, textAlign: "right" },
  row: { borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 },
  label: { color: colors.foreground, fontWeight: "700", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 21 },
  link: { color: colors.primary, fontWeight: "700", textAlign: "right" },
  error: { color: colors.error, textAlign: "right" },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  action: { backgroundColor: colors.primarySoft, borderRadius: 14, padding: 10 },
  actionText: { color: colors.primary, fontWeight: "800" },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.buttonForeground, fontWeight: "800" },
  disabled: { opacity: 0.45 },
  input: { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 11, color: colors.foreground, textAlign: "right" },
}); }
