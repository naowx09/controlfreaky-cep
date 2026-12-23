const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const BUILD_NAME = 'ControlFreaky_CEP_DEV';
const BUILD_VERSION = '1.4.0';

const FIXED = [
  'CSXS/manifest.xml',
  'index.html',
  'css/styles.css',
  'js/CSInterface.js',
  'js/update-bridge.js',
  'js/config.js',
  'js/rig-icons.js',
  'js/main.js','js/suite.js','js/springy.js','js/shape-tools.js',
  'js/shapes.js',
  'js/paint-icons.js',
  'jsx/host.jsx',
  'docs/BUILD_NOTES.txt',
  'docs/HANDOVER.md',
  'docs/TEST_MATRIX.md'
];

function devManifest() {
  return fs.readFileSync(path.join(ROOT, 'CSXS', 'manifest.xml'), 'utf8')
    .replace(/ExtensionBundleId="com\.controlfreaky\.cep"/g, 'ExtensionBundleId="com.controlfreaky.cep.dev"')
    .replace(/com\.controlfreaky\.cep\.panel/g, 'com.controlfreaky.cep.dev.panel')
    .replace(/ExtensionBundleName="Control Freaky"/g, 'ExtensionBundleName="Control Freaky Dev"')
    .replace(/<Menu>Control Freaky<\/Menu>/g, '<Menu>Control Freaky Dev</Menu>');
}

function walk(rel) {
  const full = path.join(ROOT, rel);
  return fs.readdirSync(full).filter(function (name) {
    return fs.statSync(path.join(full, name)).isFile();
  }).map(function (name) {
    return rel.replace(/\\/g, '/') + '/' + name;
  });
}

const files = FIXED.slice(0);
const fonts = walk('fonts').sort();
fonts.forEach(function (file) { files.push(file); });
const icons = walk('icons').sort();
icons.forEach(function (file) { files.push(file); });
const presets = walk('pseudo-effects').sort();
presets.forEach(function (file) { files.push(file); });

const contents = {};
files.forEach(function (rel) {
  contents[rel] = fs.readFileSync(path.join(ROOT, rel));
});
contents['CSXS/manifest.xml'] = Buffer.from(devManifest(), 'utf8');
if (contents['js/config.js']) {
  var devConfig = contents['js/config.js'].toString('utf8').replace(/"dev"\s*:\s*false/, '"dev": true');
  contents['js/config.js'] = Buffer.from(devConfig, 'utf8');
}

const inventory = files.map(function (rel) {
  return crypto.createHash('sha256').update(contents[rel]).digest('hex') + '  ' + rel;
}).join('\n') + '\n';

files.push('docs/SHA256SUMS.txt');
contents['docs/SHA256SUMS.txt'] = Buffer.from(inventory, 'utf8');

function psQuote(value) {
  return String(value).replace(/'/g, "''");
}

const entries = files.map(function (rel, index) {
  const base64 = contents[rel].toString('base64');
  const pathValue = rel.replace(/\//g, '\\');
  const comma = index === files.length - 1 ? '' : ',';
  return "  @{ Path = '" + psQuote(pathValue) + "'; Data = '" + base64 + "' }" + comma;
}).join('\n');

const header = [
  '# CONTROL FREAKY - CEP WINDOWS BUILDER',
  '# Build: ' + BUILD_NAME,
  '# Version: ' + BUILD_VERSION,
  '# Original baseline: B258_ReleaseHardening',
  '#',
  '# Run with Windows PowerShell 5.1 or PowerShell 7.',
  '# The builder installs to %APPDATA%\\Adobe\\CEP\\extensions\\' + BUILD_NAME + '.',
  '# It enables PlayerDebugMode for CSXS 9-12 and verifies every file',
  '# against docs\\SHA256SUMS.txt before reporting success.',
  '',
  "$ErrorActionPreference = 'Stop'",
  "$BuildName = '" + BUILD_NAME + "'",
  "$BuildVersion = '" + BUILD_VERSION + "'",
  "$CepDir = Join-Path $env:APPDATA 'Adobe\\CEP\\extensions'",
  '$Dest = Join-Path $CepDir $BuildName',
  'New-Item -ItemType Directory -Force -Path $CepDir | Out-Null',
  "$OldVersioned = Get-ChildItem -LiteralPath $CepDir -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -like 'ControlFreaky_CEP_v*' }",
  'foreach ($Old in $OldVersioned) { Remove-Item -LiteralPath $Old.FullName -Recurse -Force }',
  'if (Test-Path -LiteralPath $Dest) { Remove-Item -LiteralPath $Dest -Recurse -Force }',
  'New-Item -ItemType Directory -Force -Path $Dest | Out-Null',
  '$Files = @('
].join('\n');

const footer = [
  ')',
  'function CfHash([string]$Path) {',
  '  $sha = [System.Security.Cryptography.SHA256]::Create()',
  '  $stream = [IO.File]::OpenRead($Path)',
  '  try {',
  '    $bytes = $sha.ComputeHash($stream)',
  '    return (([BitConverter]::ToString($bytes)) -replace "-", "").ToLower()',
  '  } finally { $stream.Dispose(); $sha.Dispose() }',
  '}',
  'try {',
  '  foreach ($File in $Files) {',
  '    $Target = Join-Path $Dest $File.Path',
  '    $Parent = Split-Path -Parent $Target',
  '    if (-not (Test-Path -LiteralPath $Parent)) { New-Item -ItemType Directory -Force -Path $Parent | Out-Null }',
  '    [IO.File]::WriteAllBytes($Target, [Convert]::FromBase64String($File.Data))',
  '  }',
  "  [xml](Get-Content -LiteralPath (Join-Path $Dest 'CSXS\\manifest.xml') -Raw) | Out-Null",
  "  $Inventory = Get-Content -LiteralPath (Join-Path $Dest 'docs\\SHA256SUMS.txt')",
  '  foreach ($Line in $Inventory) {',
  "    if ($Line -match '^([0-9a-f]{64})  (.+)$') {",
  '      $Expected = $Matches[1]',
  "      $Relative = $Matches[2].Replace('/', '\\')",
  '      $Actual = CfHash (Join-Path $Dest $Relative)',
  "      if ($Actual -ne $Expected) { throw ('Integrity failure: ' + $Relative) }",
  '    }',
  '  }',
  "  $AdobeKey = 'HKCU:\\Software\\Adobe'",
  '  if (-not (Test-Path $AdobeKey)) { New-Item -Path $AdobeKey -Force | Out-Null }',
  '  foreach ($CsxsVersion in 9..12) {',
  "    $Key = 'HKCU:\\Software\\Adobe\\CSXS.' + $CsxsVersion",
  '    if (-not (Test-Path $Key)) { New-Item -Path $Key -Force | Out-Null }',
  "    New-ItemProperty -Path $Key -Name 'PlayerDebugMode' -Value '1' -PropertyType String -Force | Out-Null",
  '  }',
  "  Write-Host ''",
  "  Write-Host ('Installed ' + $BuildName + ' (' + $BuildVersion + ')') -ForegroundColor Green",
  "  Write-Host ('Location: ' + $Dest)",
  "  Write-Host 'Integrity verification: PASS' -ForegroundColor Green",
  "  Write-Host 'Restart After Effects before opening Control Freaky.' -ForegroundColor Yellow",
  '} catch {',
  '  if (Test-Path -LiteralPath $Dest) { Remove-Item -LiteralPath $Dest -Recurse -Force -ErrorAction SilentlyContinue }',
  '  throw',
  '}',
  ''
].join('\n');

const script = header + '\n' + entries + '\n' + footer;

const txt = path.join(ROOT, 'ControlFreaky_CEP_WindowsBuilder.txt');
const ps1 = path.join(ROOT, 'ControlFreaky_CEP_WindowsBuilder.ps1');
fs.writeFileSync(txt, '\ufeff' + script, 'utf8');
fs.writeFileSync(ps1, '\ufeff' + script, 'utf8');

console.log('Embedded files:', files.length);
console.log('Fonts:', fonts.length);
console.log('Icons:', icons.length);
console.log('Springy presets:', presets.length);
console.log('Builder size:', fs.statSync(txt).size, 'bytes');
console.log('Wrote', txt);
console.log('Wrote', ps1);
