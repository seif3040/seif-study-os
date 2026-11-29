import {createContext,useContext,useState,useEffect,type PropsWithChildren} from "react";
import {useVideoPlayer} from "expo-video";
import {useEvent} from "expo";
import {Pressable,Text,View} from "react-native";
import catalog from "@/assets/quran-catalog.json";
import {useMobileAuth} from "@/hooks/use-mobile-auth";
import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
type Controls={active:number,reader:number,shuffle:boolean,playing:boolean,error:string,play:(id:number)=>void,selectReader:(index:number)=>void,toggle:()=>void,next:()=>void,previous:()=>void,toggleShuffle:()=>void};
const Context=createContext<Controls|null>(null);
export function useQuran(){const c=useContext(Context);if(!c)throw Error("Missing Quran provider");return c;}
export function QuranProvider({children}:PropsWithChildren){
 const { colors } = useTheme();

 const [active,setActive]=useState(0),[reader,setReader]=useState(0),[shuffle,setShuffle]=useState(false),[error,setError]=useState("");
 const player=useVideoPlayer(null);
 const {authenticated}=useMobileAuth();
 useEffect(()=>{if(!authenticated){player.pause();setActive(0)}},[authenticated,player]);
 const {isPlaying}=useEvent(player,"playingChange",{isPlaying:player.playing});
 const {status}=useEvent(player,"statusChange",{status:player.status});
 function next(){setActive(id=>shuffle?((id+1+Math.floor(Math.random()*113))%114)+1:Math.min(114,id+1));}
 useEffect(()=>{if(!active)return;let cancelled=false;setError("");
 player.replaceAsync({uri:catalog.reciters[reader].base+String(active).padStart(3,"0")+".mp3"}).then(()=>{if(!cancelled)player.play()}).catch(()=>{if(!cancelled)setError("تعذّر تشغيل التلاوة، جرّب تاني.")});return()=>{cancelled=true;};
 },[active,reader,player]);
 useEffect(()=>{const sub=player.addListener("playToEnd",next);return()=>sub.remove()},[player,shuffle]);
 const controls:Controls={active,reader,shuffle,playing:isPlaying,error:status==="error"?"تعذّر تشغيل التلاوة. راجع الإنترنت.":error,play:id=>{if(id===active){player.play();return}setActive(id)},selectReader:setReader,toggle:()=>isPlaying?player.pause():player.play(),next,previous:()=>setActive(id=>Math.max(1,id-1)),toggleShuffle:()=>{setShuffle(v=>!v);if(!active)setActive(1+Math.floor(Math.random()*114))}};
 return <Context.Provider value={controls}>{children}{active>0&&<View style={{position:"absolute",bottom:82,left:12,right:12,padding:12,borderRadius:16,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between"}}>
 <Text style={{color:colors.foreground,fontWeight:"800",flex:1,textAlign:"right"}}>سورة {catalog.surahs[active-1].name}</Text>
 <Pressable accessibilityRole="button" accessibilityLabel={isPlaying?"إيقاف التلاوة":"تشغيل التلاوة"} onPress={controls.toggle} style={{padding:10}}><Text style={{color:colors.primary}}>{isPlaying?"إيقاف":"تشغيل"}</Text></Pressable>
 <Pressable accessibilityRole="button" accessibilityLabel="إغلاق مشغل التلاوة" onPress={()=>{player.pause();setActive(0)}} style={{padding:10}}><Text style={{color:colors.primary}}>×</Text></Pressable>
 </View>}</Context.Provider>;
}