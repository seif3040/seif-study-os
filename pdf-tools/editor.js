import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import { PDFDocument, degrees } from "pdf-lib";

GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.mjs", import.meta.url).href;
const $ = id => document.getElementById(id);
const base = $("page"), ink = $("ink"), label = $("status");
const allSheet = document.createElement("div");
allSheet.id = "all-sheet";
allSheet.hidden = true;
allSheet.setAttribute("aria-label", "كل صفحات PDF");
allSheet.style.cssText = "width:calc(100% - 24px);max-width:1400px;margin:12px auto;background:#fff;padding:12px";
$("sheet").after(allSheet);
const allPages = document.createElement("button");
allPages.type = "button";
allPages.textContent = "عرض كل الصفحات";
allPages.disabled = true;
allPages.addEventListener("click", () => { allSheet.hidden = !allSheet.hidden; $("sheet").hidden = !allSheet.hidden; allPages.textContent = allSheet.hidden ? "عرض كل الصفحات" : "عرض صفحة واحدة"; if (!allSheet.hidden) void renderAll(); });
$("undo").after(allPages);
const extension = location.protocol === "chrome-extension:";
const owner = new URLSearchParams(location.search).get("owner");
const extensionOwner = extension ? (await chrome.storage.local.get("account-owner"))["account-owner"] : null;
const key = extension ? "pdf:" + (extensionOwner ?? "unlinked") : "pdf:" + owner;
let file, bytes, pdf, page = 1, zoom = 1.3, edits = {}, undo = {}, drawing, renderJob, revision = 0;
let viewport;
const connection = await new Promise((resolve, reject) => {
  const request = indexedDB.open("seif-study-files", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("files");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
}).catch(() => null);

async function read() {
  if (!connection) return;
  return new Promise((resolve, reject) => {
    const request = connection.transaction("files").objectStore("files").get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function persist() {
  if (!connection || !file) return;
  const record = { blob: file.blob, name: file.name, edits };
  await new Promise((resolve, reject) => {
    const tx = connection.transaction("files", "readwrite");
    tx.objectStore("files").put(record, key);
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
function paint(canvas, actions) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const action of actions) {
    ctx.save();
    ctx.globalCompositeOperation = action.tool === "erase" ? "destination-out" : "source-over";
    ctx.globalAlpha = action.tool === "highlight" ? 0.28 : 1;
    ctx.strokeStyle = action.color; ctx.fillStyle = action.color;
    ctx.lineWidth = action.width * canvas.width;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (action.tool === "text") {
      ctx.font = Math.round(canvas.width * 0.025) + "px Arial";
      ctx.direction = /[\u0600-\u06ff]/.test(action.text) ? "rtl" : "ltr";
      ctx.textAlign = ctx.direction === "rtl" ? "right" : "left";
      ctx.fillText(action.text, action.points[0][0] * canvas.width, action.points[0][1] * canvas.height);
    } else {
      ctx.beginPath();
      action.points.forEach(([x, y], index) => index ? ctx.lineTo(x * canvas.width, y * canvas.height) : ctx.moveTo(x * canvas.width, y * canvas.height));
      if (action.points.length === 1) {
        const [x, y] = action.points[0]; ctx.lineTo(x * canvas.width + 0.1, y * canvas.height + 0.1);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
function paintCurrent() { paint(ink, edits[page] ?? []); }
async function render() {
  if (!pdf) return;
  const current = ++revision;
  renderJob?.cancel();
  label.textContent = "جارٍ عرض الصفحة…";
  try {
    const content = await pdf.getPage(page);
    if (current !== revision) return;
    viewport = content.getViewport({ scale: zoom });
    base.width = ink.width = Math.ceil(viewport.width);
    base.height = ink.height = Math.ceil(viewport.height);
    $("sheet").style.aspectRatio = viewport.width + "/" + viewport.height;
    renderJob = content.render({ canvasContext: base.getContext("2d"), viewport });
    await renderJob.promise;
    if (current !== revision) return;
    paintCurrent();
    $("page-number").value = page; $("page-number").max = pdf.numPages;
    $("pages").textContent = "من " + pdf.numPages;
    $("previous").disabled = page <= 1; $("next").disabled = page >= pdf.numPages;
    label.textContent = file.name;
  } catch (error) {
    if (error?.name !== "RenderingCancelledException") label.textContent = "تعذّر عرض الصفحة. جرّب ملف PDF تاني.";
  }
}
async function renderAll() {
  if (!pdf || allSheet.hidden) return;
  allSheet.replaceChildren();
  for (let number = 1; number <= pdf.numPages; number++) {
    const content = await pdf.getPage(number);
    const view = content.getViewport({ scale: zoom });
    const wrap = document.createElement("section");
    wrap.style.cssText = "position:relative;margin:0 auto 18px;max-width:100%;background:#fff;box-shadow:0 1px 8px #0003;aspect-ratio:" + view.width + "/" + view.height;
    const canvas = document.createElement("canvas");
    const overlay = document.createElement("canvas");
    canvas.width = overlay.width = Math.ceil(view.width); canvas.height = overlay.height = Math.ceil(view.height);
    canvas.style.cssText = "display:block;width:100%;height:100%";
    overlay.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    wrap.append(canvas, overlay);
    allSheet.append(wrap);
    await content.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
    paint(overlay, edits[number] ?? []);
  }
  label.textContent = file.name + " · كل الصفحات";
}
async function load(record) {
  if (!record?.blob) return;
  try {
    revision++; renderJob?.cancel();
    if (pdf) await pdf.destroy();
    file = record; edits = record.edits ?? {}; undo = {}; page = 1;
    bytes = new Uint8Array(await record.blob.arrayBuffer());
    pdf = await getDocument({ data: bytes.slice(), isEvalSupported: false, useWasm: false,
      cMapUrl: new URL("./cmaps/", import.meta.url).href, cMapPacked: true,
      standardFontDataUrl: new URL("./standard_fonts/", import.meta.url).href,
    }).promise;
    $("tools").hidden = false; $("sheet").hidden = false; allSheet.hidden = true; allPages.disabled = false; allPages.textContent = "عرض كل الصفحات";
    await render();
  } catch { label.textContent = "الملف مش قابل للفتح أو محمي بكلمة مرور."; }
}
$("file").addEventListener("change", async event => {
  if (!extension && owner !== localStorage.getItem("seif-offline-account")) { label.textContent = "الملف للحساب اللي فتح المحرر فقط."; return; }
  const selected = event.target.files?.[0]; event.target.value = "";
  if (!selected) return;
  if (!(await selected.slice(0, 1024).text()).includes("%PDF-")) { label.textContent = "اختار ملف PDF صالح."; return; }
  await load({ blob: selected, name: selected.name, edits: {} });
  try { await persist(); } catch { label.textContent = "الملف مفتوح. تعذّر حفظه محليًا، نزّل تعديلاتك قبل الخروج."; }
});
const point = event => {
  const rect = ink.getBoundingClientRect();
  return [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height];
};
ink.addEventListener("pointerdown", event => {
  if (!pdf) return;
  event.preventDefault(); ink.setPointerCapture(event.pointerId);
  undo[page] ??= [];
  undo[page].push(structuredClone(edits[page] ?? []));
  if (undo[page].length > 30) undo[page].shift();
  const tool = $("tool").value;
  drawing = { tool, color: $("color").value, width: Number($("width").value) / 1000 * (tool === "highlight" ? 5 : tool === "erase" ? 6 : 1), points: [point(event)] };
  if (tool === "text") {
    drawing.text = $("text").value.trim();
    if (!drawing.text) { drawing = null; label.textContent = "اكتب الملاحظة في خانة النص الأول."; return; }
  }
  edits[page] ??= []; edits[page].push(drawing); paintCurrent();
});
ink.addEventListener("pointermove", event => {
  if (!drawing || drawing.tool === "text") return;
  drawing.points.push(point(event)); paintCurrent();
});
const finish = async () => {
  if (!drawing) return;
  drawing = null;
  try { await persist(); label.textContent = "اتحفظت التعديلات على الجهاز."; }
  catch { label.textContent = "نزّل النسخة المعدّلة لحفظ شغلك. مساحة التخزين مش متاحة."; }
};
ink.addEventListener("pointerup", finish); ink.addEventListener("pointercancel", finish);
$("previous").onclick = () => { if (pdf && page > 1) { page--; void render(); } };
$("next").onclick = () => { if (pdf && page < pdf.numPages) { page++; void render(); } };
$("page-number").onchange = event => {
  if (!pdf) return;
  page = Math.min(pdf.numPages, Math.max(1, Number(event.target.value) || 1)); void render();
};
$("zoom").onchange = event => { zoom = Number(event.target.value); void render(); if (!allSheet.hidden) void renderAll(); };
$("undo").onclick = () => {
  const previous = undo[page]?.pop();
  if (!previous) return;
  edits[page] = previous; paintCurrent(); void persist().catch(() => {});
};
$("tool").onchange = () => { $("text").hidden = $("tool").value !== "text"; };
$("download").onclick = async () => {
  if (!pdf || !bytes) return;
  if (!extension && owner !== localStorage.getItem("seif-offline-account")) { label.textContent = "افتح المحرر من حسابك الحالي."; return; }
  $("download").disabled = true;
  try {
    label.textContent = "جارٍ تجهيز PDF بالتعديلات…";
    const savedEdits = structuredClone(edits);
    const output = await PDFDocument.load(bytes.slice());
    for (const [number, actions] of Object.entries(savedEdits)) {
      if (!actions.length) continue;
      const content = await pdf.getPage(Number(number));
      const view = content.getViewport({ scale: 1.8 });
      const layer = document.createElement("canvas"); layer.width = Math.ceil(view.width); layer.height = Math.ceil(view.height);
      paint(layer, actions);
      const image = await output.embedPng(layer.toDataURL("image/png"));
      const target = output.getPage(Number(number) - 1);
      const w = target.getWidth(), h = target.getHeight();
      const rotation = ((target.getRotation().angle % 360) + 360) % 360;
      const options = rotation === 90 ? { x: w, y: 0, width: h, height: w, rotate: degrees(90) }
        : rotation === 180 ? { x: w, y: h, width: w, height: h, rotate: degrees(180) }
        : rotation === 270 ? { x: 0, y: h, width: h, height: w, rotate: degrees(270) }
        : { x: 0, y: 0, width: w, height: h };
      target.drawImage(image, options);
    }
    const blob = new Blob([await output.save()], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = file.name.replace(/\.pdf$/i, "") + "-معدّل.pdf"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    label.textContent = "النسخة المعدّلة جاهزة للتنزيل.";
  } catch { label.textContent = "تعذّر تنزيل النسخة المعدّلة. احتفظ بالملف مفتوح وجرّب تاني."; }
  finally { $("download").disabled = false; }
};
if (extension) chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes["account-owner"] || changes["account-owner"].newValue === extensionOwner) return;
  file = null; bytes = null; pdf = null; edits = {};
  $("tools").hidden = true; $("sheet").hidden = true; allPages.disabled = true; allSheet.hidden = true;
  label.textContent = "اتغيّر الحساب. افتح محرر PDF من جديد.";
});
if (!extension) window.addEventListener("storage", event => {
  if (event.key !== "seif-offline-account" || event.newValue === owner) return;
  file = null; bytes = null; pdf = null; edits = {};
  $("tools").hidden = true; $("sheet").hidden = true; allPages.disabled = true; allSheet.hidden = true;
  label.textContent = "اتغيّر الحساب. افتح المحرر من حسابك الحالي.";
});
if (!extension && (!/^[1-9][0-9]*$/.test(owner ?? "") || owner !== localStorage.getItem("seif-offline-account"))) label.textContent = "سجّل دخولك من الموقع عشان تختار ملفك.";
else {
  const saved = await read().catch(() => null);
  if (saved) await load(saved);
}
