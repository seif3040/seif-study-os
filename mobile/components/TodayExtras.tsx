import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { WeeklyStudy } from "@/components/WeeklyStudy";
import {useState} from "react";
import {Text} from "react-native";
import {router} from "expo-router";
import {Card,Action,Field,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
export function TodayExtras(){
 const { colors } = useTheme(); const ui = useUI();

 const day=plannerToday(),utils=trpc.useUtils(),summary=trpc.dashboard.summary.useQuery(),reviews=trpc.studyPlan.examReviews.useQuery(),verse=trpc.dashboard.dailyQuran.useQuery({day},{staleTime:Infinity}),tasks=trpc.tasks.list.useQuery(),planner=trpc.planner.list.useQuery();
 const [bed,setBed]=useState("23:00"),[wake,setWake]=useState("07:00");
 const complete=trpc.tasks.complete.useMutation({onSuccess:()=>utils.invalidate()}),reopen=trpc.tasks.reopen.useMutation({onSuccess:()=>utils.invalidate()}),review=trpc.studyPlan.review.useMutation({onSuccess:()=>utils.invalidate()}),sleep=trpc.planner.logSleep.useMutation({onSuccess:()=>utils.invalidate()});
 const homework=(tasks.data??[]).filter(t=>t.category==="واجب"&&t.status==="open").sort((a,b)=>(a.deadline?.getTime()??Infinity)-(b.deadline?.getTime()??Infinity));
 const next=summary.data?.upcomingExams[0],due=reviews.data??[],today=summary.data?.todaysTasks??[],done=today.filter(t=>t.status==="completed").length;
 return <><WeeklyStudy />
 <Card><Text style={ui.heading}>إنجاز اليوم · {today.length?Math.round(done*100/today.length):0}٪</Text><Text style={ui.muted}>{done} من {today.length} مهام خلصت</Text>
 {today.map(t=><Action key={t.id} title={(t.status==="completed"?"✓ ":"")+t.title} disabled={complete.isPending||reopen.isPending} onPress={()=>t.status==="completed"?reopen.mutate({taskId:t.id}):complete.mutate({taskId:t.id})}/>)}
 <Action title="التقويم والمهام" onPress={()=>router.push("/calendar")}/></Card>
 <Card><Text style={ui.heading}>الواجبات القادمة</Text>{homework.map(t=><Card key={t.id}><Text style={ui.text}>{t.title}</Text><Text style={ui.muted}>{t.description}</Text><Text style={ui.muted}>{t.deadline?new Date(t.deadline).toLocaleString("ar-EG",{timeZone:"Africa/Cairo"}):"ميعاد التسليم لسه مش محدد"}</Text><Action title="خلصت" disabled={complete.isPending} onPress={()=>complete.mutate({taskId:t.id})}/></Card>)}
 {tasks.isSuccess&&!homework.length&&<Text style={ui.muted}>الواجب هيظهر هنا أول ما تسجّل حضور حصة.</Text>}
 <Action title="كتبي والواجبات" onPress={()=>router.push({pathname:"/resources",params:{tab:"homework"}})}/></Card>
 <Card><Text style={ui.heading}>الامتحان الجاي</Text><Text style={ui.text}>{next?.title??"مفيش امتحان متحدد له معاد."}</Text>{next&&<Text style={ui.muted}>{next.subject} · {next.scheduledAt?new Date(next.scheduledAt).toLocaleDateString("ar-EG",{timeZone:"Africa/Cairo"}):""}</Text>}<Action title="كل الامتحانات" onPress={()=>router.push("/exams-flashcards")}/></Card>
 <Card><Text style={ui.heading}>المراجعات المستحقة</Text>{due.map(r=><Card key={r.id}><Text style={ui.text}>{r.title}</Text><Text style={ui.muted}>{r.subject} · {r.examTitle}</Text><Action title="راجعت الدرس" disabled={review.isPending} onPress={()=>review.mutate({lessonId:r.id})}/></Card>)}{reviews.isSuccess&&!due.length&&<Text style={ui.muted}>مفيش دروس محتاجة مراجعة لامتحان جاي.</Text>}</Card>
 <Card><Text style={ui.heading}>آية اليوم</Text>{verse.data?<><Text style={[ui.text,{fontSize:23,lineHeight:38}]}>﴿{verse.data.text}﴾</Text><Text style={ui.muted}>السورة {verse.data.surah} · الآية {verse.data.ayah}</Text><Text style={ui.heading}>التفسير الميسّر</Text><Text style={ui.text}>{verse.data.explanation}</Text>{verse.data.reflection&&<Text style={ui.text}>{verse.data.reflection}</Text>}</>:<Text style={ui.muted}>{verse.isError?"تعذّر تحميل الآية.":"جارٍ تحميل الآية…"}</Text>}<Action title="استمع للقرآن الكريم" onPress={()=>router.push("/quran")}/></Card>
 <Card><Text style={ui.heading}>نوم الليلة اللي فاتت</Text><Text style={ui.muted}>{planner.data?.sleepLogs?.[day]?planner.data.sleepLogs[day].bed+" ← "+planner.data.sleepLogs[day].wake:"لسه ما سجلتش نومك."}</Text>
 <Field value={bed} onChangeText={setBed} placeholder="نمت الساعة HH:MM" maxLength={5}/><Field value={wake} onChangeText={setWake} placeholder="صحيت الساعة HH:MM" maxLength={5}/>
 <Action title="سجّل النوم" disabled={sleep.isPending||!/^([01]\d|2[0-3]):[0-5]\d$/.test(bed)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(wake)} onPress={()=>sleep.mutate({day,bed,wake})}/>
 </Card><Action title="مواقيت الصلاة والنوافل" onPress={()=>router.push("/prayers")}/>
 </>;
}