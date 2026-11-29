import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {Text} from "react-native";
import {Page,Card,Action,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
import {buildYearReviews,yearReviewDate} from "@shared/studyResources";
export default function YearReview(){
 const { colors } = useTheme(); const ui = useUI();

 const plan=trpc.studyPlan.list.useQuery(),planner=trpc.planner.list.useQuery(),utils=trpc.useUtils();
 const finish=trpc.planner.finishYearReview.useMutation({onSuccess:()=>utils.invalidate()});
 const today=plannerToday(),completed=new Set(planner.data?.completedYearReviews);
 const groups=new Map<number,NonNullable<typeof plan.data>["rows"]>();
 for(const row of plan.data?.rows??[]){if(!row.lesson)continue;const list=groups.get(row.subject.id)??[];list.push(row);groups.set(row.subject.id,list);}
 const previews=[...groups.values()].flatMap(rows=>{
 if(rows.some(r=>r.progress?.status!=="completed"||!r.progress.completedAt))return [];
 const end=Math.max(...rows.map(r=>+new Date(r.progress!.completedAt!)));
 return buildYearReviews(yearReviewDate(end),rows.length,today).map(item=>({...item,subject:rows[0].subject.title,id:rows[0].subject.id,rows}));
 }).filter(i=>i.day>=today||!completed.has(i.id+":"+i.day)).sort((a,b)=>a.day.localeCompare(b.day));
 return <Page title="مراجعة آخر السنة"><Text style={ui.muted}>بتبدأ بعد آخر درس مكتمل بأسبوع. المواد الأطول ليها يومين في الأسبوع.</Text>
 <State loading={plan.isLoading||planner.isLoading} error={plan.error||planner.error} retry={()=>void utils.invalidate()}/>
 {!previews.length&&plan.data&&<Text style={ui.muted}>أول ما تخلّص مادة، مواعيد مراجعتها هتظهر هنا.</Text>}
 {previews.map(i=><Card key={i.id+":"+i.day}><Text style={ui.heading}>{i.subject} · {i.title}</Text><Text style={ui.muted}>{i.day} · {i.to-i.from+1} درس</Text>
 {i.rows.slice(i.from-1,i.to).map(r=><Text key={r.lesson!.id} style={ui.text}>{r.chapter?.title} · {r.lesson!.title}</Text>)}
 {completed.has(i.id+":"+i.day)?<Text style={ui.text}>تمت المراجعة ✓</Text>:i.day<=today&&<Action title="خلصت المراجعة" disabled={!planner.data||finish.isPending} onPress={()=>finish.mutate({subjectId:i.id,day:i.day})}/>}
 </Card>)}</Page>;
}