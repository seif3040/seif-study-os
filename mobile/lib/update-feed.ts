export type UpdateFeed = { schema: 1; packageName: "com.seifstudy.os"; version: string; versionCode: number; size: number; sha256: string; url: string; releaseNotes: string };
export const UPDATE_FEED = "https://github.com/seif3040/seif-study-os/releases/download/native-android-preview/update.json";
export function parseUpdateFeed(value: unknown): UpdateFeed {
 if (!value || typeof value !== "object") throw new Error("بيانات التحديث غير صالحة.");
 const data = value as Record<string, unknown>;
 if (data.schema !== 1 || data.packageName !== "com.seifstudy.os" || typeof data.version !== "string" || data.version.length > 40 ||
  !Number.isSafeInteger(data.versionCode) || Number(data.versionCode) < 1 || Number(data.versionCode) > 2147483647 ||
  !Number.isSafeInteger(data.size) || Number(data.size) < 1 || Number(data.size) > 536870912 ||
  typeof data.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(data.sha256) ||
  typeof data.url !== "string" || typeof data.releaseNotes !== "string" || data.releaseNotes.length > 2000) throw new Error("بيانات التحديث غير صالحة.");
 const url = new URL(data.url);
 if (url.protocol !== "https:" || url.hostname !== "github.com" || url.username || url.password || url.port || url.search || url.hash ||
  !/^\/seif3040\/seif-study-os\/releases\/download\/native-android-preview\/seif-study-native-\d+\.apk$/.test(url.pathname)) throw new Error("مصدر التحديث غير موثوق.");
 if (Number(url.pathname.match(/native-(\d+)\.apk$/)?.[1]) !== data.versionCode) throw new Error("إصدار الملف غير مطابق.");
 return data as UpdateFeed;
}
export function isNewerVersion(available: number, installed: number) { return Number.isSafeInteger(available) && Number.isSafeInteger(installed) && available > installed; }
