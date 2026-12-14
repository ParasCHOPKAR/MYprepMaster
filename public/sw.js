const CACHE_NAME = "mpsc-master-shell-v3";
const STATIC_ASSETS = ["/", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Never cache private API calls, admin routes, auth endpoints, payments, or active test routes
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/subscription") ||
    event.request.method !== "GET"
  ) {
    return;
  }

  const cacheableRoute =
    url.pathname === "/" ||
    url.pathname.startsWith("/study/") ||
    url.pathname.startsWith("/syllabus") ||
    url.pathname.startsWith("/my-plan") ||
    url.pathname.startsWith("/dashboard");

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && cacheableRoute) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => undefined);
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
