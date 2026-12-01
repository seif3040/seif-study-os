import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileText } from "lucide-react";

export default function StudyPdfPanel() {
  const { user } = useAuth();
  if (!user) return null;
  const url = "/pdf-editor.html?owner=" + user.id;
  return <section className="surface min-w-0 overflow-hidden">
    <div className="flex items-center justify-between gap-2 border-b p-3">
      <h2 className="flex items-center gap-2 font-bold"><FileText className="size-4" /> ملزمة الدرس PDF</h2>
      <Button asChild variant="outline" size="icon"><a href={url} target="_blank" rel="noopener noreferrer" aria-label="افتح محرر PDF في تبويب كامل"><ExternalLink className="size-4" /></a></Button>
    </div>
    <iframe src={url} title="ملزمة الدرس والتعديلات" className="h-[75dvh] min-h-96 w-full border-0" />
  </section>;
}