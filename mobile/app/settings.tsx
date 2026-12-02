import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";

const KEY = "seif-study-mobile-preferences-v1";
type Preferences = { focusMinutes: number };
const initial: Preferences = { focusMinutes: 45 };

export default function SettingsScreen() {
  const { signOut } = useMobileAuth();
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { AsyncStorage.getItem(KEY).then(raw => { if (raw) setValue({ ...initial, ...JSON.parse(raw) }); }).catch(() => setError("تعذر تحميل الإعدادات المحفوظة.")).finally(() => setReady(true)); }, []);
  async function update(next: Preferences) {
    setValue(next);
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); setError(""); }
    catch { setError("تعذر حفظ الإعدادات على هذا الجهاز."); }
  }
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>الإعدادات</Text><Text style={styles.subtitle}>تُحفظ هذه التفضيلات على هذا الجهاز.</Text>
    {!ready ? <ActivityIndicator color={colors.primary} /> : <>
      <View style={styles.card}><Text style={styles.heading}>مدة جلسة التركيز</Text><Text style={styles.detail}>المدة الحالية: {value.focusMinutes} دقيقة</Text><View style={styles.row}>{[25, 45, 50, 60].map(minutes => <Pressable key={minutes} onPress={() => void update({ ...value, focusMinutes: minutes })} style={[styles.choice, value.focusMinutes === minutes && styles.active]}><Text style={[styles.choiceText, value.focusMinutes === minutes && styles.activeText]}>{minutes} د</Text></Pressable>)}</View><Pressable onPress={() => router.push("/(tabs)/focus")} style={styles.button}><Text style={styles.buttonText}>افتح مؤقّت التركيز</Text></Pressable></View>
      <View style={styles.card}><Text style={styles.heading}>الحساب</Text><Text style={styles.detail}>إدارة تسجيل الدخول لهذا الجهاز.</Text><Pressable onPress={async () => { await signOut(); router.replace("/login"); }} style={styles.logout}><Text style={styles.logoutText}>تسجيل الخروج</Text></Pressable></View>
    </>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </ScrollView></ScreenContainer>;
}
const styles = StyleSheet.create({ content: { padding: 20, paddingBottom: 45, gap: 12 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 29, fontWeight: "900", textAlign: "right", marginTop: 10 }, subtitle: { color: colors.muted, textAlign: "right" }, card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 15, gap: 13 }, heading: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, detail: { color: colors.muted, textAlign: "right", lineHeight: 20 }, row: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, choice: { backgroundColor: colors.primarySoft, padding: 11, borderRadius: 10 }, active: { backgroundColor: colors.primary }, choiceText: { color: colors.primary, fontWeight: "800" }, activeText: { color: "#fff" }, button: { backgroundColor: colors.primary, padding: 12, borderRadius: 11, alignItems: "center" }, buttonText: { color: "#fff", fontWeight: "800" }, logout: { borderColor: colors.error, borderWidth: 1, borderRadius: 11, padding: 12, alignItems: "center" }, logoutText: { color: colors.error, fontWeight: "800" }, error: { color: colors.error, textAlign: "right" } });
