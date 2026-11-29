import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Alert,Text} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as DocumentPicker from "expo-document-picker";
import {Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
export function SettingsTools(){
 const { colors } = useTheme(); const ui = useUI();

 const utils=trpc.useUtils(),trash=trpc.trash.list.useQuery(),rates=trpc.economy.rates.useQuery(),catalog=trpc.rewards.list.useQuery(),daily=trpc.backup.daily.useQuery();
 const restoreTrash=trpc.trash.restore.useMutation({onSuccess:()=>utils.invalidate()}),backup=trpc.backup.export.useMutation(),saved=trpc.backup.downloadDaily.useMutation(),restore=trpc.backup.restore.useMutation();
 const [raw,setRaw]=useState(""),[preview,setPreview]=useState<{name:string;missing:number;retained:number}[]>();
 const [busy,setBusy]=useState(false);
 async function saveFile(name:string,body:string){
 const permission=await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();if(!permission.granted)return;
 const uri=await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri,name,"application/json");await FileSystem.writeAsStringAsync(uri,body);Alert.alert("اتحفظ","تم حفظ النسخة الاحتياطية.");
 }
 async function act(work:()=>Promise<unknown>){setBusy(true);try{await work()}catch(e){Alert.alert("تعذّر إكمال الطلب",e instanceof Error?e.message:"حاول تاني.")}finally{setBusy(false)}}
 async function pick(){setPreview(undefined);setRaw("");const r=await DocumentPicker.getDocumentAsync({type:["application/json","text/plain"],copyToCacheDirectory:true});if(r.canceled)return;const file=r.assets[0];if((file.size??0)>2500000)throw Error("حد الاسترجاع ٢٫٥ ميجابايت.");const content=await FileSystem.readAsStringAsync(file.uri);if(content.length>2500000)throw Error("الملف كبير.");const result=await restore.mutateAsync({raw:content,preview:true});setRaw(content);setPreview(result.summary);}
 return <>
 <Card><Text style={ui.heading}>نسخة من بياناتك</Text><Text style={ui.muted}>نزّل نسخة JSON موقعة من حسابك أو استرجع السجلات الناقصة بعد المعاينة.</Text>
 <Action title="حفظ نسخة JSON" disabled={busy||backup.isPending} onPress={()=>void act(async()=>{const d=await backup.mutateAsync();await saveFile("seif-study-"+d.exportedAt.slice(0,10)+".json",JSON.stringify(d,null,2))})}/>
 <Action title="اختيار نسخة للاسترجاع" disabled={busy||restore.isPending} onPress={()=>void act(pick)}/>
 {preview?.map(row=><Text key={row.name} style={ui.muted}>{row.name}: {row.missing} هيرجعوا · {row.retained} موجودين</Text>)}
 {preview&&preview.some(r=>r.missing>0)&&<Action title="تأكيد استرجاع السجلات الناقصة" disabled={busy||restore.isPending} onPress={()=>Alert.alert("تأكيد الاسترجاع","هيتم إضافة السجلات الناقصة مع الاحتفاظ بالموجود.",[{text:"إلغاء",style:"cancel"},{text:"استرجاع",onPress:()=>void act(async()=>{const d=await restore.mutateAsync({raw,preview:false});setRaw("");setPreview(undefined);await utils.invalidate();Alert.alert("تم الاسترجاع",String(d.restored)+" سجل")})}])}/>}
 <Text style={ui.heading}>النسخ التلقائية</Text><State loading={daily.isLoading} error={daily.error} retry={()=>void daily.refetch()}/>
 {daily.data?.map(d=><Action key={d.id} title={"تنزيل نسخة "+d.day} disabled={busy||saved.isPending} onPress={()=>void act(async()=>{const r=await saved.mutateAsync({backupId:d.id});await saveFile("seif-study-"+r.day+".json",r.archive)})}/>)}
 </Card>
 <Card><Text style={ui.heading}>سلة المحذوفات</Text><State loading={trash.isLoading} error={trash.error} retry={()=>void trash.refetch()}/>
 {(["tasks","lessons","chats"] as const).map(kind=><Card key={kind}><Text style={ui.heading}>{kind==="tasks"?"المهام":kind==="lessons"?"الدروس":"المحادثات"}</Text>
 {trash.data?.[kind].map(r=><Action key={r.id} title={"استرجاع: "+r.title} disabled={restoreTrash.isPending} onPress={()=>restoreTrash.mutate({kind,id:r.id})}/>)}
 {trash.data&&!trash.data[kind].length&&<Text style={ui.muted}>السلة فاضية.</Text>}</Card>)}
 </Card>
 {catalog.data?.canManage&&<><Card><Text style={ui.heading}>مكافآت الأنشطة</Text>{rates.data?.map(rate=><Price key={rate.key+":"+rate.amount} label={rate.label} value={rate.amount} min={0} save={async amount=>{await utils.client.economy.setRate.mutate({key:rate.key,amount});await utils.economy.rates.invalidate()}}/>)}</Card>
 <Card><Text style={ui.heading}>أسعار الهدايا</Text>{[...catalog.data.items,...catalog.data.archived].map(g=><Price key={g.id+":"+g.cost} label={g.title} value={g.cost} min={1} save={async cost=>{await utils.client.economy.setRewardPrice.mutate({rewardId:g.id,cost});await utils.rewards.list.invalidate()}}/>)}</Card></>}
 </>;
}
function Price({label,value,min,save}:{label:string;value:number;min:number;save:(n:number)=>Promise<void>}){
 const { colors } = useTheme(); const ui = useUI();

 const [text,setText]=useState(String(value)),[busy,setBusy]=useState(false);
 const valid=text!==""&&Number.isInteger(+text)&&+text>=min&&+text<=1000000&&+text!==value;
 return <Card><Text style={ui.text}>{label}</Text><Field value={text} onChangeText={setText} keyboardType="number-pad"/><Action title="حفظ" disabled={!valid||busy} onPress={()=>{setBusy(true);void save(+text).catch(e=>Alert.alert("تعذّر الحفظ",e.message)).finally(()=>setBusy(false))}}/></Card>
}