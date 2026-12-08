$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$builder = Join-Path $root 'ControlFreaky_CEP_WindowsBuilder.txt'

if (-not (Test-Path -LiteralPath $builder)) {
    throw "Dev builder not found. Run: node tools/build-windows-builder.js"
}

Write-Host 'Installing Control Freaky Dev...' -ForegroundColor Cyan
$script = Get-Content -LiteralPath $builder -Raw
Invoke-Expression $script
Write-Host 'Restart After Effects, then open Window > Extensions > Control Freaky Dev.' -ForegroundColor Yellow
