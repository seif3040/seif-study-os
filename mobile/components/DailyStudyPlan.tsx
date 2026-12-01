import {useRef,useState} from "react";
import {Modal,Pressable,ScrollView,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {plannerToday} from "@shared/studyPlanner";
import {formatClock} from "@shared/clockFormat";
import {useTheme} from "@/hooks/use-theme";
import {trpc} from "@/lib/trpc";
import {Action,Card,Field,State,useUI} from "./native-ui";
export function DailyStudyPlan({automatic=false,day=plannerToday()}:{automatic?:boolean;day?:string}={}){
 const ui=useUI(),{colors}=useTheme(),utils=trpc.useUtils(),planner=trpc.planner.list.useQuery();
 const [count,setCount]=useState("2"),[reserve,setReserve]=useState("60"),[budget,setBudget]=useState("120"),[subjectId,setSubject]=useState<number>(),[exclude,setExclude]=useState<number[]>([]),[error,setError]=useState("");
 const input={count:+count,reserve:+reserve,budget:+budget,subjectId,exclude},lock=useRef(false);
 const valid=count!==""&&reserve!==""&&budget!==""&&[+count,+reserve,+budget].every(Number.isInteger)&&+count>=1&&+count<=20&&+reserve>=0&&+reserve<=1440&&+budget>=5&&+budget<=1440;
 const answered=planner.data?.dailyPrompt?.day===day,hasBacklog=Boolean(planner.data?.backlog?.length||Object.values(planner.data?.assessments??{}).includes("backlog"));
 const eligibility=trpc.planner.previewDaily.useQuery({count:1,reserve:60,budget:1440,exclude:[]},{enabled:automatic&&hasBacklog&&!answered,refetchInterval:60000});
 const eligible=!automatic||(hasBacklog&&!eligibility.isError&&eligibility.data?.day===day&&eligibility.data.suggestions.length>0);
 const preview=trpc.planner.previewDaily.useQuery(input,{enabled:eligible&&valid}),approve=trpc.planner.approveDaily.useMutation(),skip=trpc.planner.skipDaily.useMutation(),busy=approve.isPending||skip.isPending,d=preview.data;
 async function submit(skipping=false){if(lock.current||(!skipping&&(!valid||!d?.suggestions.length||preview.isFetching)))return;lock.current=true;setError("");
 try{if(skipping)await skip.mutateAsync();else if(d)await approve.mutateAsync({...input,day:d.day,expected:d.suggestions.map(({lessonId,start,end})=>({lessonId,start,end}))});await utils.planner.list.invalidate()}
 catch{setError("تعذّر حفظ اختيارك. الإعدادات اللي كتبتها موجودة، جرّب تاني.");if(!skipping)void preview.refetch()}finally{lock.current=false}}
 if(automatic&&(answered||!eligible))return null;
 const form=<>
 {d&&<Text style={ui.text}>متاح {Math.floor(d.available/60)} ساعة و{d.available%60} دقيقة بعد المواعيد المحجوزة.</Text>}
 <Text style={ui.text}>عدد الدروس</Text><Field accessibilityLabel="عدد الدروس" value={count} onChangeText={setCount} keyboardType="number-pad" editable={!busy}/>
 <Text style={ui.text}>إجمالي دقائق المذاكرة</Text><Field accessibilityLabel="إجمالي دقائق المذاكرة" value={budget} onChangeText={setBudget} keyboardType="number-pad" editable={!busy}/>
 <Text style={ui.text}>دقائق تسيبها للأكل والراحة</Text><Field accessibilityLabel="دقائق للأكل والراحة" value={reserve} onChangeText={setReserve} keyboardType="number-pad" editable={!busy}/>
 {!valid&&<Text style={ui.muted}>اختار من ١ إلى ٢٠ درسًا، ومن ٥ إلى ١٤٤٠ دقيقة للمذاكرة، ومن ٠ إلى ١٤٤٠ دقيقة للراحة.</Text>}
 <Text style={ui.text}>المواد</Text><View style={ui.chips}><Pressable accessibilityRole="radio" accessibilityState={{checked:subjectId===undefined}} disabled={busy} onPress={()=>{setSubject(undefined);setExclude([])}}><Text style={ui.link}>اقترح مزيج من المواد</Text></Pressable>{d?.subjects.map(subject=><Pressable key={subject.id} accessibilityRole="radio" accessibilityState={{checked:subjectId===subject.id}} disabled={busy} onPress={()=>{setSubject(subject.id);setExclude([])}}><Text style={ui.link}>{subject.title} · {subject.count} متراكم</Text></Pressable>)}</View>
 <State loading={preview.isFetching} error={preview.error} retry={()=>void preview.refetch()}/>
 {d&&!d.suggestions.length&&<Text style={ui.muted}>{d.subjects.length?"مفيش درس أو تقييم مناسب للوقت والاختيارات دي.":"مفيش دروس أو تقييمات متراكمة جاهزة للجدولة."}</Text>}
 {d?.suggestions.map(item=><Card key={item.lessonId}><Text style={ui.heading}>{item.subject} · {item.title}</Text><Text style={ui.muted}>{formatClock(item.start)} – {formatClock(item.end)} · {item.reason}</Text><Action title="بدّل الاختيار" disabled={busy} onPress={()=>setExclude(ids=>[...ids,item.lessonId].slice(-200))}/></Card>)}
 {error&&<Text accessibilityRole="alert" style={ui.text}>{error}</Text>}
 <Action title="اعتمد خطة اليوم" disabled={!valid||!d?.suggestions.length||preview.isFetching||busy} onPress={()=>void submit()}/><Action title="مش النهارده" disabled={busy} onPress={()=>void submit(true)}/>
 {exclude.length>0&&<Action title="رجّع الدروس المستبعدة" disabled={busy} onPress={()=>setExclude([])}/>}
 </>;
 if(!automatic)return form;
 return <Modal visible transparent animationType="slide" onRequestClose={()=>{}}><SafeAreaView style={{flex:1,backgroundColor:"#00000077",justifyContent:"flex-end"}}><View accessibilityViewIsModal style={{backgroundColor:colors.surface,maxHeight:"90%",borderTopLeftRadius:24,borderTopRightRadius:24}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14}}><Text accessibilityRole="header" style={ui.heading}>هتذاكر إيه من المتراكم النهارده؟</Text><Text style={ui.muted}>اختار وقت المذاكرة وعدد الدروس والتقييمات، والتطبيق هيوزّع الوقت على الدروس حسب الفراغات.</Text>{form}</ScrollView></View></SafeAreaView></Modal>;
}
