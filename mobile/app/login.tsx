import { Brand } from "@/components/Brand";
import { useRef, useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";

export default function LoginScreen() {
 const { colors } = useTheme(); const styles = buildStyles(colors);

  const { signIn } = useMobileAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  async function submit() {
    if (!password || submitting.current) return;
    submitting.current = true;
    setBusy(true); setError("");
    try { await signIn(password); router.replace("/(tabs)"); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذّر تسجيل الدخول."); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <ScreenContainer><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS === "ios" ? "padding" : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
    <View style={styles.card}>
      <View style={{ alignSelf: "center", marginBottom: 14 }}><Brand size={64} label={false} /></View>
      <Text style={styles.title}>Seif Study</Text>
      <Text style={styles.subtitle}>حساب شخصي خاص لحفظ خطة مذاكرتك، إنجازاتك، وCoins بأمان.</Text>
      <Text style={styles.label}>البريد</Text>
      <TextInput value="seif94803@gmail.com" editable={false} accessibilityLabel="البريد المسموح له" style={[styles.input, styles.ltr]} />
      <Text style={styles.label}>كلمة المرور</Text>
      <TextInput testID="login-password" accessibilityLabel="كلمة المرور" autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" editable={!busy} value={password} onChangeText={setPassword} placeholder="أدخل كلمة المرور" placeholderTextColor={colors.muted} secureTextEntry style={[styles.input, styles.ltr]} onSubmitEditing={submit} />
      {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
      <Pressable testID="login-submit" accessibilityRole="button" accessibilityState={{disabled:!password || busy,busy}} disabled={!password || busy} onPress={submit} style={({ pressed }) => [styles.button, (!password || busy) && styles.disabled, pressed && styles.pressed]}>
        {busy ? <Text style={styles.buttonText}>جارٍ التحقق…</Text> : <Text style={styles.buttonText}>تسجيل الدخول</Text>}
      </Pressable>
    </View>
  </ScrollView></KeyboardAvoidingView></ScreenContainer>;
}

const buildStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 448, backgroundColor: colors.surface, borderRadius: 22, padding: 32, borderWidth: 1, borderColor: colors.border },
  logo: { alignSelf: "center", width: 58, height: 58, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  logoText: { color: colors.primaryForeground, fontSize: 30 },
  title: { fontFamily: "IBMPlexSansArabic_700Bold", textAlign: "center", fontSize: 24, fontWeight: "800", color: colors.foreground },
  subtitle: { fontFamily: "IBMPlexSansArabic_400Regular", textAlign: "center", color: colors.muted, lineHeight: 22, marginTop: 8, marginBottom: 24 },
  label: { fontFamily: "IBMPlexSansArabic_700Bold", textAlign: "right", color: colors.foreground, fontWeight: "700", marginBottom: 7, marginTop: 12 },
  input: { fontFamily: "IBMPlexSansArabic_400Regular", borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, color: colors.foreground, backgroundColor: colors.surface, fontSize: 16 },
  ltr: { textAlign: "left", writingDirection: "ltr" },
  error: { fontFamily: "IBMPlexSansArabic_400Regular", color: colors.error, textAlign: "right", marginTop: 10 },
  button: { backgroundColor: colors.primary, borderRadius: 14, minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 20 },
  buttonText: { fontFamily: "IBMPlexSansArabic_700Bold", color: colors.primaryForeground, fontWeight: "800", fontSize: 16 },
  disabled: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.98 }] },
});
