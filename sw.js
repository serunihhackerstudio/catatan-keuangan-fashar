// Jaringan dulu agar versi baru langsung terpakai; cache dipakai saat offline.
const CACHE = 'bukukas-v2';
const FILES = ['./', 'css/style.css', 'js/app.js', 'js/logic.js', 'js/sync.js', 'apps-script/BukuKas.gs', 'manifest.webmanifest', 'img/ikon.svg', 'img/ikon-180.png', 'img/ikon-512.png',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('bukukas-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await caches.match('./'))) || Response.error()));
});
