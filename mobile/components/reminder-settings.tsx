import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";

const KEY = "seif-study-morning-reminder-v1";
export function ReminderSettings() {
  useAppTheme();
  const styles = buildStyles();
  const [notificationId, setNotificationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { AsyncStorage.getItem(KEY).then(value => setNotificationId(value)).catch(() => setError("تعذّر تحميل إعداد التذكير.")).finally(() => setLoading(false)); }, []);
  async function toggle() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      if (notificationId) {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
        await AsyncStorage.removeItem(KEY);
        setNotificationId(null);
      } else {
        const result = await Notifications.requestPermissionsAsync();
        if (!result.granted) { setError("اسمح بإشعارات التطبيق من إعدادات الجهاز لتشغيل التذكير."); return; }
        await Notifications.setNotificationChannelAsync("study-reminders", { name: "تذكيرات المذاكرة", importance: Notifications.AndroidImportance.DEFAULT, sound: "default" });
        const id = await Notifications.scheduleNotificationAsync({
          content: { title: "صباح الخير · Seif Study", body: "افتح صفحة اليوم وشوف حصصك والواجبات وخطة المذاكرة.", sound: "default" },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 7, minute: 0, channelId: "study-reminders" },
        });
        try { await AsyncStorage.setItem(KEY, id); } catch (cause) { await Notifications.cancelScheduledNotificationAsync(id); throw cause; }
        setNotificationId(id);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذّر حفظ التذكير."); }
    finally { setBusy(false); }
  }
  return <View style={styles.card}><Text style={styles.heading}>تنبيهات المذاكرة</Text><Text style={styles.note}>تذكير يومي الساعة ٧ صباحًا حسب توقيت الموبايل. افتح صفحة اليوم عشان تشوف الملخص الحالي وخطة المذاكرة.</Text>
    {loading ? <ActivityIndicator color={colors.primary} /> : <Pressable disabled={busy} onPress={() => void toggle()} style={[styles.button, busy && styles.disabled]}><Text style={styles.buttonText}>{notificationId ? "إيقاف التذكير الصباحي" : "تشغيل التذكير الصباحي"}</Text></Pressable>}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
  </View>;
}
function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 15, gap: 12 },
  heading: { color: colors.foreground, fontSize: 17, fontWeight: "800", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 22 },
  button: { backgroundColor: colors.primarySoft, borderRadius: 15, padding: 12, alignItems: "center" },
  buttonText: { color: colors.primary, fontWeight: "800" },
  disabled: { opacity: 0.45 }, error: { color: colors.error, textAlign: "right" },
}); }
