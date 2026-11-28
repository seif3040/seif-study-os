import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Seif Study OS",
  slug: "seif-study-os-mobile",
  version: "2.0.0",
  newArchEnabled: false,
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  scheme: "seifstudy",
  android: {
    package: "com.seifstudy.os",
    versionCode: 10000 + Number(process.env.GITHUB_RUN_NUMBER ?? 1),
    adaptiveIcon: {
      backgroundColor: "#0f766e",
    },
  },
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://seif-study-os.vercel.app",
  },
  plugins: ["expo-router", "expo-secure-store", "expo-notifications"],
};

export default config;
