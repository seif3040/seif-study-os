import { useAppTheme } from "@/lib/app-theme";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function TaskDetailScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const { id } = useLocalSearchParams<{ id: string }>();
  const utils = trpc.useUtils();
  const tasks = trpc.tasks.list.useQuery();
  const task = tasks.data?.find(item => item.id === Number(id));
  const complete = trpc.tasks.complete.useMutation({ onSuccess: () => utils.tasks.list.invalidate() });
  const reopen = trpc.tasks.reopen.useMutation({ onSuccess: () => utils.tasks.list.invalidate() });
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>Back</Text></Pressable>
    {tasks.isLoading ? <ActivityIndicator color={colors.primary} /> : tasks.isError ? <Pressable onPress={() => tasks.refetch()}><Text style={styles.body}>Could not load this task. Tap to retry.</Text></Pressable> : !task ? <Text style={styles.body}>This task was not found.</Text> : <View style={styles.card}>
      <Text style={styles.title}>{task.title}</Text>
      {task.description ? <Text style={styles.body}>{task.description}</Text> : null}
      <Text style={styles.meta}>{task.category ?? "Task"} · {task.priority} · {task.deadline ? new Date(task.deadline).toLocaleDateString("ar-EG") : "No deadline"}</Text>
      <Pressable disabled={complete.isPending || reopen.isPending} onPress={() => task.status === "completed" ? reopen.mutate({ taskId: task.id }) : complete.mutate({ taskId: task.id })} style={styles.action}><Text style={styles.actionText}>{task.status === "completed" ? "Reopen task" : "Mark complete"}</Text></Pressable>
      <Pressable onPress={() => router.push("/(tabs)/tasks")} style={styles.action}><Text style={styles.actionText}>Manage all tasks</Text></Pressable>
    </View>}
  </ScrollView></ScreenContainer>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20, gap: 14 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, card: { backgroundColor: colors.surface, padding: 18, borderRadius: 16, borderColor: colors.border, borderWidth: 1, gap: 14 }, title: { color: colors.foreground, textAlign: "right", fontSize: 24, fontWeight: "900" }, body: { color: colors.foreground, textAlign: "right", lineHeight: 22 }, meta: { color: colors.muted, textAlign: "right" }, action: { backgroundColor: colors.primarySoft, padding: 12, borderRadius: 10, alignItems: "center" }, actionText: { color: colors.primary, fontWeight: "800" } }); }
