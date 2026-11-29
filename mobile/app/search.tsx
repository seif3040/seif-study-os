import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useEffect,useState} from "react";
import {Text} from "react-native";
import {router} from "expo-router";
import {Page,Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
export default function Search(){
 const { colors } = useTheme(); const ui = useUI();

 const [text,setText]=useState(""),[query,setQuery]=useState("");
 useEffect(()=>{const id=setTimeout(()=>setQuery(text.trim()),250);return()=>clearTimeout(id)},[text]);
 const q=trpc.workspaceSearch.useQuery({query},{enabled:query.length>=2});
 const d=q.data;
 const groups=d?[
 {title:"المواد",route:"/plan",rows:d.subjects},
 {title:"الدروس",route:"/plan",rows:d.lessons},
 {title:"المهام",route:"/(tabs)/tasks",rows:d.tasks},
 {title:"الامتحانات",route:"/exams-flashcards",rows:d.exams}
 ]:[];
 return <Page title="ابحث في مذاكرتك"><Field value={text} onChangeText={setText} placeholder="اسم مادة، درس، مهمة أو امتحان…" maxLength={100} autoFocus/>
 {query.length>=2&&<><State loading={q.isFetching} error={q.error} retry={()=>void q.refetch()}/>{q.isSuccess&&!groups.some(g=>g.rows.length)&&<Text style={ui.muted}>مفيش نتائج مطابقة.</Text>}
 {groups.filter(g=>g.rows.length).map(g=><Card key={g.title}><Text style={ui.heading}>{g.title}</Text>{g.rows.map(r=><Action key={r.id} title={r.title} onPress={()=>g.title==="الدروس"?router.push({pathname:"/lesson",params:{id:String(r.id)}}):router.push(g.route as never)}/>)}</Card>)}</>}
 </Page>
}