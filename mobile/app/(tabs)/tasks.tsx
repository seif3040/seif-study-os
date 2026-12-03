import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

type Priority = "urgent" | "medium" | "low";
const labels: Record<Priority, string> = { urgent: "عاجل", medium: "متوسط", low: "عادي" };

export default function TasksScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const tasks = trpc.tasks.list.useQuery();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPriority, setEditPriority] = useState<Priority>("medium");
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refresh = () => utils.tasks.list.invalidate();
  const create = trpc.tasks.create.useMutation({ onSuccess: async () => { setTitle(""); setError(""); await refresh(); }, onError: failed });
  const update = trpc.tasks.update.useMutation({ onSuccess: async () => { setEditingId(null); setError(""); await refresh(); }, onError: failed });
  const complete = trpc.tasks.complete.useMutation({ onSuccess: refresh, onError: failed });
  const remove = trpc.tasks.delete.useMutation({ onSuccess: async () => { setEditingId(null); setError(""); await refresh(); }, onError: failed });

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>مهامي الدراسية</Text>
    <Text style={styles.subtitle}>أضف مهمة، تابع إنجازها، وعدّلها وقت ما تحتاج.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <View style={styles.form}>
      <TextInput value={title} onChangeText={setTitle} maxLength={200} placeholder="عنوان المهمة الجديدة" placeholderTextColor={colors.muted} style={styles.input} />
      <PriorityPicker value={priority} onChange={setPriority} />
      <Pressable disabled={!title.trim() || create.isPending} onPress={() => create.mutate({ title: title.trim(), priority })} style={[styles.add, (!title.trim() || create.isPending) && styles.disabled]}><Text style={styles.addText}>{create.isPending ? "جارٍ الإضافة…" : "إضافة المهمة"}</Text></Pressable>
    </View>
    {tasks.isLoading ? <ActivityIndicator color={colors.primary} /> : tasks.isError ? <Pressable onPress={() => tasks.refetch()}><Text style={styles.error}>تعذر تحميل المهام. اضغط لإعادة المحاولة.</Text></Pressable> : !tasks.data?.length ? <Text style={styles.empty}>لا توجد مهام بعد. أضف أول مهمة بالأعلى.</Text> : tasks.data.map(task => <View key={task.id} style={styles.task}>
      {editingId === task.id ? <View style={styles.edit}>
        <TextInput value={editTitle} onChangeText={setEditTitle} maxLength={200} style={styles.input} placeholder="عنوان المهمة" placeholderTextColor={colors.muted} />
        <PriorityPicker value={editPriority} onChange={setEditPriority} />
        <View style={styles.actions}><Action label="حفظ" disabled={!editTitle.trim() || update.isPending} onPress={() => update.mutate({ taskId: task.id, title: editTitle.trim(), description: task.description ?? undefined, scheduledFor: task.scheduledFor ?? undefined, deadline: task.deadline ?? undefined, priority: editPriority, category: task.category ?? undefined })} /><Action label="إلغاء" onPress={() => setEditingId(null)} /></View>
      </View> : <>
        <View><Text style={[styles.taskTitle, task.status === "completed" && styles.done]}>{task.title}</Text><Text style={styles.taskMeta}>{labels[task.priority]}{task.category ? ` · ${task.category}` : ""}</Text></View>
        <View style={styles.actions}>
          {task.status !== "completed" ? <Action label="إنجاز" disabled={complete.isPending} onPress={() => complete.mutate({ taskId: task.id })} /> : <Text style={styles.completed}>مكتملة</Text>}
          <Action label="تعديل" onPress={() => { setEditingId(task.id); setEditTitle(task.title); setEditPriority(task.priority); setError(""); }} />
          <Action label="حذف" destructive onPress={() => Alert.alert("حذف المهمة؟", `سيتم حذف «${task.title}» نهائيًا.`, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => remove.mutate({ taskId: task.id }) }])} />
        </View>
      </>}
    </View>)}
  </ScrollView></ScreenContainer>;
}

function PriorityPicker({ value, onChange }: { value: Priority; onChange: (value: Priority) => void }) {
  return <View style={styles.priorityRow}>{(["urgent", "medium", "low"] as const).map(item => <Pressable key={item} onPress={() => onChange(item)} style={[styles.priority, value === item && styles.priorityActive]}><Text style={value === item ? styles.priorityTextActive : styles.priorityText}>{labels[item]}</Text></Pressable>)}</View>;
}
function Action({ label, onPress, disabled, destructive }: { label: string; onPress: () => void; disabled?: boolean; destructive?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.action, disabled && styles.disabled]}><Text style={destructive ? styles.deleteText : styles.actionText}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 }, title: { fontSize: 28, fontWeight: "900", textAlign: "right", color: colors.foreground }, subtitle: { textAlign: "right", color: colors.muted, marginBottom: 8 },
  form: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14, gap: 10 }, input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, textAlign: "right", color: colors.foreground, fontSize: 16 },
  priorityRow: { flexDirection: "row-reverse", gap: 7 }, priority: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 9, alignItems: "center" }, priorityActive: { backgroundColor: colors.primary, borderColor: colors.primary }, priorityText: { color: colors.muted, fontWeight: "700" }, priorityTextActive: { color: "#fff", fontWeight: "800" },
  add: { backgroundColor: colors.primary, alignItems: "center", borderRadius: 12, padding: 13 }, addText: { color: "#fff", fontWeight: "800" }, disabled: { opacity: 0.45 },
  task: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 15, gap: 10 }, taskTitle: { color: colors.foreground, fontSize: 16, fontWeight: "800", textAlign: "right" }, taskMeta: { color: colors.muted, textAlign: "right", marginTop: 5 }, done: { textDecorationLine: "line-through", color: colors.muted },
  edit: { gap: 10 }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, alignItems: "center" }, action: { backgroundColor: colors.primarySoft, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, deleteText: { color: "#b91c1c", fontWeight: "800" }, completed: { color: colors.primary, fontWeight: "800" },
  error: { color: "#b91c1c", textAlign: "right", padding: 10 }, empty: { textAlign: "center", color: colors.muted, padding: 30 },
}); }
