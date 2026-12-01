import { useEffect, useState } from "react";
import { FileText, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function StudyPdfPanel() {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) { setUrl(""); return; }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return <section className="surface flex min-w-0 flex-col overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
      <h2 className="flex min-w-0 items-center gap-2 font-bold"><FileText className="size-4 shrink-0" /><span className="max-w-52 truncate">{file?.name ?? "ملزمة الدرس PDF"}</span></h2>
      <div className="flex gap-2">
        <label className="cursor-pointer rounded-md border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-ring">
          {file ? "تغيير الملف" : "افتح PDF"}
          <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={event => {
            const next = event.target.files?.[0];
            event.target.value = "";
            if (!next) return;
            if (next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) { toast.error("اختار ملف PDF."); return; }
            setFile(next);
          }} />
        </label>
        {url && <Button asChild size="icon" variant="outline"><a href={url} target="_blank" rel="noopener noreferrer" aria-label="افتح PDF في تبويب كامل"><ExternalLink className="size-4" /></a></Button>}
        {file && <Button size="icon" variant="ghost" aria-label="إغلاق PDF" onClick={() => setFile(undefined)}><X className="size-4" /></Button>}
      </div>
    </div>
    {url ? <iframe title={"ملزمة الدرس · " + file?.name} src={url + "#toolbar=1"} className="h-[75dvh] min-h-96 w-full flex-1 border-0 bg-white" />
      : <div className="flex min-h-80 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <FileText className="size-10 text-primary" />
        <p className="font-semibold">افتح ملزمتك جنب الفيديو</p>
        <p className="max-w-xs text-sm text-muted-foreground">اختار ملف PDF من جهازك. أدوات العرض والتعليق المتاحة بتعتمد على متصفحك.</p>
      </div>}
    {url && <p className="border-t p-3 text-xs text-muted-foreground">احفظ نسخة من أدوات عارض المتصفح بعد التعليم على الملف. لو الأدوات مش ظاهرة، افتحه في تبويب كامل.</p>}
  </section>;
}