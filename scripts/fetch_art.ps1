# Selects a NEW art image (different from the card image) for every portrait entry
# from the RU Enter the Gungeon wiki, downloads it to public/images/<id>_art.<ext>.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$dlHeaders = @{ "User-Agent"=$ua; "Accept"="image/avif,image/webp,image/apng,image/*,*/*;q=0.8"; "Referer"="https://enter-the-gungeon.fandom.com/" }
$root = "F:\project etg\3"
$imgDir = Join-Path $root "public\images"
$api = "https://enter-the-gungeon.fandom.com/ru/api.php"

# id -> RU wiki page title (null = custom SVG art, handled separately)
$map = [ordered]@{
  "bullet-king"      = "Король Патрон"
  "gatling-gull"     = "Чайка Гатлинга"
  "trigger-twins"    = "Курки Близнецы"
  "ammoconda"        = "Патроноконда"
  "beholster"        = "Очевидец"
  "gorgun"           = "Горпушка"
  "treadnaught"      = "Бронедав"
  "cannonbalrog"     = "Артилебалрог"
  "mine-flayer"      = "Проницатель мины"
  "high-priest"      = "Высший Священник"
  "kill-pillars"     = "Столбы Убийцы"
  "wallmonger"       = "Стеновед"
  "high-dragun"      = "Высший Ружезмей"
  "resourceful-rat"  = "Находчивый Крыс"
  "lich"             = "Лич"
  "blobulord"        = "Каплелорд"
  "old-king"         = "Старый король"
  "blockner"         = "Блокнер"
  "dragun"           = "Последний Ружезмей"
  "marine"           = "Десантник"
  "pilot"            = "Пилот"
  "hunter"           = "Охотница"
  "convict"          = "Преступница"
  "bullet"           = "Пуля"
  "robot"            = "Робот"
  "gunslinger"       = "Стрелок"
  "paradox"          = "Парадокс"
  "cultist"          = "Сектант"
  "bello"            = "Белло"
  "synergrace"       = "Комбениса"
  "grey-mauser"      = "Серый Маузер"
  "cursula"          = "Проклятелла"
  "flynt"            = "Флинт"
  "goopton"          = "Профессор Жижтон"
  "doug"             = "Даг"
}

# current card images that must never be reused as art (base names, normalized)
$cardImages = @("Bullet_King","Gatling_Gull","Trigger_Twins","Ammoconda","Beholster","The_Gorgun","Treadnaught","Cannonbalrog","Mine_Flayer","High_Priest","Kill_Pillars","Wallmonger","High_Dragun","Resourceful_Rat","The_Lich","Blobulord","Old_King","Blockner","The_Marine","The_Pilot","The_Hunter","The_Convict","The_Bullet","The_Robot","Gunslinger","Paradox_Gif","Bello","Synergrace","Grey_Mauser","Cursula","Flynt","Goopton","Doug","Assault_Rifleman","Dark_Knight","Dragun","Gate_Keeper","The_Cultist")
$norm = { param($s) ($s -replace '[^a-zA-Zа-яА-Я0-9]','').ToLower() }
$used = New-Object System.Collections.Generic.HashSet[string]
foreach ($c in $cardImages) { [void]$used.Add((&$norm $c)) }

function Norm($s) { (&$norm $s) }

$results = @()
foreach ($id in $map.Keys) {
  $title = $map[$id]
  $encT = [uri]::EscapeDataString($title)
  try {
    $p = Invoke-RestMethod -Uri "$api`?action=parse&page=$encT&prop=images&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
  } catch { $results += "$id|FETCHERR|$title"; continue }
  $imgs = $p.parse.images | Where-Object { $_ -match '\.(png|jpe?g|webp|gif)$' }
  if (-not $imgs) { $results += "$id|NOIMGS|$title"; continue }

  # imageinfo in chunks
  $info = @{}
  $batchSize = 40
  for ($i = 0; $i -lt $imgs.Count; $i += $batchSize) {
    $titles = ($imgs[$i..([Math]::Min($i+$batchSize-1,$imgs.Count-1))] | ForEach-Object { "File:$_" }) -join "|"
    $encTi = [uri]::EscapeDataString($titles)
    try {
      $q = Invoke-RestMethod -Uri "$api`?action=query&prop=imageinfo&iiprop=url|size|mime&format=json&titles=$encTi" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
      foreach ($pg in $q.query.pages.PSObject.Properties.Value) {
        if ($pg.imageinfo) {
          $nm = $pg.title -replace '^(File|Файл):',''
          $info[(Norm ($nm -replace '\.[^.]+$',''))] = @{ name = $nm; ii = $pg.imageinfo[0] }
        }
      }
    } catch { }
  }

  $best = $null; $bestScore = -1; $bestGif = $null; $bestGifScore = -1
  foreach ($nm in $imgs) {
    $rec = $info[(Norm ($nm -replace '\.[^.]+$',''))]
    if (-not $rec) { continue }
    $ii = $rec.ii
    $w = $ii.width; $h = $ii.height; $sz = $ii.size; $mime = $ii.mime
    if ($w -lt 200 -or $h -lt 200 -or $sz -lt 15000) { continue }
    $base = $nm -replace '\.[^.]+$',''
    if ($used.Contains((Norm $base))) { continue }
    if ($nm -match '^(Скриншот|Screenshot|Image\.\d|\d+([-_. ]\d+)*$|Гиф|Giphy|Pasted|Аватар)') { continue }
    $score = 0
    $low = $nm.ToLower()
    if ($low -match 'карточк') { $score += 1000 }
    if ($low -match 'портрет|portrait') { $score += 900 }
    if ($low -match 'эмблем|emblem') { $score += 800 }
    if ($low -match 'фото|побед') { $score += 600 }
    if ($low -match '(^|[_.\- ])арт([_.\- ]|$)|\bart\b') { $score += 500 }
    if ($low -match 'skin') { $score += 300 }
    if ($low -match 'икон|icon|значок|значк|спрайт|sprite|hud|logo|логотип|баннер|banner|карта|map|модель|model|аним|anim|гиф|gif|ui') { $score -= 400 }
    $score += [Math]::Min($w,1400)/1400*200
    $score += [Math]::Min($sz,400000)/400000*100
    if ($mime -eq 'image/gif') {
      if ($score -gt $bestGifScore) { $bestGifScore = $score; $bestGif = $nm }
    } else {
      if ($score -gt $bestScore) { $bestScore = $score; $best = $nm }
    }
  }
  if (-not $best) { $best = $bestGif }
  if (-not $best) { $results += "$id|NOCAND|$title"; continue }

  $ii2 = $info[(Norm ($best -replace '\.[^.]+$',''))].ii
  $ext = switch ($ii2.mime) { "image/webp"{"webp"} "image/jpeg"{"jpg"} "image/png"{"png"} "image/gif"{"gif"} default {"png"} }
  $out = Join-Path $imgDir ("{0}_art.{1}" -f $id, $ext)
  try {
    Invoke-WebRequest -Uri $ii2.url -Headers $dlHeaders -OutFile $out -TimeoutSec 40
    [void]$used.Add((Norm ($best -replace '\.[^.]+$','')))
    $sc = if ($bestGif -and ($best -eq $bestGif)) { $bestGifScore } else { $bestScore }
    $results += "$id|OK|$best|$([Math]::Round($sc,0))|$($ii2.width)x$($ii2.height)|$($ii2.size)"
  } catch { $results += "$id|DLERR|$best|$($_.Exception.Message)" }
  Start-Sleep -Milliseconds 150
}
$results | ForEach-Object { $_ }