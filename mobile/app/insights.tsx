import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function InsightsScreen() {
 const { colors } = useTheme(); const styles = buildStyles(colors);

  const analytics = trpc.analytics.overview.useQuery();
  const achievements = trpc.achievements.list.useQuery();
  const rewards = trpc.rewards.list.useQuery();
  const coins = trpc.coins.ledger.useQuery();
  const window = useMemo(() => { const from = new Date(); from.setHours(0, 0, 0, 0); const to = new Date(from); to.setDate(to.getDate() + 7); return { from, to }; }, []);
  const calendar = trpc.calendar.list.useQuery(window);
  const buy = trpc.rewards.purchase.useMutation();
  const comprehension = analytics.data?.comprehension ?? [];
  const averageComprehension = Math.round(comprehension.reduce((sum, row) => sum + Number(row.comprehension ?? 0), 0) / Math.max(comprehension.length, 1));
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹ رجوع</Text></Pressable><Text style={styles.title}>تحليلاتك ومكافآتك</Text><Text style={styles.subtitle}>شوف التقدم الحقيقي، مش الإحساس اللحظي.</Text><View style={styles.hero}><Text style={styles.heroLabel}>Coins</Text><Text style={styles.heroValue}>{coins.data?.summary.balance ?? 0}</Text><Text style={styles.heroHint}>مكافآت مكتسبة {coins.data?.summary.earned ?? 0}</Text></View><View style={styles.grid}><Metric label="دقائق مذاكرة" value={analytics.data?.metrics.studyMinutes ?? 0} /><Metric label="Pomodoros" value={analytics.data?.metrics.pomodoros ?? 0} /><Metric label="مهام مكتملة" value={analytics.data?.metrics.tasksCompleted ?? 0} /><Metric label="متوسط الامتحانات" value={averageComprehension} /></View><Text style={styles.section}>الإنجازات ({achievements.data?.unlocked ?? 0})</Text>{(achievements.data?.items ?? []).slice(0, 8).map(item => <View key={item.id} style={styles.row}><View style={styles.body}><Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>{item.current}/{item.target} · {item.percent}%</Text></View><Text style={item.unlockedAt ? styles.unlocked : styles.locked}>{item.unlockedAt ? "مفتوح" : "لسه"}</Text></View>)}<Text style={styles.section}>مكافآت تقدر تشتريها</Text>{(rewards.data?.items ?? []).slice(0, 8).map(item => <View key={item.id} style={styles.row}><View style={styles.body}><Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>{item.cost} Coins</Text></View><Pressable disabled={(rewards.data?.coins.balance ?? 0) < item.cost} onPress={() => router.push("/rewards")} style={styles.small}><Text style={styles.smallText}>اشترِ</Text></Pressable></View>)}<Text style={styles.section}>الأسبوع القادم</Text><Text style={styles.mutedRight}>مهام {calendar.data?.tasks.length ?? 0} · امتحانات {calendar.data?.exams.length ?? 0} · أهداف {calendar.data?.goals.length ?? 0} · جلسات {calendar.data?.sessions.length ?? 0}</Text></ScrollView></ScreenContainer>;
}
function Metric({ label, value }: { label: string; value: number }) {
 const { colors } = useTheme(); const styles = buildStyles(colors);
 return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.muted}>{label}</Text></View>; }
const buildStyles = (colors: ThemeColors) => StyleSheet.create({ content: { padding: 20, paddingBottom: 50 }, back: { color: colors.primary, fontWeight: "800", textAlign: "right", fontSize: 16 }, title: { color: colors.foreground, fontSize: 30, fontWeight: "900", textAlign: "right", marginTop: 16 }, subtitle: { color: colors.muted, textAlign: "right", marginTop: 6, marginBottom: 18 }, hero: { backgroundColor: colors.primary, borderRadius: 22, padding: 20, alignItems: "flex-end" }, heroLabel: { color: "#d8fff6", fontWeight: "800" }, heroValue: { color: colors.primaryForeground, fontSize: 37, fontWeight: "900", marginTop: 4 }, heroHint: { color: "#d8fff6", marginTop: 3 }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }, metric: { flex: 1, minWidth: "45%", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 15, padding: 14 }, metricValue: { color: colors.primary, textAlign: "right", fontSize: 22, fontWeight: "900" }, muted: { color: colors.muted, textAlign: "right", marginTop: 4, fontSize: 12 }, section: { color: colors.foreground, textAlign: "right", fontSize: 19, fontWeight: "900", marginTop: 21, marginBottom: 8 }, row: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 15, padding: 14, marginBottom: 8, flexDirection: "row-reverse", alignItems: "center", gap: 8 }, body: { flex: 1 }, rowTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, unlocked: { color: colors.success, fontWeight: "800" }, locked: { color: colors.muted, fontWeight: "800" }, small: { backgroundColor: colors.primarySoft, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 }, smallText: { color: colors.primary, fontWeight: "800" }, mutedRight: { color: colors.muted, textAlign: "right", lineHeight: 24 },
});
