const CACHE_NAME = 'zulri-v41';
const urlsToCache = ['/zulri-supermarket/','/zulri-supermarket/index.html','/zulri-supermarket/manifest.json','/zulri-supermarket/css/styles.css?v=41','/zulri-supermarket/js/app.js?v=40','/zulri-supermarket/logo.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(urlsToCache)).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.hostname === 'api.github.com' || u.hostname === 'raw.githubusercontent.com') return;
  if (e.request.mode === 'navigate' || u.pathname.includes('products.json')) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE_NAME).then(ch => ch.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request)));
});