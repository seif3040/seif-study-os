import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

export function DailyStudyDetails() {
  useAppTheme();
  const styles = buildStyles();
  const analytics = trpc.analytics.overview.useQuery();
  const utils = trpc.useUtils();
  const [showAll, setShowAll] = useState(false);
  const [values, setValues] = useState<Record<number, string>>({});
  const correction = trpc.pomodoro.correctMinutes.useMutation({
    onSuccess: async () => { await utils.analytics.overview.invalidate(); },
    onError: cause => Alert.alert("تعذّر تعديل مدة الجلسة", cause.message),
  });
  const days = analytics.data?.daily ?? [];
  return <View style={styles.card}><Text style={styles.heading}>تفاصيل المذاكرة اليومية</Text>
    {(showAll ? days : days.slice(0, 7)).map(day => <View key={String(day.day)} style={styles.row}>
      <Text style={styles.label}>{String(day.day).slice(0, 10)} · {Math.round(Number(day.minutes))} دقيقة</Text>
      <Text style={styles.note}>{Number(day.lessons)} درس · {Number(day.tasks)} مهمة · {Number(day.events)} نشاط</Text>
      {(day.sessions ?? []).length ? <Text style={styles.note}>التداخل المخصوم: {Math.round(day.overlapMinutes ?? 0)} دقيقة</Text> : null}
      {(day.sessions ?? []).map(session => { const value = values[session.id] ?? String(Math.max(1, Math.round(session.minutes))); const minutes = Number(value); const valid = /^\d+$/.test(value) && Number.isInteger(minutes) && minutes >= 1 && minutes <= 720 && minutes !== Math.round(session.minutes); return <View key={session.id} style={styles.session}><Text style={styles.note}>{session.kind === "video_block" ? "فيديو مذاكرة" : session.kind.startsWith("pomodoro") ? "بومودورو" : "مذاكرة"} · {new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }).format(new Date(session.at))} · {Math.round(session.minutes)} دقيقة</Text>{session.kind === "pomodoro_complete" ? <View style={styles.edit}><TextInput accessibilityLabel="مدة الجلسة بالدقائق" keyboardType="number-pad" value={value} onChangeText={next => setValues(previous => ({ ...previous, [session.id]: next }))} style={styles.input} /><Pressable disabled={!valid || correction.isPending} onPress={() => correction.mutate({ eventId: session.id, minutes })} style={[styles.action, (!valid || correction.isPending) && styles.disabled]}><Text style={styles.actionText}>عدّل</Text></Pressable></View> : null}</View>; })}
    </View>)}
    {days.length > 7 ? <Pressable onPress={() => setShowAll(!showAll)}><Text style={styles.link}>{showAll ? "اعرض أيام أقل" : "اعرض كل الأيام"}</Text></Pressable> : null}
  </View>;
}

function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 16, gap: 12 },
  heading: { color: colors.foreground, fontSize: 19, fontWeight: "900", textAlign: "right" },
  row: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 7 },
  label: { color: colors.foreground, fontWeight: "800", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", lineHeight: 22 },
  session: { backgroundColor: colors.primarySoft, borderRadius: 14, padding: 9, gap: 5 },
  edit: { flexDirection: "row-reverse", gap: 8, alignItems: "center" },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: 10, backgroundColor: colors.surface, color: colors.foreground, minWidth: 75, padding: 7, textAlign: "center" },
  action: { backgroundColor: colors.primary, borderRadius: 10, padding: 10 },
  actionText: { color: colors.buttonForeground, fontWeight: "800" },
  disabled: { opacity: 0.45 },
  link: { color: colors.primary, textAlign: "right", fontWeight: "800" },
}); }
