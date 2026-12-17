param(
 [Parameter(Mandatory=$true)][string]$InputApk,
 [Parameter(Mandatory=$true)][string]$Keystore
)
$ErrorActionPreference = 'Stop'
$apk = (Resolve-Path $InputApk).Path
$sdk = $env:ANDROID_HOME
if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
if (-not $sdk) { $sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$bt = Get-ChildItem (Join-Path $sdk 'build-tools') -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'apksigner.bat') } | Sort-Object Name -Descending | Select-Object -First 1
if (-not $bt) { throw 'Android SDK Build-Tools not found.' }
$signer = Join-Path $bt.FullName 'apksigner.bat'
if (-not (Test-Path $Keystore)) {
 & keytool -genkeypair -storetype PKCS12 -keystore $Keystore -alias release -keyalg RSA -keysize 3072 -validity 12000 -dname 'CN=Vse Zabyl Release'
 if ($LASTEXITCODE -ne 0) { throw 'Could not create the release key.' }
}
$aligned = Join-Path ([System.IO.Path]::GetDirectoryName($apk)) 'release-aligned.tmp.apk'
$signed = Join-Path ([System.IO.Path]::GetDirectoryName($apk)) 'Vse-Zabyl-release-signed.apk'
if (Test-Path $signed) { throw 'Move the previous signed APK before creating another.' }
try {
 & (Join-Path $bt.FullName 'zipalign.exe') -f -P 16 4 $apk $aligned
 if ($LASTEXITCODE -ne 0) { throw 'zipalign failed. Install current Android SDK Build-Tools.' }
 & $signer sign --ks $Keystore --ks-key-alias release --out $signed $aligned
 if ($LASTEXITCODE -ne 0) { throw 'Could not sign the APK.' }
 & $signer verify --verbose --print-certs $signed
 if ($LASTEXITCODE -ne 0) { throw 'Signature verification failed.' }
 Write-Host "Signed APK: $signed"
} finally { Remove-Item $aligned -ErrorAction SilentlyContinue }
