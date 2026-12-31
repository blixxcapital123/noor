// Cache mínimo: arte estática e página offline. Nunca guarda páginas da conta, API ou vídeo.
const C = "noor-v1";
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(["/offline.html", "/art/mascote-duvida.webp"])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") return e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
  if (/^\/(art|icons)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request).then((n) => { if (n.ok) { const c = n.clone(); caches.open(C).then((x) => x.put(e.request, c)); } return n; }))); });
