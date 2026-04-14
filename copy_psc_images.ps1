param(
  [string]$src = 'C:\Users\HwangDanR\.cursor\projects\e-bishe\assets',
  [string]$dest = 'E:\bishe\frontend\public\menu-images'
)

New-Item -ItemType Directory -Force -Path $dest | Out-Null

$files = Get-ChildItem -Path $src -Filter '*images_PSC*.png' | Sort-Object Name
if (-not $files -or $files.Count -eq 0) {
  throw "No images found in $src"
}

$copied = New-Object System.Collections.Generic.List[string]

foreach ($f in $files) {
  $name = $f.Name
  $num = 31
  # 常见格式：...images_PSC_______________10_-xxx.png => 提取 10
  if ($name -match 'PSC_+([0-9]+)_') {
    $num = [int]$matches[1]
  }

  $outName = ('img{0:D2}.png' -f $num)
  $outPath = Join-Path $dest $outName
  Copy-Item -Force -Path $f.FullName -Destination $outPath
  $copied.Add($outName) | Out-Null
}

$count = (Get-ChildItem -Path $dest -Filter 'img*.png').Count
Write-Host "Done. SourceCount=$($files.Count) DestImgCount=$count Dest=$dest"

