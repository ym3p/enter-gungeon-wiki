# Dumps ALL candidate images (name|w x h|bytes) for given RU wiki titles, no filtering.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$api = "https://enter-the-gungeon.fandom.com/ru/api.php"
$titles = @("Курки Близнецы","Старый король","Блокнер","Парадокс","Профессор Жижтон","Комбениса","Проклятелла","Флинт","Даг","Пуля","Серый Маузер","Бронедав","Стрелок","Проницатель мины","Находчивый Крыс","Чайка Гатлинга","Десантник")
foreach ($t in $titles) {
  "=== $t"
  $enc = [uri]::EscapeDataString($t)
  try {
    $p = Invoke-RestMethod -Uri "$api`?action=parse&page=$enc&prop=images&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  } catch { "  ERR $($_.Exception.Message)"; continue }
  if (-not $p.parse.images) { "  (no images property)"; continue }
  $imgs = $p.parse.images | Where-Object { $_ -match '\.(png|jpe?g|webp|gif|svg)$' }
  if (-not $imgs) { "  (none)"; continue }
  $batchSize = 40
  for ($i = 0; $i -lt $imgs.Count; $i += $batchSize) {
    $ts = ($imgs[$i..([Math]::Min($i+$batchSize-1,$imgs.Count-1))] | ForEach-Object { "File:$_" }) -join "|"
    $encTi = [uri]::EscapeDataString($ts)
    try {
      $q = Invoke-RestMethod -Uri "$api`?action=query&prop=imageinfo&iiprop=url|size|mime&format=json&titles=$encTi" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
      foreach ($pg in $q.query.pages.PSObject.Properties.Value) {
        if ($pg.imageinfo) {
          $nm = $pg.title -replace '^(File|Файл):',''
          $ii = $pg.imageinfo[0]
          "  {0} | {1}x{2} | {3}" -f $nm, $ii.width, $ii.height, $ii.size
        } else {
          $nm = $pg.title -replace '^(File|Файл):',''
          "  $nm | MISSING"
        }
      }
    } catch { "  ERR2 $($_.Exception.Message)" }
  }
  Start-Sleep -Milliseconds 120
}