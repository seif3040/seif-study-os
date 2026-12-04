import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Seif Study OS",
  slug: "seif-study-os-mobile",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  scheme: "seifstudy",
  android: {
    package: "com.seifstudy.os",
    versionCode: 10016,
    adaptiveIcon: {
      backgroundColor: "#3568d4",
    },
  },
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://seifstudy-ufsrnaxx.manus.space",
  },
  plugins: ["expo-router", "expo-secure-store", "expo-notifications"],
};

export default config;
