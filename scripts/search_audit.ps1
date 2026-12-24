# Searches EN wiki (page titles) and RU wiki (File namespace) for problem entries.
$ErrorActionPreference = "Stop"
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
$enApi = "https://enter-the-gungeon.fandom.com/api.php"
$ruApi = "https://enter-the-gungeon.fandom.com/ru/api.php"

"########## EN page search"
foreach ($q in @("Bullet character","Mauser","Cursula","Flint merchant","Doug merchant","Synergrace")) {
  "--- $q"
  $enc = [uri]::EscapeDataString($q)
  try {
    $r = Invoke-RestMethod -Uri "$enApi`?action=query&list=search&srsearch=$enc&srlimit=8&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
    foreach ($h in $r.query.search) { "  " + $h.title }
  } catch { "  ERR $($_.Exception.Message)" }
  Start-Sleep -Milliseconds 120
}

"########## RU file search"
foreach ($q in @("Маузер","Пуля","Проклятелла","Флинт","Даг","Комбениса","Близнецы курки","Блокнер","Парадокс","Жижтон")) {
  "--- $q"
  $enc = [uri]::EscapeDataString($q)
  try {
    $r = Invoke-RestMethod -Uri "$ruApi`?action=query&list=search&srsearch=$enc&srnamespace=6&srlimit=12&format=json" -Headers @{"User-Agent"=$ua} -TimeoutSec 25
    foreach ($h in $r.query.search) { "  " + $h.title }
  } catch { "  ERR $($_.Exception.Message)" }
  Start-Sleep -Milliseconds 120
}