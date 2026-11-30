import { useEffect, useState, type PropsWithChildren } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../server/routers";
import { Card, Action, Field, State, useUI } from "./native-ui";
import { useTheme } from "@/hooks/use-theme";
import { trpc } from "@/lib/trpc";
import { plannerToday } from "@shared/studyPlanner";
import { studyEfforts } from "@shared/weeklyStudy";
type Weekly = inferRouterOutputs<AppRouter>["dashboard"]["weeklyStudy"];
type Suggestion = Weekly["suggestions"][number];
const number = new Intl.NumberFormat("ar-EG");

function Details({title,children,initiallyOpen=false}:PropsWithChildren<{title:string;initiallyOpen?:boolean}>){
 const ui=useUI(),[open,setOpen]=useState(initiallyOpen);
 return <Card><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)}><Text style={ui.heading}>{open?"⌄":"‹"} {title}</Text></Pressable>{open&&children}</Card>;
}
function Dialog({title,children,busy=false,onClose}:PropsWithChildren<{title:string;busy?:boolean;onClose:()=>void}>){
 const ui=useUI(),{colors}=useTheme();
 return <Modal visible transparent animationType="slide" onRequestClose={()=>{if(!busy)onClose()}}>
 <SafeAreaView style={{flex:1,backgroundColor:"#00000077",justifyContent:"flex-end"}}><View accessibilityViewIsModal style={{backgroundColor:colors.surface,maxHeight:"92%",borderTopLeftRadius:24,borderTopRightRadius:24}}>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14}}><Text accessibilityRole="header" style={ui.heading}>{title}</Text>{children}<Action title="إغلاق" disabled={busy} onPress={onClose}/></ScrollView></View></SafeAreaView></Modal>;
}
function GoalProgress({goal}:{goal:NonNullable<Weekly["goal"]>}){
 const ui=useUI(),{colors}=useTheme(),done=Math.min(goal.done,goal.target);
 return <View style={{gap:8}}><Text style={ui.text}>{goal.title}</Text><Text style={ui.heading}>{number.format(done)} من {number.format(goal.target)}</Text><View accessibilityRole="progressbar" accessibilityLabel={goal.title} accessibilityValue={{min:0,max:goal.target,now:done}} style={{height:8,borderRadius:4,backgroundColor:colors.border,overflow:"hidden"}}><View style={{height:8,alignSelf:"flex-end",width:(Math.max(0,done)/Math.max(1,goal.target)*100+"%") as `${number}%`,backgroundColor:colors.primary}}/></View>{goal.done>=goal.target&&<Text style={ui.link}>حققت هدفك</Text>}</View>;
}

export function WeeklyStudy({day=plannerToday(),friday=false}:{day?:string;friday?:boolean}={}){
 const ui=useUI(),{colors}=useTheme(),utils=trpc.useUtils();
 const q=trpc.dashboard.weeklyStudy.useQuery({day});
 const save=trpc.dashboard.saveWeeklyStudy.useMutation();
 const [starting,setStarting]=useState<Suggestion>();
 const [editing,setEditing]=useState(false);
 const [kind,setKind]=useState<"backlog"|"homework">("backlog");
 const [subjectId,setSubjectId]=useState<number>(),[taskId,setTaskId]=useState<number>(),[target,setTarget]=useState("1");
 const d=q.data;
 useEffect(()=>{setEditing(false);setStarting(undefined);setSubjectId(undefined);setTaskId(undefined);setTarget("1")},[d?.week]);
 async function submit(change:Parameters<typeof save.mutateAsync>[0]){
  try {await save.mutateAsync(change);await Promise.all([utils.dashboard.weeklyStudy.invalidate(),utils.planner.list.invalidate()]);return true}catch{return false}
 }
 if(q.isLoading)return <State loading/>;
 if(q.error||!d)return <State error={q.error??Error("missing")} retry={()=>void q.refetch()}/>;
 const subject=d.choices.subjects.find(s=>s.id===subjectId),max=Math.min(20,subject?.count??1);
 const valid=kind==="backlog"?Boolean(subject)&&Number.isInteger(+target)&&+target>=1&&+target<=max:d.choices.homework.some(t=>t.id===taskId);
 const canChoose=d.choices.subjects.length>0||d.choices.homework.length>0;
 return <>
 <Card><Text style={ui.heading}>إنجازاتك بالتفصيل</Text>
 {d.cleared>0&&<Text style={ui.link}>{d.cleared===1?"خلّصت درس من المتراكم":"خلّصت "+number.format(d.cleared)+" دروس من المتراكم"}</Text>}
 {d.allHomeworkOnTime&&<Text style={ui.link}>سلّمت كل الواجبات المستحقة في ميعادها</Text>}
 {d.improved.length>0&&<Text style={ui.link}>حقّقت درجة أعلى في مادة</Text>}
 {!d.lessons.length&&!d.tasks.length&&!d.improved.length&&<Text style={ui.muted}>الدروس والمهام اللي تخلّصها، وتحسّن درجاتك، هيظهروا هنا.</Text>}
 {d.lessons.length>0&&<Details title={"الدروس اللي خلصتها · "+number.format(d.lessons.length)}>{d.lessons.map(l=><Text key={l.id} style={ui.text}>{l.subject} · {l.title}{l.backlog?" · من المتراكم":""}</Text>)}</Details>}
 {d.tasks.length>0&&<Details title={"المهام اللي خلصتها · "+number.format(d.tasks.length)}>{d.tasks.map(t=><Text key={t.id} style={ui.text}>{t.title}</Text>)}</Details>}
 {d.improved.length>0&&<Details title="تحسّن درجات الامتحانات" initiallyOpen>{d.improved.map(exam=><Text key={exam.id} style={ui.text}>{exam.title} · من {number.format(exam.previous)}٪ إلى {number.format(exam.score)}٪</Text>)}</Details>}
 {Boolean(d.deferred?.length)&&<Details title={"مذاكرة اتأجلت ولسه مفتوحة · "+number.format(d.deferred.length)}>{d.deferred.map(item=><Text key={item.id} style={ui.text}>{item.title} · {new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(item.day))}</Text>)}<Action title="افتح جدول الأسبوع" onPress={()=>router.push("/schedule")}/></Details>}
 {d.recapGoal&&<Card><Text style={ui.heading}>هدف الأسبوع اللي خلص</Text><GoalProgress goal={d.recapGoal}/></Card>}
 </Card>
 <Card><Text style={ui.heading}>{friday?"اختار بداية السبت":d.pickingSaturday?"بداية السبت":"مذاكرة النهارده"}</Text>
 <View style={ui.chips}>{Object.entries(studyEfforts).map(([effort,option])=><Pressable key={effort} accessibilityRole="button" accessibilityState={{selected:d.effort===effort,disabled:save.isPending}} disabled={save.isPending} onPress={()=>void submit({week:d.week,effort:effort as Weekly["effort"]})} style={{borderWidth:1,borderColor:colors.border,backgroundColor:d.effort===effort?colors.primary:colors.surface,borderRadius:12,paddingHorizontal:14,paddingVertical:10}}><Text style={[ui.text,{color:d.effort===effort?colors.primaryForeground:colors.foreground}]}>{option.label}</Text></Pressable>)}</View>
 <Text style={ui.muted}>{d.budget>=5?"وقت الجلسة حسب الفراغ · لحد "+number.format(d.budget)+" دقيقة":"مفيش وقت كفاية في الجدول لجلسة دلوقتي."}</Text>
 {d.picked&&<Card><Text style={ui.muted}>اختيارك لبداية السبت</Text><Text style={ui.heading}>{d.picked.title}</Text>{!friday&&<Action title="ابدأ اختيارك" onPress={()=>setStarting(d.picked??undefined)}/>}<Action title="شيل الاختيار" disabled={save.isPending} onPress={()=>void submit({week:d.week,start:null})}/></Card>}
 {d.suggestions.map(s=>{const selected=d.picked?.kind===s.kind&&d.picked?.id===s.id;return <Card key={s.kind+s.id}><Text style={ui.heading}>{s.title}</Text><Text style={ui.muted}>{[s.subject,s.reason,number.format(s.minutes)+" دقيقة"].filter(Boolean).join(" · ")}</Text><Action title={selected?"اختيارك":d.pickingSaturday?"اختار دي":"ابدأ"} disabled={save.isPending||selected} onPress={()=>d.pickingSaturday?void submit({week:d.week,start:{kind:s.kind,id:s.id}}):setStarting(s)}/></Card>})}
 {!d.suggestions.length&&<Text style={ui.muted}>الاقتراحات بتظهر لما يكون فيه درس أو واجب ووقت متاح في الجدول.</Text>}
 </Card>
 <Card><Text style={ui.heading}>هدف الأسبوع</Text>{d.goal?<GoalProgress goal={d.goal}/>:<Text style={ui.muted}>اختار هدف واحد. تقدّمك بيتحسب لما تسجّل إنك خلصت.</Text>}
 {canChoose&&<Action title={d.goal?"عدّل الهدف":"اختار هدف"} disabled={save.isPending} onPress={()=>{setKind(d.choices.subjects.length?"backlog":"homework");setEditing(true)}}/>}
 {d.goal&&<Action title="شيل الهدف" disabled={save.isPending} onPress={()=>void submit({week:d.week,goal:null})}/>}</Card>
 {starting&&<Dialog title={starting.title} onClose={()=>setStarting(undefined)}><Text style={ui.text}>{[starting.subject,starting.minutes>0&&number.format(starting.minutes)+" دقيقة"].filter(Boolean).join(" · ")}</Text>{starting.description&&<Text style={ui.text}>{starting.description}</Text>}<Action title="افتح البومودورو" onPress={()=>{setStarting(undefined);router.push("/(tabs)/focus")}}/><Action title={starting.kind==="lesson"?"افتح خطة المنهج":"افتح الواجبات"} onPress={()=>{setStarting(undefined);starting.kind==="lesson"?router.push("/plan"):router.push({pathname:"/resources",params:{tab:"homework"}})}}/></Dialog>}
 {editing&&<Dialog title="اختار هدف الأسبوع" busy={save.isPending} onClose={()=>setEditing(false)}>
 <Text style={ui.text}>نوع الهدف</Text><View style={ui.chips}>
 {d.choices.subjects.length>0&&<Action title={(kind==="backlog"?"✓ ":"")+"أخلّص من المتراكم"} onPress={()=>setKind("backlog")}/>}
 {d.choices.homework.length>0&&<Action title={(kind==="homework"?"✓ ":"")+"أخلّص واجب في ميعاده"} onPress={()=>setKind("homework")}/>}</View>
 {kind==="backlog"?<><Text style={ui.text}>اختار مادة</Text>{d.choices.subjects.map(s=><Pressable key={s.id} accessibilityRole="radio" accessibilityState={{checked:subjectId===s.id}} onPress={()=>{setSubjectId(s.id);setTarget("1")}}><Text style={ui.link}>{subjectId===s.id?"✓ ":""}{s.title} · {number.format(s.count)} متراكم</Text></Pressable>)}<Text style={ui.text}>عدد الدروس</Text><Field testID="goal-target" accessibilityLabel="عدد الدروس" value={target} onChangeText={setTarget} keyboardType="number-pad"/><Text style={ui.muted}>من ١ إلى {number.format(max)}</Text></>:<><Text style={ui.text}>اختار واجب</Text>{d.choices.homework.map(t=><Pressable key={t.id} accessibilityRole="radio" accessibilityState={{checked:taskId===t.id}} onPress={()=>setTaskId(t.id)}><Text style={ui.link}>{taskId===t.id?"✓ ":""}{t.title}</Text></Pressable>)}</>}
 <Action title="احفظ الهدف" disabled={!valid||save.isPending} onPress={()=>{void submit({week:d.week,goal:kind==="backlog"&&subject?{kind:"backlog",subjectId:subject.id,target:+target}:{kind:"homework",taskId:taskId!}}).then(ok=>{if(ok)setEditing(false)})}}/>
 {save.error&&<Text accessibilityRole="alert" style={[ui.text,{color:colors.error}]}>تعذّر حفظ الهدف. اختيارك محفوظ هنا، جرّب تاني.</Text>}
 </Dialog>}
 </>;
}
