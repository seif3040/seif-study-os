import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Seif Study",
  icon: "./assets/study-icon.png",
  splash: { image: "./assets/study-icon.png", resizeMode: "contain", backgroundColor: "#f3f5fb" },
  slug: "seif-study-os-mobile",
  version: "2.1.0",
  newArchEnabled: false,
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  scheme: "seifstudy",
  android: {
    package: "com.seifstudy.os",
    versionCode: 10000 + Number(process.env.GITHUB_RUN_NUMBER ?? 1),
    adaptiveIcon: {
      foregroundImage: "./assets/study-icon.png",
      backgroundColor: "#171d3f",
    },
  },
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://seif-study-os.vercel.app",
  },
  plugins: ["expo-router", "expo-secure-store", "expo-notifications", "./plugins/with-native-updates.cjs"],
};

export default config;
