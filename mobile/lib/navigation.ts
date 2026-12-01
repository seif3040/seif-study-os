import {defaultMobileTabs,mobileNavigation,type NavigationPrefs} from "@shared/navigation";
export const nativeDestinations=[
 {path:"/",name:"index",title:"الرئيسية",label:"الرئيسية",icon:"home-outline"},
 {path:"/today",name:"today",title:"النهارده",label:"النهارده",icon:"sunny-outline"},
 {path:"/lesson-sources",name:"week",title:"جدول الأسبوع",label:"الأسبوع",icon:"calendar-outline"},
 {path:"/backlog",name:"nav-backlog",title:"الدروس المتراكمة",label:"المتراكم",icon:"layers-outline"},
 {path:"/study-plan",name:"nav-plan",title:"خطة المنهج",label:"المنهج",icon:"book-outline"},
 {path:"/study-library",name:"nav-library",title:"كتبي",label:"كتبي",icon:"library-outline",tab:"books"},
 {path:"/homework",name:"nav-homework",title:"الواجبات",label:"الواجبات",icon:"clipboard-outline",tab:"homework"},
 {path:"/mistakes",name:"nav-mistakes",title:"كشكول الأخطاء",label:"الأخطاء",icon:"create-outline",tab:"mistakes"},
 {path:"/year-review",name:"nav-year",title:"مراجعة آخر السنة",label:"المراجعة",icon:"refresh-outline"},
 {path:"/assessments",name:"nav-assessments",title:"التقييمات",label:"التقييمات",icon:"checkbox-outline"},
 {path:"/exams",name:"nav-exams",title:"الامتحانات",label:"الامتحانات",icon:"school-outline"},
 {path:"/study-video",name:"study",title:"فيديو المذاكرة + البومودورو",label:"المذاكرة",icon:"videocam-outline"},
 {path:"/quran",name:"nav-quran",title:"القرآن",label:"القرآن",icon:"headset-outline"},
 {path:"/analytics",name:"nav-analytics",title:"التحليلات",label:"التحليلات",icon:"bar-chart-outline"},
 {path:"/calendar",name:"nav-calendar",title:"التقويم",label:"التقويم",icon:"calendar-number-outline"},
 {path:"/rewards",name:"nav-rewards",title:"الهدايا",label:"الهدايا",icon:"gift-outline"},
 {path:"/coins",name:"nav-coins",title:"Coins",label:"Coins",icon:"wallet-outline"},
 {path:"/settings",name:"settings",title:"الإعدادات",label:"الإعدادات",icon:"settings-outline"}
] as const;
export function nativeMobileTabs(prefs?:NavigationPrefs){
 const chosen=[...new Set(mobileNavigation(prefs))].flatMap(path=>nativeDestinations.filter(item=>item.path===path)).slice(0,5);
 return chosen.length?chosen:defaultMobileTabs.flatMap(path=>nativeDestinations.filter(item=>item.path===path));
}
