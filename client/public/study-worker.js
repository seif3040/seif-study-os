importScripts("/study-offline-core.js");

const CACHE = "seif-offline-__STUDY_BUILD_VERSION__";
const PAGE = "/study-offline.html";
const assets = [PAGE, "/study-offline.css", "/study-offline.js", "/study-offline-core.js", "/study-logo.svg", "/study-theme.css", "/study-theme.js", "/pdf-editor.html", "/pdf-editor.js", "/pdf.worker.mjs"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets.map(path => new Request(path, { cache: "reload" })))));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("seif-offline-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "APPLY_UPDATE") self.skipWaiting();
  if (event.data?.type === "CACHE_APP" && Array.isArray(event.data.assets)) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const urls = event.data.assets.filter(value => {
        try { const url = new URL(value, self.location.origin); return url.origin === self.location.origin && url.pathname.startsWith("/assets/"); } catch { return false; }
      }).slice(0, 150);
      await Promise.allSettled(urls.map(async value => {
        const response = await fetch(value);
        if (response.ok) await cache.put(value, response);
      }));
      const page = await fetch("/", { cache: "no-store" });
      if (page.ok) await cache.put("/seif-app-shell", page);
    })());
  }
});

self.addEventListener("sync", event => {
  if (event.tag === StudyOffline.SYNC_TAG) event.waitUntil(StudyOffline.sync());
});

self.addEventListener("notificationclick", event => {
  if (event.notification.data?.path !== "/today") return;
  event.notification.close();
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const today = clients.find(client => new URL(client.url).pathname === "/today");
    if (today) await today.focus();
    else await self.clients.openWindow("/today");
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if ((url.pathname.startsWith("/assets/") || url.pathname.startsWith("/cmaps/") || url.pathname.startsWith("/standard_fonts/"))) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  } else if (assets.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) ?? fetch(request)));
  } else if (request.mode === "navigate" && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/manus-storage/")) {
    event.respondWith(fetch(request, { cache: "no-store" }).then(async response => {
      if (response.ok) { const cache = await caches.open(CACHE); await cache.put("/seif-app-shell", response.clone()); }
      return response;
    }).catch(async () => (await caches.match("/seif-app-shell")) ?? (await caches.match(PAGE)) ?? Response.error()));
  }
});
