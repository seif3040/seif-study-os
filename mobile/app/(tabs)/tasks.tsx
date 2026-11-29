import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Page, Card, Action, Field, State, useUI } from "@/components/native-ui";
import { trpc } from "@/lib/trpc";
import { plannerToday } from "@shared/studyPlanner";
export default function TasksScreen() {
 const { colors } = useTheme(); const ui = useUI();

  const utils = trpc.useUtils();
  const tasks = trpc.tasks.list.useQuery();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [day, setDay] = useState(plannerToday());
  const [priority, setPriority] = useState<"urgent" | "medium" | "low">("medium");
  const [edit, setEdit] = useState<number>();
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  function refresh() { void utils.tasks.list.invalidate(); void utils.dashboard.invalidate(); }
  function saved() { setTitle(""); setDescription(""); setEdit(undefined); refresh(); }
  const create = trpc.tasks.create.useMutation({ onSuccess: saved });
  const update = trpc.tasks.update.useMutation({ onSuccess: saved });
  const complete = trpc.tasks.complete.useMutation({ onSuccess: refresh });
  const reopen = trpc.tasks.reopen.useMutation({ onSuccess: refresh });
  const remove = trpc.tasks.delete.useMutation({ onSuccess: refresh });
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
  return <Page title="المهام" refresh={refresh} refreshing={tasks.isRefetching}>
    <Card><Text style={ui.heading}>{edit ? "تعديل المهمة" : "مهمة جديدة"}</Text><Field testID="task-title" value={title} onChangeText={setTitle} placeholder="المطلوب تعمله" maxLength={200} /><Field value={description} onChangeText={setDescription} multiline placeholder="تفاصيل اختيارية" maxLength={2000} /><Field value={day} onChangeText={setDay} placeholder="YYYY-MM-DD" />
      <View style={ui.chips}>{(["urgent","medium","low"] as const).map(value => <Pressable key={value} onPress={() => setPriority(value)}><Text style={[ui.link, priority === value && { textDecorationLine: "underline" }]}>{value === "urgent" ? "عاجل" : value === "medium" ? "متوسط" : "منخفض"}</Text></Pressable>)}</View>
      <Action title={edit ? "حفظ التعديل" : "إضافة المهمة"} disabled={!title.trim() || !validDay || create.isPending || update.isPending} onPress={() => { const input = { title: title.trim(), description, scheduledFor: day, priority }; if (edit) update.mutate({ taskId: edit, ...input }); else create.mutate(input); }} />
      {edit && <Action title="إلغاء التعديل" onPress={saved} />}
    </Card>
    <View style={ui.chips}>{(["all","pending","completed"] as const).map(value => <Pressable key={value} onPress={() => setFilter(value)}><Text style={ui.link}>{value === "all" ? "الكل" : value === "pending" ? "لسه" : "مكتمل"}</Text></Pressable>)}</View>
    <State loading={tasks.isLoading} error={tasks.error} retry={() => void tasks.refetch()} />
    {(tasks.data ?? []).filter(item => filter === "all" || (filter === "completed" ? item.status === "completed" : item.status !== "completed")).map(item => <Card key={item.id}>
      <Text style={ui.heading}>{item.status === "completed" ? "✓ " : ""}{item.title}</Text><Text style={ui.muted}>{item.scheduledFor} · {item.description}</Text>
      <Action title={item.status === "completed" ? "إعادة فتح" : "تم الإنجاز"} disabled={complete.isPending || reopen.isPending} onPress={() => item.status === "completed" ? reopen.mutate({ taskId: item.id }) : complete.mutate({ taskId: item.id })} />
      <View style={ui.chips}><Pressable onPress={() => { setEdit(item.id); setTitle(item.title); setDescription(item.description ?? ""); setDay(item.scheduledFor ?? plannerToday()); setPriority(item.priority); }}><Text style={ui.link}>تعديل</Text></Pressable>
      <Pressable onPress={() => Alert.alert("حذف المهمة", item.title, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => remove.mutate({ taskId: item.id }) }])}><Text style={ui.link}>حذف</Text></Pressable></View>
    </Card>)}
  </Page>;
}
