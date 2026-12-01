const fileInput = document.getElementById("pdf-file");
const viewer = document.getElementById("pdf-viewer");
const status = document.getElementById("pdf-status");
const remove = document.getElementById("pdf-remove");
const openTab = document.getElementById("pdf-tab");
const channel = new BroadcastChannel("seif-study-pdf");
let owner = (await chrome.storage.local.get("account-owner"))["account-owner"] ?? "unlinked";
const storageKey = () => "pdf:" + owner;
let currentUrl;
const db = await new Promise((resolve, reject) => {
  const request = indexedDB.open("seif-study-files", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("files");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
}).catch(() => null);

async function readSaved() {
  if (!db) return;
  const saved = await new Promise((resolve, reject) => {
    const request = db.transaction("files").objectStore("files").get(storageKey());
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = undefined;
  viewer.removeAttribute("src");
  viewer.hidden = !saved;
  remove.hidden = !saved;
  openTab.hidden = !saved;
  if (!saved) { status.textContent = "اختار PDF من جهازك. الملف محفوظ محليًا في الإضافة."; return; }
  currentUrl = URL.createObjectURL(saved.blob);
  viewer.src = chrome.runtime.getURL("pdf-editor.html");
  openTab.href = chrome.runtime.getURL("pdf-editor.html");
  status.textContent = saved.name;
}
function save(value) {
  if (!db) return Promise.reject(new Error("storage"));
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    if (value) tx.objectStore("files").put(value, storageKey());
    else tx.objectStore("files").delete(storageKey());
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0]; fileInput.value = "";
  if (!file) return;
  const signature = new TextDecoder().decode(await file.slice(0, 1024).arrayBuffer());
  if (!signature.includes("%PDF-")) { status.textContent = "الملف ده مش PDF صالح."; return; }
  try {
    await save({ blob: file, name: file.name });
    await readSaved(); channel.postMessage("changed");
  } catch { status.textContent = "تعذّر حفظ الملف. جرّب ملف أصغر أو فضّي مساحة في المتصفح."; }
});
remove.addEventListener("click", async () => {
  try { await save(null); await readSaved(); channel.postMessage("changed"); }
  catch { status.textContent = "تعذّر إزالة الملف."; }
});
channel.onmessage = () => { void readSaved().catch(() => { status.textContent = "تعذّر فتح الملف المحفوظ."; }); };
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes["account-owner"]) return;
  owner = changes["account-owner"].newValue ?? "unlinked";
  void readSaved().catch(() => { status.textContent = "تعذّر فتح ملف الحساب الحالي."; });
});
window.addEventListener("pagehide", () => { if (currentUrl) URL.revokeObjectURL(currentUrl); channel.close(); });
if (db) await readSaved().catch(() => { status.textContent = "تعذّر فتح الملف المحفوظ."; });
else status.textContent = "مساحة تخزين الملفات مش متاحة في المتصفح.";
