param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Version
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if ($Version -notmatch '^\d+\.\d+\.\d+$') {
    throw 'Version must look like 1.2.0.'
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw 'git is not installed or not on PATH.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm is not installed or not on PATH.'
}

$branch = git rev-parse --abbrev-ref HEAD
if ($branch -ne 'main') {
    throw "Switch to the main branch first. Current branch: $branch"
}
$existing = git tag --list "v$Version"
if ($existing) {
    throw "Tag v$Version already exists."
}

Write-Host ''
Write-Host 'Current release notes:' -ForegroundColor Cyan
Get-Content -LiteralPath 'RELEASE_NOTES.md' -TotalCount 18 | ForEach-Object { Write-Host $_ }
Write-Host ''
Write-Host 'The release workflow signs Windows and macOS ZXPs and updates GitHub Pages.' -ForegroundColor Yellow
$confirm = Read-Host "Have you updated RELEASE_NOTES.md and want to release v$Version? (y/N)"
if ($confirm -notmatch '^(y|yes)$') {
    Write-Host 'Cancelled.'
    exit
}

npm version $Version --no-git-tag-version
node tools/stamp-version.js
npm run build

git add -A
$status = git status --porcelain
if (-not $status) {
    throw 'Nothing to commit. Check the version and source changes.'
}
git commit -m "Release v$Version"
git tag -a "v$Version" -m "Control Freaky $Version"
git push origin main
git push origin "v$Version"

Write-Host ''
Write-Host "Pushed v$Version." -ForegroundColor Green
Write-Host 'Watch the signed release here:'
Write-Host 'https://github.com/naowx09/controlfreaky-cep/actions'
