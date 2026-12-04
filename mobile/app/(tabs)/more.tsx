import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { PageHeading, StudyCard } from "@/components/one-ui";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";

const sections = [
  { label: "التخطيط والتنظيم", items: [
    { title: "البحث", detail: "دروس ومهام وامتحانات", icon: "search-outline", route: "/search" },
    { title: "التقويم", detail: "مواعيد الحصص والمراجعات", icon: "calendar-outline", route: "/calendar" },
    { title: "المتراكم", detail: "وزّع الدروس على وقتك", icon: "layers-outline", route: "/backlog" },
    { title: "المهام", detail: "تابع اللي خلصته", icon: "checkmark-circle-outline", route: "/(tabs)/tasks" },
    { title: "العادات والأهداف", detail: "تابع تقدمك اليومي", icon: "flag-outline", route: "/habits-goals" },
  ] },
  { label: "المذاكرة والاختبارات", items: [
    { title: "المكتبة والواجبات", detail: "كتب ودروس وأخطاء", icon: "library-outline", route: "/study-library" },
    { title: "الامتحانات", detail: "تحضير ونتائج وفلاش كاردز", icon: "school-outline", route: "/exams-flashcards" },
    { title: "التقييمات", detail: "تقييمات المنهج", icon: "clipboard-outline", route: "/assessments" },
    { title: "Study Hub", detail: "ملخص كل مساحات مذاكرتك", icon: "albums-outline", route: "/study-hub" },
    { title: "Notebook AI", detail: "ملفاتك وشرح من المصدر", icon: "document-text-outline", route: "/notebooks" },
    { title: "مصادر الدروس", detail: "المدرسون والمنصات", icon: "bookmark-outline", route: "/lesson-sources" },
    { title: "التركيز", detail: "جلسة دراسة واستراحة", icon: "timer-outline", route: "/(tabs)/focus" },
  ] },
  { label: "إنجازك وحسابك", items: [
    { title: "الإحصائيات", detail: "تقدمك بالأرقام", icon: "stats-chart-outline", route: "/insights" },
    { title: "الإنجازات", detail: "الشارات والأهداف", icon: "ribbon-outline", route: "/achievements" },
    { title: "Coins والمكافآت", detail: "رصيدك والمكافآت", icon: "gift-outline", route: "/rewards" },
    { title: "سجل Coins", detail: "كل معاملات الرصيد", icon: "wallet-outline", route: "/coins" },
    { title: "القرآن الكريم", detail: "استماع وترجمة", icon: "book-outline", route: "/quran" },
    { title: "سيفي المساعد", detail: "محادثة ومساعدة", icon: "chatbubbles-outline", route: "/assistant" },
    { title: "الإعدادات", detail: "المظهر والحساب والنسخ", icon: "settings-outline", route: "/settings" },
  ] },
] as const;

export default function MoreScreen() {
  useAppTheme();
  const { signOut } = useMobileAuth();
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <PageHeading overline="SEIF STUDY" title="كل أدواتك" subtitle="كل مساحة للمذاكرة، مرتبة عشان توصل لها بسهولة" />
    {sections.map(section => <View key={section.label} style={styles.group}>
      <Text style={[styles.section, { color: colors.foreground }]}>{section.label}</Text>
      <StudyCard style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {section.items.map((item, index) => <Pressable key={item.route} accessibilityRole="button"
          onPress={() => router.push(item.route as never)} style={({ pressed }) => [styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }, pressed && { opacity: 0.55 }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}><Ionicons name={item.icon} size={21} color={colors.primary} /></View>
          <View style={styles.copy}><Text style={[styles.itemTitle, { color: colors.foreground }]}>{item.title}</Text>
            <Text style={[styles.detail, { color: colors.muted }]}>{item.detail}</Text></View>
          <Ionicons name="chevron-back" size={18} color={colors.muted} />
        </Pressable>)}
      </StudyCard>
    </View>)}
    <Pressable accessibilityRole="button" onPress={async () => { await signOut(); router.replace("/login"); }} style={styles.logout}>
      <Text style={[styles.logoutText, { color: colors.error }]}>تسجيل الخروج</Text>
    </Pressable>
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 36 },
  group: { marginBottom: 22, gap: 10 },
  section: { fontSize: 19, fontWeight: "900", textAlign: "right", marginRight: 4 },
  row: { flexDirection: "row-reverse", alignItems: "center", minHeight: 72, gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, alignItems: "flex-end", gap: 3 },
  itemTitle: { fontSize: 15, fontWeight: "800", textAlign: "right" },
  detail: { fontSize: 12, textAlign: "right" },
  logout: { padding: 16, alignItems: "center" },
  logoutText: { fontWeight: "800" },
});
