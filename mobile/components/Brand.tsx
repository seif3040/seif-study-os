import { Image, Text, View } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
export function Brand({ size = 52, label = true }: { size?: number; label?: boolean }) {
 const { colors } = useTheme();

  return <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
    <Image source={require("../assets/study-icon.png")} accessibilityLabel="شعار Seif Study" style={{ width: size, height: size, borderRadius: size * .21 }} />
    {label && <Text style={{ color: colors.foreground, fontWeight: "900", fontSize: 23 }}>Seif Study</Text>}
  </View>;
}
