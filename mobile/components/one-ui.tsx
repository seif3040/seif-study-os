import type { PropsWithChildren } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";

export function PageHeading({ title, subtitle, overline }: { title: string; subtitle?: string; overline?: string }) {
  useAppTheme();
  return <View style={styles.heading}>
    {overline ? <Text style={[styles.overline, { color: colors.primary }]}>{overline}</Text> : null}
    <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{title}</Text>
    {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
  </View>;
}

export function StudyCard({ children, style, tint = false }: PropsWithChildren<{ style?: ViewStyle; tint?: boolean }>) {
  useAppTheme();
  return <View style={[styles.card, { backgroundColor: tint ? colors.primarySoft : colors.surface }, style]}>{children}</View>;
}

export function StudyAction({ label, onPress, icon, variant = "primary", disabled = false }: {
  label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; variant?: "primary" | "soft"; disabled?: boolean;
}) {
  useAppTheme();
  const primary = variant === "primary";
  const text = primary ? colors.buttonForeground : colors.primary;
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, { backgroundColor: primary ? colors.primary : colors.primarySoft, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>
    {icon ? <Ionicons name={icon} size={18} color={text} /> : null}<Text style={[styles.actionText, { color: text }]}>{label}</Text>
  </Pressable>;
}

export function ProgressRail({ value }: { value: number }) {
  useAppTheme();
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}
    style={[styles.rail, { backgroundColor: colors.border }]}>
    <View style={[styles.railValue, { width: `${percent}%`, backgroundColor: colors.primary }]} />
  </View>;
}

const styles = StyleSheet.create({
  heading: { paddingTop: 30, paddingBottom: 18, alignItems: "flex-end", gap: 6 },
  overline: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  title: { fontSize: 34, fontWeight: "900", textAlign: "right", lineHeight: 46 },
  subtitle: { fontSize: 14, textAlign: "right", lineHeight: 22 },
  card: { borderRadius: 26, padding: 20, gap: 12 },
  action: { minHeight: 50, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 13, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10 },
  actionText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  rail: { height: 7, borderRadius: 9, overflow: "hidden" },
  railValue: { height: "100%", borderRadius: 9 },
});
