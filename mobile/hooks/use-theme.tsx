import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { defaultTheme, resolveTheme, type ThemeId, type ThemeColors } from "@/constants/theme";
type ThemeState = { themeId: ThemeId; colors: ThemeColors; dark: boolean; ready: boolean; saveError: boolean; setThemeId: (id: ThemeId) => void };
const Context = createContext<ThemeState | null>(null);
export function ThemeProvider({ children }: PropsWithChildren) {
 const [themeId, setId] = useState<ThemeId>(defaultTheme.id), [ready, setReady] = useState(false), [saveError, setSaveError] = useState(false);
 const queue = useRef(Promise.resolve());
 useEffect(() => { let live = true; AsyncStorage.getItem("seif-study-theme").then(id => { if(live) setId(resolveTheme(id).id); }).catch(() => {}).finally(() => { if(live) setReady(true); }); return () => {live=false}; }, []);
 const value = useMemo(() => ({themeId,colors:resolveTheme(themeId).colors,dark:resolveTheme(themeId).mode==="dark",ready,saveError,
 setThemeId(id: ThemeId) { setId(id);setSaveError(false);queue.current=queue.current.catch(()=>{}).then(()=>AsyncStorage.setItem("seif-study-theme",id)).catch(()=>setSaveError(true)); }
 }),[themeId,ready,saveError]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useTheme() { const value=useContext(Context); if(!value)throw Error("Missing ThemeProvider");return value; }
