import AsyncStorage from "@react-native-async-storage/async-storage";
export type StudyMessage={id:string;text:string;at:number;read:boolean;path:string};
type Inbox={messages:StudyMessage[];morningDay?:string};
const queues=new Map<number,Promise<unknown>>();
const key=(owner:number)=>"seif-native-inbox:"+owner;
export async function readInbox(owner:number):Promise<Inbox>{
 const raw=await AsyncStorage.getItem(key(owner));if(!raw)return {messages:[]};
 try{const value=JSON.parse(raw);return {morningDay:typeof value.morningDay==="string"?value.morningDay:undefined,messages:Array.isArray(value.messages)?value.messages.filter((m:StudyMessage)=>m&&typeof m.id==="string"&&typeof m.text==="string"&&Number.isFinite(m.at)&&typeof m.read==="boolean"&&typeof m.path==="string").slice(0,50):[]}}catch{return {messages:[]}}
}
function change(owner:number,update:(inbox:Inbox)=>Inbox){
 const previous=queues.get(owner)??Promise.resolve();
 const next=previous.catch(()=>{}).then(async()=>{const inbox=update(await readInbox(owner));await AsyncStorage.setItem(key(owner),JSON.stringify(inbox));return inbox});
 queues.set(owner,next);void next.finally(()=>{if(queues.get(owner)===next)queues.delete(owner)}).catch(()=>{});return next;
}
export function recordMorningBrief(owner:number,day:string,text:string,at=Date.now()){return change(owner,inbox=>inbox.morningDay===day?inbox:{morningDay:day,messages:[{id:"morning-"+day,text,at,read:false,path:"/today"},...inbox.messages].slice(0,50)})}
export function markMessagesRead(owner:number,id?:string){return change(owner,inbox=>({...inbox,messages:inbox.messages.map(message=>!id||message.id===id?{...message,read:true}:message)}))}
