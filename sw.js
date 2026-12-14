const CACHE = 'zulri-client-84';
const CORE = [
  '/zulri-supermarket/',
  '/zulri-supermarket/index.html',
  '/zulri-supermarket/manifest.json',
  '/zulri-supermarket/backfix.js?v=1',
  '/zulri-supermarket/logo.png',
  '/zulri-supermarket/icon-180.png',
  '/zulri-supermarket/icon-192.png',
  '/zulri-supermarket/icon-512.png',
  '/zulri-supermarket/icon-maskable-512.png'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate'
    || u.pathname.endsWith('index.html')
    || u.pathname.endsWith('manifest.json')
    || u.pathname.endsWith('app.js')
    || u.pathname.endsWith('styles.css')
    || u.pathname.endsWith('backfix.js')
    || u.pathname.endsWith('products.json');
  if (fresh) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => {
      const c = r.clone(); caches.open(CACHE).then(ch => ch.put(e.request, c)); return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match('/zulri-supermarket/index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(r => {
    const cp = r.clone(); caches.open(CACHE).then(ch => ch.put(e.request, cp)); return r;
  })));
});