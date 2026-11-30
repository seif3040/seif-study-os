import {videoSubjectNames,type VideoSubject} from "@shared/lessonSources";
import { useEffect, useRef, useState } from "react";
import { AppState, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import * as DocumentPicker from "expo-document-picker";
import { WebView } from "react-native-webview";
import { router, useLocalSearchParams } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
export default function VideoScreen() {
 const { colors } = useTheme(); const s = buildStyles(colors);

  const params = useLocalSearchParams<{ url?: string;subject?:string;resume?:string }>();
  const subject:VideoSubject=params.subject&&params.subject in videoSubjectNames?params.subject as VideoSubject:"other";
  const current=trpc.video.current.useQuery({subject},{enabled:params.resume==="1"});
  const restored=useRef<number|null>(null),seek=useRef(0);
  const externalTimer=trpc.video.setExternalTimer.useMutation();
  const [external,setExternal]=useState(false);
  const [url, setUrl] = useState(params.url ?? "");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState<{ uri: string; direct: boolean } | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [manualRunning, setManualRunning] = useState(false);
  const start = trpc.video.start.useMutation();
  const local = trpc.video.startLocal.useMutation();
  const end = trpc.video.end.useMutation();
  const heartbeat = trpc.video.heartbeat.useMutation();
  const saveNote = trpc.video.createNote.useMutation({ onSuccess: () => setNote("") });
  const player = useVideoPlayer(source?.direct ? source.uri : null, p => { p.timeUpdateEventInterval = 1; });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const {status}=useEvent(player,"statusChange",{status:player.status});
  useEffect(()=>{const d=current.data;if(!d||restored.current===d.id)return;restored.current=d.id;setSessionId(d.id);setTitle(d.lessonTitle??"");setUrl(d.videoUrl);setExternal(d.sourceMode==="external");setManualRunning(Boolean(d.timerRunning));seek.current=d.lastPlaybackPosition??0;setSource({uri:d.videoUrl,direct:/\\.(mp4|m3u8|webm|mpd)([?#]|$)/i.test(d.videoUrl)});},[current.data]);
  useEffect(()=>{if(status==="readyToPlay"&&source?.direct&&seek.current>0){player.currentTime=seek.current;seek.current=0;}},[status,source?.direct,player]);
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => { const listener = AppState.addEventListener("change", state => setActive(state === "active")); return () => listener.remove(); }, []);
  useEffect(() => {
    if (!sessionId) return;
    const beat = () => heartbeat.mutate({ sessionId, active: active && (source?.direct ? isPlaying : manualRunning), ...(source?.direct ? { playbackPosition: Math.max(0, player.currentTime) } : {}) });
    beat(); const timer = setInterval(beat, 15000);
    return () => clearInterval(timer);
  }, [sessionId, active, isPlaying, manualRunning, source?.direct]);
  useEffect(() => () => { if (sessionId) heartbeat.mutate({ sessionId, active: false }); }, [sessionId]);
  async function open() {
    let parsed: URL;
    try { parsed = new URL(url); if (parsed.protocol !== "https:") throw new Error(); } catch { Alert.alert("الرابط", "اكتب رابط فيديو أو منصة يبدأ بـ https://"); return; }
    const result = await start.mutateAsync({ videoUrl: parsed.href, lessonTitle: title || undefined, subject, requestedMode: "auto" });
    setSessionId(result.id);setExternal(result.sourceMode==="external");setManualRunning(Boolean(result.timerRunning));
    setSource({ uri: parsed.href, direct: /\.(mp4|m3u8|webm|mpd)([?#]|$)/i.test(parsed.href) });
  }
  async function pick() {
    const result = await DocumentPicker.getDocumentAsync({ type: "video/*", copyToCacheDirectory: false });
    if (result.canceled) return;
    const asset = result.assets[0];
    const session = await local.mutateAsync({ lessonTitle: title || asset.name, subject });
    setSessionId(session.id); setSource({ uri: asset.uri, direct: true });
  }
  async function close() {
    if (sessionId) await end.mutateAsync({ sessionId });
    player.pause(); setSource(null); setSessionId(null); setManualRunning(false);
  }
  return <ScreenContainer><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => { player.pause(); router.back(); }}><Text style={s.back}>رجوع</Text></Pressable>
    <Text style={s.title}>فيديو المذاكرة</Text>
    {!source ? <>
      <TextInput value={title} onChangeText={setTitle} maxLength={220} placeholder="عنوان الدرس" style={s.input} />
      <TextInput value={url} onChangeText={setUrl} placeholder="https:// رابط الفيديو أو المنصة" autoCapitalize="none" keyboardType="url" style={s.input} />
      <Pressable disabled={start.isPending || !url.trim()} onPress={() => void open().catch(() => {})} style={s.button}><Text style={s.white}>افتح داخل التطبيق</Text></Pressable>
      <Pressable disabled={local.isPending} onPress={() => void pick().catch(() => {})} style={s.secondary}><Text style={s.back}>اختار فيديو من الموبايل</Text></Pressable>
    </> : <>
      {source.direct ? <VideoView player={player} style={s.player} nativeControls allowsFullscreen allowsPictureInPicture /> :
      <View style={s.web}><WebView source={{ uri: source.uri }} originWhitelist={["https://*"]} onShouldStartLoadWithRequest={request => request.url === "about:blank" || request.url.startsWith("https://")} javaScriptEnabled domStorageEnabled allowsFullscreenVideo setSupportMultipleWindows={false} onError={() => Alert.alert("تعذّر عرض المنصة", "قد تمنع المنصة التشغيل داخل التطبيقات. جرّب رابط فيديو مباشر أو ملف محفوظ.")} /></View>}
      {!source.direct && <><Text style={s.hint}>شغّل الفيديو واضغط بدء تسجيل المشاهدة. أوقف التسجيل لو وقّفت الفيديو.</Text><Pressable disabled={externalTimer.isPending} onPress={()=>{if(external&&sessionId)externalTimer.mutate({sessionId,running:!manualRunning},{onSuccess:r=>setManualRunning(Boolean(r.session.timerRunning))});else setManualRunning(value=>!value)}} style={s.button}><Text style={s.white}>{manualRunning ? "إيقاف تسجيل المشاهدة" : "بدء تسجيل المشاهدة"}</Text></Pressable></>}
      <TextInput value={note} onChangeText={setNote} maxLength={30000} multiline placeholder="ملاحظة على الدرس…" style={s.input} />
      <Pressable disabled={!note.trim() || saveNote.isPending} onPress={() => sessionId && saveNote.mutate({ sessionId, title: title || "ملاحظة فيديو", content: note, ...(source.direct ? { timestampSeconds: Math.floor(player.currentTime) } : {}) })} style={s.secondary}><Text style={s.back}>احفظ الملاحظة</Text></Pressable>
      <Pressable disabled={end.isPending} onPress={() => void close().catch(() => {})} style={s.button}><Text style={s.white}>إنهاء وحفظ الجلسة</Text></Pressable>
    </>}
  </ScrollView></ScreenContainer>;
}
const buildStyles = (colors: ThemeColors) => StyleSheet.create({ content: { padding: 20, gap: 14, paddingBottom: 40 }, back: { textAlign: "right", color: colors.primary, fontWeight: "800", paddingVertical: 6 }, title: { fontSize: 29, fontWeight: "900", color: colors.foreground, textAlign: "right" }, input: { backgroundColor: colors.surface, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 12, textAlign: "right", fontSize: 16, color: colors.foreground }, button: { minHeight: 48, backgroundColor: colors.primary, borderRadius: 12, padding: 14, alignItems: "center" }, white: { color: colors.primaryForeground, fontWeight: "800" }, secondary: { borderRadius: 12, backgroundColor: colors.primarySoft, padding: 12, alignItems: "center" }, player: { width: "100%", height: 230, backgroundColor: "black" }, web: { height: 440, borderRadius: 12, overflow: "hidden" }, hint: { color: colors.muted, textAlign: "right", lineHeight: 23 } });
