$b = $PSScriptRoot
$root = Join-Path $env:USERPROFILE 'Desktop'
Add-Type -AssemblyName System.Drawing
$utf = New-Object Text.UTF8Encoding $false
$urls = @{ s1 = '16f78d08-d3e3-47c0-b763-5905112431cd'; s2 = '5268ab2f-94ec-40df-b322-ca1269f39008'; s3 = '9aec0316-fab5-4728-b037-4d146e7884d0'; s4 = 'bf7b663f-96e4-4934-ac64-4f780406a3f2' }
foreach ($k in $urls.Keys) { if (-not (Test-Path "$b\$k.png")) { curl.exe -s -f -L -o "$b\$k.png" "https://www.figma.com/api/mcp/asset/$($urls[$k]).png" } }
$faces = [regex]::Match([IO.File]::ReadAllText("$b\cover-ru.html"), '(?m)^@font-face.*$').Value
$cfg = [IO.File]::ReadAllText("$b\pano.json", [Text.Encoding]::UTF8) | ConvertFrom-Json
$tpl = [IO.File]::ReadAllText("$b\pano.html", [Text.Encoding]::UTF8).Replace('/*FACES*/', $faces).Replace('/*IPHONE*/', [IO.File]::ReadAllText("$b\iphone.css"))
$ip = [IO.File]::ReadAllText("$b\iphone.html")
$out = (New-Item -ItemType Directory -Force "$root\Google Play\$($cfg.folder)").FullName
$enc = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$pr = New-Object Drawing.Imaging.EncoderParameters 1
$pr.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality, [long]94)
foreach ($l in 'ru', 'en') {
  $ph = ''
  for ($i = 0; $i -lt 5; $i++) {
    $n = "iphone/$l-$($cfg.names[$i].Substring(2)).png"
    $ph += "<div class='s' style='left:$($i*1080)px'><h1>$($cfg.$l[$i])</h1><div class='hold' style='transform:rotate($($cfg.tilt[$i])deg)'><div class='ip'>$($ip.Replace('{{src}}', $n))</div></div></div>"
  }
  [IO.File]::WriteAllText("$b\pano-$l.html", $tpl.Replace('{{phones}}', $ph), $utf)
  $png = "$b\pano-$l.png"
  if (Test-Path $png) { Remove-Item $png }
  $p = Start-Process 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -ArgumentList '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--no-first-run', "--user-data-dir=$b\edge", '--force-device-scale-factor=1', '--window-size=5400,1920', '--virtual-time-budget=8000', "--screenshot=$png", ([Uri]"$b\pano-$l.html").AbsoluteUri -PassThru -WindowStyle Hidden
  $null = $p.WaitForExit(60000)
  for ($i = 0; $i -lt 30 -and -not (Test-Path $png); $i++) { Start-Sleep -Milliseconds 500 }
  Start-Sleep -Seconds 1
  $img = New-Object Drawing.Bitmap $png
  "$l $($img.Width)x$($img.Height)"
  # strip with gaps, as Google Play shows it
  $pv = New-Object Drawing.Bitmap 1920, 660
  $g = [Drawing.Graphics]::FromImage($pv); $g.InterpolationMode = 'HighQualityBicubic'; $g.Clear([Drawing.Color]::FromArgb(19, 19, 20))
  for ($i = 0; $i -lt 5; $i++) {
    $r = New-Object Drawing.Rectangle ($i * 1080), 0, 1080, 1920
    $c = $img.Clone($r, [Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $c.Save("$out\$l-$($cfg.names[$i]).jpg", $enc, $pr)
    $g.DrawImage($c, (New-Object Drawing.Rectangle (14 + $i * 380), 10, 360, 640))
    $c.Dispose()
  }
  $g.Dispose(); $pv.Save("$b\preview-$l.png"); $pv.Dispose(); $img.Dispose()
}
Get-ChildItem $out | ForEach-Object { "$($_.Name) $($_.Length)" }
