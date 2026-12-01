import {NavigationSettings} from "@/components/NavigationSettings";
import { ThemePicker } from "@/components/ThemePicker";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { SettingsTools } from "@/components/SettingsTools";
import { Brand } from "@/components/Brand";
import { Alert, Text } from "react-native";
import { router } from "expo-router";
import { Page, Card, Action, useUI } from "@/components/native-ui";
import { useMobileAuth } from "@/hooks/use-mobile-auth";
import { useNativeAppUpdates } from "@/components/NativeAppUpdates";
export default function Settings() {
 const { colors } = useTheme(); const ui = useUI();

  const updates = useNativeAppUpdates();
  const { signOut } = useMobileAuth();
  return <Page title="الإعدادات"><Card><Brand /><Text style={ui.text}>نفس حسابك وخطتك وإنجازاتك محفوظين على السيرفر.</Text><Text style={ui.muted}>الإصدار {updates.version}</Text></Card>
    <Action title="فحص تحديثات التطبيق" onPress={updates.check} />
    <Action title="تسجيل الخروج" onPress={() => Alert.alert("تسجيل الخروج", "هتحتاج كلمة المرور للدخول من جديد.", [{ text: "إلغاء", style: "cancel" }, { text: "خروج", onPress: () => { void signOut().then(() => router.replace("/login")); } }])} />
    <ThemePicker /><NavigationSettings /><SettingsTools />

  </Page>;
}
