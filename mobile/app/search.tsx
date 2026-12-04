import { useAppTheme } from "@/lib/app-theme";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

export default function SearchScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => { const timer = setTimeout(() => setQuery(text.trim()), 220); return () => clearTimeout(timer); }, [text]);
  const results = trpc.workspaceSearch.useQuery({ query }, { enabled: query.length >= 2 });
  const data = results.data;
  const groups = data ? [
    { title: "المواد", rows: data.subjects.map(row => ({ ...row, detail: "", route: `/plan?subject=${row.id}` })) },
    { title: "الدروس", rows: data.lessons.map(row => ({ ...row, detail: row.subject, route: `/lesson/${row.id}` })) },
    { title: "المهام", rows: data.tasks.map(row => ({ ...row, detail: row.date, route: `/task/${row.id}` })) },
    { title: "الامتحانات", rows: data.exams.map(row => ({ ...row, detail: row.subject, route: `/exam-prep/${row.id}` })) },
    { title: "محادثات المساعد", rows: data.chats.map(row => ({ ...row, detail: "", route: "/assistant" })) },
  ].filter(group => group.rows.length) : [];
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>ابحث في مذاكرتك</Text>
    <TextInput value={text} onChangeText={setText} maxLength={100} autoFocus placeholder="مادة، درس، مهمة، امتحان أو محادثة…" placeholderTextColor={colors.muted} style={styles.input} />
    {query.length < 2 ? <Text style={styles.hint}>اكتب حرفين على الأقل.</Text> : results.isFetching ? <ActivityIndicator color={colors.primary} /> : results.isError ? <Pressable onPress={() => results.refetch()}><Text style={styles.error}>تعذر البحث. اضغط لإعادة المحاولة.</Text></Pressable> : !groups.length ? <Text style={styles.hint}>مفيش نتائج مطابقة.</Text> : groups.map(group => <View key={group.title} style={styles.group}>
      <Text style={styles.section}>{group.title}</Text>
      {group.rows.map(row => <Pressable key={row.id} accessibilityRole="button" onPress={() => router.push(row.route as never)} style={styles.result}><Text style={styles.resultTitle}>{row.title}</Text>{row.detail ? <Text style={styles.detail}>{row.detail}</Text> : null}</Pressable>)}
    </View>)}
  </ScrollView></ScreenContainer>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 45, gap: 12 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 14 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, color: colors.foreground, textAlign: "right" }, hint: { color: colors.muted, textAlign: "center", padding: 20 }, error: { color: colors.error, textAlign: "right", padding: 15 },
  group: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, overflow: "hidden" }, section: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 17, padding: 14 }, result: { borderTopWidth: 1, borderTopColor: colors.border, padding: 14 }, resultTitle: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, detail: { color: colors.muted, textAlign: "right", marginTop: 4 },
}); }
