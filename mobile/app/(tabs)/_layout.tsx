import {Tabs} from "expo-router";
import {Ionicons} from "@expo/vector-icons";
import {NativeTabBar} from "@/components/NativeTabBar";
import {nativeDestinations,nativeMobileTabs} from "@/lib/navigation";
import {trpc} from "@/lib/trpc";
export default function TabsLayout(){
 const planner=trpc.planner.list.useQuery(),tabs=nativeMobileTabs(planner.data?.navigation);
 return <Tabs tabBar={props=><NativeTabBar {...props} names={tabs.map(tab=>tab.name)}/>} screenOptions={{headerShown:false}}>
 {nativeDestinations.map(item=><Tabs.Screen key={item.name} name={item.name} initialParams={"tab"in item?{tab:item.tab}:undefined} options={{title:item.title,tabBarLabel:item.label,tabBarIcon:({color,size})=><Ionicons name={item.icon} color={color} size={size}/>}}/>)}
 <Tabs.Screen name="tasks" options={{href:null}}/><Tabs.Screen name="focus" options={{href:null}}/><Tabs.Screen name="more" options={{href:null}}/>
 </Tabs>;
}
