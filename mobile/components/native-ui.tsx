import type { PropsWithChildren } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "./screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
export function Page({ title, children, refresh, refreshing = false }: PropsWithChildren<{ title: string; refresh?: () => void; refreshing?: boolean }>) {
 const { colors } = useTheme(); const ui = useUI();

  return <ScreenContainer><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.page} refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined}>
    <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}><Text style={ui.link}>رجوع</Text></Pressable><Text style={ui.title}>{title}</Text>{children}
  </ScrollView></ScreenContainer>;
}
export function Card({ children }: PropsWithChildren) {
 const { colors } = useTheme(); const ui = useUI();
 return <View style={ui.card}>{children}</View>; }
export function Action({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
 const { colors } = useTheme(); const ui = useUI();
 return <Pressable accessibilityRole="button" disabled={disabled} style={[ui.button, disabled && { opacity: 0.45 }]} onPress={onPress}><Text style={ui.white}>{title}</Text></Pressable>; }
export function Field(props: TextInputProps) {
 const { colors } = useTheme(); const ui = useUI();
 return <TextInput placeholderTextColor={colors.muted} {...props} style={[ui.input, props.style]} />; }
export function State({ loading, error, retry }: { loading?: boolean; error?: unknown; retry?: () => void }) {
 const { colors } = useTheme(); const ui = useUI();

  if (loading) return <ActivityIndicator color={colors.primary} />;
  if (!error) return null;
  return <Card><Text style={ui.text}>تعذّر تحميل البيانات. راجع الإنترنت وحاول تاني.</Text>{retry && <Action title="إعادة المحاولة" onPress={retry} />}</Card>;
}
export const buildUI = (colors: ThemeColors) => StyleSheet.create({ page: { padding: 20, paddingBottom: 180, gap: 14 }, title: { fontFamily: "IBMPlexSansArabic_700Bold", fontSize: 28, fontWeight: "900", color: colors.foreground, textAlign: "right" }, heading: { fontFamily: "IBMPlexSansArabic_700Bold", fontSize: 18, fontWeight: "800", color: colors.foreground, textAlign: "right" }, text: { fontFamily: "IBMPlexSansArabic_400Regular", fontSize: 16, lineHeight: 25, color: colors.foreground, textAlign: "right" }, muted: { fontFamily: "IBMPlexSansArabic_400Regular", fontSize: 14, color: colors.muted, textAlign: "right", lineHeight: 22 }, link: { fontFamily: "IBMPlexSansArabic_700Bold", color: colors.primary, textAlign: "right", paddingVertical: 7, fontWeight: "800", fontSize: 16 }, card: { borderRadius: 18, backgroundColor: colors.surface, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 10 }, button: { backgroundColor: colors.primary, padding: 13, minHeight: 48, borderRadius: 12, alignItems: "center" }, white: { fontFamily: "IBMPlexSansArabic_700Bold", color: colors.primaryForeground, fontWeight: "800", fontSize: 16 }, input: { fontFamily: "IBMPlexSansArabic_400Regular", padding: 13, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.foreground, backgroundColor: colors.surface, fontSize: 16, textAlign: "right" }, chips: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 } });

export function useUI() { const {colors}=useTheme(); return buildUI(colors); }
