import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Text,View,Pressable} from "react-native";
import {Page,Card,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
export default function Coins(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.coins.ledger.useQuery();const [search,setSearch]=useState(""),[kind,setKind]=useState("all");
 let balance=q.data?.summary.balance??0;
 const history=[...(q.data?.entries??[])].sort((a,b)=>+new Date(b.createdAt)-+new Date(a.createdAt)||b.id-a.id).map(e=>{const row={...e,balance};balance-=e.amount;return row});
 const visible=history.filter(e=>e.reason.includes(search.trim())&&(kind==="all"||(kind==="earned"?e.amount>0:e.amount<0)));
 return <Page title="كشف حساب الكوينز" refresh={()=>void q.refetch()} refreshing={q.isRefetching}>
 <State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>
 {q.data&&<Card><Text style={ui.heading}>الرصيد الحالي: {q.data.summary.balance}</Text><Text style={ui.text}>مكتسب {q.data.summary.earned} · منفق {q.data.summary.spent}</Text></Card>}
 <Field value={search} onChangeText={setSearch} placeholder="ابحث عن نشاط أو هدية"/>
 <View style={ui.chips}>{[["all","كل الحركات"],["earned","مكتسب"],["spent","منفق"]].map(([key,label])=><Pressable key={key} onPress={()=>setKind(key)}><Text style={[ui.link,kind===key&&{textDecorationLine:"underline"}]}>{label}</Text></Pressable>)}</View>
 {visible.map(e=><Card key={e.id}><Text style={ui.heading}>{e.reason}</Text><Text style={ui.text}>{e.amount>0?"+":""}{e.amount} · الرصيد {e.balance}</Text><Text style={ui.muted}>{new Date(e.createdAt).toLocaleString("ar-EG",{timeZone:"Africa/Cairo"})}</Text></Card>)}
 {q.data&&!visible.length&&<Text style={ui.muted}>مفيش حركات مطابقة.</Text>}
 </Page>
}