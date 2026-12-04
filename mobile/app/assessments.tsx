import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { assessmentCatalog, assessmentGroups, type AssessmentStatus } from "@shared/assessments";

const labels: Record<AssessmentStatus, string> = { pending: "لسه مفتوح", backlog: "متراكم", completed: "مكتمل" };
export default function AssessmentsScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const planner = trpc.planner.list.useQuery();
  const utils = trpc.useUtils();
  const [subject, setSubject] = useState<string>(assessmentGroups[0].subject);
  const [filter, setFilter] = useState<AssessmentStatus | "all">("all");
  const [error, setError] = useState("");
  const change = trpc.planner.assessmentStatus.useMutation({
    onSuccess: async () => { setError(""); await utils.planner.list.invalidate(); },
    onError: cause => setError(cause.message),
  });
  const statuses = planner.data?.assessments ?? {};
  const items = assessmentCatalog.filter(item => item.subject === subject && (filter === "all" || (statuses[item.id] ?? "pending") === filter));
  const units = [...new Set(items.map(item => item.unit))];
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>التقييمات</Text><Text style={styles.subtitle}>تقييمات الترم الأول، مرتبة حسب المادة والوحدة.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {planner.isLoading ? <ActivityIndicator color={colors.primary} /> : planner.isError ? <Action label="إعادة تحميل التقييمات" onPress={() => planner.refetch()} /> : <>
      <View style={styles.choices}>{assessmentGroups.map(group => <Action key={group.subject} label={group.subject} selected={subject === group.subject} onPress={() => setSubject(group.subject)} />)}</View>
      <View style={styles.choices}>{(["all", "pending", "backlog", "completed"] as const).map(value => <Action key={value} label={value === "all" ? "الكل" : labels[value]} selected={filter === value} onPress={() => setFilter(value)} />)}</View>
      {!items.length ? <Text style={styles.empty}>مفيش تقييمات بالقائمة دي.</Text> : units.map(unit => <View key={unit} style={styles.unit}>
        <Text style={styles.section}>{items.find(item => item.unit === unit)?.unitTitle}</Text>
        {items.filter(item => item.unit === unit).map(item => {
          const status = statuses[item.id] ?? "pending";
          return <View key={item.id} style={styles.row}><Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>صفحة {item.page} في كتيب التقييمات · {labels[status]}</Text><View style={styles.choices}>
            <Action label={status === "completed" ? "إلغاء الإكمال" : "خلصت"} disabled={change.isPending} onPress={() => change.mutate({ assessmentId: item.id, status: status === "completed" ? "pending" : "completed" })} />
            {status !== "completed" ? <Action label={status === "backlog" ? "شيل من المتراكم" : "علّم كمتراكم"} disabled={change.isPending} onPress={() => change.mutate({ assessmentId: item.id, status: status === "backlog" ? "pending" : "backlog" })} /> : null}
          </View></View>;
        })}
      </View>)}
    </>}
  </ScrollView></ScreenContainer>;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right" },
  choices: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }, action: { backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 12, paddingVertical: 9 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 },
  unit: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 13, gap: 8 }, section: { color: colors.foreground, textAlign: "right", fontSize: 17, fontWeight: "900" }, row: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 6 }, rowTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, muted: { color: colors.muted, textAlign: "right" }, empty: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right" },
}); }
