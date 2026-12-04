import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { localUuid } from "@/lib/local-id";
import { trpc } from "@/lib/trpc";
import { ExamResultRow, normalizeExamValue, parseExamCsv, validExamResult } from "@/lib/exam-results-csv";

const todayInCairo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export default function ExamResultsImportScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const auth = trpc.auth.me.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const exams = trpc.exams.list.useQuery();
  const readImage = trpc.exams.readResultsImage.useMutation();
  const [rows, setRows] = useState<ExamResultRow[]>([]);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const subjects = new Map((plan.data?.rows ?? []).map(item => [normalizeExamValue(item.subject.title), item.subject.id]));
  const duplicate = (row: ExamResultRow, existing = exams.data ?? []) => {
    const subject = subjects.get(normalizeExamValue(row.subject));
    return existing.some(item => (item.exam.subjectId === subject || normalizeExamValue(item.subject ?? "") === normalizeExamValue(row.subject)) &&
      normalizeExamValue(item.exam.title) === normalizeExamValue(row.title) &&
      item.attempts.some(attempt => attempt.date === row.day && attempt.score === Math.round(+row.correct * 100 / +row.total)));
  };
  const edit = (key: string, patch: Partial<ExamResultRow>) => setRows(previous => previous.map(row => row.key === key ? { ...row, ...patch } : row));

  async function chooseCsv() {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "text/plain", "*/*"], copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      if ((picked.assets[0].size ?? 0) > 256_000) throw new Error("اختار ملف CSV أصغر من ٢٥٦ كيلوبايت.");
      setRows(parseExamCsv(await FileSystem.readAsStringAsync(picked.assets[0].uri)));
      setMessage("راجع النتائج قبل الحفظ.");
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "تعذّر قراءة ملف CSV."); }
  }
  async function chooseImage() {
    setReading(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ["image/png", "image/jpeg", "image/webp"], copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      const file = picked.assets[0];
      if ((file.size ?? 0) > 2_000_000) throw new Error("اختار صورة أصغر من ٢ ميجابايت.");
      const mime = file.mimeType ?? (file.name.toLowerCase().endsWith(".png") ? "image/png" : file.name.toLowerCase().endsWith(".webp") ? "image/webp" : "image/jpeg");
      if (!["image/png", "image/jpeg", "image/webp"].includes(mime)) throw new Error("الصورة لازم تكون PNG أو JPG أو WebP.");
      const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
      const extracted = await readImage.mutateAsync({ image: `data:${mime};base64,${base64}` });
      setRows(extracted.map(item => ({ ...item, key: localUuid(), selected: false })));
      setMessage(extracted.length ? "راجع كل نتيجة وحدد اللي عايز تحفظه." : "مفيش نتائج واضحة في الصورة.");
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "تعذّر قراءة الصورة."); }
    finally { setReading(false); }
  }
  async function save() {
    if (!auth.data || !exams.data || saving) return;
    setSaving(true);
    let saved = 0;
    try {
      let existing = await utils.client.exams.list.query();
      for (const row of rows.filter(item => item.selected && validExamResult(item, subjects, todayInCairo()))) {
        if (duplicate(row, existing)) continue;
        const subjectId = subjects.get(normalizeExamValue(row.subject))!;
        const match = existing.find(item => !item.exam.archivedAt && item.exam.subjectId === subjectId && normalizeExamValue(item.exam.title) === normalizeExamValue(row.title));
        const exam = match?.exam ?? await utils.client.exams.create.mutate({ title: row.title.trim(), subjectId });
        await utils.client.exams.syncAttempt.mutate({ ownerId: auth.data.id, key: localUuid(), examId: exam.id, totalQuestions: +row.total, correctAnswers: +row.correct, takenOn: row.day, completedAt: Math.min(Date.now(), +new Date(`${row.day}T12:00:00+02:00`)), difficulty: "medium", missedTopics: [] });
        saved++;
        existing = await utils.client.exams.list.query();
      }
      setMessage(`اتحفظ ${saved} نتيجة جديدة.`);
    } catch (cause) { setMessage(`اتحفظ ${saved} نتيجة قبل التوقف. ${cause instanceof Error ? cause.message : "حصل خطأ."}`); }
    finally { await Promise.all([utils.exams.list.invalidate(), utils.analytics.invalidate()]); setSaving(false); }
  }
  const ready = !!auth.data && !!exams.data && !saving && !reading && rows.some(row => row.selected && validExamResult(row, subjects, todayInCairo()) && !duplicate(row));
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.link}>رجوع للامتحانات</Text></Pressable>
    <Text style={styles.title}>استيراد نتائج الامتحانات</Text>
    <Text style={styles.detail}>من ملف CSV أو صورة لجدول الدرجات. الصورة تُرسل لخدمة قراءة النتائج المستخدمة في الموقع.</Text>
    <Text selectable style={styles.code}>title,subject,date,correct,total</Text>
    <View style={styles.actions}><Button title="اختيار ملف CSV" onPress={() => void chooseCsv()} disabled={saving || reading} /><Button title="قراءة صورة" onPress={() => void chooseImage()} disabled={saving || reading} /></View>
    {(reading || saving) && <ActivityIndicator color={colors.primary} />}
    {!!message && <Text accessibilityRole="alert" style={styles.detail}>{message}</Text>}
    {rows.map(row => <View key={row.key} style={styles.card}>
      <View style={styles.actions}><Switch value={row.selected} disabled={saving} onValueChange={selected => edit(row.key, { selected })} /><Text style={styles.detail}>{duplicate(row) ? "موجودة بالفعل" : validExamResult(row, subjects, todayInCairo()) ? "جاهزة للحفظ" : "راجع البيانات"}</Text></View>
      {([ ["title", "اسم الامتحان"], ["subject", "المادة"], ["day", "التاريخ YYYY-MM-DD"], ["correct", "الإجابات الصحيحة"], ["total", "إجمالي الأسئلة"] ] as const).map(([key, label]) => <View key={key}><Text style={styles.detail}>{label}</Text><TextInput value={row[key]} editable={!saving} onChangeText={value => edit(row.key, { [key]: value })} style={styles.input} keyboardType={key === "correct" || key === "total" ? "number-pad" : "default"} /></View>)}
    </View>)}
    {!!rows.length && <Text style={styles.detail}>هتتحسب نقاط الامتحانات كالمعتاد، والصعوبة هتتسجل متوسط.</Text>}
    <Button title="حفظ النتائج المحددة" disabled={!ready} onPress={() => void save()} />
  </ScrollView></ScreenContainer>;
}
function Button({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{title}</Text></Pressable>;
}
let styles = buildStyles(); let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20, paddingBottom: 50, gap: 12 }, title: { fontSize: 25, fontWeight: "900", color: colors.foreground, textAlign: "right" }, detail: { color: colors.muted, textAlign: "right", lineHeight: 22 }, link: { color: colors.primary, textAlign: "right" }, code: { color: colors.foreground, backgroundColor: colors.surface, padding: 12, textAlign: "left" }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", alignItems: "center", gap: 10 }, card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, padding: 14, borderRadius: 21, gap: 10 }, input: { borderWidth: 1, borderColor: colors.border, color: colors.foreground, padding: 10, borderRadius: 9, textAlign: "right" }, button: { backgroundColor: colors.primary, padding: 12, borderRadius: 21, alignItems: "center" }, buttonText: { color: colors.buttonForeground, fontWeight: "800" }, disabled: { opacity: 0.5 } }); }
