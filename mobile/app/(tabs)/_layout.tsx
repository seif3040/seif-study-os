import {Tabs} from "expo-router";
import {NativeTabBar} from "@/components/NativeTabBar";
import {Ionicons} from "@expo/vector-icons";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useTheme} from "@/hooks/use-theme";
export default function TabsLayout(){const {colors}=useTheme(),insets=useSafeAreaInsets();return <Tabs tabBar={props=><NativeTabBar {...props}/>} screenOptions={{headerShown:false,tabBarHideOnKeyboard:true,tabBarActiveTintColor:colors.primary,tabBarInactiveTintColor:colors.muted,tabBarStyle:{direction:"rtl",height:58+insets.bottom,paddingBottom:Math.max(8,insets.bottom),paddingTop:6,backgroundColor:colors.surface,borderTopColor:colors.border},tabBarLabelStyle:{fontFamily:"IBMPlexSansArabic_600SemiBold",fontSize:11}}}>
 <Tabs.Screen name="index" options={{title:"الرئيسية",tabBarIcon:({color,size})=><Ionicons name="home-outline" color={color} size={size}/>}}/>
 <Tabs.Screen name="today" options={{title:"النهارده",tabBarIcon:({color,size})=><Ionicons name="sunny-outline" color={color} size={size}/>}}/>
 <Tabs.Screen name="week" options={{title:"الأسبوع",tabBarIcon:({color,size})=><Ionicons name="calendar-outline" color={color} size={size}/>}}/>
 <Tabs.Screen name="study" options={{title:"المذاكرة",tabBarIcon:({color,size})=><Ionicons name="book-outline" color={color} size={size}/>}}/>
 <Tabs.Screen name="settings" options={{title:"الإعدادات",tabBarIcon:({color,size})=><Ionicons name="settings-outline" color={color} size={size}/>}}/>
 <Tabs.Screen name="tasks" options={{href:null}}/><Tabs.Screen name="focus" options={{href:null}}/><Tabs.Screen name="more" options={{href:null}}/>
 </Tabs>;}
