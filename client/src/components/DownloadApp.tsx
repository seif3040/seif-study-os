import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DownloadApp() {
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(display-mode: standalone)");
    const update = () => setInstalled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  if (installed) return null;
  return <Button asChild size="sm" variant="outline">
    <a href="/download-app.html" aria-label="تنزيل تطبيق سيف ستودي للأندرويد">
      <Download className="size-4" aria-hidden /><span>تنزيل التطبيق</span>
    </a>
  </Button>;
}
