import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
const SESSION_KEY = "seif-study-os-mobile-session";
export const apiBaseUrl = (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ?? "https://seif-study-os.vercel.app";
const expiredListeners = new Set<() => void>();
export function onSessionExpired(listener: () => void) { expiredListeners.add(listener); return () => { expiredListeners.delete(listener); }; }
export async function expireSession() { await SecureStore.deleteItemAsync(SESSION_KEY); expiredListeners.forEach(fn => fn()); }
export function getSessionToken() { return SecureStore.getItemAsync(SESSION_KEY); }
export async function signIn(email: string, password: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(apiBaseUrl + "/api/private-auth/sign-in", {
      method: "POST", headers: { "Content-Type": "application/json", "x-client": "seif-study-os-mobile" },
      body: JSON.stringify({ email, password }), signal: controller.signal,
    });
    const result = await response.json() as { success?: boolean; sessionToken?: string; message?: string };
    if (!response.ok || !result.success || !result.sessionToken) throw new Error(result.message ?? "تعذّر تسجيل الدخول.");
    await SecureStore.setItemAsync(SESSION_KEY, result.sessionToken);
    return result;
  } finally { clearTimeout(timeout); }
}
export async function signOut() {
  const token = await getSessionToken();
  await expireSession();
  void fetch(apiBaseUrl + "/api/private-auth/sign-out", { method: "POST", headers: token ? { Authorization: "Bearer " + token } : undefined }).catch(() => undefined);
}
