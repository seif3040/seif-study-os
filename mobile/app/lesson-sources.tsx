import { useAppTheme } from "@/lib/app-theme";
import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

type SourceDraft = {
  subject: string; platform: string; teacherName: string;
  delivery: "online" | "in_person" | "hybrid";
  role: "primary" | "review" | "support";
  url: string; location: string; weeklyPlan: string; notes: string;
};
const blank: SourceDraft = { subject: "", platform: "", teacherName: "", delivery: "online", role: "primary", url: "", location: "", weeklyPlan: "", notes: "" };
const deliveryLabels = { online: "أونلاين", in_person: "حضوري", hybrid: "مختلط" };
const roleLabels = { primary: "مصدر أساسي", review: "مراجعة", support: "دعم" };

export default function LessonSourcesScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const query = trpc.lessonSources.list.useQuery();
  const [form, setForm] = useState<SourceDraft>(blank);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const refresh = () => utils.lessonSources.list.invalidate();
  const failed = (cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذر حفظ المصدر.");
  const reset = () => { setForm(blank); setEditingId(null); setShowForm(false); setError(""); };
  const create = trpc.lessonSources.create.useMutation({ onSuccess: async () => { reset(); await refresh(); }, onError: failed });
  const update = trpc.lessonSources.update.useMutation({ onSuccess: async () => { reset(); await refresh(); }, onError: failed });
  const remove = trpc.lessonSources.delete.useMutation({ onSuccess: refresh, onError: failed });
  const seed = trpc.lessonSources.seedDefaults.useMutation({ onSuccess: refresh, onError: failed });
  const set = <K extends keyof SourceDraft>(key: K, value: SourceDraft[K]) => setForm(previous => ({ ...previous, [key]: value }));
  const valid = !!(form.subject.trim() && form.platform.trim() && form.teacherName.trim()) && (!form.url.trim() || /^https?:\/\/\S+$/i.test(form.url.trim()));
  const submit = () => {
    const payload = { subject: form.subject.trim(), platform: form.platform.trim(), teacherName: form.teacherName.trim(), delivery: form.delivery, role: form.role, url: form.url.trim() || undefined, location: form.location.trim() || undefined, weeklyPlan: form.weeklyPlan.trim() || undefined, notes: form.notes.trim() || undefined };
    if (editingId !== null) update.mutate({ ...payload, sourceId: editingId, active: query.data?.find(item => item.id === editingId)?.active ?? true });
    else create.mutate(payload);
  };

  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>مصادر الدروس</Text>
    <Text style={styles.subtitle}>المدرسون والمنصات وخطة المتابعة لكل مادة.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Action label={showForm ? "إغلاق النموذج" : "إضافة مصدر"} onPress={() => showForm ? reset() : setShowForm(true)} />
    {showForm ? <View style={styles.card}>
      <Field label="المادة" value={form.subject} onChange={value => set("subject", value)} maxLength={80} />
      <Field label="اسم المدرس" value={form.teacherName} onChange={value => set("teacherName", value)} maxLength={180} />
      <Field label="المنصة أو مكان الدرس" value={form.platform} onChange={value => set("platform", value)} maxLength={180} />
      <Field label="الرابط (اختياري)" value={form.url} onChange={value => set("url", value)} maxLength={768} />
      <Text style={styles.label}>طريقة الدراسة</Text><View style={styles.actions}>{(["online", "in_person", "hybrid"] as const).map(value => <Action key={value} label={deliveryLabels[value]} selected={form.delivery === value} onPress={() => set("delivery", value)} />)}</View>
      <Text style={styles.label}>دور المصدر</Text><View style={styles.actions}>{(["primary", "review", "support"] as const).map(value => <Action key={value} label={roleLabels[value]} selected={form.role === value} onPress={() => set("role", value)} />)}</View>
      <Field label="الخطة الأسبوعية (اختياري)" value={form.weeklyPlan} onChange={value => set("weeklyPlan", value)} maxLength={255} />
      <Field label="المكان (اختياري)" value={form.location} onChange={value => set("location", value)} maxLength={255} />
      <Field label="ملاحظات (اختياري)" value={form.notes} onChange={value => set("notes", value)} maxLength={5000} multiline />
      {form.url.trim() && !/^https?:\/\/\S+$/i.test(form.url.trim()) ? <Text style={styles.error}>اكتب رابطًا يبدأ بـ https:// أو http://</Text> : null}
      <Action label={editingId === null ? "حفظ المصدر" : "حفظ التعديل"} disabled={!valid || create.isPending || update.isPending} onPress={submit} />
    </View> : null}
    {query.isLoading ? <ActivityIndicator color={colors.primary} /> : query.isError ? <Action label="إعادة تحميل المصادر" onPress={() => query.refetch()} /> : !query.data?.length ? <View style={styles.card}><Text style={styles.empty}>لا توجد مصادر دروس بعد.</Text><Action label="إضافة المصادر الافتراضية" disabled={seed.isPending} onPress={() => seed.mutate()} /></View> : query.data.map(item => <View key={item.id} style={styles.card}>
      <Text style={styles.cardTitle}>{item.teacherName}</Text><Text style={styles.muted}>{item.subject} · {item.platform}</Text>
      <Text style={styles.muted}>{deliveryLabels[item.delivery]} · {roleLabels[item.role]}{!item.active ? " · غير نشط" : ""}</Text>
      {item.weeklyPlan ? <Text style={styles.muted}>{item.weeklyPlan}</Text> : null}
      {item.location ? <Text style={styles.muted}>{item.location}</Text> : null}
      {item.notes ? <Text style={styles.note}>{item.notes}</Text> : null}
      <View style={styles.actions}>
        {item.url ? <Action label="فتح المصدر" onPress={() => Linking.openURL(item.url!)} /> : null}
        <Action label="تعديل" onPress={() => { setEditingId(item.id); setForm({ subject: item.subject, platform: item.platform, teacherName: item.teacherName, delivery: item.delivery, role: item.role, url: item.url ?? "", location: item.location ?? "", weeklyPlan: item.weeklyPlan ?? "", notes: item.notes ?? "" }); setShowForm(true); }} />
        <Action label="حذف" onPress={() => Alert.alert("حذف المصدر؟", `سيتم حذف «${item.teacherName}» نهائيًا.`, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => remove.mutate({ sourceId: item.id }) }])} />
      </View>
    </View>)}
  </ScrollView></ScreenContainer>;
}

function Field({ label, value, onChange, maxLength, multiline }: { label: string; value: string; onChange: (value: string) => void; maxLength: number; multiline?: boolean }) {
  return <TextInput value={value} onChangeText={onChange} maxLength={maxLength} multiline={multiline} placeholder={label} placeholderTextColor={colors.muted} style={[styles.input, multiline && styles.multiline]} />;
}
function Action({ label, onPress, disabled, selected }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.actionText, selected && styles.selectedText]}>{label}</Text></Pressable>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({
  content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 12 }, subtitle: { color: colors.muted, textAlign: "right", marginBottom: 6 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 14, gap: 9 }, cardTitle: { color: colors.foreground, textAlign: "right", fontWeight: "900", fontSize: 17 }, muted: { color: colors.muted, textAlign: "right" }, note: { color: colors.foreground, textAlign: "right", lineHeight: 22 }, label: { color: colors.foreground, textAlign: "right", fontWeight: "800" },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right" }, multiline: { minHeight: 80, textAlignVertical: "top" }, actions: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  action: { backgroundColor: colors.primarySoft, borderRadius: 21, paddingHorizontal: 12, paddingVertical: 10 }, actionText: { color: colors.primary, fontWeight: "800" }, selected: { backgroundColor: colors.primary }, selectedText: { color: colors.buttonForeground }, disabled: { opacity: 0.45 }, empty: { color: colors.muted, textAlign: "center" }, error: { color: "#b91c1c", textAlign: "right" },
}); }
