import { Alert, Text } from "react-native";
import { router } from "expo-router";
import { Page, Card, Action, ui } from "@/components/native-ui";
import { useMobileAuth } from "@/hooks/use-mobile-auth";
export default function Settings() {
  const { signOut } = useMobileAuth();
  return <Page title="الإعدادات"><Card><Text style={ui.heading}>Seif Study Native</Text><Text style={ui.text}>نفس حسابك وخطتك وإنجازاتك محفوظين على السيرفر.</Text><Text style={ui.muted}>الإصدار 2.0 · واجهات React Native مستقلة</Text></Card>
    <Action title="تسجيل الخروج" onPress={() => Alert.alert("تسجيل الخروج", "هتحتاج كلمة المرور للدخول من جديد.", [{ text: "إلغاء", style: "cancel" }, { text: "خروج", onPress: () => { void signOut().then(() => router.replace("/login")); } }])} />
  </Page>;
}
