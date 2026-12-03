import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { MobileAuthProvider } from "@/hooks/use-mobile-auth";
import { trpc, trpcClient } from "@/lib/trpc";
import { AppThemeProvider, useAppTheme } from "@/lib/app-theme";
import { colors } from "@/constants/theme";

function ThemedRoutes() {
  const { theme } = useAppTheme();
  return <><StatusBar style={theme === "dark" ? "light" : "dark"} /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} /></>;
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider><MobileAuthProvider><ThemedRoutes /></MobileAuthProvider></AppThemeProvider>
      </QueryClientProvider>
    </trpc.Provider>
  );
}
