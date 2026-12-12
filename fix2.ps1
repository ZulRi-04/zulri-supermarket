$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$u=New-Object System.Text.UTF8Encoding $false
function Wf($rel,$txt){$p=Join-Path $root $rel;$d=Split-Path $p -Parent;if(!(Test-Path $d)){New-Item -ItemType Directory -Path $d -Force|Out-Null};[System.IO.File]::WriteAllText($p,$txt,$u);Write-Host "OK $rel"}

$manifest=@'
{
  "name": "ZulRi Supermarket",
  "short_name": "ZulRi",
  "description": "Electrodomesticos en Guanajay, Artemisa. Pide por WhatsApp.",
  "start_url": "./",
  "display": "standalone",
  "background_color": "#05080f",
  "theme_color": "#05080f",
  "orientation": "portrait",
  "lang": "es",
  "scope": "./",
  "icons": [
    { "src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" }
  ]
}
'@
Wf 'manifest.json' $manifest

$sw=@'
const CACHE_NAME = 'zulri-v3';
const urlsToCache = [
  './',
  './index.html',
  './css/styles.css?v=10',
  './js/app.js?v=10',
  './data/products.json',
  './manifest.json',
  './icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache)).catch(err => console.log('Cache error:', err)));
});
self.addEventListener('fetch', event => {
  event.respondWith(caches.match(event.request).then(response => response || fetch(event.request)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))));
});
'@
Wf 'sw.js' $sw

$t=Get-Content (Join-Path $root 'index.html') -Raw -Encoding UTF8
$t=$t.Replace("'/sw.js'","'sw.js'")
$t=$t.Replace('"/manifest.json"','"manifest.json"')
$t=$t.Replace('href="manifest.json"','href="manifest.json"')
[System.IO.File]::WriteAllText((Join-Path $root 'index.html'),$t,$u)
Write-Host "OK index.html (ruta sw.js relativa)"

Write-Host ""
git add -A
git commit -m "Fix PWA: rutas relativas para subdirectorio de GitHub Pages"
git push
Write-Host "LISTO."