import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {router} from "expo-router";
import {Page,Card,Action,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
export default function Backlog(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.planner.list.useQuery(),plan=trpc.studyPlan.list.useQuery(),utils=trpc.useUtils();
 const [subject,setSubject]=useState(0),[all,setAll]=useState(false);
 const complete=trpc.studyPlan.complete.useMutation({onSuccess:()=>utils.invalidate()});
 const mark=trpc.planner.markBacklog.useMutation({onSuccess:()=>utils.invalidate()});
 const rows=(plan.data?.rows??[]).filter(r=>r.lesson);
 const subjects=[...new Map(rows.map(r=>[r.subject.id,r.subject])).values()];
 const waiting=rows.filter(r=>q.data?.backlog?.includes(r.lesson!.id)&&r.progress?.status!=="completed");
 const visible=(all?rows:waiting).filter(r=>!subject||r.subject.id===subject);
 return <Page title="المتراكم" refresh={()=>void utils.invalidate()}>
 <State loading={q.isLoading||plan.isLoading} error={q.error||plan.error} retry={()=>void utils.invalidate()}/>
 <Action title="التقييمات المتراكمة" onPress={()=>router.push("/assessments")}/>
 <View style={ui.chips}><Pressable onPress={()=>setSubject(0)}><Text style={ui.link}>كل المواد</Text></Pressable>{subjects.map(s=><Pressable key={s.id} onPress={()=>setSubject(s.id)}><Text style={[ui.link,subject===s.id&&{textDecorationLine:"underline"}]}>{s.title}</Text></Pressable>)}</View>
 <Text style={ui.heading}>{waiting.length} درس متراكم</Text><Action title={all?"عرض المتراكم فقط":"تحديد دروس كمتراكم"} onPress={()=>setAll(!all)}/>
 {visible.map(r=>{const marked=q.data?.backlog?.includes(r.lesson!.id);return <Card key={r.lesson!.id}><Text style={ui.heading}>{r.lesson!.title}</Text><Text style={ui.muted}>{r.subject.title} · {r.chapter?.title} · {r.lesson!.estimatedMinutes} دقيقة</Text>
 <Action title={marked?"شيل من المتراكم":"علّم كمتراكم"} disabled={mark.isPending} onPress={()=>mark.mutate({lessonIds:[r.lesson!.id],marked:!marked})}/>
 {marked&&r.progress?.status!=="completed"&&<Action title="خلصت" disabled={complete.isPending} onPress={()=>complete.mutate({lessonId:r.lesson!.id})}/>}
 <Action title="افتح خطة المنهج" onPress={()=>router.push("/plan")}/></Card>})}
 {q.data&&plan.data&&!visible.length&&<Text style={ui.muted}>مفيش دروس بالقائمة دي.</Text>}
 </Page>;
}