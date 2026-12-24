# Dumps candidate images from EN wiki + RU redirects for problem entries.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$enApi = "https://enter-the-gungeon.fandom.com/api.php"
$ruApi = "https://enter-the-gungeon.fandom.com/ru/api.php"

function Dump($api, $label, $titles) {
  foreach ($t in $titles) {
    "=== [$label] $t"
    $enc = [uri]::EscapeDataString($t)
    try {
      $p = Invoke-RestMethod -Uri "$api`?action=parse&page=$enc&prop=images&redirects=1&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
    } catch { "  ERR $($_.Exception.Message)"; continue }
    if ($p.parse.title) { "  page: $($p.parse.title)" }
    if (-not $p.parse.images) { "  (no images property)"; continue }
    $imgs = $p.parse.images | Where-Object { $_ -match '\.(png|jpe?g|webp|gif)$' }
    if (-not $imgs) { "  (none)"; continue }
    $ts = ($imgs | ForEach-Object { "File:$_" }) -join "|"
    $encTi = [uri]::EscapeDataString($ts)
    try {
      $q = Invoke-RestMethod -Uri "$api`?action=query&prop=imageinfo&iiprop=url|size|mime&format=json&titles=$encTi" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
      foreach ($pg in $q.query.pages.PSObject.Properties.Value) {
        if ($pg.imageinfo) {
          $nm = $pg.title -replace '^(File|Image|Файл):',''
          $ii = $pg.imageinfo[0]
          "  {0} | {1}x{2} | {3}" -f $nm, $ii.width, $ii.height, $ii.size
        } else {
          $nm = $pg.title -replace '^(File|Image|Файл):',''
          "  $nm | MISSING"
        }
      }
    } catch { "  ERR2 $($_.Exception.Message)" }
    Start-Sleep -Milliseconds 120
  }
}

Dump $enApi "EN" @("The Bullet","Grey Mauser","Cursula","Flint","Doug","Synergrace","Trigger Twins","Blockner","The Paradox","Old King","The Old King")
Dump $ruApi "RU" @("Пуля","Серый Маузер","Проклятелла","Флинт","Даг","Комбениса")