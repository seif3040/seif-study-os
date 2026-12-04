import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";

export default function TabsLayout() {
  useAppTheme();
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { height: 76, paddingBottom: 12, paddingTop: 8, backgroundColor: colors.surface, borderTopWidth: 0, elevation: 10 },
    tabBarLabelStyle: { fontSize: 11, fontWeight: "800", marginTop: 2 },
    tabBarItemStyle: { borderRadius: 16 },
  }}>
    <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "home" : "home-outline"} color={color} size={22} /> }} />
    <Tabs.Screen name="today" options={{ title: "اليوم", tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "calendar" : "calendar-outline"} color={color} size={22} /> }} />
    <Tabs.Screen name="plan" options={{ title: "الخطة", tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "layers" : "layers-outline"} color={color} size={22} /> }} />
    <Tabs.Screen name="studio" options={{ title: "المذاكرة", tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "play-circle" : "play-circle-outline"} color={color} size={23} /> }} />
    <Tabs.Screen name="more" options={{ title: "المزيد", tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "grid" : "grid-outline"} color={color} size={21} /> }} />
    <Tabs.Screen name="tasks" options={{ href: null }} />
    <Tabs.Screen name="focus" options={{ href: null }} />
  </Tabs>;
}
