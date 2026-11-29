import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Page, Card, Action, Field, State, useUI } from "@/components/native-ui";
import { trpc } from "@/lib/trpc";
export default function PlanScreen() {
 const { colors } = useTheme(); const ui = useUI();

  const utils = trpc.useUtils();
  const plan = trpc.studyPlan.list.useQuery();
  const [subjectId, setSubjectId] = useState<number>();
  const [chapterId, setChapterId] = useState<number>();
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [lesson, setLesson] = useState("");
  const refresh = () => { void utils.studyPlan.list.invalidate(); void utils.dashboard.invalidate(); };
  const createSubject = trpc.studyPlan.createSubject.useMutation({ onSuccess: () => { setSubject(""); refresh(); } });
  const createChapter = trpc.studyPlan.createChapter.useMutation({ onSuccess: () => { setChapter(""); refresh(); } });
  const createLesson = trpc.studyPlan.createLesson.useMutation({ onSuccess: () => { setLesson(""); refresh(); } });
  const complete = trpc.studyPlan.complete.useMutation({ onSuccess: refresh });
  const reopen = trpc.studyPlan.reopen.useMutation({ onSuccess: refresh });
  const review = trpc.studyPlan.review.useMutation({ onSuccess: refresh });
  const progress = trpc.studyPlan.updateProgress.useMutation({ onSuccess: refresh });
  const remove = trpc.studyPlan.deleteLesson.useMutation({ onSuccess: refresh });
  const subjects = [...new Map((plan.data?.rows ?? []).map(row => [row.subject.id, row.subject])).values()];
  const chapters = [...new Map((plan.data?.rows ?? []).filter(row => row.subject.id === subjectId && row.chapter).map(row => [row.chapter!.id, row.chapter!])).values()];
  const lessons = (plan.data?.rows ?? []).filter(row => row.lesson && (!subjectId || row.subject.id === subjectId) && (!chapterId || row.chapter?.id === chapterId));
  return <Page title="خطة المنهج" refresh={refresh} refreshing={plan.isRefetching}>
    <State loading={plan.isLoading} error={plan.error} retry={() => void plan.refetch()} />
    <View style={ui.chips}><Pressable onPress={() => { setSubjectId(undefined); setChapterId(undefined); }}><Text style={ui.link}>كل المواد</Text></Pressable>{subjects.map(item => <Pressable key={item.id} onPress={() => { setSubjectId(item.id); setChapterId(undefined); }}><Text style={[ui.link, subjectId === item.id && { textDecorationLine: "underline" }]}>{item.title}</Text></Pressable>)}</View>
    <View style={ui.chips}>{chapters.map(item => <Pressable key={item.id} onPress={() => setChapterId(item.id)}><Text style={[ui.link, chapterId === item.id && { textDecorationLine: "underline" }]}>{item.title}</Text></Pressable>)}</View>
    {lessons.map(row => <Card key={row.lesson!.id}><Action title={row.lesson!.title} onPress={()=>router.push({pathname:"/lesson",params:{id:String(row.lesson!.id)}})}/><Text style={ui.muted}>{row.subject.title} · {row.chapter?.title} · {row.progress?.progress ?? 0}%</Text>
      <Action title={row.progress?.status === "completed" ? "إعادة فتح الدرس" : "خلصت الدرس"} disabled={complete.isPending || reopen.isPending} onPress={() => row.progress?.status === "completed" ? reopen.mutate({ lessonId: row.lesson!.id }) : complete.mutate({ lessonId: row.lesson!.id })} />
      {row.progress?.status === "completed" ? <Action title="راجعت الدرس" disabled={review.isPending} onPress={() => review.mutate({ lessonId: row.lesson!.id })} /> : <Action title="زوّد التقدم 10%" disabled={progress.isPending} onPress={() => progress.mutate({ lessonId: row.lesson!.id, progress: Math.min(99, (row.progress?.progress ?? 0) + 10) })} />}
      <Pressable onPress={() => Alert.alert("حذف الدرس", row.lesson!.title, [{ text: "إلغاء", style: "cancel" }, { text: "حذف", style: "destructive", onPress: () => remove.mutate({ lessonId: row.lesson!.id }) }])}><Text style={ui.link}>حذف الدرس</Text></Pressable>
    </Card>)}
    <Card><Text style={ui.heading}>إضافة للمنهج</Text>
      <Field value={subject} onChangeText={setSubject} maxLength={160} placeholder="اسم مادة جديدة" /><Action title="أضف المادة" disabled={!subject.trim() || createSubject.isPending} onPress={() => createSubject.mutate({ title: subject.trim() })} />
      <Text style={ui.muted}>اختار المادة والفصل من أعلى الشاشة قبل الإضافة.</Text>
      <Field value={chapter} onChangeText={setChapter} maxLength={180} placeholder="فصل داخل المادة المختارة" /><Action title="أضف الفصل" disabled={!subjectId || !chapter.trim() || createChapter.isPending} onPress={() => subjectId && createChapter.mutate({ subjectId, title: chapter.trim() })} />
      <Field value={lesson} onChangeText={setLesson} maxLength={200} placeholder="درس داخل الفصل المختار" /><Action title="أضف الدرس" disabled={!chapterId || !lesson.trim() || createLesson.isPending} onPress={() => chapterId && createLesson.mutate({ chapterId, title: lesson.trim(), estimatedMinutes: 45 })} />
    </Card>
  </Page>;
}
