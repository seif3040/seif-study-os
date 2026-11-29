import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import { Page, Card, Action, Field, State, useUI } from "@/components/native-ui";
import { trpc } from "@/lib/trpc";
import { plannerDays, plannerToday, plannerWeekday, shiftPlannerDay, slotOccurs } from "@shared/studyPlanner";
export default function Schedule() {
 const { colors } = useTheme(); const ui = useUI();

  const utils = trpc.useUtils();
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const [day, setDay] = useState(plannerToday());
  const [name, setName] = useState("");
  const [start, setStart] = useState("16:00");
  const [end, setEnd] = useState("17:00");
  const [subjectId, setSubjectId] = useState<number>();
  const [attendanceSlot, setAttendanceSlot] = useState<string>();
  const refresh = () => { void utils.planner.list.invalidate(); void utils.dashboard.invalidate(); };
  const save = trpc.planner.saveSlot.useMutation({ onSuccess: () => { setName(""); refresh(); } });
  const attend = trpc.planner.attend.useMutation({ onSuccess: () => { setAttendanceSlot(undefined); refresh(); } });
  const finish = trpc.planner.finishStudy.useMutation({ onSuccess: refresh });
  const reopen = trpc.planner.reopenStudy.useMutation({ onSuccess: refresh });
  const remove = trpc.planner.removeSlot.useMutation({ onSuccess: refresh });
  const subjects = [...new Map((plan.data?.rows ?? []).map(row => [row.subject.id, row.subject])).values()];
  const slots = planner.data?.slots.filter(slot => slotOccurs(slot, day)) ?? [];
  const sessions = planner.data?.studySessions?.filter(item => item.day === day) ?? [];
  return <Page title="جدول المذاكرة" refresh={refresh} refreshing={planner.isRefetching}>
    <View style={ui.chips}>{[-1,0,1,2,3,4,5].map(offset => { const date = shiftPlannerDay(plannerToday(),offset); return <Pressable key={date} onPress={() => setDay(date)}><Text style={[ui.link, day === date && { textDecorationLine: "underline" }]}>{plannerDays[plannerWeekday(date)]} {date.slice(5)}</Text></Pressable>; })}</View>
    <Action title="مصادر الدروس والمدرسين" onPress={()=>router.push("/sources")}/><Action title="اقتراح خطة مذاكرة النهارده" onPress={()=>router.push("/daily-plan")}/>
    <State loading={planner.isLoading} error={planner.error} retry={() => void planner.refetch()} />
    {slots.map(slot => <Card key={slot.id}><Text style={ui.heading}>{slot.title}</Text><Text style={ui.muted}>{slot.start} — {slot.end}</Text>
      <Text style={ui.muted}>{planner.data?.attendance.some(row => row.slotId === slot.id && row.day === day) ? "تم تسجيل الحضور" : "لم يُسجّل الحضور"}</Text>
      <Action title="تسجيل الحضور واختيار الدرس" onPress={() => { setAttendanceSlot(slot.id); setSubjectId(slot.subjectId); }} />
      {attendanceSlot === slot.id && (plan.data?.rows ?? []).filter(row => row.lesson && (!subjectId || row.subject.id === subjectId)).map(row => row.lesson && <Action key={row.lesson.id} title={row.lesson.title} disabled={attend.isPending} onPress={() => attend.mutate({ slotId: slot.id, day, lessonIds: [row.lesson!.id] })} />)}
      <Pressable onPress={() => Alert.alert("حذف الموعد", slot.title, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => remove.mutate({ id: slot.id }) }])}><Text style={ui.link}>حذف الموعد</Text></Pressable>
    </Card>)}
    {sessions.map(item => <Card key={item.id}><Text style={ui.heading}>{item.title}</Text><Text style={ui.muted}>{item.start} — {item.end}</Text><Action disabled={finish.isPending || reopen.isPending} title={item.done ? "إعادة فتح" : "تمت المذاكرة"} onPress={() => item.done ? reopen.mutate({ id: item.id }) : finish.mutate({ id: item.id })} /></Card>)}
    {!planner.isLoading && !planner.error && !slots.length && !sessions.length && <Text style={ui.muted}>مفيش مواعيد في اليوم ده.</Text>}
    <Card><Text style={ui.heading}>إضافة موعد أسبوعي</Text><Field value={name} onChangeText={setName} maxLength={200} placeholder="اسم الدرس أو الموعد" />
      <View style={ui.chips}>{subjects.map(subject => <Pressable key={subject.id} onPress={() => setSubjectId(subject.id)}><Text style={[ui.link, subjectId === subject.id && { textDecorationLine: "underline" }]}>{subject.title}</Text></Pressable>)}</View>
      <Text style={ui.muted}>اليوم: {plannerDays[plannerWeekday(day)]}</Text><Field value={start} onChangeText={setStart} placeholder="البداية 16:00" /><Field value={end} onChangeText={setEnd} placeholder="النهاية 17:00" />
      <Action title="احفظ الموعد" disabled={!name.trim() || save.isPending || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end) || start >= end} onPress={() => save.mutate({ slot: { id: Crypto.randomUUID(), weekday: plannerWeekday(day), title: name.trim(), start, end, ...(subjectId ? { subjectId } : {}) }, allowOverlap: false })} />
    </Card>
  </Page>;
}
