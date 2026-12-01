import {useEffect,useRef,useState,type PropsWithChildren} from "react";
import {AppState,Modal,ScrollView,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import type {inferRouterOutputs} from "@trpc/server";
import type {AppRouter} from "../../server/routers";
import {DailyStudyPlan} from "./DailyStudyPlan";
import {plannerToday,plannerWeekday} from "@shared/studyPlanner";
import {sleepDuration} from "@shared/sleep";
import {useMobileAuth} from "@/hooks/use-mobile-auth";
import {useTheme} from "@/hooks/use-theme";
import {trpc} from "@/lib/trpc";
import {Action,Field,useUI} from "./native-ui";
type Entries=inferRouterOutputs<AppRouter>["planner"]["hybridHomeworkReview"];
function Prompt({title,description,children,onClose}:PropsWithChildren<{title:string;description:string;onClose?:()=>void}>){
 const ui=useUI(),{colors}=useTheme();
 return <Modal visible transparent animationType="slide" onRequestClose={()=>onClose?.()}><SafeAreaView style={{flex:1,backgroundColor:"#00000077",justifyContent:"flex-end"}}><View accessibilityViewIsModal style={{backgroundColor:colors.surface,maxHeight:"90%",borderTopLeftRadius:24,borderTopRightRadius:24}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14}}><Text accessibilityRole="header" style={ui.heading}>{title}</Text><Text style={ui.muted}>{description}</Text>{children}</ScrollView></View></SafeAreaView></Modal>
}
export function NativeStudyPrompts(){
 const {authenticated}=useMobileAuth(),[day,setDay]=useState(plannerToday),[dismissed,setDismissed]=useState<string>();
 const review=trpc.planner.hybridHomeworkReview.useQuery(undefined,{enabled:authenticated}),planner=trpc.planner.list.useQuery(undefined,{enabled:authenticated});
 useEffect(()=>{const refresh=()=>setDay(plannerToday()),timer=setInterval(refresh,15000),listener=AppState.addEventListener("change",s=>{if(s==="active")refresh()});return()=>{clearInterval(timer);listener.remove()}},[]);
 if(!authenticated||review.isPending||review.isError)return null;
 if(review.data?.length)return <HybridHomeworkPrompt key={review.data.map(e=>e.key).join("|")} entries={review.data}/>;
 if(planner.data&&!planner.data.sleepLogs?.[day]&&dismissed!==day)return <NativeSleepPrompt key={day} day={day} onClose={()=>setDismissed(day)}/>;
 return plannerWeekday(day)===5?null:<DailyStudyPlan key={day} automatic day={day}/>;
}
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function NativeSleepPrompt({day,onClose}:{day:string;onClose:()=>void}){
 const ui=useUI(),utils=trpc.useUtils(),[bed,setBed]=useState(""),[wake,setWake]=useState(""),[error,setError]=useState(""),lock=useRef(false);
 const save=trpc.planner.logSleep.useMutation();
 const duration=clock.test(bed)&&clock.test(wake)?sleepDuration({bed,wake}):0,valid=duration>0&&duration<1200;
 async function submit(){if(!valid||lock.current)return;lock.current=true;setError("");try{await save.mutateAsync({day,bed,wake});await Promise.all([utils.planner.list.invalidate(),utils.analytics.overview.invalidate()]);onClose()}catch{setError("تعذّر حفظ نومك. الوقت اللي كتبته موجود، جرّب تاني.")}finally{lock.current=false}}
 const close=()=>{if(!lock.current)onClose()};
 return <Prompt title="نمت وصحيت الساعة كام؟" description="سجّل نوم الليلة اللي فاتت عشان تشوفه جنب مذاكرة النهارده." onClose={close}>
 <Text style={ui.text}>نمت الساعة</Text><Field accessibilityLabel="نمت الساعة" value={bed} onChangeText={setBed} placeholder="23:30" maxLength={5} keyboardType="numbers-and-punctuation" editable={!save.isPending} style={{textAlign:"left",writingDirection:"ltr"}}/>
 <Text style={ui.text}>صحيت الساعة</Text><Field accessibilityLabel="صحيت الساعة" value={wake} onChangeText={setWake} placeholder="07:00" maxLength={5} keyboardType="numbers-and-punctuation" editable={!save.isPending} style={{textAlign:"left",writingDirection:"ltr"}}/>
 <Text style={ui.muted}>اكتب الوقت بنظام ٢٤ ساعة، مثل 23:30 أو 07:00.</Text>
 {valid&&<Text style={ui.text}>مدة النوم · {new Intl.NumberFormat("ar-EG").format(Math.round(duration/60*10)/10)} ساعة</Text>}
 {error&&<Text accessibilityRole="alert" style={ui.text}>{error}</Text>}
 <Action title="احفظ نوم النهارده" disabled={!valid||save.isPending} onPress={()=>void submit()}/><Action title="هسجّل بعدين" disabled={save.isPending} onPress={close}/>
 </Prompt>;
}
const dateLabel=new Intl.DateTimeFormat("ar-EG",{dateStyle:"full",timeZone:"UTC"});
export function HybridHomeworkPrompt({entries}:{entries:Entries}){
 const ui=useUI(),utils=trpc.useUtils(),[step,setStep]=useState(0),[answers,setAnswers]=useState<Record<string,boolean>>({}),[error,setError]=useState(""),lock=useRef(false);
 const finish=trpc.planner.finishHybridHomeworkReview.useMutation(),groups=new Map<string,Entries>();
 for(const entry of entries)groups.set(entry.subject,[...(groups.get(entry.subject)??[]),entry]);
 const subjects=Array.from(groups.entries()),index=Math.min(step,subjects.length-1),[subject,items]=subjects[index],last=index===subjects.length-1;
 const allAnswered=entries.every(e=>answers[e.key]!==undefined),ready=items.every(e=>answers[e.key]!==undefined);
 async function submit(){if(!allAnswered||lock.current)return;lock.current=true;setError("");try{await finish.mutateAsync(entries.map(({key})=>({key,watched:answers[key]})));utils.planner.hybridHomeworkReview.setData(undefined,[]);await utils.invalidate()}catch{setError("تعذّر حفظ الإجابات. اختياراتك موجودة، جرّب تاني.")}finally{lock.current=false}}
 return <Prompt title="شوفت محاضرات الأونلاين اللي فاتتك؟" description="راجع الحصص اللي سجلت حضورها قبل التحديث. اللي لسه ما شوفتوش هيتضاف للواجبات."><Text style={ui.heading}>{subject} · {index+1} من {subjects.length}</Text>
 {items.map(item=><View key={item.key} style={ui.card}><Text style={ui.text}>{item.lessonTitles.join("، ")}</Text><Text style={ui.muted}>{item.source.teacherName} · {dateLabel.format(new Date(item.day))}</Text>{[true,false].map(watched=><Action key={String(watched)} title={(answers[item.key]===watched?"✓ ":"")+(watched?"شوفتها":"لسه ما شوفتهاش")} disabled={finish.isPending} onPress={()=>setAnswers(a=>({...a,[item.key]:watched}))}/>)}</View>)}
 {error&&<Text accessibilityRole="alert" style={ui.text}>{error}</Text>}
 {index>0&&<Action title="المادة اللي قبلها" disabled={finish.isPending} onPress={()=>setStep(index-1)}/>}
 {last?<Action title="احفظ الإجابات" disabled={!allAnswered||finish.isPending} onPress={()=>void submit()}/>:<Action title="المادة اللي بعدها" disabled={!ready} onPress={()=>setStep(index+1)}/>}
 </Prompt>;
}
