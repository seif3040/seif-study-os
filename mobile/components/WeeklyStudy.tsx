import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {router} from "expo-router";
import {Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
export function WeeklyStudy(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.dashboard.weeklyStudy.useQuery({day:plannerToday()}),utils=trpc.useUtils();
 const save=trpc.dashboard.saveWeeklyStudy.useMutation({onSuccess:()=>utils.invalidate()});
 const [target,setTarget]=useState("1");
 const d=q.data;
 return <><State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>{d&&<>
 <Card><Text style={ui.heading}>إنجازاتك بالتفصيل</Text><Text style={ui.text}>{d.cleared} درس خلصتهم من المتراكم</Text>
 {d.lessons.map(l=><Text key={l.id} style={ui.muted}>{l.subject} · {l.title}{l.backlog?" · من المتراكم":""}</Text>)}
 {d.tasks.map(t=><Text key={t.id} style={ui.muted}>✓ {t.title}</Text>)}
 {d.improved.map(e=><Text key={e.id} style={ui.text}>{e.title} · من {e.previous}٪ إلى {e.score}٪</Text>)}
 </Card><Card><Text style={ui.heading}>{d.pickingSaturday?"اختار بداية السبت":"مذاكرة النهارده"}</Text>
 <View style={ui.chips}>{([["light","خفيف"],["normal","عادي"],["focused","مركّز"]] as const).map(([effort,label])=><Pressable key={effort} disabled={save.isPending} onPress={()=>save.mutate({week:d.week,effort})}><Text style={[ui.link,d.effort===effort&&{textDecorationLine:"underline"}]}>{label}</Text></Pressable>)}</View>
 <Text style={ui.muted}>وقت الجلسة حسب الفراغ · لحد {d.budget} دقيقة</Text>
 {d.picked&&<Text style={ui.text}>اختيارك: {d.picked.title}</Text>}
 {d.suggestions.map(s=><Card key={s.kind+s.id}><Text style={ui.heading}>{s.title}</Text><Text style={ui.muted}>{s.subject} · {s.reason} · {s.minutes} دقيقة</Text>
 <Action title={d.pickingSaturday?"اختار دي":"ابدأ"} disabled={save.isPending} onPress={()=>d.pickingSaturday?save.mutate({week:d.week,start:{kind:s.kind,id:s.id}}):s.kind==="lesson"?router.push({pathname:"/lesson",params:{id:String(s.id)}}):router.push({pathname:"/resources",params:{tab:"homework"}})}/></Card>)}
 {d.picked&&<Action title="شيل الاختيار" disabled={save.isPending} onPress={()=>save.mutate({week:d.week,start:null})}/>}
 </Card><Card><Text style={ui.heading}>هدف الأسبوع</Text>{d.goal&&<Text style={ui.text}>{d.goal.title} · {Math.min(d.goal.done,d.goal.target)} من {d.goal.target}{d.goal.done>=d.goal.target?" ✓":""}</Text>}
 <Field value={target} onChangeText={setTarget} keyboardType="number-pad" placeholder="عدد دروس المتراكم المستهدف"/>
 {d.choices.subjects.map(s=><Action key={s.id} title={"هدف متراكم "+s.title+" · المتاح "+s.count} disabled={save.isPending||!Number.isInteger(+target)||+target<1||+target>Math.min(20,s.count)} onPress={()=>save.mutate({week:d.week,goal:{kind:"backlog",subjectId:s.id,target:+target}})}/>)}
 {d.choices.homework.map(t=><Action key={t.id} title={"هدف: "+t.title} disabled={save.isPending} onPress={()=>save.mutate({week:d.week,goal:{kind:"homework",taskId:t.id}})}/>)}
 {d.goal&&<Action title="شيل الهدف" disabled={save.isPending} onPress={()=>save.mutate({week:d.week,goal:null})}/>}
 </Card></>}</>;
}