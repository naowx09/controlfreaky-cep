param(
    [ValidateSet('windows', 'macos')]
    [string]$Platform = 'windows',
    [string]$InputFolder = '',
    [string]$Output = '',
    [string]$CertPath = '',
    [string]$CertPassword = '',
    [string]$Tsa = 'http://timestamp.digicert.com'
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

if (-not $InputFolder) { $InputFolder = Join-Path $Root 'dist\ControlFreaky_CEP' }
if (-not $Output) {
    $name = if ($Platform -eq 'macos') { 'ControlFreaky_CEP-macOS.zxp' } else { 'ControlFreaky_CEP-Windows.zxp' }
    $Output = Join-Path $Root ('dist\' + $name)
}
if (-not $CertPath) { $CertPath = $env:ZXP_CERT_PATH }
if (-not $CertPassword) { $CertPassword = $env:ZXP_CERT_PASSWORD }
if (-not $CertPath) { $CertPath = Join-Path $Root 'cert.p12' }

if (-not (Test-Path -LiteralPath $InputFolder)) { throw "Input folder not found: $InputFolder" }
if (-not (Test-Path -LiteralPath $CertPath)) { throw "Certificate not found: $CertPath" }
if (-not $CertPassword) { throw 'Certificate password is empty. Set ZXP_CERT_PASSWORD.' }

$cache = Join-Path $PSScriptRoot '.cache'
$signer = Join-Path $cache 'ZXPSignCmd.exe'
if (-not (Test-Path -LiteralPath $signer)) {
    New-Item -ItemType Directory -Force -Path $cache | Out-Null
    $url = 'https://github.com/Adobe-CEP/CEP-Resources/raw/master/ZXPSignCMD/4.1.3/x64/ZXPSignCmd.exe'
    Write-Host "Downloading ZXPSignCmd..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $url -OutFile $signer -UseBasicParsing -TimeoutSec 120
}

$outDir = Split-Path -Parent $Output
if ($outDir -and -not (Test-Path -LiteralPath $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }

Write-Host "Signing $InputFolder"
& $signer -sign $InputFolder $Output $CertPath $CertPassword -tsa $Tsa
if ($LASTEXITCODE -ne 0) {
    Write-Warning 'Timestamped signing failed; retrying without a timestamp.'
    & $signer -sign $InputFolder $Output $CertPath $CertPassword
}
if ($LASTEXITCODE -ne 0) { throw 'ZXPSignCmd signing failed.' }

Write-Host 'Verifying signature...'
& $signer -verify $Output
if ($LASTEXITCODE -ne 0) { throw 'ZXPSignCmd verification failed.' }

$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $Output).Hash.ToLower()
$hashFile = $Output + '.sha256'
Set-Content -LiteralPath $hashFile -Value ($hash + '  ' + (Split-Path -Leaf $Output)) -Encoding ASCII
Write-Host ('Signed: ' + $Output) -ForegroundColor Green
Write-Host ('SHA256: ' + $hash)
Write-Host ('Hash file: ' + $hashFile)
