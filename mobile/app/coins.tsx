import { useAppTheme } from "@/lib/app-theme";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function CoinsScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const ledger = trpc.coins.ledger.useQuery();
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>سجل Coins</Text>
    <Text style={styles.subtitle}>رصيدك وما كسبته وصرفته من المذاكرة والمكافآت.</Text>
    {ledger.isLoading ? <ActivityIndicator color={colors.primary} /> : ledger.isError ? <Pressable onPress={() => ledger.refetch()}><Text style={styles.error}>تعذر تحميل السجل. اضغط لإعادة المحاولة.</Text></Pressable> : ledger.data ? <>
      <View style={styles.summary}><Stat label="الرصيد الحالي" value={ledger.data.summary.balance} /><Stat label="المجموع المكتسب" value={ledger.data.summary.earned} /><Stat label="المجموع المصروف" value={ledger.data.summary.spent} /></View>
      <Text style={styles.section}>المعاملات</Text>
      {!ledger.data.entries.length ? <Text style={styles.empty}>لا توجد معاملات بعد. أكمل درسًا أو جلسة تركيز لكسب Coins.</Text> : ledger.data.entries.map(entry => <View key={entry.id} style={styles.entry}>
        <View style={styles.body}><Text style={styles.reason}>{entry.reason}</Text><Text style={styles.date}>{new Date(entry.createdAt).toLocaleDateString("ar-EG")}</Text></View>
        <Text style={[styles.amount, entry.amount < 0 && styles.spent]}>{entry.amount > 0 ? "+" : ""}{entry.amount}</Text>
      </View>)}
    </> : null}
  </ScrollView></ScreenContainer>;
}
function Stat({ label, value }: { label: string; value: number }) {
  return <View style={styles.stat}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 16 }, subtitle: { color: colors.muted, textAlign: "right", marginTop: 6, marginBottom: 18 },
  summary: { gap: 8 }, stat: { backgroundColor: colors.primarySoft, borderRadius: 21, padding: 16, flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }, statLabel: { color: colors.foreground, fontWeight: "700" }, statValue: { color: colors.primary, fontSize: 23, fontWeight: "900" },
  section: { color: colors.foreground, textAlign: "right", fontSize: 20, fontWeight: "900", marginTop: 24, marginBottom: 10 }, entry: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, marginBottom: 8, flexDirection: "row-reverse", alignItems: "center", gap: 12 }, body: { flex: 1 }, reason: { color: colors.foreground, textAlign: "right", fontWeight: "700" }, date: { color: colors.muted, textAlign: "right", marginTop: 5, fontSize: 12 }, amount: { color: colors.success, fontWeight: "900", fontSize: 17 }, spent: { color: colors.error }, empty: { color: colors.muted, textAlign: "center", padding: 25 }, error: { color: colors.error, textAlign: "right", padding: 12 },
}); }
