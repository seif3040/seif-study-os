import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import { useState } from "react";
import { Text, View, Pressable } from "react-native";
import { Page, Card, Action, State, useUI } from "@/components/native-ui";
import { assessmentCatalog, assessmentGroups, type AssessmentStatus } from "@shared/assessments";
import { trpc } from "@/lib/trpc";
const labels: Record<AssessmentStatus,string> = {pending:"لسه مفتوح",backlog:"متراكم",completed:"مكتمل"};
export default function Assessments() {
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.planner.list.useQuery(), utils=trpc.useUtils();
 const [subject,setSubject]=useState<string>(assessmentGroups[0].subject);
 const [filter,setFilter]=useState<AssessmentStatus|"all">("all");
 const change=trpc.planner.assessmentStatus.useMutation({onSuccess:()=>utils.invalidate()});
 const states=q.data?.assessments??{};
 const items=assessmentCatalog.filter(x=>x.subject===subject&&(filter==="all"||(states[x.id]??"pending")===filter));
 return <Page title="التقييمات" refresh={()=>void q.refetch()} refreshing={q.isRefetching}>
 <Text style={ui.muted}>تقييمات الترم الأول، مرتبة حسب المادة والوحدة.</Text>
 <View style={ui.chips}>{assessmentGroups.map(x=><Pressable key={x.subject} onPress={()=>setSubject(x.subject)}><Text style={[ui.link,subject===x.subject&&{textDecorationLine:"underline"}]}>{x.subject}</Text></Pressable>)}</View>
 <View style={ui.chips}>{(["all","pending","backlog","completed"] as const).map(x=><Pressable key={x} onPress={()=>setFilter(x)}><Text style={[ui.link,filter===x&&{textDecorationLine:"underline"}]}>{x==="all"?"الكل":labels[x]}</Text></Pressable>)}</View>
 <State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>
 {q.data&&items.length===0&&<Text style={ui.muted}>مفيش تقييمات بالقائمة دي.</Text>}
 {items.map(x=>{const status=states[x.id]??"pending";return <Card key={x.id}><Text style={ui.heading}>{x.title}</Text><Text style={ui.muted}>{x.subject} · صفحة {x.page} · {labels[status]}</Text>
 <Action disabled={change.isPending} title={status==="completed"?"إلغاء الإكمال":"خلصت"} onPress={()=>change.mutate({assessmentId:x.id,status:status==="completed"?"pending":"completed"})}/>
 {status!=="completed"&&<Action disabled={change.isPending} title={status==="backlog"?"شيل من المتراكم":"علّم كمتراكم"} onPress={()=>change.mutate({assessmentId:x.id,status:status==="backlog"?"pending":"backlog"})}/>}</Card>})}
 </Page>;
}