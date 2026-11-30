import {useRef,useState} from "react";
import {Alert,Pressable,Text,View} from "react-native";
import {router} from "expo-router";
import {Card,Action,Field,useUI} from "./native-ui";
import {trpc} from "@/lib/trpc";
import {rememberFocus} from "@/lib/resume-focus";
import {classifyStudySource,safeStudyUrl} from "@/lib/video-sources";
import {subjectKey,videoSubject} from "@shared/lessonSources";
import {cairoPlannerTime} from "@shared/examSchedule";
import {plannerToday,slotOccurs} from "@shared/studyPlanner";
type StudyPick = { id: string; subjectId: number; subject: string; title: string; start: string; end: string; sourceId?: number };

export function WelcomeStudyStart({ day }: { day: string }) {
  const planner = trpc.planner.list.useQuery();
  const plan = trpc.studyPlan.list.useQuery();
  const videos = trpc.video.open.useQuery();
  const sources = trpc.lessonSources.list.useQuery();
  const utils = trpc.useUtils();
  const ui=useUI();
  const [selected, setSelected] = useState("");
  const [retro, setRetro] = useState(false);
  const [elapsed, setElapsed] = useState(10);
  const [busy, setBusy] = useState(false);
  const launchLock=useRef(false);
  if (day !== plannerToday() || !planner.data || !plan.data || !videos.data || !sources.data) return null;

  const state = planner.data;
  const rows = plan.data.rows;
  const subjects = new Map(rows.map(row => [row.subject.id, row.subject.title]));
  const available = [...(state.studySessions ?? []).flatMap((item): StudyPick[] => {
    if (item.day !== day || item.done) return [];
    const lesson = item.lessonId === undefined ? undefined : rows.find(row => row.lesson?.id === item.lessonId);
    const kind = videoSubject(item.title);
    const subject = lesson?.subject ?? rows.find(row => subjectKey(row.subject.title) === subjectKey(item.title))?.subject
      ?? (kind === "other" ? undefined : rows.find(row => videoSubject(row.subject.title) === kind)?.subject);
    return subject ? [{ ...item, subjectId: subject.id, subject: subject.title }] : [];
  }), ...state.slots.flatMap((slot): StudyPick[] => {
    const subject = slot.subjectId && subjects.get(slot.subjectId);
    if (!subject || !slot.subjectId || !slotOccurs(slot, day)
      || state.attendance.some(item => item.slotId === slot.id && item.day === day)) return [];
    return [{ ...slot, subject, subjectId: slot.subjectId }];
  })];
  const now = Date.now();
  const rank = (item: StudyPick) => now < +cairoPlannerTime(day, item.start) ? 1 : now < +cairoPlannerTime(day, item.end) ? 0 : 2;
  available.sort((a, b) => rank(a) - rank(b) || a.start.localeCompare(b.start));
  const item = available.find(entry => entry.id === selected) ?? available[0];
  if (!item) return null;

  const subject = videoSubject(item.subject);
  const session = subject === "other" ? undefined : videos.data.find(video => video.subject === subject);
  const matching = sources.data.filter(source => source.active && source.delivery !== "in_person" && source.url
    && safeStudyUrl(source.url) && videoSubject(source.subject) === subject && subject !== "other");
  const source = matching.find(entry => entry.id === item.sourceId) ?? matching.find(entry => entry.role === "primary") ?? matching[0];
  const url = safeStudyUrl(session?.videoUrl ?? source?.url ?? "");
  const external = session ? session.sourceMode === "external" : Boolean(url && classifyStudySource(url) === "external");

  const retroMax = external ? undefined : 120;

  async function launch(minutes = 0, focusOnly = false, withFocus = false) {
    if (launchLock.current || !item) return;
    launchLock.current=true;setBusy(true);
    try {
      if (external && session?.timerRunning && minutes > 0) throw new Error("المؤقت شغّال بالفعل.");
      if (focusOnly || withFocus || (!session && !url) || (!external && minutes > 0)) {
        const focus = await utils.client.pomodoro.start.mutate({ plannedMinutes: Math.max(25, minutes + 5),
          subjectId: item.subjectId, elapsedMinutes: minutes || undefined });
        if (focus?.subjectId !== item.subjectId) throw new Error("فيه مؤقت لمادة تانية شغّال. وقّفه الأول.");
        await rememberFocus(focus);
        await utils.pomodoro.list.invalidate();
        if (focusOnly || (!session && !url)) {
          setRetro(false);
          router.push("/(tabs)/focus");
          return;
        }
      }
      let video = session ?? await utils.client.video.start.mutate({
        subject, videoUrl: url!, lessonTitle: item.title, requestedMode: "auto",
      });
      if (video.sourceMode === "external") {
        if (minutes > 0) {
          const result = await utils.client.video.setExternalTimer.mutate({ sessionId: video.id, running: true, elapsedMinutes: minutes });
          video = result.session;
          await Promise.all([utils.analytics.overview.invalidate(), utils.dashboard.welcome.invalidate(),
            utils.dashboard.summary.invalidate(), utils.coins.ledger.invalidate()]);
        }
        utils.video.current.setData({ subject }, video);
        if (minutes === 0 && !video.timerRunning) await utils.client.video.setExternalTimer.mutate({ sessionId: video.id, running: true });
      }
      await utils.video.invalidate();
      setRetro(false);
      router.push({pathname:"/video",params:{subject,resume:"1"}});
    } catch (error) {
      Alert.alert("تعذّر بدء المذاكرة",error instanceof Error ? error.message : "حاول تاني.");
    } finally {
      launchLock.current=false;setBusy(false);
    }
  }


 return <Card><Text style={ui.heading}>ابدأ المذاكرة · {item.subject}</Text><Text style={ui.muted}>{session?.lessonTitle ?? item.title}{source && " · "+source.teacherName}</Text>
 {available.length>1&&<View accessibilityLabel="اختار مذاكرة من جدول النهارده" style={ui.chips}>{available.map(entry=><Pressable key={entry.id} accessibilityRole="radio" accessibilityState={{checked:entry.id===item.id}} onPress={()=>setSelected(entry.id)} style={{padding:8}}><Text style={ui.link}>{entry.id===item.id?"✓ ":""}{entry.subject} · {entry.title}</Text></Pressable>)}</View>}
 <Action title={external?"افتح المنصة وابدأ المؤقت":"ابدأ "+item.subject} disabled={busy} onPress={()=>void launch()}/>
 {!external&&(session||url)&&<Action title="فيديو + بومودورو" disabled={busy} onPress={()=>void launch(0,false,true)}/>}
 {(session||url)&&<Action title="تركيز بس" disabled={busy} onPress={()=>void launch(0,true)}/>}
 <Action title="بدأت من شوية" disabled={busy} onPress={()=>{setElapsed(10);setRetro(true)}}/>
 {retro&&<Card><Text style={ui.heading}>بدأت من كام دقيقة؟</Text><Field accessibilityLabel="بدأت من كام دقيقة" keyboardType="number-pad" value={String(elapsed)} onChangeText={v=>setElapsed(Number(v))}/><Text style={ui.muted}>{external?"سجّل المدة اللي ذاكرتها، والمؤقت هيكمّل بعدها.":"الدقائق اللي فاتت هتتسجّل على مؤقت التركيز."}</Text><Text style={ui.text}>هيتسجل على {item.subject}: {Number.isFinite(elapsed)?elapsed:0} دقيقة قبل البداية.</Text><Action title="سجّل الوقت وكمّل" disabled={busy||!Number.isSafeInteger(elapsed)||elapsed<1||(retroMax!==undefined&&elapsed>retroMax)} onPress={()=>void launch(elapsed)}/><Action title="إلغاء" disabled={busy} onPress={()=>setRetro(false)}/></Card>}</Card>;
}
