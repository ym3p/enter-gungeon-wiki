# Maps EN entry names -> RU wiki titles via the RU fandom wiki search API.
$ErrorActionPreference = "Stop"
$src = Get-Content "F:\project etg\3\src\data\gameData.js" -Raw -Encoding UTF8

# Extract id + category + en from each entry line
$pattern = 'id:"([^"]+)",\s*category:"([^"]+)"[^\n]*?en:"([^"]+)"'
$matches2 = [regex]::Matches($src, $pattern)

$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GungeonCodexDev/1.0"
$out = @()
foreach ($m in $matches2) {
  $id = $m.Groups[1].Value
  $cat = $m.Groups[2].Value
  $en = $m.Groups[3].Value
  $q = [uri]::EscapeDataString($en)
  try {
    $r = Invoke-RestMethod -Uri "https://enter-the-gungeon.fandom.com/ru/api.php?action=query&list=search&srsearch=$q&srlimit=2&format=json&srwhat=text" -UserAgent $ua -TimeoutSec 25
    $titles = @($r.query.search | ForEach-Object { $_.title }) -join " | "
  } catch {
    $titles = "ERR: $($_.Exception.Message)"
  }
  $out += [pscustomobject]@{ id = $id; cat = $cat; en = $en; ru = $titles }
  Start-Sleep -Milliseconds 250
}
$out | ForEach-Object { "{0,-22} {1,-12} {2,-32} => {3}" -f $_.id, $_.cat, $_.en, $_.ru }