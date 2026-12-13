const CACHE_NAME = 'zulri-v5';
const STATIC_CACHE = 'zulri-static-v5';

// Archivos que se cachean siempre (logo, CSS, JS, manifest)
const urlsToCache = [
  './',
  './index.html',
  './admin.html',
  './css/styles.css?v=14',
  './js/app.js?v=14',
  './js/admin.js?v=14',
  './data/products.json',
  './manifest.json',
  './manifest-admin.json',
  './logo.png',
  './icon-512.png'
];

// Al instalar: cachea los estáticos
self.addEventListener('install', event => {
  self.skipWaiting(); // Fuerza activación inmediata
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(staticAssets))
      .catch(err => console.log('SW: error cacheando estáticos', err))
  );
});

// Al activar: limpia cachés viejas
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== STATIC_CACHE)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim()) // Toma control inmediato
  );
});

// Al hacer fetch: estrategia network-first para HTML y JSON, cache-first para el resto
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isHtml = event.request.mode === 'navigate';
  const isJson = url.pathname.includes('products.json');

  if (isHtml || isJson) {
    // Network-first: intenta red, si falla usa caché
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Clona y guarda en caché para la próxima
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  } else {
    // Cache-first para CSS, JS, imágenes
    event.respondWith(
      caches.match(event.request)
        .then(cached => cached || fetch(event.request))
    );
  }
});