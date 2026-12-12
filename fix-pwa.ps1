$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$u=New-Object System.Text.UTF8Encoding $false
function Wf($rel,$txt){$p=Join-Path $root $rel;$d=Split-Path $p -Parent;if(!(Test-Path $d)){New-Item -ItemType Directory -Path $d -Force|Out-Null};[System.IO.File]::WriteAllText($p,$txt,$u);Write-Host "OK $rel"}

# Manifest con iconos SVG (Chrome los acepta)
$manifest=@'
{
  "name": "ZulRi Supermarket",
  "short_name": "ZulRi",
  "description": "Electrodomésticos en Guanajay, Artemisa. Pide por WhatsApp.",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#05080f",
  "theme_color": "#05080f",
  "orientation": "portrait",
  "lang": "es",
  "scope": "/",
  "icons": [
    {
      "src": "icon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any"
    }
  ]
}
'@
Wf 'manifest.json' $manifest

# Service worker
$sw=@'
const CACHE_NAME = 'zulri-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/css/styles.css?v=10',
  '/js/app.js?v=10',
  '/data/products.json',
  '/manifest.json',
  '/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .catch(err => console.log('Cache error:', err))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );
});
'@
Wf 'sw.js' $sw

# Icono SVG
$icon=@'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="80" fill="#05080f"/>
  <path d="M288 64 L128 288h96l-32 160 160-224h-96z" fill="#f5b83d"/>
</svg>
'@
Wf 'icon.svg' $icon

Write-Host ""
Write-Host "Subiendo cambios..."
git add -A
git commit -m "Fix PWA: manifest con SVG, sw.js, icono"
git push
Write-Host "LISTO. Recarga en incógnito."