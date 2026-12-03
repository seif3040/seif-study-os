import { useAppTheme } from "@/lib/app-theme";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";

const items = [
  { title: "النهارده", detail: "المهام والمراجعات والامتحان القادم", route: "/today" },
  { title: "بحث", detail: "ابحث في المواد والدروس والمهام", route: "/search" },
  { title: "خطة المذاكرة", detail: "المواد والفصول وتقدم الدروس", route: "/plan" },
  { title: "العادات والأهداف", detail: "إكمال العادة ورفع تقدم الهدف", route: "/habits-goals" },
  { title: "الامتحانات والفلاش كاردز", detail: "اختبارات ومراجعة الكروت", route: "/exams-flashcards" },
  { title: "القرآن الكريم", detail: "اختر السورة والقارئ واستمع للتلاوة", route: "/quran" },
  { title: "الإعدادات", detail: "إعدادات الحساب والتطبيق", route: "/settings" },
  { title: "مصادر الدروس", detail: "المدرسون والمنصات وخطة كل مادة", route: "/lesson-sources" },
  { title: "سجل Coins", detail: "الرصيد والمعاملات", route: "/coins" },
  { title: "المتراكم", detail: "دروس متأخرة وخطة وقت المذاكرة", route: "/backlog" },
  { title: "مكتبة المذاكرة", detail: "الكتب والواجبات والأخطاء والمراجعة", route: "/study-library" },
  { title: "التقييمات", detail: "تقييمات الترم الأول حسب المادة والوحدة", route: "/assessments" },
  { title: "Notebook AI", detail: "ملفات وملاحظات وأسئلة من المصدر", route: "/notebooks" },
  { title: "التحليلات", detail: "أرقام مذاكرتك ومتوسطاتك", route: "/insights" },
  { title: "المكافآت", detail: "اشتري من رصيد Coins", route: "/rewards" },
  { title: "الإنجازات", detail: "شارات ونسب التقدم", route: "/achievements" },
  { title: "التقويم", detail: "الأحداث والمهام القادمة", route: "/calendar" },
  { title: "Study Hub", detail: "ملخص موحد لكل مساحاتك", route: "/study-hub" },
  { title: "سيفي المساعد", detail: "محادثات وأوامر بالمصري", route: "/assistant" },
  { title: "فيديو المذاكرة", detail: "جلسات 45/15 وملاحظات", route: "/video" },
];
export default function MoreScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const { signOut } = useMobileAuth();
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Text style={styles.title}>كل أدواتك</Text><Text style={styles.subtitle}>النسخة Native هتكبر معاك وتفضل على نفس بيانات الويب.</Text>{items.map(item => <Pressable key={item.route} onPress={() => router.push(item.route as never)} style={({ pressed }) => [styles.item, pressed && styles.pressed]}><View><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemDetail}>{item.detail}</Text></View><Text style={styles.arrow}>‹</Text></Pressable>)}<Pressable onPress={async () => { await signOut(); router.replace("/login"); }} style={styles.logout}><Text style={styles.logoutText}>تسجيل الخروج</Text></Pressable><Text style={styles.version}>Seif Study OS Mobile · v1 foundation</Text></ScrollView></ScreenContainer>;
}

let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20 }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right" }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 22, marginTop: 6, marginBottom: 20 }, item: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 17, padding: 17, marginBottom: 10, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }, itemTitle: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 16 }, itemDetail: { color: colors.muted, textAlign: "right", marginTop: 5 }, arrow: { color: colors.primary, fontSize: 28 }, pressed: { opacity: 0.75 }, logout: { borderColor: colors.error, borderWidth: 1, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 15 }, logoutText: { color: colors.error, fontWeight: "900" }, version: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: 30 },
}); }
