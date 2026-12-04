import { createContext, useContext, useState, useEffect, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors } from "@/constants/theme";

export type ThemeMode = "system" | "light" | "dark";
const KEY = "seif-study-appearance-v1";
const light = { primary: "#0f766e", primarySoft: "#d9f5ef", background: "#f6fbfa", surface: "#ffffff", foreground: "#13201f", muted: "#60716e", border: "#d7e8e4", success: "#15803d", warning: "#b45309", error: "#be123c" };
const dark = { primary: "#5eead4", primarySoft: "#164b48", background: "#071815", surface: "#132923", foreground: "#edfdf6", muted: "#aec7be", border: "#2d5349", success: "#86efac", warning: "#fbbf24", error: "#fda4af" };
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
