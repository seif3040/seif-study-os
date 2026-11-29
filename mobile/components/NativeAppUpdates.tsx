import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import { ActivityIndicator, Alert, AppState, Modal, NativeModules, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { UPDATE_FEED, isNewerVersion, parseUpdateFeed, type UpdateFeed } from "@/lib/update-feed";
type Bridge = { getVersion(): Promise<{ version: string; versionCode: number }>; canInstall(): Promise<boolean>; openInstallPermission(): Promise<boolean>; verifyApk(uri: string, hash: string, code: number): Promise<boolean>; install(uri: string, hash: string, code: number): Promise<boolean> };
const native = NativeModules.SeifNativeUpdates as Bridge | undefined;
const READY = "seif-native-update-ready";
const Updates = createContext({ check() {}, version: "" });
type Stage = "available" | "downloading" | "verifying" | "ready" | "permission" | "installing" | "error";
function destination(code: number) { if (!FileSystem.cacheDirectory) throw new Error("مساحة التنزيل غير متاحة."); return FileSystem.cacheDirectory + "updates/seif-study-" + code + ".apk"; }
function errorText(error: unknown) { return error instanceof Error ? error.message : "تعذّر إكمال التحديث. جرّب تاني."; }
export function NativeAppUpdates({ children }: PropsWithChildren) {
 const { colors } = useTheme(); const s = buildStyles(colors);

 const [version, setVersion] = useState("");
 const [feed, setFeed] = useState<UpdateFeed | null>(null);
 const [visible, setVisible] = useState(false);
 const [stage, setStage] = useState<Stage>("available");
 const [received, setReceived] = useState(0);
 const [error, setError] = useState("");
 const [checking, setChecking] = useState(false);
 const task = useRef<FileSystem.DownloadResumable | null>(null);
 const checkLock = useRef(false);
 const offered = useRef(0);
 const lastCheck = useRef(0);
 const attempt = useRef(0);
 const lastProgress = useRef(0);
 const currentStage = useRef(stage); currentStage.current = stage;

 async function check(manual = false) {
  if (!native || checkLock.current || task.current) {
   if (manual && !native) Alert.alert("التحديثات", "ميزة التحديث مش متاحة في النسخة دي.");
   return;
  }
  checkLock.current = true; setChecking(true);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
   const installed = await native.getVersion(); setVersion(installed.version);
   const response = await fetch(UPDATE_FEED + "?check=" + Math.floor(Date.now() / 60000), { signal: controller.signal, headers: { Accept: "application/json" } });
   if (!response.ok) { if (response.status === 404 && !manual) return; throw new Error("تعذّر فحص التحديثات. راجع الإنترنت وحاول تاني."); }
   const available = parseUpdateFeed(await response.json()); lastCheck.current = Date.now();
   if (!isNewerVersion(available.versionCode, installed.versionCode)) {
    await AsyncStorage.removeItem(READY);
    if (FileSystem.cacheDirectory) await FileSystem.deleteAsync(FileSystem.cacheDirectory + "updates", { idempotent: true }).catch(() => {});
    if (manual) Alert.alert("التحديثات", "أنت على آخر إصدار.");
    return;
   }
   if (!manual && offered.current === available.versionCode) return;
   offered.current = available.versionCode;
   let ready = false;
   const stored = await AsyncStorage.getItem(READY);
   if (stored) { try { const previous = parseUpdateFeed(JSON.parse(stored)); if (previous.versionCode === available.versionCode && previous.sha256 === available.sha256) ready = (await FileSystem.getInfoAsync(destination(available.versionCode))).exists; } catch {} }
   setFeed(available); setStage(ready ? "ready" : "available"); setError(""); setVisible(true);
  } catch (err) { if (manual) Alert.alert("التحديثات", errorText(err)); }
  finally { clearTimeout(timeout); checkLock.current = false; setChecking(false); }
 }
 useEffect(() => {
  void native?.getVersion().then(info => setVersion(info.version)).catch(() => {});
  void check();
  const listener = AppState.addEventListener("change", state => {
   if (state !== "active") return;
   if (["permission", "installing"].includes(currentStage.current)) setStage("ready");
   else if (Date.now() - lastCheck.current > 21600000) void check();
  });
  return () => { listener.remove(); attempt.current++; void task.current?.pauseAsync().catch(() => {}); };
 }, []);

 async function download() {
  if (!feed || !native || task.current) return;
  const id = ++attempt.current; setError("");
  try {
   if (await FileSystem.getFreeDiskStorageAsync() < feed.size * 2 + 64000000) throw new Error("المساحة مش كفاية للتنزيل والتثبيت. فضّي مساحة وحاول تاني.");
   const uri = destination(feed.versionCode);
   await FileSystem.makeDirectoryAsync(FileSystem.cacheDirectory + "updates", { intermediates: true });
   await FileSystem.deleteAsync(uri, { idempotent: true });
   if (id !== attempt.current) return;
   setReceived(0); setStage("downloading");
   const current = FileSystem.createDownloadResumable(feed.url, uri, {}, progress => {
    if (id !== attempt.current || (Date.now() - lastProgress.current < 180 && progress.totalBytesWritten < feed.size)) return;
    lastProgress.current = Date.now(); setReceived(progress.totalBytesWritten);
   });
   task.current = current;
   const result = await current.downloadAsync();
   if (id !== attempt.current) return;
   if (!result || result.status !== 200) throw new Error("التنزيل ما كملش. جرّب تاني.");
   const info = await FileSystem.getInfoAsync(result.uri);
   if (!info.exists || info.size !== feed.size) throw new Error("الملف ناقص. نزّل التحديث من جديد.");
   setStage("verifying");
   await native.verifyApk(result.uri, feed.sha256, feed.versionCode);
   if (id !== attempt.current) return;
   await AsyncStorage.setItem(READY, JSON.stringify(feed));
   setReceived(feed.size); setStage("ready");
  } catch (err) { if (id === attempt.current) { setError(errorText(err)); setStage("error"); } }
  finally { if (id === attempt.current) task.current = null; }
 }
 async function cancel() {
  attempt.current++;
  try { await task.current?.pauseAsync(); } catch {}
  task.current = null;
  if (feed) await FileSystem.deleteAsync(destination(feed.versionCode), { idempotent: true }).catch(() => {});
  setStage("available"); setVisible(false);
 }
 async function install() {
  if (!feed || !native) return;
  try {
   if (!await native.canInstall()) {
    Alert.alert("إذن تثبيت التحديث", "أندرويد محتاج موافقتك لـ Seif Study عشان يفتح مُثبّت التحديثات. اسمح للتطبيق من الشاشة اللي هتفتح، وارجع واضغط تثبيت. مش هنوقّف حماية الموبايل.", [
     { text: "بعد شوية", style: "cancel" },
     { text: "افتح الإذن", onPress: () => { setStage("permission"); void native.openInstallPermission().catch(err => { setError(errorText(err)); setStage("error"); }); } },
    ]);
    return;
   }
   setStage("installing");
   await native.install(destination(feed.versionCode), feed.sha256, feed.versionCode);
  } catch (err) { setError(errorText(err)); setStage("error"); }
 }
 const busy = ["downloading", "verifying", "installing"].includes(stage);
 const percent = feed ? Math.min(100, Math.floor(received * 100 / feed.size)) : 0;
 return <Updates.Provider value={{ check: () => void check(true), version: checking ? "جارٍ الفحص…" : version }}>{children}
  <Modal visible={visible && !!feed} animationType="slide" onRequestClose={() => { if (!busy) setVisible(false); }}><SafeAreaView style={s.screen}><ScrollView contentContainerStyle={s.content}>
   <Text style={s.title}>تحديث Seif Study</Text><Text style={s.text}>إصدار {feed?.version} · {((feed?.size ?? 0) / 1048576).toFixed(1)} ميجابايت</Text><Text style={s.text}>{feed?.releaseNotes}</Text>
   {stage === "available" && <Text style={s.note}>التنزيل هيتم جوّه التطبيق. التثبيت بيحتاج تأكيدك في شاشة أندرويد.</Text>}
   {stage === "downloading" && <><Text testID="update-progress" style={s.percent}>{percent}٪</Text><View style={s.track}><View style={[s.fill, { width: (percent + "%") as `${number}%` }]} /></View><Text style={s.note}>{(received / 1048576).toFixed(1)} / {((feed?.size ?? 0) / 1048576).toFixed(1)} ميجابايت</Text><Pressable onPress={() => void cancel()}><Text style={s.link}>إلغاء التنزيل</Text></Pressable></>}
   {stage === "verifying" && <><ActivityIndicator color={colors.primary} /><Text style={s.text}>بنتحقق من سلامة الملف وتوقيعه…</Text></>}
   {stage === "ready" && <Text style={s.text}>التحديث جاهز. اضغط تثبيت عشان تفتح شاشة أندرويد.</Text>}
   {stage === "permission" && <Text style={s.text}>بعد السماح لـ Seif Study من شاشة أندرويد، ارجع واضغط تثبيت.</Text>}
   {stage === "installing" && <><ActivityIndicator color={colors.primary} /><Text style={s.text}>كمّل التثبيت من شاشة أندرويد.</Text></>}
   {error ? <Text style={s.error}>{error}</Text> : null}
   {["available", "error"].includes(stage) && <Pressable accessibilityRole="button" onPress={() => void download()} style={s.button}><Text style={s.white}>{stage === "error" ? "إعادة التنزيل" : "تحميل التحديث"}</Text></Pressable>}
   {["ready", "permission"].includes(stage) && <Pressable accessibilityRole="button" onPress={() => void install()} style={s.button}><Text style={s.white}>تثبيت التحديث</Text></Pressable>}
   {!busy && <Pressable accessibilityRole="button" onPress={() => setVisible(false)}><Text style={s.link}>بعد شوية</Text></Pressable>}
  </ScrollView></SafeAreaView></Modal>
 </Updates.Provider>;
}
export function useNativeAppUpdates() { return useContext(Updates); }
const buildStyles = (colors: ThemeColors) => StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, content: { padding: 24, gap: 20, flexGrow: 1, justifyContent: "center" }, title: { fontSize: 28, fontWeight: "900", color: colors.foreground, textAlign: "right" }, text: { fontSize: 17, lineHeight: 27, color: colors.foreground, textAlign: "right" }, note: { fontSize: 15, lineHeight: 24, color: colors.muted, textAlign: "right" }, percent: { fontSize: 38, color: colors.primary, fontWeight: "900", textAlign: "center" }, track: { height: 12, borderRadius: 8, backgroundColor: colors.border, overflow: "hidden" }, fill: { height: 12, backgroundColor: colors.primary }, button: { padding: 16, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center" }, white: { color: colors.primaryForeground, fontSize: 17, fontWeight: "800" }, link: { padding: 12, color: colors.primary, textAlign: "center", fontWeight: "800", fontSize: 16 }, error: { color: colors.error, textAlign: "right", lineHeight: 24 } });
