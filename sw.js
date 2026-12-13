const CACHE_NAME = 'zulri-v9';
const urlsToCache = [
  '/zulri-supermarket/',
  '/zulri-supermarket/index.html',
  '/zulri-supermarket/manifest.json',
  '/zulri-supermarket/css/styles.css?v=21',
  '/zulri-supermarket/js/app.js?v=21',
  '/zulri-supermarket/data/products.json',
  '/zulri-supermarket/logo.png'
];
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(urlsToCache)).catch(e => console.log('SW cache', e)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isHtml = event.request.mode === 'navigate';
  const isJson = url.pathname.includes('products.json');
  if (isHtml || isJson) {
    event.respondWith(fetch(event.request).then(r => { const c = r.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, c)); return r; }).catch(() => caches.match(event.request)));
  } else {
    event.respondWith(caches.match(event.request).then(c => c || fetch(event.request)));
  }
});