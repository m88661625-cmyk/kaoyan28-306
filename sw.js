const CACHE_NAME = "kaoyan306-v10";
const CORE = ["./", "./index.html", "./manifest.json", "./data/catalog.json"];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(CORE)));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;
  const isNavOrData =
    e.request.mode === "navigate" ||
    url.endsWith(".html") ||
    url.endsWith(".json") ||
    url.endsWith("/");
  if (isNavOrData) {
    // Network-first for HTML & JSON so updates appear immediately when online
    e.respondWith(
      fetch(e.request).then(res => {
        if (res.ok && url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html")))
    );
    return;
  }
  // Cache-first for static assets (WebP mind maps, icons, etc.)
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && url.startsWith(self.location.origin)) {
      const clone = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
    }
    return res;
  }).catch(() => caches.match("./index.html"))));
});
