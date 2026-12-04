import { useAppTheme } from "@/lib/app-theme";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function AchievementsScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const achievements = trpc.achievements.list.useQuery();
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹ رجوع</Text></Pressable><Text style={styles.title}>الإنجازات</Text><Text style={styles.subtitle}>كل مرة تكمل فيها خطوة، شريط التقدم بيتحرك.</Text><View style={styles.hero}><Text style={styles.heroValue}>{achievements.data?.unlocked ?? 0}</Text><Text style={styles.heroText}>إنجاز مفتوح</Text></View>{(achievements.data?.items ?? []).map(item => <View key={item.id} style={styles.row}><View style={styles.body}><Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>{item.current} من {item.target} · {item.percent}%</Text><View style={styles.track}><View style={[styles.fill, { width: `${item.percent}%` }]} /></View></View><Text style={item.unlockedAt ? styles.open : styles.locked}>{item.unlockedAt ? "✓" : "·"}</Text></View>)}</ScrollView></ScreenContainer>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20, paddingBottom: 50 }, back: { color: colors.primary, fontWeight: "800", textAlign: "right", fontSize: 16 }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 16 }, subtitle: { color: colors.muted, textAlign: "right", marginTop: 6, marginBottom: 18 }, hero: { backgroundColor: colors.primarySoft, borderRadius: 22, padding: 22, alignItems: "center", marginBottom: 16 }, heroValue: { color: colors.foreground, fontSize: 40, fontWeight: "900" }, heroText: { color: "#d8fff6", fontWeight: "800", marginTop: 2 }, row: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 15, flexDirection: "row-reverse", alignItems: "center", gap: 10, marginBottom: 9 }, body: { flex: 1 }, rowTitle: { color: colors.foreground, fontWeight: "900", textAlign: "right" }, muted: { color: colors.muted, textAlign: "right", marginTop: 4, fontSize: 12 }, track: { height: 7, backgroundColor: colors.border, borderRadius: 8, overflow: "hidden", marginTop: 9 }, fill: { height: "100%", backgroundColor: colors.primary, borderRadius: 8 }, open: { color: colors.success, fontSize: 26, fontWeight: "900" }, locked: { color: colors.muted, fontSize: 26, fontWeight: "900" },
}); }
