import { useRef, useState } from "react";
import * as Speech from "expo-speech";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";
type Message = { role: "user" | "assistant"; content: string };
export default function AssistantScreen() {
 const { colors } = useTheme(); const s = buildStyles(colors);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [consent, setConsent] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const chat = trpc.ai.chat.useMutation();
  async function send() {
    if (!message.trim() || chat.isPending) return;
    const next = [...messages, { role: "user" as const, content: message.trim() }];
    const response = await chat.mutateAsync({ messages: next.slice(-12) });
    const content = typeof response === "string" ? response : JSON.stringify(response);
    setMessages([...next, { role: "assistant", content }]);
    setMessage("");
  }
  function requestSend() {
    if (consent) { void send().catch(() => {}); return; }
    Alert.alert("محادثة سيفي", "الرسالة هتتبعت لخدمة الذكاء الاصطناعي الموجودة على حسابك عبر OpenRouter.", [
      { text: "إلغاء", style: "cancel" },
      { text: "ابعت", onPress: () => { setConsent(true); void send().catch(() => {}); } },
    ]);
  }
  return <ScreenContainer><ScrollView ref={scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
    <Pressable onPress={() => { void Speech.stop(); router.back(); }}><Text style={s.back}>رجوع</Text></Pressable>
    <Text style={s.title}>سيفي</Text><Text style={s.subtitle}>مساعد المذاكرة على نفس حسابك.</Text>
    {messages.length === 0 && <Text style={s.subtitle}>قولّي محتاج تفهم إيه أو نراجع إيه سوا.</Text>}
    {messages.map((item, i) => <View key={i} style={[s.bubble, item.role === "user" && s.user]}><Text selectable style={s.text}>{item.content}</Text>{item.role === "assistant" && <Pressable onPress={() => Speech.speak(item.content, { language: "ar-EG" })}><Text style={s.back}>اسمع الرد</Text></Pressable>}</View>)}
    <TextInput testID="assistant-message" value={message} onChangeText={setMessage} maxLength={5000} multiline placeholder="اكتب لسيفي…" style={s.input} />
    <Pressable accessibilityRole="button" disabled={!message.trim() || chat.isPending} onPress={requestSend} style={s.button}>{chat.isPending ? <ActivityIndicator color="white" /> : <Text style={s.buttonText}>إرسال</Text>}</Pressable>
  </ScrollView></ScreenContainer>;
}
const buildStyles = (colors: ThemeColors) => StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 40 }, back: { color: colors.primary, textAlign: "right", fontWeight: "700", paddingVertical: 8 },
  title: { fontSize: 30, fontWeight: "900", color: colors.foreground, textAlign: "right" }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 24 },
  bubble: { padding: 16, borderRadius: 18, backgroundColor: colors.surface }, user: { backgroundColor: colors.primarySoft }, text: { color: colors.foreground, textAlign: "right", lineHeight: 25, fontSize: 16 },
  input: { minHeight: 100, textAlignVertical: "top", borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 14, textAlign: "right", fontSize: 16 },
  button: { minHeight: 48, padding: 14, alignItems: "center", backgroundColor: colors.primary, borderRadius: 14 }, buttonText: { color: colors.primaryForeground, fontWeight: "800" },
});
