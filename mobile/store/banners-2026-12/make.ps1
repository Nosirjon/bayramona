$b = $PSScriptRoot
$root = Join-Path $env:USERPROFILE 'Desktop'
Add-Type -AssemblyName System.Drawing
Copy-Item "$root\bayramona.uz-rabota\new\public\logo.svg" "$b\logo.svg" -Force
$fonts = Get-ChildItem "$root\bayramona.uz-rabota\mobile\node_modules\@fontsource-variable\manrope\files\*wght-normal.woff2"
$faces = ''
foreach ($f in $fonts) {
  Copy-Item $f.FullName $b -Force
  if ($f.Name -match 'cyrillic-wght') { $r = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' }
  elseif ($f.Name -match '-latin-wght') { $r = 'U+0000-00FF,U+2000-206F' } else { continue }
  $faces += "@font-face{font-family:M;src:url($($f.Name)) format('woff2');font-weight:200 800;unicode-range:$r}"
}
$tpl = [IO.File]::ReadAllText("$b\cover.html", [Text.Encoding]::UTF8).Replace('/*FACES*/', $faces)
$texts = ([IO.File]::ReadAllText("$b\texts.json", [Text.Encoding]::UTF8)) | ConvertFrom-Json
$out = (New-Item -ItemType Directory -Force "$root\Google Play\$($texts.folder)").FullName
foreach ($l in 'ru', 'en') {
  $h = $tpl.Replace('{{title}}', $texts.$l.title).Replace('{{sub}}', $texts.$l.sub).Replace('/*IPHONE*/', [IO.File]::ReadAllText("$b\iphone.css")).Replace('{{phone}}', [IO.File]::ReadAllText("$b\iphone.html").Replace('{{src}}', "iphone/$l-calendar.png"))
  [IO.File]::WriteAllText("$b\cover-$l.html", $h, (New-Object Text.UTF8Encoding $false))
  $png = "$b\out-$l.png"
  if (Test-Path $png) { Remove-Item $png }
  $url = ([Uri]"$b\cover-$l.html").AbsoluteUri
  $p = Start-Process 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -ArgumentList '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--no-first-run', "--user-data-dir=$b\edge", '--force-device-scale-factor=1', '--window-size=1024,500', '--virtual-time-budget=4000', "--screenshot=$png", $url -PassThru -WindowStyle Hidden
  $null = $p.WaitForExit(40000)
  for ($i = 0; $i -lt 20 -and -not (Test-Path $png); $i++) { Start-Sleep -Milliseconds 500 }
  Start-Sleep -Milliseconds 500
  $img = [Drawing.Image]::FromFile($png)
  $enc = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $pr = New-Object Drawing.Imaging.EncoderParameters 1
  $pr.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality, [long]95)
  $jpg = "$out\cover-$l-1024x500.jpg"
  $img.Save($jpg, $enc, $pr)
  "$jpg $($img.Width)x$($img.Height) $((Get-Item $jpg).Length)"
  $img.Dispose()
}
