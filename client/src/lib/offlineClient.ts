import superjson from "superjson";
import { offlineActions } from "@shared/offlineActions";

export type OfflineWrite = { key: string; ownerId: number; path: string; input: string; at: number; localId: number; error?: string };
type SavedResponse = { key: string; ownerId: number; path: string; text: string; baseText?: string };
const ownerKey = "seif-offline-account";
let opening: Promise<IDBDatabase> | undefined;
let syncing: Promise<number> | undefined;
const notify = () => window.dispatchEvent(new Event("seif-offline-changed"));
export const offlineOwner = () => Number(localStorage.getItem(ownerKey)) || 0;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("seif-full-offline", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("responses", { keyPath: "key" });
      request.result.createObjectStore("writes", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}
async function store<T>(name: string, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const request = operation(tx.objectStore(name));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
export async function pendingWrites() {
  return (await store("writes", "readonly", object => object.getAll()) as OfflineWrite[])
    .filter(item => item.ownerId === offlineOwner()).sort((a, b) => a.at - b.at);
}
export async function discardWrite(key: string) {
  const item = await store("writes", "readonly", object => object.get(key)) as OfflineWrite | undefined;
  if (item?.ownerId !== offlineOwner()) return;
  await store("writes", "readwrite", object => object.delete(key));
  const cached = await store("responses", "readonly", object => object.getAll()) as SavedResponse[];
  for (const entry of cached.filter(row => row.ownerId === item.ownerId && row.baseText))
    await store("responses", "readwrite", object => object.put({ ...entry, text: entry.baseText! }));
  for (const pending of await pendingWrites()) await projectCaches(pending);
  notify();
}
export function clearOfflineIdentity() { localStorage.removeItem(ownerKey); localStorage.setItem("seif-local-signed-out", "1"); notify(); }

function project(path: string, input: any, data: any, localId: number, route: string) {
  if (!data) return data;
  if (route === "planner.list") {
    if (path === "planner.hours") Object.assign(data, input);
    if (path === "planner.saveSlot") data.slots = [...data.slots.filter((item: any) => item.id !== input.slot.id), input.slot];
    if (path === "planner.removeSlot") data.slots = data.slots.filter((item: any) => item.id !== input.id);
    if (path === "planner.overrideSlot") {
      const slot = data.slots.find((item: any) => item.id === input.id);
      if (slot) slot.dateOverrides = { ...slot.dateOverrides, [input.day]: input.active };
    }
    if (path === "planner.teacherNext") data.teacherNext = { ...data.teacherNext, [input.subjectId]: input.lessonId };
    if (path === "planner.assessmentStatus") data.assessments = { ...data.assessments, [input.assessmentId]: input.status };
    if (path === "planner.markBacklog") {
      const ids = new Set<number>(data.backlog ?? []);
      input.lessonIds.forEach((id: number) => input.marked ? ids.add(id) : ids.delete(id));
      data.backlog = Array.from(ids);
    }
    if (path === "planner.saveStudy") data.studySessions = [...(data.studySessions ?? []).filter((item: any) => item.id !== input.id), input];
    if (path === "planner.removeStudy") data.studySessions = (data.studySessions ?? []).filter((item: any) => item.id !== input.id);
    if (path === "planner.saveStudyResource") {
      data.resources ??= { books: [], homework: [], mistakes: [] };
      const bucket = ({ book: "books", homework: "homework", mistake: "mistakes", deleteMistake: "mistakes" } as Record<string, string>)[input.type];
      if (bucket) {
        const entries = data.resources[bucket] ?? [];
        data.resources[bucket] = input.type === "deleteMistake" ? entries.filter((item: any) => item.id !== input.id)
          : [...entries.filter((item: any) => item.id !== input.item.id), input.item];
      }
    }
  }
  if (route === "tasks.list" && Array.isArray(data)) {
    if (path === "tasks.create") return [...data, { ...input, id: localId, status: "open", createdAt: new Date(), updatedAt: new Date(), deadline: input.deadline ?? null, scheduledFor: input.scheduledFor ?? null, category: input.category ?? "دراسة", offline: true }];
    if (path === "tasks.delete") return data.filter(item => item.id !== input.taskId);
    return data.map(item => item.id !== input.taskId ? item : { ...item,
      ...(path === "tasks.update" ? input : {}),
      ...(path === "tasks.complete" ? { status: "completed" } : path === "tasks.reopen" ? { status: "open" } : {}) });
  }
  if (route === "lessonSources.list" && Array.isArray(data)) {
    if (path === "lessonSources.create") return [...data, { ...input, id: localId, active: true, offline: true }];
    if (path === "lessonSources.delete") return data.filter(item => item.id !== input.sourceId);
    if (path === "lessonSources.update") return data.map(item => item.id === input.sourceId ? { ...item, ...input } : item);
  }
  return data;
}
async function projectCaches(write: OfflineWrite) {
  const cached = await store("responses", "readonly", object => object.getAll()) as SavedResponse[];
  const input = superjson.parse(write.input);
  for (const entry of cached.filter(item => item.ownerId === write.ownerId)) {
    try {
      const response = JSON.parse(entry.text);
      if (!response.result?.data) continue;
      const data = superjson.deserialize(response.result.data);
      const changed = project(write.path, input, data, write.localId, entry.path);
      response.result.data = superjson.serialize(changed);
      await store("responses", "readwrite", object => object.put({ ...entry, baseText: entry.baseText ?? entry.text, text: JSON.stringify(response) }));
    } catch { /* Leave cache entries with an unfamiliar response intact. */ }
  }
}
export async function offlineFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(String(input), location.origin);
  const path = decodeURIComponent(url.pathname.split("/api/trpc/")[1] ?? "");
  const method = init?.method ?? "GET";
  const owner = offlineOwner();
  if (path === "auth.me" && localStorage.getItem("seif-local-signed-out") === "1" && !navigator.onLine)
    return new Response(JSON.stringify({ result: { data: superjson.serialize(null) } }), { headers: { "Content-Type": "application/json" } });
  const key = owner + ":" + url.pathname + url.search;
  const canQueue = method === "POST" && owner && offlineActions.has(path);
  let write: OfflineWrite | undefined;
  if (canQueue) {
    write = { key: crypto.randomUUID(), ownerId: owner, path,
      input: superjson.stringify(superjson.deserialize(JSON.parse(String(init?.body ?? "{}")))),
      at: Date.now(), localId: -(Date.now() * 1000 + Math.floor(Math.random() * 1000)) };
    await store("writes", "readwrite", object => object.put(write!));
  }
  try {
    // Browser connectivity hints can be false even while the server is reachable.
    let response: Response;
    if (write) {
      const reply = await fetch("/api/offline/apply", { method: "POST", credentials: "include",
        headers: { ...Object.fromEntries(new Headers(init?.headers).entries()), "Content-Type": "application/json" },
        body: JSON.stringify({ ownerId: owner, key: write.key, path, input: write.input }) });
      const result = await reply.json();
      if (!reply.ok) {
        await store("writes", "readwrite", object => object.delete(write!.key));
        return new Response(JSON.stringify({ error: { json: {
          message: result.error ?? "تعذّر حفظ التعديل.", code: -32600,
          data: { code: reply.status === 401 ? "UNAUTHORIZED" : "BAD_REQUEST", httpStatus: reply.status, path },
        } } }), { status: reply.status, headers: { "Content-Type": "application/json" } });
      }
      await store("writes", "readwrite", object => object.delete(write!.key));
      response = new Response(JSON.stringify({ result: { data: superjson.serialize(result.output?.value) } }), { headers: { "Content-Type": "application/json" } });
    } else response = await fetch(input, { ...init, credentials: "include" });
    if (method === "GET" && response.ok) {
      const text = await response.clone().text();
      const parsed = JSON.parse(text);
      let activeOwner = owner;
      if (path === "auth.me") {
        const user = parsed.result?.data?.json;
        if (user?.id) { activeOwner = user.id; localStorage.setItem(ownerKey, String(user.id)); }
        else clearOfflineIdentity();
      }
      if (activeOwner) await store("responses", "readwrite", object => object.put({
        key: activeOwner + ":" + url.pathname + url.search, ownerId: activeOwner, path, text, baseText: text,
      })).catch(() => {});
    }
    return response;
  } catch (error) {
    if (!owner) throw error;
    if (method === "GET") {
      const cached = await store("responses", "readonly", object => object.get(key)) as SavedResponse | undefined;
      if (cached) return new Response(cached.text, { headers: { "Content-Type": "application/json" } });
      throw new Error("الصفحة دي لسه ما اتحفظتش للأوفلاين. افتحها مرة بالنت الأول.");
    }
    if (!write) throw new Error("الخطوة دي محتاجة اتصال. تقدر تكمل باقي شغلك المحفوظ على الجهاز.");
    await projectCaches(write);
    notify();
    const created = path.endsWith(".create") || /\.create(Subject|Chapter|Lesson)$/.test(path);
    return new Response(JSON.stringify({ result: { data: superjson.serialize({ offline: true, queued: true,
      ...(created ? { id: write.localId } : {}) }) } }), { headers: { "Content-Type": "application/json" } });
  }
}

function replaceIds(value: unknown, ids: Record<string, number>): unknown {
  if (typeof value === "number" && value < 0) return ids[String(value)] ?? value;
  if (Array.isArray(value)) return value.map(item => replaceIds(item, ids));
  if (value && typeof value === "object") {
    if (value instanceof Date) return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceIds(item, ids)]));
  }
  return value;
}
export function synchronizeWrites() {
  syncing ??= (async () => {
    const owner = offlineOwner();
    const session = await fetch("/api/trpc/auth.me", { credentials: "include", cache: "no-store" });
    if (!session.ok || (await session.json()).result?.data?.json?.id !== owner) return 0;
    const ids = JSON.parse(localStorage.getItem("seif-offline-ids:" + owner) ?? "{}");
    let count = 0;
    for (const item of await pendingWrites()) {
      const response = await fetch("/api/offline/apply", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerId: owner, key: item.key, path: item.path,
          input: superjson.stringify(replaceIds(superjson.parse(item.input), ids)) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        await store("writes", "readwrite", object => object.put({ ...item, error: result.error ?? "تعذّرت المزامنة." }));
        notify();
        if (response.status === 401 || response.status === 403 || response.status >= 500) break;
        continue;
      }
      if (Number.isSafeInteger(result.output?.createdId) && result.output.createdId > 0) {
        ids[String(item.localId)] = result.output.createdId;
        localStorage.setItem("seif-offline-ids:" + owner, JSON.stringify(ids));
      }
      await store("writes", "readwrite", object => object.delete(item.key)); count++;
    }
    notify(); return count;
  })().finally(() => { syncing = undefined; });
  return syncing;
}
