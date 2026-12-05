import { useAppTheme } from "@/lib/app-theme";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { useMobileAuth } from "@/hooks/use-mobile-auth";
import { trpc } from "@/lib/trpc";
import { StudyTrash } from "@/components/study-trash";
import { ReminderSettings } from "@/components/reminder-settings";
import * as FileSystem from "expo-file-system/legacy";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { Alert } from "react-native";

const KEY = "seif-study-mobile-preferences-v1";
type Preferences = { focusMinutes: number };
const initial: Preferences = { focusMinutes: 45 };

export default function SettingsScreen() {
  const { theme, mode, setMode } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const { signOut } = useMobileAuth();
  const utils = trpc.useUtils();
  const account = trpc.auth.me.useQuery();
  const rates = trpc.economy.rates.useQuery(undefined, { enabled: account.data?.role === "admin" });
  const catalog = trpc.rewards.list.useQuery(undefined, { enabled: account.data?.role === "admin" });
  const setRate = trpc.economy.setRate.useMutation({ onSuccess: () => utils.economy.rates.invalidate(), onError: cause => setError(cause.message) });
  const setPrice = trpc.economy.setRewardPrice.useMutation({ onSuccess: () => utils.rewards.list.invalidate(), onError: cause => setError(cause.message) });
  const backups = trpc.backup.daily.useQuery();
  const createBackup = trpc.backup.keepDaily.useMutation({ onSuccess: () => utils.backup.daily.invalidate(), onError: cause => setError(cause.message) });
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const createAccount = trpc.accounts.create.useMutation({ onSuccess: () => { setName(""); setEmail(""); setPassword(""); setError(""); }, onError: cause => setError(cause.message) });
  const exportBackup = trpc.backup.export.useMutation();
  const downloadBackup = trpc.backup.downloadDaily.useMutation();
  const restoreBackup = trpc.backup.restore.useMutation();
  async function shareJson(name: string, content: string) {
    if (!FileSystem.documentDirectory || !await Sharing.isAvailableAsync()) throw new Error("مشاركة الملفات غير متاحة على هذا الجهاز.");
    const uri = FileSystem.documentDirectory + name;
    await FileSystem.writeAsStringAsync(uri, content, { encoding: FileSystem.EncodingType.UTF8 });
    await Sharing.shareAsync(uri, { mimeType: "application/json", dialogTitle: "حفظ نسخة المذاكرة" });
  }
  async function exportNow() {
    try { const result = await exportBackup.mutateAsync(); await shareJson(`seif-study-${result.exportedAt.slice(0, 10)}.json`, JSON.stringify(result)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تصدير النسخة."); }
  }
  async function restoreFromFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      if ((result.assets[0].size ?? 0) > 2_500_000) throw new Error("الملف أكبر من الحد المسموح (2.5 ميجابايت).");
      const raw = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const preview = await restoreBackup.mutateAsync({ raw, preview: true });
      const missing = preview.summary.reduce((sum, item) => sum + item.missing, 0);
      Alert.alert("مراجعة الاسترجاع", `سيرجع ${missing} سجلًا ناقصًا، وتبقى سجلاتك الحالية.`, [
        { text: "إلغاء", style: "cancel" },
        { text: "استرجاع", onPress: () => { void restoreBackup.mutateAsync({ raw, preview: false }).then(() => utils.invalidate()).catch(cause => setError(cause.message)); } },
      ]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر قراءة النسخة."); }
  }
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { AsyncStorage.getItem(KEY).then(raw => { if (raw) setValue({ ...initial, ...JSON.parse(raw) }); }).catch(() => setError("تعذر تحميل الإعدادات المحفوظة.")).finally(() => setReady(true)); }, []);
  async function update(next: Preferences) {
    setValue(next);
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); setError(""); }
    catch { setError("تعذر حفظ الإعدادات على هذا الجهاز."); }
  }
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>الإعدادات</Text><Text style={styles.subtitle}>تُحفظ هذه التفضيلات على هذا الجهاز.</Text>
    {!ready ? <ActivityIndicator color={colors.primary} /> : <>
      <View style={styles.card}><Text style={styles.heading}>مدة جلسة التركيز</Text><Text style={styles.detail}>المدة الحالية: {value.focusMinutes} دقيقة</Text><View style={styles.row}>{[25, 45, 50, 60].map(minutes => <Pressable key={minutes} onPress={() => void update({ ...value, focusMinutes: minutes })} style={[styles.choice, value.focusMinutes === minutes && styles.active]}><Text style={[styles.choiceText, value.focusMinutes === minutes && styles.activeText]}>{minutes} د</Text></Pressable>)}</View><Pressable onPress={() => router.push("/(tabs)/focus")} style={styles.button}><Text style={styles.buttonText}>افتح مؤقّت التركيز</Text></Pressable></View>
      <View style={styles.card}><Text style={styles.heading}>المظهر</Text><Text style={styles.detail}>الحالي: {theme === "dark" ? "داكن" : "فاتح"}</Text><View style={styles.row}>{([{ id: "system", label: "حسب الجهاز" }, { id: "light", label: "فاتح" }, { id: "dark", label: "داكن" }] as const).map(item => <Pressable key={item.id} onPress={() => setMode(item.id)} style={[styles.choice, mode === item.id && styles.active]}><Text style={[styles.choiceText, mode === item.id && styles.activeText]}>{item.label}</Text></Pressable>)}</View></View>
      <View style={styles.card}><Text style={styles.heading}>الحساب</Text><Text style={styles.detail}>{account.data?.name ?? ""} · {account.data?.email ?? ""}</Text></View>
      <ReminderSettings />
      <StudyTrash />
      <View style={styles.card}><Text style={styles.heading}>النسخ الاحتياطي</Text><Text style={styles.detail}>النسخ محفوظة على حسابك في الخادم.</Text><Pressable disabled={createBackup.isPending} onPress={() => createBackup.mutate()} style={styles.button}><Text style={styles.buttonText}>حفظ نسخة اليوم</Text></Pressable><Pressable disabled={exportBackup.isPending} onPress={() => void exportNow()} style={styles.button}><Text style={styles.buttonText}>تنزيل نسخة JSON</Text></Pressable><Pressable disabled={restoreBackup.isPending} onPress={() => void restoreFromFile()} style={styles.button}><Text style={styles.buttonText}>استرجاع نسخة محفوظة</Text></Pressable>{(backups.data ?? []).slice(0, 8).map(item => <Pressable key={item.id} disabled={downloadBackup.isPending} onPress={() => void downloadBackup.mutateAsync({ backupId: item.id }).then(result => shareJson(`seif-study-${result.day}.json`, result.archive)).catch(cause => setError(cause.message))}><Text style={styles.detail}>تنزيل نسخة {item.day}</Text></Pressable>)}</View>
      {account.data?.role === "admin" ? <View style={styles.card}><Text style={styles.heading}>إضافة حساب مستقل</Text><TextInput value={name} onChangeText={setName} placeholder="الاسم" style={styles.input} /><TextInput value={email} onChangeText={setEmail} placeholder="البريد الإلكتروني" keyboardType="email-address" autoCapitalize="none" style={styles.input} /><TextInput value={password} onChangeText={setPassword} placeholder="كلمة مرور 12 حرفًا على الأقل" secureTextEntry style={styles.input} /><Pressable disabled={!name.trim() || !email.trim() || password.length < 12 || createAccount.isPending} onPress={() => createAccount.mutate({ name: name.trim(), email: email.trim(), password })} style={styles.button}><Text style={styles.buttonText}>إنشاء الحساب</Text></Pressable></View> : null}
      {account.data?.role === "admin" ? <View style={styles.card}>
        <Text style={styles.heading}>مكافآت الأنشطة</Text><Text style={styles.detail}>حدد عدد Coins لكل نشاط. الصفر يوقف مكافأته.</Text>
        {rates.isError ? <Pressable onPress={() => void rates.refetch()}><Text style={styles.back}>إعادة تحميل المكافآت</Text></Pressable> : null}
        {(rates.data ?? []).map(item => <PriceEditor key={item.key} label={`${item.group} · ${item.label}`} amount={item.amount} min={0} onSave={amount => setRate.mutateAsync({ key: item.key, amount }).then(() => {})} />)}
      </View> : null}
      {account.data?.role === "admin" ? <View style={styles.card}>
        <Text style={styles.heading}>أسعار الهدايا</Text>
        {catalog.isError ? <Pressable onPress={() => void catalog.refetch()}><Text style={styles.back}>إعادة تحميل الهدايا</Text></Pressable> : null}
        {[...(catalog.data?.items ?? []), ...(catalog.data?.archived ?? [])].map(item => <PriceEditor key={item.id} label={item.title + (item.active ? "" : " · مؤرشفة")} amount={item.cost} min={1} onSave={cost => setPrice.mutateAsync({ rewardId: item.id, cost }).then(() => {})} />)}
      </View> : null}
      <View style={styles.card}><Text style={styles.heading}>الحساب</Text><Text style={styles.detail}>إدارة تسجيل الدخول لهذا الجهاز.</Text><Pressable onPress={async () => { await signOut(); router.replace("/login"); }} style={styles.logout}><Text style={styles.logoutText}>تسجيل الخروج</Text></Pressable></View>
    </>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </ScrollView></ScreenContainer>;
}
function PriceEditor({ label, amount, min, onSave }: { label: string; amount: number; min: number; onSave: (value: number) => Promise<void> }) {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const [value, setValue] = useState(String(amount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setValue(String(amount)); }, [amount]);
  const parsed = Number(value);
  const valid = value.trim() !== "" && /^\d+$/.test(value) && Number.isSafeInteger(parsed) && parsed >= min && parsed <= 1_000_000 && parsed !== amount;
  return <View style={styles.priceRow}><Text style={styles.detail}>{label}</Text><View style={styles.row}>
    <TextInput value={value} onChangeText={setValue} keyboardType="number-pad" style={[styles.input, styles.priceInput]} accessibilityLabel={`${label} بالكوينز`} />
    <Pressable disabled={!valid || saving} onPress={() => { setSaving(true); setError(""); void onSave(parsed).catch(cause => setError(cause instanceof Error ? cause.message : "تعذر الحفظ.")).finally(() => setSaving(false)); }} style={[styles.button, (!valid || saving) && { opacity: 0.45 }]}><Text style={styles.buttonText}>حفظ</Text></Pressable>
  </View>{error ? <Text style={styles.error}>{error}</Text> : null}</View>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ input: { borderWidth: 1, borderColor: colors.border, borderRadius: 21, padding: 10, textAlign: "right", color: colors.foreground }, content: { padding: 20, paddingBottom: 45, gap: 12 }, back: { color: colors.primary, textAlign: "right", fontWeight: "800" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 10 }, subtitle: { color: colors.muted, textAlign: "right" }, card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 15, gap: 13 }, heading: { color: colors.foreground, textAlign: "right", fontWeight: "800" }, detail: { color: colors.muted, textAlign: "right", lineHeight: 20 }, priceRow: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 8 }, priceInput: { minWidth: 94 }, row: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, choice: { backgroundColor: colors.primarySoft, padding: 11, borderRadius: 21 }, active: { backgroundColor: colors.primary }, choiceText: { color: colors.primary, fontWeight: "800" }, activeText: { color: colors.buttonForeground }, button: { backgroundColor: colors.primary, padding: 12, borderRadius: 21, alignItems: "center" }, buttonText: { color: colors.buttonForeground, fontWeight: "800" }, logout: { borderColor: colors.error, borderWidth: 1, borderRadius: 21, padding: 12, alignItems: "center" }, logoutText: { color: colors.error, fontWeight: "800" }, error: { color: colors.error, textAlign: "right" } }); }
