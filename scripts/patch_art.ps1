$ErrorActionPreference = "Stop"
$map = @{
"ammoconda"="images/ammoconda_art.webp";
"beholster"="images/beholster_art.webp";
"bello"="images/bello_art.webp";
"bullet-king"="images/bullet-king_art.webp";
"blockner"="images/blockner_art3.webp";
"bullet"="images/bullet_art.webp";
"convict"="images/convict_art.webp";
"cultist"="images/cultist_art.webp";
"doug"="images/doug_art.webp";
"dragun"="images/dragun_art.webp";
"gatling-gull"="images/gatling-gull_art2.webp";
"goopton"="images/goopton_art2.webp";
"grey-mauser"="images/grey-mauser_art.webp";
"gunslinger"="images/gunslinger_art2.webp";
"high-dragun"="images/high-dragun_art.webp";
"high-priest"="images/high-priest_art.webp";
"hunter"="images/hunter_art.webp";
"kill-pillars"="images/kill-pillars_art.webp";
"lich"="images/lich_art.webp";
"marine"="images/marine_art.webp";
"mine-flayer"="images/mine-flayer_art.webp";
"old-king"="images/old-king_art.webp";
"paradox"="images/paradox_art2.webp";
"pilot"="images/pilot_art.webp";
"robot"="images/robot_art.webp";
"synergrace"="images/synergrace_art.webp";
"treadnaught"="images/treadnaught_art.webp";
"trigger-twins"="images/trigger-twins_art2.webp";
"wallmonger"="images/wallmonger_art.webp";
"cannonbalrog"="images/cannonbalrog_art.webp";
"blobulord"="images/blobulord_art.webp";
"cursula"="images/cursula_art.svg";
"flynt"="images/flynt_art.svg";
"assault-rifleman"="images/assault-rifleman_art.svg";
"dark-knight"="images/dark-knight_art.svg";
"gate-keeper"="images/gate-keeper_art.svg";
"resourceful-rat"="images/resourceful-rat_art.svg";
"gorgun"="images/gorgun_art.webp"
}
$gd = "F:\project etg\3\src\data\gameData.js"
$lines = Get-Content -Path $gd -Encoding UTF8
$out = New-Object System.Collections.Generic.List[string]
$patched = @()
$missing = @()
foreach ($line in $lines) {
    $new = $null
    foreach ($id in $map.Keys) {
        if ($line -match ('id:"' + [regex]::Escape($id) + '"')) { $new = $map[$id]; break }
    }
    if ($null -ne $new) {
        $file = "F:\project etg\3\public\" + ($new -replace "/", "\")
        if (-not (Test-Path $file)) { $missing += $new }
        $line = $line -replace 'art:"images/art_[^"]*"', ('art:"' + $new + '"')
        $patched += $id
    }
    $out.Add($line)
}
Set-Content -Path $gd -Value $out -Encoding UTF8
"patched: $($patched.Count)"
"missing files: $($missing.Count) $($missing -join ', ')"
$unpatched = $map.Keys | Where-Object { $patched -notcontains $_ }
"unmatched ids: $($unpatched -join ', ')"