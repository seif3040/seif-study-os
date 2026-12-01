import {NativeStudyPrompts} from "@/components/StudyPrompts";
import {StudyInboxProvider} from "@/components/StudyInbox";
import { useFonts, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic";
import { ThemeProvider, useTheme } from "@/hooks/use-theme";
import { QuranProvider } from "@/components/QuranPlayer";
import "react-native-gesture-handler";
import { NativeAppUpdates } from "@/components/NativeAppUpdates";
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileAuthProvider, useMobileAuth } from "@/hooks/use-mobile-auth";
import { expireSession } from "@/lib/auth";
import { trpc, trpcClient } from "@/lib/trpc";
let lastError = 0;
function report(error: unknown) {
  const e = error as { message?: string; data?: { code?: string } };
  if (e.data?.code === "UNAUTHORIZED") { void expireSession(); return; }
  if (Date.now() - lastError < 4000) return;
  lastError = Date.now();
  Alert.alert("تعذّر إكمال الطلب", e.message || "راجع اتصال الإنترنت وحاول تاني.");
}
export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({
    queryCache: new QueryCache({ onError: report }), mutationCache: new MutationCache({ onError: report }),
    defaultOptions: { queries: { retry: 1, staleTime: 30000 }, mutations: { retry: false } },
  }));
  return <SafeAreaProvider><ThemeProvider><trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}><MobileAuthProvider><StudyInboxProvider><NativeAppUpdates><QuranProvider><ThemeStatusBar /><AuthenticatedStack /><NativeStudyPrompts /></QuranProvider></NativeAppUpdates></StudyInboxProvider></MobileAuthProvider></QueryClientProvider>
  </trpc.Provider></ThemeProvider></SafeAreaProvider>;
}
function ThemeStatusBar() { const {dark}=useTheme(); return <StatusBar style={dark ? "light" : "dark"} />; }
function AuthenticatedStack() {
  const {colors,ready}=useTheme();
  const [fontsLoaded,fontError]=useFonts({IBMPlexSansArabic_400Regular,IBMPlexSansArabic_600SemiBold,IBMPlexSansArabic_700Bold});
  const { authenticated, loading } = useMobileAuth();
  if (loading || !ready || (!fontsLoaded && !fontError)) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator /></View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="index" />
    <Stack.Protected guard={!authenticated}><Stack.Screen name="login" /></Stack.Protected>
    <Stack.Protected guard={authenticated}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="achievements" />
      <Stack.Screen name="assistant" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="exams-flashcards" />
      <Stack.Screen name="habits-goals" />
      <Stack.Screen name="insights" />
      <Stack.Screen name="notebooks" />
      <Stack.Screen name="plan" />
      <Stack.Screen name="rewards" />
      <Stack.Screen name="study-hub" />
      <Stack.Screen name="video" />
      <Stack.Screen name="schedule" />
      <Stack.Screen name="resources" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="assessments" />
      <Stack.Screen name="backlog" />
      <Stack.Screen name="search" />
      <Stack.Screen name="coins" />
      <Stack.Screen name="quran" />
      <Stack.Screen name="prayers" />
      <Stack.Screen name="year-review" /><Stack.Screen name="lesson" /><Stack.Screen name="sources" /><Stack.Screen name="daily-plan" />
    </Stack.Protected>
  </Stack>;
}
