import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function HabitsGoalsScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const habits = trpc.habits.list.useQuery();
  const goals = trpc.goals.list.useQuery();
  const [habitName, setHabitName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [goalTitle, setGoalTitle] = useState("");
  const [editing, setEditing] = useState<{ kind: "habit" | "goal"; id: number; title: string } | null>(null);
  const [error, setError] = useState("");
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ التغيير.");
  const refreshHabits = () => utils.habits.list.invalidate();
  const refreshGoals = () => utils.goals.list.invalidate();
  const createHabit = trpc.habits.create.useMutation({ onSuccess: async () => { setHabitName(""); setError(""); await refreshHabits(); }, onError: failed });
  const updateHabit = trpc.habits.update.useMutation({ onSuccess: async () => { setEditing(null); setError(""); await refreshHabits(); }, onError: failed });
  const deleteHabit = trpc.habits.delete.useMutation({ onSuccess: refreshHabits, onError: failed });
  const completeHabit = trpc.habits.complete.useMutation({ onSuccess: refreshHabits, onError: failed });
  const createGoal = trpc.goals.create.useMutation({ onSuccess: async () => { setGoalTitle(""); setError(""); await refreshGoals(); }, onError: failed });
  const updateGoal = trpc.goals.update.useMutation({ onSuccess: async () => { setEditing(null); setError(""); await refreshGoals(); }, onError: failed });
  const deleteGoal = trpc.goals.delete.useMutation({ onSuccess: refreshGoals, onError: failed });
  const updateProgress = trpc.goals.updateProgress.useMutation({ onSuccess: refreshGoals, onError: failed });
  const completed = new Set(habits.data?.completedIds ?? []);

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>العادات والأهداف</Text>
    <Text style={styles.subtitle}>سجّل عاداتك وتابع تقدّم أهدافك من مكان واحد.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Text style={styles.section}>عادة جديدة</Text>
    <TextInput value={habitName} onChangeText={setHabitName} maxLength={160} placeholder="اسم العادة" placeholderTextColor={colors.muted} style={styles.input} />
    <View style={styles.actions}><Action label="يومية" selected={frequency === "daily"} onPress={() => setFrequency("daily")} /><Action label="أسبوعية" selected={frequency === "weekly"} onPress={() => setFrequency("weekly")} /></View>
    <Action label="إضافة عادة" disabled={!habitName.trim() || createHabit.isPending} onPress={() => createHabit.mutate({ name: habitName.trim(), frequency, target: 1 })} />
    <Text style={styles.section}>العادات</Text>
    {habits.isLoading ? <ActivityIndicator color={colors.primary} /> : habits.isError ? <Action label="إعادة تحميل العادات" onPress={() => habits.refetch()} /> : !habits.data?.items.length ? <Text style={styles.empty}>لا توجد عادات بعد.</Text> : habits.data.items.map(item => <View key={item.id} style={styles.card}>
      {editing?.kind === "habit" && editing.id === item.id ? <Edit value={editing.title} onChange={title => setEditing({ ...editing, title })} onCancel={() => setEditing(null)} onSave={() => updateHabit.mutate({ habitId: item.id, name: editing.title.trim(), frequency: item.frequency, target: item.target })} /> : <>
        <Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.muted}>{item.frequency === "daily" ? "يومية" : "أسبوعية"} · الهدف {item.target}</Text>
        <View style={styles.actions}><Action label={completed.has(item.id) ? "تم اليوم" : "إتمام"} disabled={completed.has(item.id) || completeHabit.isPending} onPress={() => completeHabit.mutate({ habitId: item.id })} /><Action label="تعديل" onPress={() => setEditing({ kind: "habit", id: item.id, title: item.name })} /><Action label="حذف" onPress={() => confirmDelete(item.name, () => deleteHabit.mutate({ habitId: item.id }))} /></View>
      </>}
    </View>)}
    <Text style={styles.section}>هدف جديد</Text>
    <TextInput value={goalTitle} onChangeText={setGoalTitle} maxLength={200} placeholder="عنوان الهدف" placeholderTextColor={colors.muted} style={styles.input} />
    <Action label="إضافة هدف" disabled={!goalTitle.trim() || createGoal.isPending} onPress={() => createGoal.mutate({ title: goalTitle.trim() })} />
    <Text style={styles.section}>الأهداف</Text>
    {goals.isLoading ? <ActivityIndicator color={colors.primary} /> : goals.isError ? <Action label="إعادة تحميل الأهداف" onPress={() => goals.refetch()} /> : !goals.data?.length ? <Text style={styles.empty}>لا توجد أهداف بعد.</Text> : goals.data.map(item => <View key={item.id} style={styles.card}>
      {editing?.kind === "goal" && editing.id === item.id ? <Edit value={editing.title} onChange={title => setEditing({ ...editing, title })} onCancel={() => setEditing(null)} onSave={() => updateGoal.mutate({ goalId: item.id, title: editing.title.trim(), description: item.description ?? undefined, deadline: item.deadline ?? undefined })} /> : <>
        <Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>التقدم {item.progress}%</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${item.progress}%` as `${number}%` }]} /></View>
        <View style={styles.actions}><Action label="+10%" disabled={item.progress >= 100 || updateProgress.isPending} onPress={() => updateProgress.mutate({ goalId: item.id, progress: Math.min(100, item.progress + 10) })} /><Action label="تعديل" onPress={() => setEditing({ kind: "goal", id: item.id, title: item.title })} /><Action label="حذف" onPress={() => confirmDelete(item.title, () => deleteGoal.mutate({ goalId: item.id }))} /></View>
      </>}
    </View>)}
  </ScrollView></ScreenContainer>;
}

function confirmDelete(title: string, onDelete: () => void) {
  Alert.alert("تأكيد الحذف", `سيتم حذف «${title}» نهائيًا.`, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: onDelete }]);
}
function Edit({ value, onChange, onSave, onCancel }: { value: string; onChange: (value: string) => void; onSave: () => void; onCancel: () => void }) {
  return <><TextInput value={value} onChangeText={onChange} maxLength={200} style={styles.input} /><View style={styles.actions}><Action label="حفظ" disabled={!value.trim()} onPress={onSave} /><Action label="إلغاء" onPress={onCancel} /></View></>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800", fontSize: 16 }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right", marginBottom: 6 }, section: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 19, marginTop: 15 },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right", backgroundColor: colors.surface }, card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800", fontSize: 16 }, muted: { color: colors.muted, textAlign: "right", fontSize: 12 }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, action: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 21 }, selected: { backgroundColor: colors.primary }, actionText: { color: colors.primary, fontWeight: "800" }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 }, track: { height: 8, backgroundColor: colors.primarySoft, borderRadius: 4, overflow: "hidden" }, fill: { height: 8, backgroundColor: colors.primary }, empty: { color: colors.muted, textAlign: "center", padding: 18 }, error: { color: "#b91c1c", textAlign: "right", padding: 10 },
}); }
