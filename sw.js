// Network first, revalidating with the server so updates arrive at once; cache as the offline fallback.
const CACHE = 'nutrition-v21';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'calc.js', 'meals.js', 'foods.js', 'config.js', 'photo.js', 'manifest.webmanifest', 'icons/icon-180.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
