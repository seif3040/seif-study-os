import { useAppTheme } from "@/lib/app-theme";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
import { PageHeading } from "@/components/one-ui";

const cairoDay = (date: Date) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
const shift = (day: string, amount: number) => new Date(Date.parse(day + "T12:00:00Z") + amount * 86_400_000).toISOString().slice(0, 10);
const dateLabel = (day: string) => new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "short", timeZone: "Africa/Cairo" }).format(new Date(day + "T12:00:00Z"));

export default function WelcomeScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(timer); }, []);
  const today = cairoDay(now);
  const friday = new Date(today + "T12:00:00Z").getUTCDay() === 5;
  const start = friday ? shift(today, -7) : today;
  const days = useMemo(() => Array.from({ length: friday ? 7 : 1 }, (_, index) => shift(start, index)), [friday, start]);
  const recap = trpc.dashboard.welcome.useQuery({ day: today });
  const morning = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" }).format(now)) < 12;
  const totals = days.reduce((sum, day) => {
    const entry = recap.data?.[day];
    return { minutes: sum.minutes + (entry?.minutes ?? 0), lessons: sum.lessons + (entry?.lessons ?? 0), tasks: sum.tasks + (entry?.tasks ?? 0), sessions: sum.sessions + (entry?.sessions ?? 0) };
  }, { minutes: 0, lessons: 0, tasks: 0, sessions: 0 });

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <PageHeading overline="SEIF STUDY" title="رحلة مذاكرتك" subtitle="كل خطوة النهارده بتقرّبك لهدفك" />
    <View style={styles.hero}>
      <Text style={styles.heroDate}>{new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "full" }).format(now)}</Text>
      <Text style={styles.heroTitle}>{morning ? "صباح الخير يا سيف" : "مساء الخير يا سيف"}</Text>
      {friday ? <Text style={styles.heroHint}>النهارده إجازة. استمتع بيومك يا سيف!</Text> : null}
      <Action label="افتح النهارده" onPress={() => router.push("/today")} primary />
    </View>
    <Text style={styles.section}>{friday ? "ملخص إنجازات الأسبوع اللي فات" : "إنجازاتك النهارده"}</Text>
    {recap.isLoading ? <ActivityIndicator color={colors.primary} /> : recap.isError ? <Action label="إعادة تحميل الإنجازات" onPress={() => recap.refetch()} /> : <>
      <View style={styles.grid}>
        <Metric label="وقت المذاكرة" value={`${Math.floor(totals.minutes / 60)} س ${totals.minutes % 60} د`} />
        <Metric label="دروس مكتملة" value={String(totals.lessons)} />
        <Metric label="مهام مكتملة" value={String(totals.tasks)} />
        <Metric label="جلسات بومودورو" value={String(totals.sessions)} />
      </View>
      {friday ? days.map(day => <View key={day} style={styles.day}><Text style={styles.dayTitle}>{dateLabel(day)}</Text><Text style={styles.dayValue}>{recap.data?.[day]?.minutes ?? 0} دقيقة · {recap.data?.[day]?.lessons ?? 0} درس · {recap.data?.[day]?.tasks ?? 0} مهمة</Text></View>) : null}
    </>}
    <Action label="كل التحليلات" onPress={() => router.push("/insights")} />
    <Text style={styles.section}>{friday ? "خطط للأسبوع الجاي" : "ابدأ المذاكرة"}</Text>
    <View style={styles.links}>
      <Action label="خطة اليوم" onPress={() => router.push("/today")} />
      <Action label="خطة الدراسة" onPress={() => router.push("/plan")} />
      <Action label="مصادر الدروس" onPress={() => router.push("/lesson-sources")} />
      <Action label="جلسة تركيز" onPress={() => router.push("/(tabs)/focus")} />
      <Action label="المهام" onPress={() => router.push("/(tabs)/tasks")} />
    </View>
  </ScrollView></ScreenContainer>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}
function Action({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, primary && styles.primary]}><Text style={[styles.actionText, primary && styles.primaryText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 12 }, hero: { backgroundColor: colors.primarySoft, borderRadius: 26, padding: 24, gap: 12 }, heroDate: { color: colors.muted, textAlign: "right" }, heroTitle: { color: colors.foreground, fontSize: 25, fontWeight: "900", textAlign: "right" }, heroHint: { color: colors.muted, textAlign: "right" },
  section: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right", marginTop: 12 }, grid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, metric: { width: "48%", flexGrow: 1, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 21, padding: 14 }, metricLabel: { color: colors.muted, textAlign: "right" }, metricValue: { color: colors.primary, textAlign: "right", fontWeight: "900", fontSize: 19, marginTop: 5 },
  day: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 9 }, dayTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, dayValue: { color: colors.muted, textAlign: "right", marginTop: 4 }, links: { gap: 8 }, action: { backgroundColor: colors.surface, borderRadius: 21, padding: 14, alignItems: "center" }, actionText: { color: colors.primary, fontWeight: "800" }, primary: { backgroundColor: colors.primary }, primaryText: { color: colors.buttonForeground },
}); }
