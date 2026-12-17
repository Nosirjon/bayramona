# Build environment for the app. Java and the Android tools fail on the Cyrillic user folder,
# so everything runs through drive B:, which stands for the Desktop.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
if (-not (Test-Path 'B:\bayramona.uz-instrumenty')) { subst.exe B: "$env:USERPROFILE\Desktop" }
$tools = 'B:\bayramona.uz-instrumenty'
$mobile = 'B:\bayramona.uz-rabota\mobile'
New-Item -ItemType Directory -Force "$tools\tmp", "$tools\android-home", "$tools\gradle-home" | Out-Null
$env:JAVA_HOME = "$tools\jdk"
$env:ANDROID_HOME = "$tools\android-sdk"
$env:ANDROID_USER_HOME = "$tools\android-home"
$env:GRADLE_USER_HOME = "$tools\gradle-home"
$env:TEMP = "$tools\tmp"
$env:TMP = "$tools\tmp"
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$tools\tmp -Djava.io.tmpdir=$tools\tmp"
$env:Path = "$tools\node;$tools\jdk\bin;$tools\android-sdk\platform-tools;$env:Path"
