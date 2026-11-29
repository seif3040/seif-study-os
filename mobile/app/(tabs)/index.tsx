import { Brand } from "@/components/Brand";
import { TodayExtras } from "@/components/TodayExtras";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function HomeScreen() {
 const { colors } = useTheme(); const styles = buildStyles(colors);

  const summary = trpc.dashboard.summary.useQuery();
  if (summary.isLoading) return <ScreenContainer style={styles.center}><ActivityIndicator color={colors.primary} /></ScreenContainer>;
  if (summary.isError) return <ScreenContainer style={styles.center}><Text style={styles.subtitle}>تعذّر تحميل بياناتك.</Text><Text onPress={() => void summary.refetch()} style={styles.actionTitle}>حاول تاني</Text></ScreenContainer>;
  const data = summary.data;
  const metrics = data?.metrics;
  return <ScreenContainer>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={summary.isRefetching} onRefresh={() => void summary.refetch()} />}>
      <Brand /><Text style={[styles.eyebrow,{marginTop:20}]}>{new Date().toLocaleDateString("ar-EG",{dateStyle:"full",timeZone:"Africa/Cairo"})}</Text>
      <Text style={styles.title}>{Number(new Intl.DateTimeFormat("en-GB",{hour:"numeric",hourCycle:"h23",timeZone:"Africa/Cairo"}).format(new Date()))<12?"صباح الخير يا سيف":"مساء الخير يا سيف"}</Text>
      <Text style={styles.subtitle}>كل خطوة صغيرة بتقربك من هدفك.</Text>
      <View style={styles.coinCard}><Text style={styles.coinLabel}>الرصيد الحالي</Text><Text style={styles.coins}>{data?.coins.balance ?? 0} Coins</Text><Text style={styles.coinHint}>كمّل جلسة وخد مكافأتك</Text></View>
      <View style={styles.grid}>
        <Metric label="وقت المذاكرة" value={`${metrics?.studyMinutes ?? 0} د`} />
        <Metric label="الدروس المكتملة" value={`${metrics?.lessonsCompleted ?? 0}`} />
        <Metric label="المهام المكتملة" value={`${metrics?.tasksCompleted ?? 0}`} />
        <Metric label="Pomodoros" value={`${metrics?.pomodoros ?? 0}`} />
      </View>
      <Text style={styles.sectionTitle}>ابدأ بسرعة</Text><Action title="ابحث في مذاكرتك" detail="المواد والدروس والمهام والامتحانات" onPress={()=>router.push("/search")} />
      <View style={styles.actions}>
        <Action title="جدول الأسبوع والحضور" detail="مواعيدك وجلسات مذاكرتك" onPress={() => router.push("/schedule")} />
        <Action title="جلسة تركيز 45 دقيقة" detail="وبعدها استراحة 15 دقيقة" onPress={() => router.push("/(tabs)/focus")} />
        <Action title="فيديو مذاكرة" detail="سجّل وقتك وملاحظاتك" onPress={() => router.push("/video")} />
        <Action title="كلم سيفي" detail="مساعدك بالمصري" onPress={() => router.push("/assistant")} />
      </View>
      <View style={{gap:14,marginTop:20}}><TodayExtras /></View>
    </ScrollView>
  </ScreenContainer>;
}

function Metric({ label, value }: { label: string; value: string }) {
 const { colors } = useTheme(); const styles = buildStyles(colors);
 return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>; }
function Action({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) {
 const { colors } = useTheme(); const styles = buildStyles(colors);
 return <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}><Text style={styles.actionTitle}>{title}</Text><Text style={styles.actionDetail}>{detail}</Text></Pressable>; }

const buildStyles = (colors: ThemeColors) => StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" }, content: { padding: 20, paddingBottom: 180 }, eyebrow: { color: colors.primary, fontWeight: "800", textAlign: "right" }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right", marginTop: 5 }, subtitle: { color: colors.muted, textAlign: "right", marginTop: 5, marginBottom: 20 }, coinCard: { backgroundColor: colors.primary, borderRadius: 22, padding: 20, marginBottom: 14 }, coinLabel: { color: "#d5fff6", textAlign: "right" }, coins: { color: colors.primaryForeground, fontSize: 30, fontWeight: "900", textAlign: "right", marginTop: 5 }, coinHint: { color: "#d5fff6", textAlign: "right", marginTop: 5 }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, metric: { width: "48%", flexGrow: 1, minWidth: 145, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16 }, metricValue: { color: colors.primary, fontSize: 23, fontWeight: "900", textAlign: "right" }, metricLabel: { color: colors.muted, textAlign: "right", marginTop: 5 }, sectionTitle: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right", marginTop: 25, marginBottom: 10 }, actions: { gap: 10 }, action: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 17 }, actionTitle: { color: colors.foreground, fontWeight: "800", fontSize: 16, textAlign: "right" }, actionDetail: { color: colors.muted, textAlign: "right", marginTop: 5 },
});
