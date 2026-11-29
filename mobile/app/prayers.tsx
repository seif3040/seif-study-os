import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useEffect,useState} from "react";
import {Alert,Text} from "react-native";
import {Page,Card,Action,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import {nawafil} from "@shared/nawafil";
import {plannerToday} from "@shared/studyPlanner";
export default function Prayers(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.prayers.today.useQuery(undefined,{refetchInterval:60000}), planner=trpc.planner.list.useQuery(),utils=trpc.useUtils();
 const [now,setNow]=useState(new Date());useEffect(()=>{const id=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(id)},[]);
 const day=plannerToday(now),clock=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);
 const minutes=(v:string)=>Number(v.slice(0,2))*60+Number(v.slice(3,5));
 const log=trpc.prayers.log.useMutation({onSuccess:()=>utils.invalidate()});
 const naf=trpc.prayers.setNafl.useMutation({onSuccess:()=>utils.invalidate()});
 return <Page title="مواقيت الصلاة · القاهرة" refresh={()=>void q.refetch()} refreshing={q.isRefetching}>
 <Text style={ui.muted}>الفجر بالنقاط لحد أذان الظهر. باقي الصلوات خلال ساعة من الأذان؛ الحصة المتعارضة تمدّ التسجيل لآخر اليوم.</Text>
 <State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>
 {q.data?.day===day&&q.data.prayers.map(p=>{const can=!!p.time&&p.endMinute!==null&&minutes(clock)>=minutes(p.time)&&minutes(clock)<p.endMinute;
 return <Card key={p.prayer}><Text style={ui.heading}>{p.name}</Text><Text style={ui.text}>{p.time??"الموعد غير متاح"}</Text>
 <Action title={p.done?"اتسجّلت ✓":can?"سجّل الصلاة":"خارج وقت التسجيل"} disabled={p.done||!can||log.isPending} onPress={()=>Alert.alert("تأكيد الصلاة",p.prayer==="Fajr"?"صلّيت الفجر في البيت؟":"نزلت وصلّيت الصلاة دي في الجامع؟",[{text:"لأ",style:"cancel"},{text:"أيوه، سجّل",onPress:()=>log.mutate({day,prayer:p.prayer,location:p.prayer==="Fajr"?"home":"mosque"})}])}/></Card>})}
 <Card><Text style={ui.heading}>النوافل والسنن</Text>{nawafil.map(name=>{const done=planner.data?.nawafilByDay?.[day]?.includes(name)??false;return <Action key={name} title={(done?"✓ ":"")+name} disabled={!planner.data||naf.isPending||q.data?.awarded} onPress={()=>naf.mutate({day,name,done:!done})}/>})}</Card>
 </Page>;
}