// Puttr service worker: lets the app open offline and caches the pose model after first use.
const CACHE = "puttr-v2";
const MODEL_HOST = "storage.googleapis.com";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/library", "/plan", "/swing", "/lies"])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const cacheFirst = url.host === MODEL_HOST || url.pathname.startsWith("/mediapipe/") || url.pathname.startsWith("/_next/static/");
  if (cacheFirst) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
  } else if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); return res;
    }).catch(() => caches.match(url.pathname).then((hit) => hit || caches.match("/"))));
  }
});
