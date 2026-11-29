import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {Page,Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
export default function DailyPlan(){
 const { colors } = useTheme(); const ui = useUI();

 const utils=trpc.useUtils(),[count,setCount]=useState("2"),[reserve,setReserve]=useState("60"),[budget,setBudget]=useState("120"),[subjectId,setSubject]=useState<number>(),[exclude,setExclude]=useState<number[]>([]);
 const input={count:+count,reserve:+reserve,budget:+budget,subjectId,exclude};
 const valid=[+count,+reserve,+budget].every(Number.isInteger)&&+count>=1&&+count<=20&&+reserve>=0&&+reserve<=1440&&+budget>=5&&+budget<=1440;
 const preview=trpc.planner.previewDaily.useQuery(input,{enabled:valid});
 const approve=trpc.planner.approveDaily.useMutation({onSuccess:()=>utils.invalidate(),onError:()=>void preview.refetch()}),skip=trpc.planner.skipDaily.useMutation({onSuccess:()=>utils.invalidate()});
 const d=preview.data;
 return <Page title="خطة مذاكرة النهارده"><Text style={ui.muted}>حدد عدد الدروس والوقت، والاقتراحات هتتوزع على الفراغات في جدولك.</Text>
 <Card><Text style={ui.text}>عدد الدروس والتقييمات</Text><Field value={count} onChangeText={setCount} keyboardType="number-pad"/><Text style={ui.text}>إجمالي دقائق المذاكرة</Text><Field value={budget} onChangeText={setBudget} keyboardType="number-pad"/><Text style={ui.text}>دقائق للأكل والراحة</Text><Field value={reserve} onChangeText={setReserve} keyboardType="number-pad"/></Card>
 <State loading={preview.isFetching} error={preview.error} retry={()=>void preview.refetch()}/>
 {d&&<><Text style={ui.heading}>متاح {Math.floor(d.available/60)} ساعة و{d.available%60} دقيقة</Text>
 <View style={ui.chips}><Pressable onPress={()=>{setSubject(undefined);setExclude([])}}><Text style={ui.link}>مزيج من المواد</Text></Pressable>{d.subjects.map(s=><Pressable key={s.id} onPress={()=>{setSubject(s.id);setExclude([])}}><Text style={[ui.link,subjectId===s.id&&{textDecorationLine:"underline"}]}>{s.title} · {s.count}</Text></Pressable>)}</View>
 {d.suggestions.map(s=><Card key={s.lessonId}><Text style={ui.heading}>{s.subject} · {s.title}</Text><Text style={ui.text}>{s.start} — {s.end}</Text><Text style={ui.muted}>{s.reason}</Text><Action title="بدّل الاختيار" onPress={()=>setExclude(ids=>[...ids,s.lessonId].slice(-200))}/></Card>)}
 {!d.suggestions.length&&<Text style={ui.muted}>مفيش درس أو تقييم مناسب للوقت والاختيارات دي.</Text>}
 <Action title="اعتمد خطة اليوم" disabled={!valid||!d.suggestions.length||preview.isFetching||approve.isPending} onPress={()=>approve.mutate({...input,day:d.day,expected:d.suggestions.map(({lessonId,start,end})=>({lessonId,start,end}))})}/></>}
 <Action title="مش النهارده" disabled={skip.isPending||approve.isPending} onPress={()=>skip.mutate()}/>
 {exclude.length>0&&<Action title="رجّع الدروس المستبعدة" onPress={()=>setExclude([])}/>}
 </Page>;
}