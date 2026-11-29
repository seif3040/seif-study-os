import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PropsWithChildren } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

export function ScreenContainer({ children, style, ...props }: PropsWithChildren<ViewProps>) {
 const { colors } = useTheme(); const styles = buildStyles(colors);

  return (
    <View style={styles.outer} {...props}>
      <SafeAreaView style={[styles.safe, style]}>{children}</SafeAreaView>
    </View>
  );
}

const buildStyles = (colors: ThemeColors) => StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
});
