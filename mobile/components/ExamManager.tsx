import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Alert,Text,View,Pressable} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import {Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
import {cairoPlannerTime} from "@shared/examSchedule";
export function ExamManager(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.exams.list.useQuery(),plan=trpc.studyPlan.list.useQuery(),utils=trpc.useUtils();
 const [editing,setEditing]=useState<number>(),[title,setTitle]=useState(""),[day,setDay]=useState(""),[time,setTime]=useState("16:00"),[subjectId,setSubject]=useState<number>(),[lessonIds,setLessons]=useState<number[]>([]),[archived,setArchived]=useState(false);
 const [attemptId,setAttempt]=useState<number>(),[total,setTotal]=useState(""),[correct,setCorrect]=useState(""),[takenOn,setTaken]=useState(plannerToday()),[difficulty,setDifficulty]=useState<"easy"|"medium"|"hard">("medium"),[topics,setTopics]=useState("");
 const [duration,setDuration]=useState("60"),[repeat,setRepeat]=useState(false),[kind,setKind]=useState<"lesson"|"comprehensive">("lesson");
 const reset=()=>{setEditing(undefined);setTitle("");setDay("");setLessons([])};
 const changed=()=>utils.invalidate();
 const create=trpc.exams.create.useMutation({onSuccess:()=>{reset();void changed()}}),update=trpc.exams.update.useMutation({onSuccess:()=>{reset();void changed()}}),archive=trpc.exams.setArchived.useMutation({onSuccess:changed});
 const attempt=trpc.exams.completeAttempt.useMutation({onSuccess:()=>{setAttempt(undefined);setTotal("");setCorrect("");void changed()}});
 const image=trpc.exams.readResultsImage.useMutation();
 const [readRows,setRows]=useState<{title:string;subject:string;day:string;correct:string;total:string}[]>([]);
 const validDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
 const valid=!day||validDate(day)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time);
 const validScore=total!==""&&correct!==""&&Number.isInteger(+total)&&Number.isInteger(+correct)&&+total>=1&&+total<=500&&+correct>=0&&+correct<=+total&&validDate(takenOn);
 const subjects=[...new Map((plan.data?.rows??[]).map(r=>[r.subject.id,r.subject])).values()];
 async function pick(){try{const r=await DocumentPicker.getDocumentAsync({type:["image/jpeg","image/png","image/webp"],copyToCacheDirectory:true});if(r.canceled)return;const f=r.assets[0];if((f.size??0)>2000000)throw Error("اختار صورة أقل من ٢ ميجابايت.");const b=await FileSystem.readAsStringAsync(f.uri,{encoding:FileSystem.EncodingType.Base64});if(b.length>2700000)throw Error("الصورة كبيرة.");const rows=await image.mutateAsync({image:"data:"+(f.mimeType??"image/jpeg")+";base64,"+b});setRows(rows)}catch(e){Alert.alert("قراءة الصورة",e instanceof Error?e.message:"تعذّرت القراءة.")}}
 return <><State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>
 <Action title={archived?"عرض الامتحانات النشطة":"عرض الأرشيف"} onPress={()=>setArchived(!archived)}/>
 {(q.data??[]).filter(e=>Boolean(e.exam.archivedAt)===archived).map(e=><Card key={e.exam.id}><Text style={ui.heading}>{e.exam.title}</Text><Text style={ui.muted}>{e.subject??"بدون مادة"} · الجاهزية {e.readiness.score}٪</Text>
 {e.nextScheduledAt&&<Text style={ui.text}>{new Date(e.nextScheduledAt).toLocaleString("ar-EG",{timeZone:"Africa/Cairo"})}</Text>}
 {e.lessons.map(l=><Text key={l.id} style={ui.muted}>{l.title}</Text>)}
 {e.attempts.map(a=><Text key={a.id} style={ui.text}>{new Date(a.takenOn??a.recordedAt).toLocaleDateString("ar-EG",{timeZone:"Africa/Cairo"})} · {a.score}٪</Text>)}
 <Action title="تعديل الامتحان" onPress={()=>{setEditing(e.exam.id);setTitle(e.exam.title);setSubject(e.exam.subjectId??undefined);setLessons(e.lessons.map(l=>l.id));setDay("");}}/>
 <Action title={archived?"إلغاء الأرشفة":"أرشفة الامتحان"} disabled={archive.isPending} onPress={()=>archive.mutate({examId:e.exam.id,archived:!archived})}/>
 {!archived&&<Action title="تسجيل نتيجة" onPress={()=>{setAttempt(e.exam.id);setTotal("");setCorrect("");setTaken(plannerToday())}}/>}
 {attemptId===e.exam.id&&<><Field value={takenOn} onChangeText={setTaken} placeholder="تاريخ المحاولة YYYY-MM-DD"/><Field value={total} onChangeText={setTotal} keyboardType="number-pad" placeholder="عدد الأسئلة"/><Field value={correct} onChangeText={setCorrect} keyboardType="number-pad" placeholder="الإجابات الصحيحة"/>
 <View style={ui.chips}>{([["easy","سهل"],["medium","متوسط"],["hard","صعب"]] as const).map(([v,label])=><Pressable key={v} onPress={()=>setDifficulty(v)}><Text style={[ui.link,difficulty===v&&{textDecorationLine:"underline"}]}>{label}</Text></Pressable>)}</View>
 <Field value={topics} onChangeText={setTopics} placeholder="الموضوعات اللي غلطت فيها، كل موضوع في سطر" multiline maxLength={4000}/>
 <Action title="حفظ النتيجة" disabled={attempt.isPending||!validScore} onPress={()=>attempt.mutate({examId:e.exam.id,takenOn,totalQuestions:+total,correctAnswers:+correct,difficulty,missedTopics:topics.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,40).map(s=>s.slice(0,120))})}/></>}
 </Card>)}
 <Card><Text style={ui.heading}>{editing?"تعديل الامتحان":"امتحان جديد"}</Text><Field value={title} onChangeText={setTitle} maxLength={200} placeholder="اسم الامتحان"/>
 <View style={ui.chips}>{subjects.map(s=><Pressable key={s.id} onPress={()=>{setSubject(s.id);setLessons([])}}><Text style={[ui.link,subjectId===s.id&&{textDecorationLine:"underline"}]}>{s.title}</Text></Pressable>)}</View>
 {(plan.data?.rows??[]).filter(r=>r.subject.id===subjectId&&r.lesson).map(r=><Action key={r.lesson!.id} title={(lessonIds.includes(r.lesson!.id)?"✓ ":"")+r.lesson!.title} onPress={()=>setLessons(ids=>ids.includes(r.lesson!.id)?ids.filter(id=>id!==r.lesson!.id):[...ids,r.lesson!.id].slice(0,250))}/>)}
 <Field value={day} onChangeText={setDay} placeholder={editing?"ميعاد جديد YYYY-MM-DD (فارغ للاحتفاظ)":"ميعاد الامتحان YYYY-MM-DD (اختياري)"}/>
 <Field value={time} onChangeText={setTime} placeholder="الساعة HH:MM"/>
 {!editing&&<><Field value={duration} onChangeText={setDuration} keyboardType="number-pad" placeholder="المدة بالدقائق"/><Action title={repeat?"يتكرر أسبوعيًا ✓":"بدون تكرار · تغيير"} onPress={()=>setRepeat(!repeat)}/><Action title={kind==="lesson"?"امتحان درس · تغيير لشامل":"امتحان شامل · تغيير لدرس"} onPress={()=>setKind(k=>k==="lesson"?"comprehensive":"lesson")}/></>}
 <Action title="حفظ الامتحان" disabled={!title.trim()||!valid||create.isPending||update.isPending||!Number.isInteger(+duration)||+duration<5||+duration>720} onPress={()=>{const common={title:title.trim(),...(subjectId?{subjectId}:{}),lessonIds,...(day?{scheduledAt:cairoPlannerTime(day,time)}:{})};editing?update.mutate({...common,examId:editing}):create.mutate({...common,scheduleOptions:{kind,repeatWeekly:repeat,duringClass:false,durationMinutes:+duration}})}}/>
 {editing&&<Action title="إلغاء التعديل" onPress={reset}/>}
 </Card>
 <Card><Text style={ui.heading}>قراءة نتيجة من صورة</Text><Action title="اختار صورة للمعاينة" disabled={image.isPending} onPress={()=>void pick()}/>{readRows.map((r,i)=><Card key={i}><Text style={ui.text}>{r.title} · {r.subject} · {r.day} · {r.correct}/{r.total}</Text><Text style={ui.muted}>راجع البيانات قبل الحفظ.</Text><Action title="استخدم البيانات في نموذج النتيجة" onPress={()=>{const e=q.data?.find(e=>e.exam.title===r.title);if(!e){Alert.alert("الامتحان","اختار تسجيل نتيجة للامتحان المناسب أولًا.");return}setAttempt(e.exam.id);setTotal(r.total);setCorrect(r.correct);setTaken(validDate(r.day)?r.day:plannerToday())}}/></Card>)}</Card>
 </>;
}