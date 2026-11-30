import { plannerToday, plannerWeekday, shiftPlannerDay } from "../../shared/studyPlanner";
export type WelcomeDay = {minutes:number;lessons:number;tasks:number;sessions:number};
const empty = {minutes:0,lessons:0,tasks:0,sessions:0};
export function welcomeRecap(now:Date, recap?:Record<string,WelcomeDay>){
 const today=plannerToday(now),friday=plannerWeekday(today)===5,start=friday?shiftPlannerDay(today,-7):today,end=friday?shiftPlannerDay(today,-1):today;
 const days=Array.from({length:friday?7:1},(_,i)=>{const day=shiftPlannerDay(start,i);return {...empty,...recap?.[day],day}});
 const totals=days.reduce((sum,d)=>({minutes:sum.minutes+d.minutes,lessons:sum.lessons+d.lessons,tasks:sum.tasks+d.tasks,sessions:sum.sessions+d.sessions}),empty);
 return {today,friday,start,end,days,totals,max:Math.max(1,...days.map(d=>d.minutes)),activeDays:days.filter(d=>d.minutes||d.lessons||d.tasks||d.sessions).length,bestDay:days.reduce((a,b)=>b.minutes>a.minutes?b:a,days[0]),nextWeekStart:shiftPlannerDay(today,1)};
}
export const arabicNumber = new Intl.NumberFormat("ar-EG");
export function durationLabel(minutes:number){const n=Math.max(0,Math.round(minutes));return n<60?arabicNumber.format(n)+" دقيقة":arabicNumber.format(Math.floor(n/60))+" ساعة"+(n%60?" و"+arabicNumber.format(n%60)+" دقيقة":"");}
