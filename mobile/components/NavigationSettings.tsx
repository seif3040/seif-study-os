import {useRef,useState} from "react";
import {Pressable,Text,View} from "react-native";
import {defaultDesktopTabs,defaultMobileTabs,desktopNavigation,mobileNavigation,type NavigationPrefs} from "@shared/navigation";
import {nativeDestinations} from "@/lib/navigation";
import {trpc} from "@/lib/trpc";
import {Action,Card,State,useUI} from "./native-ui";
const defaults={mobile:[...defaultMobileTabs],desktop:[...defaultDesktopTabs]};
export function NavigationSettings(){
 const ui=useUI(),planner=trpc.planner.list.useQuery(),utils=trpc.useUtils(),save=trpc.planner.saveNavigation.useMutation(),lock=useRef(false);
 const [device,setDevice]=useState<"mobile"|"desktop">("mobile"),[draft,setDraft]=useState<NavigationPrefs>(),[error,setError]=useState("");
 const saved=planner.data?.navigation,prefs=draft??(saved?{mobile:[...mobileNavigation(saved)],desktop:[...desktopNavigation(saved)]}:defaults),paths=prefs[device],limit=device==="mobile"?5:nativeDestinations.length;
 function update(next:string[]){if(!lock.current)setDraft({...prefs,[device]:next})}
 function move(index:number,step:number){const next=[...paths];[next[index],next[index+step]]=[next[index+step],next[index]];update(next)}
 async function submit(){if(!draft||lock.current)return;lock.current=true;setError("");try{await save.mutateAsync(prefs);await utils.planner.list.invalidate();setDraft(undefined)}catch{setError("تعذّر حفظ الترتيب. اختياراتك موجودة، جرّب تاني.")}finally{lock.current=false}}
 return <Card><Text style={ui.heading}>ترتيب التبويبات</Text><View style={ui.chips}>{(["mobile","desktop"] as const).map(value=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:device===value}} disabled={save.isPending} onPress={()=>setDevice(value)}><Text style={ui.link}>{value==="mobile"?"الموبايل":"اللابتوب"}</Text></Pressable>)}</View>
 <State loading={planner.isLoading} error={planner.error} retry={()=>void planner.refetch()}/>
 {planner.data&&<><Text style={ui.muted}>{device==="mobile"?"شريط الموبايل من اليمين للشمال. تقدر تختار لحد ٥ تبويبات.":"ترتيب القائمة الجانبية من فوق لتحت."}</Text>
 {paths.map((path,index)=>{const label=nativeDestinations.find(item=>item.path===path)?.title??path;return <View key={path} style={{flexDirection:"row-reverse",alignItems:"center",gap:4,paddingVertical:6}}><Text style={[ui.text,{flex:1}]}>{label}</Text><Control label={"قدّم "+label} text="↑" disabled={save.isPending||index===0} onPress={()=>move(index,-1)}/><Control label={"أخّر "+label} text="↓" disabled={save.isPending||index===paths.length-1} onPress={()=>move(index,1)}/><Control label={"اخفِ "+label} text="إخفاء" disabled={save.isPending||paths.length===1||(device==="desktop"&&path==="/settings")} onPress={()=>update(paths.filter(item=>item!==path))}/></View>})}
 {paths.length<limit&&<><Text style={ui.text}>أضف تبويب</Text><View style={ui.chips}>{nativeDestinations.filter(item=>!paths.includes(item.path)).map(item=><Pressable key={item.path} accessibilityRole="button" accessibilityLabel={"أضف "+item.title} disabled={save.isPending} onPress={()=>update([...paths,item.path])}><Text style={ui.link}>+ {item.title}</Text></Pressable>)}</View></>}
 {error&&<Text accessibilityRole="alert" style={ui.text}>{error}</Text>}
 <Action title="حفظ الترتيب" disabled={!draft||save.isPending} onPress={()=>void submit()}/><Action title="رجّع ترتيب الجهاز الافتراضي" disabled={save.isPending} onPress={()=>update(defaults[device])}/>
 </>}
 </Card>;
}

function Control({label,text,disabled,onPress}:{label:string;text:string;disabled:boolean;onPress:()=>void}){const ui=useUI();return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center",opacity:disabled?.4:1}}><Text style={ui.link}>{text}</Text></Pressable>}
