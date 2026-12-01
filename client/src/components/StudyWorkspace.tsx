import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize, Minimize, Undo2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import StudyPdfPanel from "./StudyPdfPanel";

function StudyBoard() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState("#123827");
  const [erase, setErase] = useState(false);
  const [width, setWidth] = useState(3);
  const drawing = useRef(false);
  const snapshots = useRef<ImageData[]>([]);
  const begin = () => {
    const context = canvas.current?.getContext("2d");
    if (!context || !canvas.current) return;
    snapshots.current.push(context.getImageData(0, 0, 1000, 700));
    if (snapshots.current.length > 20) snapshots.current.shift();
  };
  return <div className="space-y-3 p-3">
    <div className="flex flex-wrap items-center gap-2">
      <input type="color" value={color} aria-label="لون القلم" onChange={event => { setColor(event.target.value); setErase(false); }} />
      <select aria-label="سمك القلم" className="rounded border bg-background p-2 text-sm" value={width} onChange={event => setWidth(Number(event.target.value))}>
        {[2, 3, 6, 10, 20].map(value => <option key={value} value={value}>{value}</option>)}
      </select>
      <Button size="sm" variant={erase ? "default" : "outline"} aria-pressed={erase} onClick={() => setErase(value => !value)}>ممحاة</Button>
      <Button size="sm" variant="outline" onClick={() => { const last = snapshots.current.pop(); if (last) canvas.current?.getContext("2d")?.putImageData(last, 0, 0); }}><Undo2 /> تراجع</Button>
      <Button size="sm" variant="outline" onClick={() => { begin(); canvas.current?.getContext("2d")?.clearRect(0, 0, 1000, 700); }}>مسح السبورة</Button>
      <Button size="sm" variant="outline" onClick={() => {
        if (!canvas.current) return;
        const output = document.createElement("canvas"); output.width = 1000; output.height = 700;
        const context = output.getContext("2d")!;
        context.fillStyle = "white"; context.fillRect(0, 0, 1000, 700); context.drawImage(canvas.current, 0, 0);
        const link = document.createElement("a"); link.href = output.toDataURL("image/png"); link.download = "seif-study-board.png"; link.click();
      }}><Download /> حفظ</Button>
    </div>
    <canvas ref={canvas} width={1000} height={700} aria-label="سبورة المذاكرة" className="w-full touch-none rounded-lg border bg-white"
      onPointerDown={event => {
        begin(); drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId);
        const rect = event.currentTarget.getBoundingClientRect();
        const context = event.currentTarget.getContext("2d")!;
        context.beginPath(); context.moveTo((event.clientX - rect.left) * 1000 / rect.width, (event.clientY - rect.top) * 700 / rect.height);
      }}
      onPointerMove={event => {
        if (!drawing.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const context = event.currentTarget.getContext("2d")!;
        context.globalCompositeOperation = erase ? "destination-out" : "source-over";
        context.strokeStyle = color; context.lineWidth = erase ? width * 5 : width;
        context.lineCap = "round"; context.lineJoin = "round";
        context.lineTo((event.clientX - rect.left) * 1000 / rect.width, (event.clientY - rect.top) * 700 / rect.height); context.stroke();
      }}
      onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} />
    <p className="text-xs text-muted-foreground">احفظ السبورة كصورة قبل ما تسيب الصفحة.</p>
  </div>;
}

export default function StudyWorkspace({ children, notes }: { children: ReactNode; notes: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [panel, setPanel] = useState("pdf");
  useEffect(() => {
    const update = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return <div ref={root} className={"rounded-xl bg-background " + (full ? "fixed inset-0 z-[100] h-screen overflow-auto p-4" : "")}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold">مساحة المذاكرة</h2>
      <Button variant="outline" onClick={async () => {
        try { if (full && !document.fullscreenElement) { setFull(false); return; } if (document.fullscreenElement) await document.exitFullscreen(); else await root.current?.requestFullscreen(); }
        catch { setFull(value => !value); }
      }}>{full ? <Minimize /> : <Maximize />}{full ? "تصغير مساحة المذاكرة" : "ملء الشاشة مع أدوات المذاكرة"}</Button>
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_.85fr]">
      <div className="min-w-0 lg:sticky lg:top-0">{children}</div>
      <aside className="surface min-w-0 overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b p-3" role="tablist" aria-label="أدوات المذاكرة">
          {[["pdf", "PDF"], ["notes", "ملاحظات"], ["board", "سبورة"]].map(([value, title]) => <Button key={value}
            id={"study-tool-" + value} role="tab" aria-selected={panel === value} aria-controls={"study-panel-" + value}
            variant={panel === value ? "default" : "outline"} onClick={() => setPanel(value)}>{title}</Button>)}
        </div>
        <div hidden={panel !== "pdf"} id="study-panel-pdf" role="tabpanel" aria-labelledby="study-tool-pdf"><StudyPdfPanel /></div>
        <div hidden={panel !== "notes"} id="study-panel-notes" role="tabpanel" aria-labelledby="study-tool-notes" className="p-3">{notes}</div>
        <div hidden={panel !== "board"} id="study-panel-board" role="tabpanel" aria-labelledby="study-tool-board"><StudyBoard /></div>
      </aside>
    </div>
  </div>;
}
