# Builds the Little Tusk Android APK and (optionally) installs it on a USB-connected phone.
#
# Why C:\lt: Windows file-path limits break the native build when it runs from a
# deep folder, so this copies the app to C:\lt and builds there. Requires Windows
# long-path support (LongPathsEnabled=1) and CMake 3.31.6 in the Android SDK.
#
# Usage (from anywhere):  powershell -File mobile\scripts\build-apk.ps1 -Install
#   -Prebuild  regenerate the native project (after changing the app icon, splash or app.json)

param([switch]$Install, [switch]$Prebuild)
$ErrorActionPreference = "Stop"
$src = Split-Path -Parent $PSScriptRoot
$dst = "C:\lt"
$sdk = "$env:LOCALAPPDATA\Android\Sdk"

# Reinstall packages (and regenerate android/) only when the dependencies changed;
# otherwise Gradle reuses the compiled native code and rebuilds take a few minutes.
$lockChanged = -not (Test-Path "$dst\package-lock.json") -or
  ((Get-FileHash "$src\package-lock.json").Hash -ne (Get-FileHash "$dst\package-lock.json").Hash)
$configChanged = -not (Test-Path "$dst\app.json") -or
  ((Get-FileHash "$src\app.json").Hash -ne (Get-FileHash "$dst\app.json").Hash)
robocopy $src $dst /E /XD node_modules android .expo .claude /NFL /NDL /NJH /NJS /NP | Out-Null
Push-Location $dst
try {
  $env:CI = "1"
  if ($lockChanged -or -not (Test-Path node_modules)) { npm ci --no-audit --no-fund }
  if ($Prebuild -or $lockChanged -or $configChanged -or -not (Test-Path android)) { npx expo prebuild --platform android --no-install }
  "sdk.dir=$($sdk -replace '\\','/')`ncmake.dir=$($sdk -replace '\\','/')/cmake/3.31.6" | Set-Content -Encoding ascii android\local.properties
  $env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot"
  $env:ANDROID_HOME = $sdk
  Push-Location android
  .\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
  Pop-Location
  $apk = "$env:USERPROFILE\Desktop\LittleTusk.apk"
  Copy-Item android\app\build\outputs\apk\release\app-release.apk $apk -Force
  Write-Host "APK ready: $apk"
  if ($Install) { adb install -r $apk }
} finally {
  Pop-Location
}
