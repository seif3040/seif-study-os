import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";

const items = [
{title:"خطة النهارده",detail:"وزّع الدروس والتقييمات على فراغاتك",route:"/daily-plan"},
{title:"مصادر الدروس",detail:"المدرسين والمنصات ونظام المتابعة",route:"/sources"},
{"title":"البحث","detail":"ابحث في المواد والدروس والمهام","route":"/search"},
{"title":"المتراكم","detail":"دروس محتاجة تتلحق","route":"/backlog"},
{"title":"التقييمات","detail":"متابعة تقييمات الترم الأول","route":"/assessments"},
{"title":"القرآن الكريم","detail":"السور والقراء ومشغل التلاوات","route":"/quran"},
{"title":"الصلوات والنوافل","detail":"مواقيت القاهرة وتسجيل الصلاة","route":"/prayers"},
{"title":"مراجعة آخر السنة","detail":"مواعيد ونطاق جلسات المراجعة","route":"/year-review"},
{"title":"كشف حساب الكوينز","detail":"حركات الرصيد والمكتسب والمنفق","route":"/coins"},
  { title: "جدول الأسبوع", detail: "المواعيد والحضور وجلسات المذاكرة", route: "/schedule" },
  { title: "كتبي والواجبات وكشكول الأخطاء", detail: "مواردك ومراجعة أسئلتك", route: "/resources" },
  { title: "الإعدادات", detail: "الحساب والتطبيق", route: "/settings" },
  { title: "خطة المذاكرة", detail: "المواد والفصول وتقدم الدروس", route: "/plan" },
  { title: "العادات والأهداف", detail: "إكمال العادة ورفع تقدم الهدف", route: "/habits-goals" },
  { title: "الامتحانات والفلاش كاردز", detail: "اختبارات ومراجعة الكروت", route: "/exams-flashcards" },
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
 const { colors } = useTheme(); const styles = buildStyles(colors);

  const { signOut } = useMobileAuth();
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Text style={styles.title}>كل أدواتك</Text><Text style={styles.subtitle}>كل أدوات المذاكرة مرتبطة بنفس حسابك وبياناتك.</Text>{items.map(item => <Pressable key={item.route} onPress={() => router.push(item.route as never)} style={({ pressed }) => [styles.item, pressed && styles.pressed]}><View style={{flex:1}}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemDetail}>{item.detail}</Text></View><Text style={styles.arrow}>‹</Text></Pressable>)}<Pressable onPress={async () => { await signOut(); router.replace("/login"); }} style={styles.logout}><Text style={styles.logoutText}>تسجيل الخروج</Text></Pressable><Text style={styles.version}>Seif Study · 2.1</Text></ScrollView></ScreenContainer>;
}

const buildStyles = (colors: ThemeColors) => StyleSheet.create({ content: { padding: 20, paddingBottom: 180 }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right" }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 22, marginTop: 6, marginBottom: 20 }, item: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 17, padding: 17, marginBottom: 10, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }, itemTitle: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 16 }, itemDetail: { color: colors.muted, textAlign: "right", marginTop: 5 }, arrow: { color: colors.primary, fontSize: 28 }, pressed: { opacity: 0.75 }, logout: { borderColor: colors.error, borderWidth: 1, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 15 }, logoutText: { color: colors.error, fontWeight: "900" }, version: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: 30 },
});
