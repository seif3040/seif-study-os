import {LinearGradient} from "expo-linear-gradient";
import {heroGradients} from "@/constants/hero";
import {useEffect,useState} from "react";
import {AppState,Pressable,RefreshControl,ScrollView,Text,View} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {ScreenContainer} from "@/components/screen-container";
import {Card,Action,State,useUI} from "@/components/native-ui";
import {useTheme} from "@/hooks/use-theme";
import {trpc} from "@/lib/trpc";
import {welcomeRecap,arabicNumber as number,durationLabel} from "@/lib/welcome";
import {WeeklyStudy} from "@/components/WeeklyStudy";
import {WelcomeStudyStart} from "@/components/WelcomeStudyStart";
import {videoSubjectNames} from "@shared/lessonSources";
const date=new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",dateStyle:"full"});
const short=new Intl.DateTimeFormat("ar-EG",{timeZone:"UTC",weekday:"long",day:"numeric",month:"short"});
const label=(day:string)=>short.format(new Date(day+"T12:00:00Z"));
export default function WelcomeScreen(){
 const {colors,themeId}=useTheme(),ui=useUI(),utils=trpc.useUtils();
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const refresh=()=>setNow(new Date());const timer=setInterval(refresh,60000);const listener=AppState.addEventListener("change",s=>{if(s==="active")refresh()});return()=>{clearInterval(timer);listener.remove()}},[]);
 const initial=welcomeRecap(now),query=trpc.dashboard.welcome.useQuery({day:initial.today}),open=trpc.video.open.useQuery();
 const d=welcomeRecap(now,query.data),latest=open.data?.[0],morning=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"numeric",hourCycle:"h23"}).format(now))<12;
 const seconds=Math.floor(latest?(latest.sourceMode==="external"?latest.activeSeconds:latest.lastPlaybackPosition??0):0),clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
 return <ScreenContainer><View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingHorizontal:16,borderBottomWidth:1,borderColor:colors.border,minHeight:56}}>
 <Pressable accessibilityRole="button" accessibilityLabel="افتح القائمة" onPress={()=>router.push("/(tabs)/more")} style={{padding:12}}><Ionicons name="menu" size={24} color={colors.foreground}/></Pressable><Text style={ui.heading}>الرئيسية</Text><Pressable accessibilityRole="button" accessibilityLabel="ابحث" onPress={()=>router.push("/search")} style={{padding:12}}><Ionicons name="search" size={23} color={colors.foreground}/></Pressable></View>
 <ScrollView contentContainerStyle={[ui.page,{padding:16,gap:20}]} refreshControl={<RefreshControl tintColor={colors.primary} refreshing={query.isRefetching} onRefresh={()=>void utils.invalidate()}/>}>
 <LinearGradient colors={heroGradients[themeId]} start={{x:1,y:0}} end={{x:0,y:1}} style={{borderRadius:32,padding:24,gap:16}}><Text style={[ui.muted,{color:"#ffffff"}]}>{date.format(now)}</Text><View style={{flexDirection:"row-reverse",gap:10,alignItems:"center"}}><Ionicons name={morning?"sunny-outline":"moon-outline"} size={30} color="#ffffff"/><Text style={[ui.title,{color:colors.primaryForeground,flex:1}]}>{morning?"صباح الخير يا سيف":"مساء الخير يا سيف"}</Text></View>
 {d.friday&&<Text style={[ui.text,{color:colors.primaryForeground}]}>النهارده إجازة. استمتع بيومك يا سيف!</Text>}<Pressable accessibilityRole="button" onPress={()=>router.push("/(tabs)/today")} style={{backgroundColor:colors.surface,borderRadius:14,padding:12,alignSelf:"flex-end"}}><Text style={ui.link}>افتح النهارده ←</Text></Pressable></LinearGradient>
 <Card><Text style={ui.heading}>{d.friday?"ملخص إنجازات الأسبوع اللي فات":"إنجازاتك النهارده"}</Text>{d.friday&&<Text style={ui.muted}>{label(d.start)} – {label(d.end)}</Text>}<State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>
 {query.isSuccess&&<><View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:8}}>{[["وقت المذاكرة",durationLabel(d.totals.minutes)],["دروس مكتملة",number.format(d.totals.lessons)],["مهام مكتملة",number.format(d.totals.tasks)],["جلسات بومودورو",number.format(d.totals.sessions)]].map(([title,value])=><View key={title} style={{flexBasis:"47%",flexGrow:1,backgroundColor:colors.primarySoft,padding:12,borderRadius:12,borderWidth:1,borderColor:colors.border}}><Text style={ui.muted}>{title}</Text><Text style={ui.heading}>{value}</Text></View>)}</View>
 {d.friday&&d.days.map(day=><View key={day.day} style={{gap:6,paddingVertical:10}}><Text style={ui.text}>{label(day.day)}</Text><View accessibilityRole="progressbar" accessibilityValue={{min:0,max:d.max,now:day.minutes}} style={{height:7,borderRadius:4,backgroundColor:colors.border,overflow:"hidden"}}><View style={{alignSelf:"flex-end",height:7,width:(day.minutes/d.max*100+"%") as `${number}%`,backgroundColor:colors.primary}}/></View><Text style={ui.muted}>{durationLabel(day.minutes)} · {number.format(day.lessons)} درس · {number.format(day.tasks)} مهمة</Text></View>)}</>}
 <Action title="كل التحليلات ←" onPress={()=>router.push("/insights")}/></Card>
 {latest&&<Card><Text style={ui.heading}>كمّل آخر حاجة</Text><Text style={ui.muted}>{latest.lessonTitle||videoSubjectNames[latest.subject]} · {latest.sourceMode==="external"?"وقت الدراسة المسجّل":"وقفت عند"} {clock}</Text><Action title={"كمّل "+videoSubjectNames[latest.subject]} onPress={()=>router.push({pathname:"/video",params:{subject:latest.subject,resume:"1"}})}/></Card>}
 {!d.friday&&<WelcomeStudyStart day={d.today}/>}<WeeklyStudy day={d.today} friday={d.friday}/>
 {d.friday&&query.isSuccess&&<Card><Text style={ui.heading}>نكمل الأسبوع الجاي</Text><Text style={ui.muted}>{d.activeDays?("اشتغلت في "+number.format(d.activeDays)+" من ٧ أيام الأسبوع ده. خد راحتك النهارده وابدأ السبت بخطوة تقدر تكمّلها."):"السبت بداية جديدة. اختار درس واحد أو مهمة صغيرة تبدأ بيها."}</Text>{d.bestDay.minutes>0&&<Text style={ui.text}>أكتر يوم ذاكرت فيه كان {label(d.bestDay.day)} · {durationLabel(d.bestDay.minutes)}. لو كان الوقت ده مناسب لك، جرّب تحجز وقت شبهه الأسبوع الجاي.</Text>}<Text style={ui.text}>ابدأ يوم {label(d.nextWeekStart)} بجلسة تركيز ٢٥ دقيقة أو بمهمة واحدة من جدولك.</Text><Action title="خطط للأسبوع الجاي" onPress={()=>router.push("/sources")}/><Action title="اختار أول درس" onPress={()=>router.push("/backlog")}/></Card>}
 </ScrollView></ScreenContainer>;
}
