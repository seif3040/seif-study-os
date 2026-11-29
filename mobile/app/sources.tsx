import { useTheme } from "@/hooks/use-theme";
import type { ThemeColors } from "@/constants/theme";
import {useState} from "react";
import {Alert,Text,View,Pressable} from "react-native";
import {router} from "expo-router";
import {Page,Card,Action,Field,State,useUI} from "@/components/native-ui";
import {trpc} from "@/lib/trpc";
import type {LessonDelivery,LessonSourceRole} from "@shared/lessonSources";
export default function Sources(){
 const { colors } = useTheme(); const ui = useUI();

 const q=trpc.lessonSources.list.useQuery(),utils=trpc.useUtils();
 const [editing,setEditing]=useState<number>(),[subject,setSubject]=useState(""),[teacherName,setTeacher]=useState(""),[platform,setPlatform]=useState(""),[url,setUrl]=useState(""),[location,setLocation]=useState(""),[weeklyPlan,setWeekly]=useState(""),[notes,setNotes]=useState("");
 const [delivery,setDelivery]=useState<LessonDelivery>("online"),[role,setRole]=useState<LessonSourceRole>("primary");
 const reset=()=>{setEditing(undefined);setSubject("");setTeacher("");setPlatform("");setUrl("");setLocation("");setWeekly("");setNotes("")};
 const done=()=>{reset();return utils.invalidate()};
 const create=trpc.lessonSources.create.useMutation({onSuccess:done}),update=trpc.lessonSources.update.useMutation({onSuccess:done}),remove=trpc.lessonSources.delete.useMutation({onSuccess:()=>utils.invalidate()});
 const busy=create.isPending||update.isPending;
 const labels={online:"أونلاين",in_person:"حضور",hybrid:"هجين",primary:"أساسي",review:"مراجعة",support:"مساعد"};
 return <Page title="مصادر الدروس" refresh={()=>void q.refetch()} refreshing={q.isRefetching}>
 <Action title="جدول الأسبوع والحضور" onPress={()=>router.push("/schedule")}/><State loading={q.isLoading} error={q.error} retry={()=>void q.refetch()}/>
 {q.data?.map(s=><Card key={s.id}><Text style={ui.heading}>{s.subject} · {s.teacherName}</Text><Text style={ui.text}>{s.platform}</Text><Text style={ui.muted}>{labels[s.delivery]} · {labels[s.role]} · {s.active?"نشط":"متوقف"}</Text><Text style={ui.muted}>{s.weeklyPlan} {s.location}</Text><Text style={ui.muted}>{s.notes}</Text>
 {s.url&&/^https:\/\//i.test(s.url)&&<Action title="افتح المنصة" onPress={()=>router.push({pathname:"/video",params:{url:s.url!}})}/>}
 <Action title="تعديل المصدر" onPress={()=>{setEditing(s.id);setSubject(s.subject);setTeacher(s.teacherName);setPlatform(s.platform);setUrl(s.url??"");setLocation(s.location??"");setWeekly(s.weeklyPlan??"");setNotes(s.notes??"");setDelivery(s.delivery);setRole(s.role)}}/>
 <Action title="حذف المصدر" disabled={remove.isPending} onPress={()=>Alert.alert("حذف المصدر",s.platform,[{text:"إلغاء",style:"cancel"},{text:"حذف",style:"destructive",onPress:()=>remove.mutate({sourceId:s.id})}])}/></Card>)}
 <Card><Text style={ui.heading}>{editing?"تعديل المصدر":"مصدر جديد"}</Text>
 <Field value={subject} onChangeText={setSubject} maxLength={80} placeholder="المادة"/><Field value={teacherName} onChangeText={setTeacher} maxLength={180} placeholder="اسم المدرس"/><Field value={platform} onChangeText={setPlatform} maxLength={180} placeholder="اسم المنصة أو السنتر"/>
 <View style={ui.chips}>{(["online","in_person","hybrid"] as const).map(d=><Pressable key={d} onPress={()=>setDelivery(d)}><Text style={[ui.link,delivery===d&&{textDecorationLine:"underline"}]}>{labels[d]}</Text></Pressable>)}</View>
 <View style={ui.chips}>{(["primary","review","support"] as const).map(r=><Pressable key={r} onPress={()=>setRole(r)}><Text style={[ui.link,role===r&&{textDecorationLine:"underline"}]}>{labels[r]}</Text></Pressable>)}</View>
 <Field value={url} onChangeText={setUrl} maxLength={768} placeholder="https:// رابط المنصة" autoCapitalize="none"/><Field value={location} onChangeText={setLocation} maxLength={255} placeholder="المكان"/><Field value={weeklyPlan} onChangeText={setWeekly} maxLength={255} placeholder="الخطة الأسبوعية"/><Field value={notes} onChangeText={setNotes} maxLength={5000} multiline placeholder="الملاحظات"/>
 <Action title="حفظ المصدر" disabled={busy||!subject.trim()||!teacherName.trim()||!platform.trim()||!!url&&!/^https?:\/\//i.test(url)} onPress={()=>{const input={subject:subject.trim(),teacherName:teacherName.trim(),platform:platform.trim(),delivery,role,...(url?{url:url.trim()}:{}),location,weeklyPlan,notes};editing?update.mutate({...input,sourceId:editing,active:q.data?.find(s=>s.id===editing)?.active??true}):create.mutate(input)}}/>
 {editing&&<Action title="إلغاء التعديل" disabled={busy} onPress={reset}/>}</Card>
 </Page>;
}