// Offline support: caches the app shell, code and study data.
const CACHE = 'nihongo-path-v6'; // bump whenever public/data changes shape: old caches are deleted on activate
const put = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
const cached = (req) => caches.match(req, { ignoreVary: true });

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/index.html', '/favicon.svg', '/manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // the app shell: network first so updates arrive, cached copy when offline
    e.respondWith(fetch(req).then((res) => { if (res.ok) caches.open(CACHE).then((c) => c.put('/index.html', res.clone())); return res; }).catch(() => cached('/index.html')));
    return;
  }
  if (url.pathname.startsWith('/data/')) {
    // study data has fixed names: serve the cached copy instantly and refresh it in the background
    e.respondWith(cached(req).then((hit) => {
      const fresh = fetch(req).then((res) => put(req, res)).catch(() => hit);
      return hit || fresh;
    }));
    return;
  }
  // hashed assets never change: cache first
  e.respondWith(cached(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
});
