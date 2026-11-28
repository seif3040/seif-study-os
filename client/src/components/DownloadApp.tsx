import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DownloadApp() {
  return <Button asChild size="sm" variant="outline" className="shrink-0">
    <a href="/download-app.html" aria-label="تنزيل تطبيق سيف ستودي للأندرويد">
      <Download className="size-4" aria-hidden /><span>تنزيل التطبيق</span>
    </a>
  </Button>;
}
