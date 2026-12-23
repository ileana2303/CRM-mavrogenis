const CACHE_NAME = "colai-pwa-v3";
/** Offline shell only — do not precache `/` or app routes (stale CRM data on iPad PWA). */
const PRECACHE_URLS = ["/offline", "/manifest.webmanifest"];

const APP_ROUTE_PREFIXES = [
  "/customers",
  "/dashboard",
  "/my-day",
  "/calendar",
  "/support",
  "/manager",
  "/kpis",
  "/login",
  "/forgot",
  "/reset",
];

function isRscRequest(request) {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("text/x-component");
}

function isAppPagePath(pathname) {
  if (pathname === "/") return true;
  return APP_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Icons and manifest only — everything else must hit the network. */
function isCacheableStatic(pathname) {
  return pathname.startsWith("/icons/") || pathname === "/manifest.webmanifest";
}

function shouldBypassCache(request) {
  if (isRscRequest(request)) return true;
  if (request.headers.get("next-router-prefetch")) return true;
  return isAppPagePath(new URL(request.url).pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/")) {
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match("/offline")));
    return;
  }

  // Next.js client navigations: RSC flights and app paths — never serve from Cache API.
  if (shouldBypassCache(event.request)) {
    return;
  }

  if (!isCacheableStatic(url.pathname)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => cached);
    })
  );
});
