import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { pendingWrites, synchronizeWrites, discardWrite, type OfflineWrite } from "@/lib/offlineClient";
import { Button } from "@/components/ui/button";
const sections: Record<string, string> = {
  planner: "خطة المذاكرة", tasks: "المهام والواجبات", studyPlan: "المنهج",
  lessonSources: "مصادر الدروس", exams: "الامتحانات", habits: "العادات", goals: "الأهداف",
  calendar: "التقويم", dashboard: "خطة الأسبوع",
  prayers: "الصلاة",
};
export default function FullOfflineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  const [writes, setWrites] = useState<OfflineWrite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const utils = trpc.useUtils();
  useEffect(() => {
    let live = true;
    const refresh = () => { if (!live) return; setOnline(navigator.onLine); void pendingWrites().then(items => { if (live) setWrites(items); }).catch(() => {}); };
    let running = false;
    async function sync() {
      refresh();
      if (!navigator.onLine || running) return;
      running = true; if (live) setBusy(true);
      try { if (await synchronizeWrites()) await utils.invalidate(); if (live) setError(""); }
      catch { if (live) setError("لسه فيه تغييرات مستنية اتصال ثابت للمزامنة."); }
      finally { running = false; if (live) { setBusy(false); refresh(); } }
    }
    refresh(); void sync();
    const warm = () => navigator.serviceWorker?.controller?.postMessage({
      type: "CACHE_APP",
      assets: performance.getEntriesByType("resource").map(entry => entry.name),
    });
    if (navigator.onLine) void navigator.serviceWorker?.ready.then(warm).catch(() => {});
    window.addEventListener("online", sync); window.addEventListener("offline", refresh);
    window.addEventListener("seif-offline-changed", refresh); window.addEventListener("focus", sync);
    const timer = window.setInterval(sync, 30000);
    return () => {
      live = false; window.clearInterval(timer);
      window.removeEventListener("online", sync); window.removeEventListener("offline", refresh);
      window.removeEventListener("seif-offline-changed", refresh); window.removeEventListener("focus", sync);
    };
  }, [utils]);
  if (online && !writes.length && !error) return null;
  return <section className="my-3 rounded-xl border border-primary/30 bg-background p-3 text-sm" aria-live="polite">
    <p className="font-semibold">{online ? busy ? "جارٍ مزامنة تغييراتك…" : "تغييرات محفوظة على الجهاز" : "وضع بدون نت · بتشوف آخر نسخة محفوظة"}</p>
    <p className="text-xs text-muted-foreground">{writes.length} تعديل في انتظار المزامنة. النقاط بتتأكد بعد الحفظ على الموقع.</p>
    {error && <p className="text-destructive">{error}</p>}
    {!!writes.length && <details className="mt-2"><summary className="cursor-pointer text-primary">راجع التغييرات</summary>
      <ul className="divide-y">{writes.map(item => <li key={item.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
        <div><p>{sections[item.path.split(".")[0]] ?? "تعديل"} · {new Date(item.at).toLocaleTimeString("ar-EG")}</p>
          {item.error && <p className="max-w-md text-xs text-destructive">{item.error}</p>}</div>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => {
          if (window.confirm("تتراجع عن التعديل اللي لسه ما اتزامنش؟"))
            void discardWrite(item.key).then(() => utils.invalidate());
        }}>إلغاء التعديل المعلّق</Button>
      </li>)}</ul>
    </details>}
  </section>;
}
