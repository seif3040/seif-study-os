import { useAppTheme } from "@/lib/app-theme";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { colors } from "@/constants/theme";
import { trpc } from "@/lib/trpc";

const weekdays = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];
const keyFor = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
const monthLabel = (date: Date) => new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric" }).format(date);
const dateLabel = (key: string) => new Intl.DateTimeFormat("ar-EG", { dateStyle: "full" }).format(new Date(key + "T12:00:00"));

export default function CalendarScreen() {
  const { theme } = useAppTheme();
  if (stylesTheme !== theme) { styles = buildStyles(); stylesTheme = theme; }
  const utils = trpc.useUtils();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(() => keyFor(new Date()));
  const [showAll, setShowAll] = useState(false);
  const [title, setTitle] = useState("");
  const dates = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
    return Array.from({ length: 42 }, (_, index) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + index));
  }, [month]);
  const range = useMemo(() => ({ from: dates[0], to: new Date(dates[41].getFullYear(), dates[41].getMonth(), dates[41].getDate() + 1) }), [dates]);
  const calendar = trpc.calendar.list.useQuery(range);
  const planner = trpc.planner.list.useQuery();
  const reviews = trpc.studyPlan.reviews.useQuery();
  const create = trpc.calendar.create.useMutation({ onSuccess: async () => { setTitle(""); await utils.calendar.list.invalidate(); } });
  const rows = [
    ...(calendar.data?.tasks ?? []).map(item => ({ key: `task-${item.id}`, title: item.title, type: "مهمة", date: item.deadline })),
    ...(calendar.data?.exams ?? []).map(item => ({ key: `exam-${item.id}`, title: item.title, type: "امتحان", date: item.scheduledAt })),
    ...(calendar.data?.goals ?? []).map(item => ({ key: `goal-${item.id}`, title: item.title, type: "هدف", date: item.deadline })),
    ...(calendar.data?.events ?? []).map(item => ({ key: `event-${item.id}`, title: item.title, type: "تاريخ مهم", date: item.startsAt })),
  ];
  for (const date of dates) {
    const day = keyFor(date);
    for (const slot of planner.data?.slots ?? []) {
      if ((slot.onlyDay ? slot.onlyDay === day : slot.weekday === date.getDay() && slot.dateOverrides?.[day] !== false) && (!slot.everyOtherWeekFrom || (Date.parse(`${day}T12:00:00Z`) - Date.parse(`${slot.everyOtherWeekFrom}T12:00:00Z`)) >= 0 && Math.floor((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${slot.everyOtherWeekFrom}T12:00:00Z`)) / 604800000) % 2 === 0)) {
        rows.push({ key: `class-${slot.id}-${day}`, title: slot.title, type: `Class ${slot.start}–${slot.end}`, date: new Date(`${day}T12:00:00`) });
      }
    }
  }
  for (const item of reviews.data ?? []) {
    const day = typeof item.day === "string" ? item.day.slice(0, 10) : "";
    if (day) rows.push({ key: `review-${item.id}`, title: item.title, type: "Review", date: new Date(`${day}T12:00:00`) });
  }
  rows.sort((a, b) => new Date(a.date ?? 0).getTime() - new Date(b.date ?? 0).getTime());
  const selectedRows = rows.filter(row => row.date && keyFor(new Date(row.date)) === selected);
  const dots = new Set(rows.filter(row => row.date).map(row => keyFor(new Date(row.date!))));
  function moveMonth(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setSelected(keyFor(next));
    setShowAll(false);
  }
  function choose(date: Date) {
    setSelected(keyFor(date));
    setShowAll(false);
    if (date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear()) setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  }
  const eventDate = new Date(selected + "T12:00:00");
  const visibleRows = showAll ? rows : selectedRows;
  return <ScreenContainer><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={styles.back}>رجوع</Text></Pressable>
    <Text style={styles.title}>التقويم والجدول اليومي</Text>
    <Text style={styles.subtitle}>اختار يومًا لمشاهدة المهام والامتحانات والمواعيد، وسجّل تواريخك المهمة.</Text>
    <View style={styles.create}><TextInput value={title} onChangeText={setTitle} maxLength={200} placeholder="اسم تاريخ مهم" placeholderTextColor={colors.muted} style={styles.input} /><Pressable disabled={!title.trim() || create.isPending} onPress={() => create.mutate({ title: title.trim(), startsAt: eventDate, eventType: "custom" })} style={[styles.primary, (!title.trim() || create.isPending) && styles.disabled]}><Text style={styles.primaryText}>{create.isPending ? "جارٍ الحفظ" : "أضف"}</Text></Pressable></View>
    <View style={styles.calendar}><View style={styles.monthNav}><Pressable onPress={() => moveMonth(1)} style={styles.nav}><Text style={styles.navText}>›</Text></Pressable><Text style={styles.month}>{monthLabel(month)}</Text><Pressable onPress={() => moveMonth(-1)} style={styles.nav}><Text style={styles.navText}>‹</Text></Pressable></View><View style={styles.grid}>{weekdays.map((day, index) => <Text key={index} style={styles.weekday}>{day}</Text>)}{dates.map(date => { const key = keyFor(date); const selectedDay = selected === key && !showAll; const inMonth = date.getMonth() === month.getMonth(); return <Pressable accessibilityRole="button" accessibilityState={{ selected: selectedDay }} key={key} onPress={() => choose(date)} style={[styles.day, selectedDay && styles.selectedDay, !inMonth && styles.outside]}><Text style={[styles.dayNumber, selectedDay && styles.selectedText]}>{new Intl.NumberFormat("ar-EG").format(date.getDate())}</Text>{dots.has(key) ? <View style={[styles.dot, selectedDay && styles.selectedDot]} /> : <View style={styles.dotPlaceholder} />}</Pressable>; })}</View><View style={styles.quick}><Pressable onPress={() => choose(new Date())} style={styles.quickButton}><Text style={styles.quickText}>اليوم</Text></Pressable><Pressable onPress={() => setShowAll(value => !value)} style={[styles.quickButton, showAll && styles.activeQuick]}><Text style={[styles.quickText, showAll && styles.selectedText]}>{showAll ? "عرض اليوم" : "كل الشهر"}</Text></Pressable></View></View>
    <Text style={styles.section}>{showAll ? `مواعيد الشهر · ${monthLabel(month)}` : dateLabel(selected)}</Text>
    {calendar.isLoading ? <ActivityIndicator color={colors.primary} /> : calendar.isError ? <Pressable onPress={() => calendar.refetch()}><Text style={styles.empty}>تعذر تحميل التقويم. اضغط لإعادة المحاولة.</Text></Pressable> : visibleRows.length ? visibleRows.map(row => <View key={row.key} style={styles.row}><View style={styles.body}><Text style={styles.rowTitle}>{row.title}</Text><Text style={styles.muted}>{row.type} · {row.date ? new Date(row.date).toLocaleDateString("ar-EG") : "بدون موعد"}</Text></View><Text style={styles.dotLarge}>•</Text></View>) : <Text style={styles.empty}>{showAll ? "مفيش مواعيد في الشهر ده." : "مفيش عناصر مسجلة لليوم ده."}</Text>}
    <View style={styles.summary}><Text style={styles.summaryText}>جلسات تركيز مكتملة في الفترة: {calendar.data?.sessions.length ?? 0}</Text><Pressable onPress={() => router.push("/(tabs)/focus")}><Text style={styles.focusLink}>ابدأ جلسة تركيز</Text></Pressable></View>
  </ScrollView></ScreenContainer>;
}
let styles = buildStyles();
let stylesTheme: "light" | "dark" = "light";
function buildStyles() { return StyleSheet.create({ content: { padding: 20, paddingBottom: 50, gap: 10 }, back: { color: colors.primary, fontWeight: "800", textAlign: "right" }, title: { color: colors.foreground, fontSize: 34, fontWeight: "900", textAlign: "right", marginTop: 10 }, subtitle: { color: colors.muted, textAlign: "right", lineHeight: 21, marginBottom: 5 }, create: { flexDirection: "row-reverse", gap: 8 }, input: { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 12, color: colors.foreground, textAlign: "right" }, primary: { backgroundColor: colors.primary, borderRadius: 21, paddingHorizontal: 16, justifyContent: "center" }, primaryText: { color: colors.buttonForeground, fontWeight: "900" }, disabled: { opacity: 0.5 }, calendar: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 12, gap: 10 }, monthNav: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }, month: { color: colors.foreground, fontSize: 17, fontWeight: "900" }, nav: { backgroundColor: colors.primarySoft, width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 21 }, navText: { color: colors.primary, fontWeight: "900", fontSize: 24, lineHeight: 26 }, grid: { flexDirection: "row-reverse", flexWrap: "wrap" }, weekday: { width: "14.2857%", textAlign: "center", color: colors.muted, fontWeight: "800", paddingVertical: 7 }, day: { width: "14.2857%", minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 9 }, selectedDay: { backgroundColor: colors.primary }, outside: { opacity: 0.42 }, dayNumber: { color: colors.foreground, fontWeight: "700" }, selectedText: { color: colors.buttonForeground }, dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, marginTop: 3 }, selectedDot: { backgroundColor: "#fff" }, dotPlaceholder: { width: 5, height: 5, marginTop: 3 }, quick: { flexDirection: "row-reverse", gap: 8 }, quickButton: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 }, activeQuick: { backgroundColor: colors.primary }, quickText: { color: colors.primary, fontWeight: "800" }, section: { color: colors.foreground, fontSize: 18, fontWeight: "900", textAlign: "right", marginTop: 11 }, row: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 13, flexDirection: "row-reverse", alignItems: "center", gap: 9 }, body: { flex: 1 }, rowTitle: { color: colors.foreground, fontWeight: "800", textAlign: "right" }, muted: { color: colors.muted, textAlign: "right", marginTop: 4, fontSize: 12 }, dotLarge: { color: colors.primary, fontSize: 25 }, empty: { color: colors.muted, textAlign: "center", padding: 24 }, summary: { backgroundColor: colors.primarySoft, padding: 13, borderRadius: 21, gap: 8 }, summaryText: { color: colors.primary, textAlign: "right", fontWeight: "800" }, focusLink: { color: colors.primary, textAlign: "right", textDecorationLine: "underline" } }); }
