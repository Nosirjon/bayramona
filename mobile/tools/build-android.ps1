# Builds BayramonaCRM for Android: the APK for a phone and, with -Store, the AAB for Google Play.
param([switch]$Store)
. "$PSScriptRoot\env.ps1"
$ErrorActionPreference = 'Stop'
$keys = 'B:\bayramona.uz-instrumenty\podpis-android'
$env:BAYRAMONA_SIGNING = "$keys\podpis.properties"
if (-not (Test-Path $env:BAYRAMONA_SIGNING)) {
  # One key for the life of the app: losing it means updates cannot be installed over the old version.
  New-Item -ItemType Directory -Force $keys | Out-Null
  $bytes = New-Object byte[] 24
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = -join ($bytes | ForEach-Object { $_.ToString('x2') })
  $ErrorActionPreference = 'Continue'
  & keytool.exe -genkeypair -keystore "$keys\bayramona-crm.jks" -storetype PKCS12 -alias bayramona-crm -keyalg RSA -keysize 3072 -validity 12000 -dname 'CN=BayramonaCRM, O=Bayramona, C=UZ' -storepass $secret -keypass $secret
  if ($LASTEXITCODE) { throw 'keytool' }
  Set-Content $env:BAYRAMONA_SIGNING -Encoding ascii -Value "storeFile=bayramona-crm.jks", "keyAlias=bayramona-crm", "storePassword=$secret"
}
$ErrorActionPreference = 'Continue'
Set-Location $mobile
Remove-Item Env:\BAYRAMONA_API -ErrorAction SilentlyContinue
& node node_modules\typescript\bin\tsc --noEmit; if ($LASTEXITCODE) { throw 'tsc' }
& node node_modules\vite\bin\vite.js build | Select-Object -Last 1; if ($LASTEXITCODE) { throw 'vite' }
& node tools\icons.mjs; if ($LASTEXITCODE) { throw 'icons' }
& node node_modules\@capacitor\cli\bin\capacitor sync | Select-String 'success|error|Sync'
Set-Location "$mobile\android"
$tasks = @('assembleRelease'); if ($Store) { $tasks += 'bundleRelease' }
& .\gradlew.bat --no-daemon --console=plain @tasks | Select-Object -Last 40
if ($LASTEXITCODE) { throw 'gradle' }
$out = 'B:\bayramona.uz-rabota\mobile\gotovo'
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item app\build\outputs\apk\release\app-release.apk "$out\BayramonaCRM.apk" -Force
if ($Store) { Copy-Item app\build\outputs\bundle\release\app-release.aab "$out\BayramonaCRM-GooglePlay.aab" -Force }
Get-ChildItem $out | ForEach-Object { "$($_.Name) $([math]::Round($_.Length / 1MB, 1)) MB" }
