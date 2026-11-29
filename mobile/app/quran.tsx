import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {Page,Card,Action,Field,useUI} from "@/components/native-ui";
import {useQuran} from "@/components/QuranPlayer";
import catalog from "@/assets/quran-catalog.json";
const normalize=(s:string)=>s.trim().replace(/[أإآٱ]/g,"ا").replace(/[\u064B-\u065F]/g,"");
export default function Quran(){
 const { colors } = useTheme(); const ui = useUI();

 const q=useQuran(),[search,setSearch]=useState("");
 return <Page title="القرآن الكريم"><Text style={ui.muted}>اختار السورة والقارئ واسمع التلاوة.</Text>
 <Card><Text style={ui.heading}>{q.active?"سورة "+catalog.surahs[q.active-1].name:"اختار سورة للتشغيل"}</Text>
 {catalog.reciters.map((r,i)=><Action key={r.base} title={(i===q.reader?"✓ ":"")+r.name} onPress={()=>q.selectReader(i)}/>)}
 {q.active>0&&<><Action title={q.playing?"إيقاف مؤقت":"تشغيل"} onPress={q.toggle}/><View style={ui.chips}><Pressable disabled={q.active<=1} onPress={q.previous}><Text style={ui.link}>السابقة</Text></Pressable><Pressable disabled={q.active>=114&&!q.shuffle} onPress={q.next}><Text style={ui.link}>التالية</Text></Pressable></View></>}
 <Action title={q.shuffle?"إيقاف العشوائي":"شغّل سورة عشوائية"} onPress={q.toggleShuffle}/>{q.error?<Text style={ui.text}>{q.error}</Text>:null}</Card>
 <Field placeholder="ابحث باسم السورة أو رقمها" value={search} onChangeText={setSearch}/>
 {catalog.surahs.filter(s=>normalize(s.name).includes(normalize(search))||String(s.id)===search.trim()||s.id.toLocaleString("ar-EG")===search.trim()).map(s=><Action key={s.id} title={s.id+" · "+s.name+(q.active===s.id?" ✓":"")} onPress={()=>q.play(s.id)}/>)}
 </Page>
}