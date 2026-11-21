/* AZ KHANA service worker — makes the site resilient on weak/unstable connections.
 *  - Static build assets (/_next/static) and images: cached after first use, so repeat visits cost almost no data.
 *  - Page navigations: always network-first; if the network is down, show a friendly offline page.
 *  - NEVER caches pages, API responses or anything under /dashboard, /admin (private/dynamic data).
 * Bump VERSION to invalidate old caches.
 */
const VERSION = "v1";
const STATIC_CACHE = `azk-static-${VERSION}`;
const IMAGE_CACHE = `azk-images-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_IMAGES = 150;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("azk-") && !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]); // oldest first
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  // Private / dynamic data: straight to the network, never cached.
  if (path.startsWith("/api/")) return;

  // Pages: network-first with offline fallback (the response itself is not cached).
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Immutable build assets: cache-first.
  if (path.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Images (uploads, optimized images, demo art): stale-while-revalidate with a size cap.
  if (path.startsWith("/uploads/") || path.startsWith("/_next/image") || path.startsWith("/demo/")) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok) {
              cache.put(req, res.clone()).then(() => trim(IMAGE_CACHE, MAX_IMAGES));
            }
            return res;
          })
          .catch(() => hit);
        return hit || network;
      }),
    );
  }
});
