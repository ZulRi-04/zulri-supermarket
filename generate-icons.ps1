$ErrorActionPreference='Stop'
$root=(Get-Location).Path

# Función para crear icono PNG
function Create-Icon($size, $outputPath) {
    Add-Type -AssemblyName System.Drawing
    
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    
    # Fondo negro
    $g.Clear([System.Drawing.Color]::FromArgb(5, 8, 15))
    
    # Rayo dorado (simplificado)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 184, 61))
    $points = @(
        (New-Object System.Drawing.PointF($size*0.56, $size*0.125)),
        (New-Object System.Drawing.PointF($size*0.25, $size*0.5625)),
        (New-Object System.Drawing.PointF($size*0.44, $size*0.5625)),
        (New-Object System.Drawing.PointF($size*0.38, $size*0.875)),
        (New-Object System.Drawing.PointF($size*0.69, $size*0.4375)),
        (New-Object System.Drawing.PointF($size*0.50, $size*0.4375))
    )
    $g.FillPolygon($brush, $points)
    
    $bmp.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    $g.Dispose()
    Write-Host "OK $outputPath ($size x $size)"
}

# Crear iconos
Create-Icon 192 (Join-Path $root 'icon-192.png')
Create-Icon 512 (Join-Path $root 'icon-512.png')

# Actualizar manifest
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
      "src": "icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    }
  ]
}
'@
[System.IO.File]::WriteAllText((Join-Path $root 'manifest.json'), $manifest, (New-Object System.Text.UTF8Encoding $false))
Write-Host "OK manifest.json"

# Actualizar service worker
$sw=@'
const CACHE_NAME = 'zulri-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/css/styles.css?v=10',
  '/js/app.js?v=10',
  '/data/products.json',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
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
[System.IO.File]::WriteAllText((Join-Path $root 'sw.js'), $sw, (New-Object System.Text.UTF8Encoding $false))
Write-Host "OK sw.js"

Write-Host ""
Write-Host "Subiendo cambios..."
git add -A
git commit -m "PWA: iconos PNG reales 192x192 y 512x512"
git push
Write-Host "LISTO. Recarga en incógnito."