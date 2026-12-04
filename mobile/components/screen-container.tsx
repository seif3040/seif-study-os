import { SafeAreaView } from "react-native-safe-area-context";
import type { PropsWithChildren } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import { useAppTheme } from "@/lib/app-theme";
import { colors } from "@/constants/theme";

export function ScreenContainer({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  useAppTheme();
  return (
    <View style={[styles.outer, { backgroundColor: colors.background }]} {...props}>
      <SafeAreaView style={[styles.safe, style]}>{children}</SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: "#f7f8fa" },
  safe: { flex: 1 },
});
