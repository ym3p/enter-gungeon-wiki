# Round 2: imageinfo for specific RU files + extra searches + EN Gungeoneers page images.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$enApi = "https://enter-the-gungeon.fandom.com/api.php"
$ruApi = "https://enter-the-gungeon.fandom.com/ru/api.php"

function Info($api, $label, $files) {
  "--- [$label]"
  $ts = ($files | ForEach-Object { $_ }) -join "|"
  $encTi = [uri]::EscapeDataString($ts)
  try {
    $q = Invoke-RestMethod -Uri "$api`?action=query&prop=imageinfo&iiprop=url|size|mime&format=json&titles=$encTi" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
    foreach ($pg in $q.query.pages.PSObject.Properties.Value) {
      if ($pg.imageinfo) {
        $nm = $pg.title -replace '^(File|Image|Файл):',''
        $ii = $pg.imageinfo[0]
        "  {0} | {1}x{2} | {3} | {4}" -f $nm, $ii.width, $ii.height, $ii.size, $ii.url
      } else {
        $nm = $pg.title -replace '^(File|Image|Файл):',''
        "  $nm | MISSING"
      }
    }
  } catch { "  ERR $($_.Exception.Message)" }
}

Info $ruApi "RU files" @(
  "Файл:Серый Маузер.png","Файл:Серый Маузер-0.png","Файл:Фрайл и Серый Маузер.jpg",
  "Файл:Пуля-0.png","Файл:Пуля 2.png","Файл:Пуля-Ветеран.png",
  "Файл:Даг.png","Файл:Комбениса.png",
  "Файл:Парадокс лицо.gif","Файл:Парадокс с хламёнком.png","Файл:Хлам и Парадокс.png","Файл:Парадокс под эффектом ремня мачо.png",
  "Файл:Блокнер-0.png","Файл:Enter the Gungeon- Блокнер","Файл:Блокнер.jpg",
  "Файл:Жижтон.jpg","Файл:Жижтон.png",
  "Файл:5.png","Файл:Братаны.jpg","Файл:Fgfghjghjhj2.png"
)

"--- RU search Курсула (all ns)"
$enc = [uri]::EscapeDataString("Курсула")
try {
  $r = Invoke-RestMethod -Uri "$ruApi`?action=query&list=search&srsearch=$enc&srlimit=10&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  foreach ($h in $r.query.search) { "  " + $h.title }
} catch { "  ERR" }

"--- RU search Близнецы (file ns)"
$enc = [uri]::EscapeDataString("Близнецы")
try {
  $r = Invoke-RestMethod -Uri "$ruApi`?action=query&list=search&srsearch=$enc&srnamespace=6&srlimit=10&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  foreach ($h in $r.query.search) { "  " + $h.title }
} catch { "  ERR" }

"--- RU search Проклятая / Прокляте (file ns)"
$enc = [uri]::EscapeDataString("Проклят")
try {
  $r = Invoke-RestMethod -Uri "$ruApi`?action=query&list=search&srsearch=$enc&srnamespace=6&srlimit=10&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  foreach ($h in $r.query.search) { "  " + $h.title }
} catch { "  ERR" }

"--- EN Gungeoneers page images"
try {
  $p = Invoke-RestMethod -Uri "$enApi`?action=parse&page=Gungeoneers&prop=images&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  if ($p.parse.images) { $p.parse.images | ForEach-Object { "  $_" } } else { "  (none)" }
} catch { "  ERR $($_.Exception.Message)" }

"--- EN search Merchants"
$enc = [uri]::EscapeDataString("Merchants")
try {
  $r = Invoke-RestMethod -Uri "$enApi`?action=query&list=search&srsearch=$enc&srlimit=8&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  foreach ($h in $r.query.search) { "  " + $h.title }
} catch { "  ERR" }