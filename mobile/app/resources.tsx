import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import * as Crypto from "expo-crypto";
import { Page, Card, Action, Field, State, useUI } from "@/components/native-ui";
import { trpc } from "@/lib/trpc";
export default function Resources() {
 const { colors } = useTheme(); const ui = useUI();

  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(params.tab ?? "books");
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const utils = trpc.useUtils();
  const save = trpc.planner.saveStudyResource.useMutation({ onSuccess: () => { setTitle(""); setAnswer(""); void utils.planner.list.invalidate(); } });
  const [title, setTitle] = useState("");
  const [answer, setAnswer] = useState("");
  const [bookId,setBookId]=useState(""),[pages,setPages]=useState(""),[platform,setPlatform]=useState(""),[url,setUrl]=useState("");
  const [online,setOnline]=useState(false);

  const [subjectId, setSubjectId] = useState<number>();
  const [lessonId, setLessonId] = useState<number>();
  const resources = planner.data?.resources;
  const subjects = [...new Map((plan.data?.rows ?? []).map(row => [row.subject.id, row.subject])).values()];
  const lessonName = (id: number) => plan.data?.rows.find(row => row.lesson?.id === id)?.lesson?.title ?? "درس";
  return <Page title={tab === "books" ? "كتبي" : tab === "homework" ? "الواجبات" : "كشكول الأخطاء"} refresh={() => void planner.refetch()} refreshing={planner.isRefetching}>
    <View style={ui.chips}>{[["books","كتبي"],["homework","الواجبات"],["mistakes","كشكول الأخطاء"]].map(([key,label]) => <Pressable key={key} onPress={() => setTab(key)}><Text style={[ui.link, tab === key && { textDecorationLine: "underline" }]}>{label}</Text></Pressable>)}</View>
    <State loading={planner.isLoading} error={planner.error} retry={() => void planner.refetch()} />
    {tab === "books" && <>
      {(resources?.books ?? []).map(book => <Card key={book.id}><Text style={ui.heading}>{book.title}</Text><Text style={ui.muted}>{subjects.find(s => s.id === book.subjectId)?.title} · {book.solvedLessonIds?.length ?? 0} درس محلول</Text>
        {(plan.data?.rows ?? []).filter(row => row.subject.id === book.subjectId && row.lesson).map(row => <Action key={row.lesson!.id} disabled={save.isPending || book.solvedLessonIds?.includes(row.lesson!.id)} title={(book.solvedLessonIds?.includes(row.lesson!.id) ? "✓ " : "حلّيت: ") + row.lesson!.title} onPress={() => save.mutate({ type: "solveBookLesson", id: book.id, lessonId: row.lesson!.id })} />)}
      </Card>)}
      <Card><Text style={ui.heading}>كتاب جديد</Text><Field value={title} onChangeText={setTitle} maxLength={180} placeholder="اسم الكتاب" />
        <View style={ui.chips}>{subjects.map(subject => <Pressable key={subject.id} onPress={() => setSubjectId(subject.id)}><Text style={[ui.link, subject.id === subjectId && { textDecorationLine: "underline" }]}>{subject.title}</Text></Pressable>)}</View>
        <Action title="إضافة الكتاب" disabled={!title.trim() || !subjectId || save.isPending} onPress={() => subjectId && save.mutate({ type: "book", item: { id: Crypto.randomUUID(), title: title.trim(), subjectId, through: null, backlog: [], backlogMode: "automatic" } })} />
      </Card>
    </>}
    {tab === "homework" && <>
      {(resources?.homework ?? []).map(item => <Card key={item.id}><Text style={ui.heading}>{lessonName(item.lessonId)}</Text><Text style={ui.text}>{item.prompt}</Text><Text style={ui.muted}>{item.kind === "online" ? item.platform : "صفحات " + item.pages}</Text>{item.kind === "online" && <Action title="فتح الواجب داخل التطبيق" onPress={() => router.push({ pathname: "/video", params: { url: item.url } })} />}</Card>)}
      {!resources?.homework.length && <Text style={ui.muted}>مفيش واجبات محفوظة.</Text>}
 <Card><Text style={ui.heading}>إضافة واجب</Text><Action title={online?"النوع: أونلاين · تغيير لكتاب":"النوع: كتاب · تغيير لأونلاين"} onPress={()=>setOnline(!online)}/>
 <Field value={title} onChangeText={setTitle} maxLength={900} multiline placeholder="المطلوب في الواجب"/>
 <View style={ui.chips}>{subjects.map(s=><Pressable key={s.id} onPress={()=>{setSubjectId(s.id);setLessonId(undefined)}}><Text style={[ui.link,s.id===subjectId&&{textDecorationLine:"underline"}]}>{s.title}</Text></Pressable>)}</View>
 {(plan.data?.rows??[]).filter(r=>r.subject.id===subjectId&&r.lesson).map(r=><Action key={r.lesson!.id} title={(lessonId===r.lesson!.id?"✓ ":"")+r.lesson!.title} onPress={()=>setLessonId(r.lesson!.id)}/>)}
 {online?<><Field value={platform} onChangeText={setPlatform} maxLength={180} placeholder="اسم المنصة"/><Field value={url} onChangeText={setUrl} maxLength={2000} autoCapitalize="none" placeholder="رابط الواجب https://"/></>:<>
 {(resources?.books??[]).filter(b=>b.subjectId===subjectId).map(b=><Action key={b.id} title={(bookId===b.id?"✓ ":"")+b.title} onPress={()=>setBookId(b.id)}/>)}
 <Field value={pages} onChangeText={setPages} maxLength={120} placeholder="الصفحات المطلوبة"/></>}
 <Action title="احفظ الواجب" disabled={save.isPending||!lessonId||(online?(!platform.trim()||!/^https?:\/\//i.test(url)):(!bookId||!pages.trim()))} onPress={()=>{if(!lessonId)return;save.mutate({type:"homework",item:online?{id:Crypto.randomUUID(),lessonId,prompt:title,kind:"online",platform:platform.trim(),url:url.trim()}:{id:Crypto.randomUUID(),lessonId,prompt:title,kind:"book",bookId,pages:pages.trim()}})}}/>
 </Card>
    </>}
    {tab === "mistakes" && <>
      {(resources?.mistakes ?? []).map(item => <Card key={item.id}><Text style={ui.heading}>{item.question}</Text><Text style={ui.muted}>المراجعة: {item.due}</Text><Text style={ui.text}>الإجابة: {item.answer || "لم تُحدّد"}</Text><Action title="عرفتها" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: item.id, correct: true })} /><Action title="محتاج أراجعها" disabled={save.isPending} onPress={() => save.mutate({ type: "check", id: item.id, correct: false })} /></Card>)}
      <Card><Text style={ui.heading}>سؤال للمراجعة</Text><Field value={title} onChangeText={setTitle} placeholder="السؤال" multiline maxLength={1500} /><Field value={answer} onChangeText={setAnswer} maxLength={1200} placeholder="الإجابة الصحيحة" multiline />
        <View style={ui.chips}>{subjects.map(subject => <Pressable key={subject.id} onPress={() => { setSubjectId(subject.id); setLessonId(undefined); }}><Text style={[ui.link, subjectId === subject.id && { textDecorationLine: "underline" }]}>{subject.title}</Text></Pressable>)}</View>
        <Action title="احفظ السؤال" disabled={!title.trim() || !subjectId || save.isPending} onPress={() => subjectId && save.mutate({ type: "mistake", item: { id: Crypto.randomUUID(), subjectId, ...(lessonId ? { lessonId } : {}), question: title.trim(), answer, options: [], kind: "essay" } })} />
      </Card>
    </>}
  </Page>;
}
