# Downloads chosen replacement art files into public/images.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$ruApi = "https://enter-the-gungeon.fandom.com/ru/api.php"
$outDir = "F:\project etg\3\public\images"
$dlHeaders = @{
  "User-Agent" = $ua
  "Accept" = "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
  "Referer" = "https://enter-the-gungeon.fandom.com/"
}

$pairs = @(
  @("bullet","Файл:Пуля-Ветеран.png","bullet_art.png"),
  @("synergrace","Файл:Screenshot 1632.png","synergrace_art.png"),
  @("old-king","Файл:Старый король 2.jpg","old-king_art.jpg"),
  @("trigger-twins","Файл:Fgfghjghjhj2.png","trigger-twins_art2.png"),
  @("blockner","Файл:Enter the Gungeon- Блокнер","blockner_art2.jpg"),
  @("blockner","Файл:Призрак Блокнера.png","blockner_art3.png"),
  @("paradox","Файл:Парадокс под эффектом ремня мачо.png","paradox_art2.png"),
  @("goopton","Файл:Жижтон.jpg","goopton_art2.jpg"),
  @("gatling-gull","Файл:Чайка Гатлинга с перьями.jpg","gatling-gull_art2.jpg"),
  @("gunslinger","Файл:Стрелок на постере обновы.png","gunslinger_art2.png"),
  @("treadnaught","Файл:Чуть обрезанный ну и ладно. Зато с патроном).png","treadnaught_art2.png"),
  @("doug","Файл:Даг ExtG.png","doug_art.png"),
  @("grey-mauser","Файл:Фрайл и Серый Маузер.jpg","grey-mauser_art.jpg")
)

foreach ($p in $pairs) {
  $id = $p[0]; $title = $p[1]; $out = $p[2]
  $enc = [uri]::EscapeDataString($title)
  try {
    $q = Invoke-RestMethod -Uri "$ruApi`?action=query&prop=imageinfo&iiprop=url|size|mime&format=json&titles=$enc" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
    $pg = $q.query.pages.PSObject.Properties.Value | Select-Object -First 1
    if (-not $pg.imageinfo) { "MISS  $id <- $title"; continue }
    $url = $pg.imageinfo[0].url
    $w = $pg.imageinfo[0].width; $h = $pg.imageinfo[0].height; $sz = $pg.imageinfo[0].size
    Invoke-WebRequest -Uri $url -Headers $dlHeaders -OutFile (Join-Path $outDir $out) -TimeoutSec 40
    "OK    $id <- $title ($w x $h, $sz) -> $out"
  } catch {
    "FAIL  $id <- $title : $($_.Exception.Message)"
  }
  Start-Sleep -Milliseconds 150
}