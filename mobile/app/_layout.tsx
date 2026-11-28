import "react-native-gesture-handler";
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { Redirect, Stack, useSegments } from "expo-router";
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
  return <SafeAreaProvider><trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}><MobileAuthProvider><StatusBar style="dark" /><AuthenticatedStack /></MobileAuthProvider></QueryClientProvider>
  </trpc.Provider></SafeAreaProvider>;
}
function AuthenticatedStack() {
  const { authenticated, loading } = useMobileAuth();
  const segments = useSegments();
  if (loading) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator /></View>;
  if (!authenticated && segments[0] !== "login") return <Redirect href="/login" />;
  if (authenticated && segments[0] === "login") return <Redirect href="/(tabs)" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#f5f6fa" } }} />;
}
