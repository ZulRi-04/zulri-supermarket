$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$enc=New-Object System.Text.UTF8Encoding $false
$jp=Join-Path $root 'data\products.json'
if(!(Test-Path $jp)){Write-Host 'NO HAY products.json'; exit}
$json=Get-Content $jp -Raw -Encoding UTF8 | ConvertFrom-Json
$dir=Join-Path $root 'images'
if(!(Test-Path $dir)){New-Item -ItemType Directory -Path $dir -Force | Out-Null}
$n=0
foreach($p in $json.productos){
  if($p.foto -and $p.foto.StartsWith('data:')){
    $b64=$p.foto.Split(',')[1]
    $bytes=[Convert]::FromBase64String($b64)
    $name=($p.id -replace '[^a-zA-Z0-9_-]','')+'.jpg'
    [System.IO.File]::WriteAllBytes((Join-Path $dir $name), $bytes)
    $p.foto='images/'+$name
    $n++
    Write-Host "OK foto -> images/$name"
  }
}
$json | ConvertTo-Json -Depth 10 | Set-Content $jp -Encoding UTF8
Write-Host "Fotos extraidas: $n"
Write-Host "Tamaño JSON nuevo:" (Get-Item $jp).Length "bytes"