import { createContext, useContext, useState, useEffect, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors } from "@/constants/theme";

export type ThemeMode = "system" | "light" | "dark";
const KEY = "seif-study-appearance-v1";
const light = { primary: "#3568d4", primarySoft: "#eaf1ff", background: "#f7f8fa", surface: "#ffffff", foreground: "#191b20", muted: "#656a74", border: "#e8ebf0", buttonForeground: "#ffffff", success: "#19835b", warning: "#a96316", error: "#bd294b" };
const dark = { primary: "#91b5ff", primarySoft: "#26385b", background: "#101217", surface: "#1c1f27", foreground: "#f2f3f7", muted: "#aeb3bf", border: "#30343e", buttonForeground: "#101217", success: "#73d4a1", warning: "#f2bd71", error: "#ff8ea4" };
type ThemeValue = { mode: ThemeMode; theme: "light" | "dark"; setMode: (mode: ThemeMode) => void };
const Context = createContext<ThemeValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");
  useEffect(() => { AsyncStorage.getItem(KEY).then(value => { if (value === "light" || value === "dark" || value === "system") setModeState(value); }).catch(() => undefined); }, []);
  const theme = mode === "system" ? system === "dark" ? "dark" : "light" : mode;
  Object.assign(colors, theme === "dark" ? dark : light);
  const setMode = (next: ThemeMode) => { setModeState(next); void AsyncStorage.setItem(KEY, next); };
  return <Context.Provider value={{ mode, theme, setMode }}>{children}</Context.Provider>;
}

export function useAppTheme() {
  const value = useContext(Context);
  if (!value) throw new Error("Theme provider is missing");
  return value;
}
