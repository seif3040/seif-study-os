import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlatformLink } from "@/components/PlatformWorkspace";
import { safeStudyUrl } from "@/lib/videoSources";
import { toast } from "sonner";

export default function HomeworkTasks({ subjects }: { subjects: [number, string][] }) {
  const query = trpc.tasks.list.useQuery();
  const utils = trpc.useUtils();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("all");
  const refresh = () => utils.invalidate();
  const complete = trpc.tasks.complete.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const reopen = trpc.tasks.reopen.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const tasks = (query.data ?? []).filter(task => task.category === "واجب");
  const normalize = (text: string) => text.replace(/[أإآ]/g, "ا").replace(/ـ/g, "").toLowerCase();
  const groupFor = (task: typeof tasks[number]) => subjects.find(([, title]) =>
    normalize(task.title + " " + (task.description ?? "")).includes(normalize(title)))?.[1] ?? "واجبات عامة";
  const groups = Array.from(new Set(tasks.map(groupFor)));
  const visible = tasks.filter(task => (status === "all" || task.status === status)
    && (subject === "all" || groupFor(task) === subject)
    && normalize(task.title + " " + (task.description ?? "")).includes(normalize(search)));
  if (query.isLoading) return <p>جارٍ تحميل الواجبات…</p>;
  if (query.isError) return <Button onClick={() => void query.refetch()}>إعادة تحميل الواجبات</Button>;
  return <section className="surface space-y-4 p-4 sm:p-5">
    <div className="flex flex-wrap gap-2">
      {[["open", "المطلوب"], ["completed", "المكتمل"], ["all", "الكل"]].map(([value, label]) => <Button key={value}
        variant={status === value ? "default" : "outline"} aria-pressed={status === value} onClick={() => setStatus(value)}>
        {label} · {tasks.filter(task => value === "all" || task.status === value).length}
      </Button>)}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن الدرس أو الكتاب أو الموقع" aria-label="ابحث في الواجبات" />
      <select aria-label="مادة الواجب" className="h-10 rounded-md border bg-background px-3" value={subject} onChange={event => setSubject(event.target.value)}>
        <option value="all">كل المواد</option>{groups.map(title => <option key={title}>{title}</option>)}
      </select>
    </div>
    {!visible.length && <p className="py-6 text-center text-muted-foreground">مفيش واجبات في الاختيار ده.</p>}
    {groups.filter(title => visible.some(task => groupFor(task) === title)).map(title => <details key={title} open className="rounded-xl border">
      <summary className="cursor-pointer p-4 font-bold">{title} · {visible.filter(task => groupFor(task) === title).length} واجب</summary>
      <div className="grid gap-3 p-3 pt-0 sm:grid-cols-2">
        {visible.filter(task => groupFor(task) === title).map(task => {
          const linkLine = task.description?.split("\n").at(-1) ?? "";
          const link = linkLine.startsWith("رابط الواجب: ") ? safeStudyUrl(linkLine.slice("رابط الواجب: ".length)) : null;
          return <article key={task.id} className="flex min-w-0 flex-col gap-3 rounded-lg border bg-background/50 p-4">
            <p className="break-words font-semibold">{task.title}</p>
            <p className="text-xs text-muted-foreground">{task.status === "completed" ? "مكتمل" : "مطلوب"}
              {task.deadline && " · التسليم " + new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(new Date(task.deadline))}</p>
            {task.description && <details className="text-sm"><summary className="cursor-pointer text-primary">تفاصيل الواجب</summary>
              <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{task.description}</p></details>}
            <div className="mt-auto flex flex-wrap items-center gap-2">
              {link && <PlatformLink href={link} className="text-sm text-primary underline">افتح الواجب</PlatformLink>}
              {task.status === "open" && <Button size="sm" disabled={complete.isPending} onClick={() => complete.mutate({ taskId: task.id })}>خلصت</Button>}
              {task.status === "completed" && <Button size="sm" variant="outline" disabled={reopen.isPending} onClick={() => reopen.mutate({ taskId: task.id })}>إلغاء الإكمال</Button>}
            </div>
          </article>;
        })}
      </div>
    </details>)}
  </section>;
}