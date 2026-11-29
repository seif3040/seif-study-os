import { Pressable, Text, View } from "react-native";
import { studyThemes } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Card, useUI } from "./native-ui";
export function ThemePicker() {
 const {themeId,setThemeId,saveError}=useTheme();const ui=useUI();
 return <Card><Text style={ui.heading}>شكل التطبيق</Text><Text style={ui.muted}>اختار الألوان اللي تريح عينك. اختيارك محفوظ على الموبايل.</Text>
 {studyThemes.map(theme=><Pressable key={theme.id} testID={"theme-"+theme.id} accessibilityRole="radio" accessibilityState={{checked:themeId===theme.id}} accessibilityLabel={theme.label} onPress={()=>setThemeId(theme.id)} style={[ui.card,{backgroundColor:theme.colors.background,borderColor:themeId===theme.id?theme.colors.primary:theme.colors.border,borderWidth:themeId===theme.id?2:1,flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between"}]}>
 <Text style={[ui.text,{color:theme.colors.foreground}]}>{theme.label}{themeId===theme.id?" ✓":""}</Text><View style={{flexDirection:"row",gap:5}}>{[theme.colors.primary,theme.colors.primarySoft,theme.colors.surface].map((color,i)=><View key={i} style={{width:22,height:22,borderRadius:11,backgroundColor:color,borderWidth:1,borderColor:theme.colors.border}} />)}</View>
 </Pressable>)}{saveError&&<Text accessibilityRole="alert" style={ui.text}>تعذّر حفظ الثيم. اختاره تاني للمحاولة.</Text>}</Card>;
}
