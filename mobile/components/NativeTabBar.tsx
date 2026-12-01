import {useEffect,useState} from "react";
import {I18nManager,Keyboard,Pressable,Text,View} from "react-native";
import type {BottomTabBarProps} from "@react-navigation/bottom-tabs";
import {useTheme} from "@/hooks/use-theme";
const primary=["index","today","week","study","settings"];
export function NativeTabBar({state,descriptors,navigation,insets,names=primary}:BottomTabBarProps&{names?:readonly string[]}){
 const {colors}=useTheme(),[keyboard,setKeyboard]=useState(false);
 useEffect(()=>{const show=Keyboard.addListener("keyboardDidShow",()=>setKeyboard(true)),hide=Keyboard.addListener("keyboardDidHide",()=>setKeyboard(false));return()=>{show.remove();hide.remove()}},[]);
 if(keyboard)return null;
 const routes=names.flatMap(name=>state.routes.filter(route=>route.name===name));
 return <View testID="native-tab-bar" style={{backgroundColor:colors.background,paddingBottom:Math.max(insets.bottom,8),paddingHorizontal:10,paddingTop:6}}>
 <View testID="native-tab-order" accessibilityRole="tablist" style={{flexDirection:I18nManager.isRTL?"row":"row-reverse",backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:22,padding:5,minHeight:58}}>
 {routes.map(route=>{const options=descriptors[route.key].options,focused=state.routes[state.index].key===route.key,color=focused?colors.primary:colors.muted,label=typeof options.tabBarLabel==="string"?options.tabBarLabel:options.title??route.name;
 return <Pressable key={route.key} testID={"native-tab-"+route.name} accessibilityRole="tab" accessibilityLabel={options.tabBarAccessibilityLabel??label} accessibilityState={{selected:focused}} onPress={()=>{const event=navigation.emit({type:"tabPress",target:route.key,canPreventDefault:true});if(!focused&&!event.defaultPrevented)navigation.navigate(route.name,route.params)}} onLongPress={()=>navigation.emit({type:"tabLongPress",target:route.key})} style={{flex:1,minHeight:48,alignItems:"center",justifyContent:"center",gap:2,borderRadius:16,backgroundColor:focused?colors.primarySoft:"transparent"}}>
 {options.tabBarIcon?.({focused,color,size:22})}<Text numberOfLines={1} style={{fontFamily:"IBMPlexSansArabic_600SemiBold",fontSize:11,color,textAlign:"center"}}>{label}</Text></Pressable>})}
 </View></View>;
}
