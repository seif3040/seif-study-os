import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {Text} from "react-native";
import {useLocalSearchParams,router} from "expo-router";
import {Page,Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {useEffect,useState} from "react";
export default function Lesson(){
 const { colors } = useTheme(); const ui = useUI();

 const {id}=useLocalSearchParams<{id:string}>(),plan=trpc.studyPlan.list.useQuery(),planner=trpc.planner.list.useQuery(),exams=trpc.exams.list.useQuery(),utils=trpc.useUtils();
 const row=plan.data?.rows.find(r=>r.lesson?.id===Number(id));
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[notes,setNotes]=useState(""),[minutes,setMinutes]=useState("45");
 useEffect(()=>{if(row?.lesson){setTitle(row.lesson.title);setDescription(row.lesson.description??"");setNotes(row.lesson.notes??"");setMinutes(String(row.lesson.estimatedMinutes))}},[row?.lesson?.id]);
 const save=trpc.studyPlan.updateLesson.useMutation({onSuccess:()=>utils.invalidate()});
 const complete=trpc.studyPlan.complete.useMutation({onSuccess:()=>utils.invalidate()});
 const related=exams.data?.filter(e=>e.lessons.some(l=>l.id===Number(id)))??[];
 return <Page title={row?.lesson?.title??"الدرس"}><State loading={plan.isLoading} error={plan.error} retry={()=>void plan.refetch()}/>
 {row?.lesson?<><Card><Text style={ui.muted}>{row.subject.title} · {row.chapter?.title}</Text><Text style={ui.text}>{row.lesson.description}</Text><Text style={ui.text}>التقدم {row.progress?.progress??0}٪</Text><Text style={ui.text}>{row.lesson.notes}</Text>
 <Action title="ابدأ مذاكرة" onPress={()=>router.push("/(tabs)/focus")}/><Action title="خلصت الدرس" disabled={row.progress?.status==="completed"||complete.isPending} onPress={()=>complete.mutate({lessonId:row.lesson!.id})}/></Card>
 <Card><Text style={ui.heading}>واجب الدرس</Text>{planner.data?.resources?.homework.filter(h=>h.lessonId===Number(id)).map(h=><Card key={h.id}><Text style={ui.text}>{h.prompt}</Text>{h.kind==="online"?<Action title={h.platform} onPress={()=>router.push({pathname:"/video",params:{url:h.url}})}/>:<Text style={ui.text}>صفحات {h.pages}</Text>}</Card>)}<Action title="افتح الواجبات" onPress={()=>router.push({pathname:"/resources",params:{tab:"homework"}})}/></Card>
 <Card><Text style={ui.heading}>امتحانات الدرس</Text>{related.map(e=><Text key={e.exam.id} style={ui.text}>{e.exam.title}{e.attempts[0]?" · آخر درجة "+e.attempts[0].score+"٪":""}</Text>)}<Action title="كل الامتحانات" onPress={()=>router.push("/exams-flashcards")}/></Card>
 <Card><Text style={ui.heading}>تعديل الدرس</Text><Field value={title} onChangeText={setTitle} maxLength={200}/><Field value={description} onChangeText={setDescription} multiline maxLength={2000} placeholder="وصف الدرس"/><Field value={notes} onChangeText={setNotes} multiline maxLength={8000} placeholder="ملاحظات الدرس"/><Field value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="المدة بالدقائق"/>
 <Action title="حفظ التعديلات" disabled={save.isPending||!title.trim()||!Number.isInteger(+minutes)||+minutes<5||+minutes>600} onPress={()=>save.mutate({lessonId:Number(id),title:title.trim(),description,notes,estimatedMinutes:+minutes})}/></Card></>:plan.isSuccess&&<Text style={ui.muted}>الدرس غير موجود.</Text>}
 </Page>;
}