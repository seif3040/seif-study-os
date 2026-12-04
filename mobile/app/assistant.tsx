import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import * as Speech from "expo-speech";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function AssistantScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("أنا سيفي، قولّي عايز تعمل إيه في المذاكرة؟");
  const plan = trpc.personalAssistant.plan.useMutation({ onSuccess: result => { setReply(result.reply); setMessage(""); } });
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹ رجوع</Text></Pressable><Text style={styles.title}>سيفي</Text><Text style={styles.subtitle}>مساعدك الشخصي بالمصري، وبيفتكر محادثاتك على نفس الحساب.</Text><View style={styles.avatar}><Text style={styles.avatarText}>س</Text></View><View style={styles.bubble}><Text style={styles.bubbleText}>{reply}</Text><Pressable onPress={() => Speech.speak(reply, { language: "ar-EG", rate: 0.95 })} style={styles.speak}><Text style={styles.speakText}>🔊 اسمع الرد</Text></Pressable></View><TextInput value={message} onChangeText={setMessage} multiline placeholder="قولّي أعملك إيه؟" placeholderTextColor={colors.muted} style={styles.input} /><Pressable disabled={!message.trim() || plan.isPending} onPress={() => plan.mutate({ request: message })} style={[styles.primary, !message.trim() && styles.disabled]}>{plan.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>ابعت لسيفي</Text>}</Pressable><Text style={styles.note}>الأوامر اللي بتغيّر مهامك هتطلب تأكيد قبل التنفيذ.</Text></ScrollView></ScreenContainer>;
}

let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20, paddingBottom: 40 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800", fontSize: 16 }, title: { color: colors.foreground, textAlign: "right", fontSize: 34, fontWeight: "900", marginTop: 18 }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 22, marginTop: 6 }, avatar: { width: 62, height: 62, backgroundColor: colors.primary, borderRadius: 22, alignItems: "center", justifyContent: "center", alignSelf: "flex-end", marginTop: 30 }, avatarText: { color: "#fff", fontSize: 30, fontWeight: "900" }, bubble: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 17, marginTop: 10 }, bubbleText: { color: colors.foreground, textAlign: "right", lineHeight: 24, fontSize: 16 }, speak: { alignSelf: "flex-end", backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 10, paddingVertical: 7, marginTop: 10 }, speakText: { color: colors.primary, fontWeight: "800", fontSize: 12 }, input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 15, minHeight: 100, color: colors.foreground, textAlign: "right", marginTop: 16, textAlignVertical: "top", fontSize: 16 }, primary: { backgroundColor: colors.primary, borderRadius: 21, padding: 15, alignItems: "center", marginTop: 12 }, primaryText: { color: colors.buttonForeground, fontWeight: "900", fontSize: 16 }, disabled: { opacity: 0.45 }, note: { color: colors.muted, textAlign: "right", marginTop: 12, fontSize: 12 },
}); }
