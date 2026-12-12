// Service worker — Survey (quality-report tool).
// Strategy: network-first for GET requests so report data and app updates are
// never served stale from cache; same-origin responses refresh the cache, and
// the cache is only a fallback when the network fails (offline shell).
// Non-GET requests (e.g. Firestore writes) are left to the browser untouched.
// Cache bumped to survey-v4 (2026-12-06) so old cache-first copies are purged.
const CACHE = 'survey-v8';
const PREFIX = 'survey-';
function isOwnCache(k) { return k.startsWith(PREFIX) && k !== CACHE; }
const CORE = ['./', './index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(isOwnCache).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        })
      )
  );
});


/* update: activate the new SW immediately so fixes reach installed clients */
self.addEventListener("install", function () { self.skipWaiting(); });
