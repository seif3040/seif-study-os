import {createContext,useContext,useEffect,useState,type PropsWithChildren} from "react";
import {AppState,Modal,Pressable,ScrollView,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useMobileAuth} from "@/hooks/use-mobile-auth";
import {useTheme} from "@/hooks/use-theme";
import {trpc} from "@/lib/trpc";
import {plannerToday} from "@shared/studyPlanner";
import {morningStudyMessage} from "../../client/src/lib/studyBrief";
import {readInbox,recordMorningBrief,markMessagesRead,type StudyMessage} from "@/lib/study-inbox";
import {Action,useUI} from "./native-ui";
const Context=createContext<{messages:StudyMessage[];error:boolean;mark:(id?:string)=>Promise<boolean>}|null>(null);
const hour=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"numeric",hourCycle:"h23"});
export function StudyInboxProvider({children}:PropsWithChildren){
 const {authenticated}=useMobileAuth(),utils=trpc.useUtils();
 const user=trpc.auth.me.useQuery(undefined,{enabled:authenticated}),owner=authenticated?user.data?.id:undefined;
 const [messages,setMessages]=useState<StudyMessage[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let disposed=false,checking=false;setMessages([]);setError(false);if(owner===undefined)return;
 const refresh=async()=>{if(checking)return;checking=true;try{
 let inbox=await readInbox(owner);
 if(!disposed)setMessages(inbox.messages);
 const day=plannerToday();
 if(Number(hour.format(new Date()))>=7&&inbox.morningDay!==day){
 const brief=await utils.client.dashboard.dayBrief.query();
 if(disposed||brief.day!==day)return;
 inbox=await recordMorningBrief(owner,day,morningStudyMessage(brief,brief.friday));
 if(!disposed)setMessages(inbox.messages);
 }
 if(!disposed)setError(false);
 }catch{if(!disposed)setError(true)}finally{checking=false}};
 void refresh();const timer=setInterval(()=>void refresh(),60000),listener=AppState.addEventListener("change",state=>{if(state==="active")void refresh()});
 return()=>{disposed=true;clearInterval(timer);listener.remove()};
 },[owner,utils]);
 async function mark(id?:string){if(owner===undefined)return false;try{const inbox=await markMessagesRead(owner,id);setMessages(inbox.messages);setError(false);return true}catch{setError(true);return false}}
 return <Context.Provider value={{messages,error,mark}}>{children}</Context.Provider>;
}
const date=new Intl.DateTimeFormat("ar-EG",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Cairo"});
export function StudyInboxButton(){
 const inbox=useContext(Context),{colors}=useTheme(),ui=useUI(),[open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 if(!inbox)return null;const unread=inbox.messages.filter(m=>!m.read).length;
 return <><Pressable accessibilityRole="button" accessibilityLabel={unread?"رسائل المذاكرة، "+unread+" جديدة":"رسائل المذاكرة"} onPress={()=>setOpen(true)} style={{padding:10}}><Ionicons name="notifications-outline" size={22} color={colors.foreground}/>{unread>0&&<View style={{position:"absolute",right:7,top:7,width:7,height:7,borderRadius:4,backgroundColor:colors.primary}}/>}</Pressable>
 <Modal visible={open} transparent animationType="slide" onRequestClose={()=>setOpen(false)}><SafeAreaView style={{flex:1,backgroundColor:"#00000077",justifyContent:"flex-end"}}><View accessibilityViewIsModal style={{backgroundColor:colors.surface,maxHeight:"88%",borderTopLeftRadius:24,borderTopRightRadius:24}}><ScrollView contentContainerStyle={{padding:20,gap:14}}><Text accessibilityRole="header" style={ui.heading}>رسائل المذاكرة</Text>
 {unread>0&&<Action title="علّم الكل كمقروء" disabled={busy} onPress={()=>{setBusy(true);void inbox.mark().finally(()=>setBusy(false))}}/>}
 {inbox.error&&<Text accessibilityRole="alert" style={ui.muted}>تعذّر تحميل أو حفظ الرسائل. هنحاول تاني لما ترجع للتطبيق.</Text>}
 {inbox.messages.length?inbox.messages.map(message=><Pressable key={message.id} accessibilityRole="button" disabled={busy} onPress={()=>{setBusy(true);void inbox.mark(message.id).then(ok=>{if(ok){setOpen(false);router.push("/(tabs)/today")}}).finally(()=>setBusy(false))}} style={[ui.card,{borderColor:message.read?colors.border:colors.primary,backgroundColor:message.read?colors.surface:colors.primarySoft}]}><Text style={ui.text}>{message.text}</Text><Text style={ui.muted}>{date.format(message.at)}</Text></Pressable>):<Text style={ui.muted}>رسالة الصبح والتنبيهات الجديدة هتظهر هنا.</Text>}
 <Action title="إغلاق" onPress={()=>setOpen(false)}/></ScrollView></View></SafeAreaView></Modal></>;
}
