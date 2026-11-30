import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {router} from "expo-router";
import {Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
export function WeeklyStudy({day=plannerToday(),friday=false}:{day?:string;friday?:boolean}={}){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.dashboard.weeklyStudy.useQuery({day}),utils=trpc.useUtils();
 const save=trpc.dashboard.saveWeeklyStudy.useMutation({onSuccess:()=>{setEditing(false);return utils.invalidate()}});
 const [target,setTarget]=useState("1"),[editing,setEditing]=useState(false),[starting,setStarting]=useState<{title:string;subject?:string|null;minutes:number;description?:string|null;kind:string}>();
 const d=q.data;
 return <><State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>{d&&<>
 <Card><Text style={ui.heading}>إنجازاتك بالتفصيل</Text>{d.cleared>0&&<Text style={ui.text}>{d.cleared} درس خلصتهم من المتراكم</Text>}{d.allHomeworkOnTime&&<Text style={ui.text}>سلّمت كل الواجبات المستحقة في ميعادها</Text>}{!d.lessons.length&&!d.tasks.length&&!d.improved.length&&<Text style={ui.muted}>الدروس والمهام اللي تخلّصها، وتحسّن درجاتك، هيظهروا هنا.</Text>}
 {d.lessons.map(l=><Text key={l.id} style={ui.muted}>{l.subject} · {l.title}{l.backlog?" · من المتراكم":""}</Text>)}
 {d.tasks.map(t=><Text key={t.id} style={ui.muted}>✓ {t.title}</Text>)}
 {d.improved.map(e=><Text key={e.id} style={ui.text}>{e.title} · من {e.previous}٪ إلى {e.score}٪</Text>)}
 {Boolean(d.deferred?.length)&&<><Text style={ui.heading}>مذاكرة اتأجلت ولسه مفتوحة · {d.deferred.length}</Text>{d.deferred.map(item=><Text key={item.id} style={ui.muted}>{item.title} · {item.day}</Text>)}<Action title="افتح جدول الأسبوع" onPress={()=>router.push("/schedule")}/></>}
 {d.recapGoal&&<><Text style={ui.heading}>هدف الأسبوع اللي خلص</Text><Text style={ui.text}>{d.recapGoal.title} · {Math.min(d.recapGoal.done,d.recapGoal.target)} من {d.recapGoal.target}</Text>{d.recapGoal.done>=d.recapGoal.target&&<Text style={ui.link}>حققت هدفك</Text>}</>}
 </Card><Card><Text style={ui.heading}>{friday?"اختار بداية السبت":d.pickingSaturday?"بداية السبت":"مذاكرة النهارده"}</Text>
 <View style={ui.chips}>{([["light","خفيف"],["normal","عادي"],["focused","مركّز"]] as const).map(([effort,label])=><Pressable key={effort} disabled={save.isPending} onPress={()=>save.mutate({week:d.week,effort})}><Text style={[ui.link,d.effort===effort&&{textDecorationLine:"underline"}]}>{label}</Text></Pressable>)}</View>
 <Text style={ui.muted}>{d.budget>=5?"وقت الجلسة حسب الفراغ · لحد "+d.budget+" دقيقة":"مفيش وقت كفاية في الجدول لجلسة دلوقتي."}</Text>{!d.suggestions.length&&<Text style={ui.muted}>الاقتراحات بتظهر لما يكون فيه درس أو واجب ووقت متاح في الجدول.</Text>}
 {d.picked&&<Text style={ui.text}>اختيارك: {d.picked.title}</Text>}
 {d.suggestions.map(s=><Card key={s.kind+s.id}><Text style={ui.heading}>{s.title}</Text><Text style={ui.muted}>{s.subject} · {s.reason} · {s.minutes} دقيقة</Text>
 <Action title={d.pickingSaturday?"اختار دي":"ابدأ"} disabled={save.isPending} onPress={()=>d.pickingSaturday?save.mutate({week:d.week,start:{kind:s.kind,id:s.id}}):setStarting(s)}/></Card>)}
 {d.picked&&<Action title="شيل الاختيار" disabled={save.isPending} onPress={()=>save.mutate({week:d.week,start:null})}/>}
 {starting&&<Card><Text style={ui.heading}>{starting.title}</Text><Text style={ui.text}>{starting.subject} · {starting.minutes} دقيقة</Text>{starting.description&&<Text style={ui.text}>{starting.description}</Text>}<Action title="افتح البومودورو" onPress={()=>router.push("/(tabs)/focus")}/><Action title={starting.kind==="lesson"?"افتح خطة المنهج":"افتح الواجبات"} onPress={()=>starting.kind==="lesson"?router.push("/plan"):router.push({pathname:"/resources",params:{tab:"homework"}})}/><Action title="إغلاق" onPress={()=>setStarting(undefined)}/></Card>}
 </Card><Card><Text style={ui.heading}>هدف الأسبوع</Text>{d.goal&&<Text style={ui.text}>{d.goal.title} · {Math.min(d.goal.done,d.goal.target)} من {d.goal.target}{d.goal.done>=d.goal.target?" ✓":""}</Text>}
 {!d.goal&&<Text style={ui.muted}>اختار هدف واحد. تقدّمك بيتحسب لما تسجّل إنك خلصت.</Text>}
 {(d.choices.subjects.length>0||d.choices.homework.length>0)&&<Action title={d.goal?"عدّل الهدف":"اختار هدف"} onPress={()=>setEditing(true)} disabled={save.isPending}/>}
 {editing&&<Card><Text style={ui.heading}>اختار هدف الأسبوع</Text><Field value={target} onChangeText={setTarget} keyboardType="number-pad" placeholder="عدد دروس المتراكم المستهدف"/>
 {d.choices.subjects.map(s=><Action key={s.id} title={"هدف متراكم "+s.title+" · المتاح "+s.count} disabled={save.isPending||!Number.isInteger(+target)||+target<1||+target>Math.min(20,s.count)} onPress={()=>save.mutate({week:d.week,goal:{kind:"backlog",subjectId:s.id,target:+target}})}/>)}
 {d.choices.homework.map(t=><Action key={t.id} title={"هدف: "+t.title} disabled={save.isPending} onPress={()=>save.mutate({week:d.week,goal:{kind:"homework",taskId:t.id}})}/>)}
 <Action title="إلغاء" disabled={save.isPending} onPress={()=>setEditing(false)}/></Card>}
 {d.goal&&<Action title="شيل الهدف" disabled={save.isPending} onPress={()=>save.mutate({week:d.week,goal:null})}/>}
 </Card></>}</>;
}