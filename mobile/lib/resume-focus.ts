import AsyncStorage from "@react-native-async-storage/async-storage";
type Session={id:number;state:string;startedAt:Date|string;plannedMinutes:number;pausedAt?:Date|string|null;pausedSeconds:number};
export async function rememberFocus(session:Session){
 const now=Date.now(),end=+new Date(session.startedAt)+(session.plannedMinutes*60+session.pausedSeconds)*1000;
 const paused=session.state==="paused",at=paused&&session.pausedAt?+new Date(session.pausedAt):now;
 const left=Math.max(0,Math.ceil((end-at)/1000));
 const timer={phase:"focus" as const,sessionId:session.id,target:paused?null:end,left,plannedMinutes:session.plannedMinutes};
 await AsyncStorage.setItem("seif-native-focus-v2",JSON.stringify(timer));return timer;
}
