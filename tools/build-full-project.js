/* Builds a portable full-project PowerShell restore bundle. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const FORMAT = 'controlfreaky-full-project';
const FORMAT_VERSION = 1;
const TXT_PATH = path.join(ROOT, 'ControlFreaky_FULL_PROJECT.txt');
const PS1_PATH = path.join(ROOT, 'ControlFreaky_FULL_PROJECT.ps1');
const SELF_PATH = 'tools/build-full-project.js';

const EXCLUDED_EXACT = new Set([
  'js/config.js',
  'js/shapes.js',
  'js/paint-icons.js',
  'jsx/host.jsx',
  'docs/SHA256SUMS.txt',
  'pages/updates.json',
  'ControlFreaky_CEP_WindowsBuilder.txt',
  'ControlFreaky_CEP_WindowsBuilder.ps1',
  'ControlFreaky_FULL_PROJECT.txt',
  'ControlFreaky_FULL_PROJECT.ps1'
]);

const EXCLUDED_PREFIXES = [
  '.git/',
  'node_modules/',
  'dist/',
  'artifacts/',
  'handoff/',
  'docs/previews/',
  'tools/.cache/'
];

const EXCLUDED_EXT = /\.(zxp|log)$/i;

const SECURITY_DENY = [
  /(^|\/)\.env(?:\.|$)/i,
  /\.(p12|pfx|pem|key|cer|crt)$/i,
  /(^|\/)[^/]*(?:password|token|secret)[^/]*$/i,
  /(^|\/)credentials/i,
  /ControlFreaky_SIGNING/i,
  /(^|\/)cert-password/i,
  /(^|\/)ZXPSignCmd(?:\.exe)?$/i,
  /\.b64$/i
];

function normalize(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').trim();
}

function isExcluded(rel) {
  if (EXCLUDED_EXACT.has(rel)) return true;
  if (EXCLUDED_EXT.test(rel)) return true;
  return EXCLUDED_PREFIXES.some(function (prefix) {
    return rel === prefix.slice(0, -1) || rel.indexOf(prefix) === 0;
  });
}

function isSensitive(rel) {
  return SECURITY_DENY.some(function (rx) { return rx.test(rel); });
}

function assertSafeRelative(rel) {
  if (!rel || path.isAbsolute(rel)) {
    throw new Error('Unsafe tracked path: ' + rel);
  }
  if (/^[A-Za-z]:/.test(rel) || rel.startsWith('/') || rel.startsWith('\\')) {
    throw new Error('Unsafe tracked path: ' + rel);
  }
  const parts = rel.split('/');
  if (parts.some(function (part) { return !part || part === '.' || part === '..'; })) {
    throw new Error('Unsafe tracked path: ' + rel);
  }
  if (parts.some(function (part) { return part.indexOf(':') !== -1; })) {
    throw new Error('Unsafe tracked path: ' + rel);
  }
  if (parts.some(function (part) { return part.toLowerCase() === '.git'; })) {
    throw new Error('Refusing to export a .git path: ' + rel);
  }
}

function listTrackedFiles() {
  let output;
  try {
    output = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT });
  } catch (error) {
    throw new Error('This exporter must be run from a Git working tree. ' + error.message);
  }
  return output.toString('utf8').split('\0').filter(Boolean).map(normalize);
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function gitBuffer(args, options) {
  return execFileSync('git', args, Object.assign({ cwd: ROOT }, options || {}));
}

function readGitBlob(rel) {
  try {
    return gitBuffer(['show', 'HEAD:' + rel]);
  } catch (error) {
    throw new Error('Cannot read tracked file from HEAD: ' + rel + '. ' + error.message);
  }
}

function chunk(value, size) {
  if (!value) return [''];
  const out = [];
  for (let i = 0; i < value.length; i += size) {
    out.push(value.slice(i, i + size));
  }
  return out;
}

let sourceCommit;
let status;
try {
  sourceCommit = gitBuffer(['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  status = gitBuffer(['status', '--porcelain'], { encoding: 'utf8' }).trim();
} catch (error) {
  throw new Error('This exporter requires a readable Git repository and HEAD commit. ' + error.message);
}
if (status) {
  throw new Error('Refusing to export a dirty working tree. Commit, stash, or discard local changes first.');
}

const tracked = listTrackedFiles();
const excluded = [];
const included = [];

for (const rel of tracked) {
  assertSafeRelative(rel);
  if (isSensitive(rel)) {
    throw new Error('Refusing to export suspicious tracked path: ' + rel);
  }
  if (isExcluded(rel)) {
    excluded.push(rel);
    continue;
  }
  included.push(rel);
}

included.sort();

const records = [];
for (const rel of included) {
  const full = path.join(ROOT, rel.split('/').join(path.sep));
  const stat = fs.lstatSync(full);
  if (stat.isSymbolicLink()) {
    throw new Error('Refusing to embed a symlink: ' + rel);
  }
  if (!stat.isFile()) {
    throw new Error('Refusing to embed a non-file: ' + rel);
  }
  const buffer = readGitBlob(rel);
  records.push({
    path: rel,
    size: buffer.length,
    sha256: sha256(buffer),
    data: chunk(buffer.toString('base64'), 120)
  });
}

const pkg = JSON.parse(readGitBlob('package.json').toString('utf8'));

const bundle = {
  format: FORMAT,
  formatVersion: FORMAT_VERSION,
  projectVersion: pkg.version,
  createdUtc: new Date().toISOString(),
  sourceCommit: sourceCommit,
  workingTreeDirty: false,
  contentBasis: 'git-blob-v1',
  fileCount: records.length,
  excludedTrackedCount: excluded.length,
  excludedTracked: excluded,
  files: records
};

const json = JSON.stringify(bundle, null, 2);

const script = String.raw`# CONTROL FREAKY - FULL PROJECT RESTORE BUNDLE
# Format: controlfreaky-full-project
# Format version: 1
# Project version: ${bundle.projectVersion}
# Created UTC: ${bundle.createdUtc}
# Source commit: ${bundle.sourceCommit || '(unavailable)'}
# Working tree dirty at export: ${bundle.workingTreeDirty ? 'yes' : 'no'}
# Files: ${bundle.fileCount}
#
# This is NOT a CEP installer.
# It restores the editable project into -Destination and verifies every file.
# It does not run npm, build scripts, CEP installation, registry changes,
# signing, Git commands, commits, pushes, or releases.
#
# Run:
#   .\ControlFreaky_FULL_PROJECT.ps1 -Destination "C:\ControlFreaky_Restored"

#requires -Version 5.1

param(
  [Parameter(Mandatory = $true)]
  [ValidateNotNullOrEmpty()]
  [string]$Destination
)

$ErrorActionPreference = 'Stop'

$BundleJson = @'
${json}
'@

$Bundle = $BundleJson | ConvertFrom-Json

if ($null -eq $Bundle) {
  throw 'Bundle metadata is missing.'
}
if ([string]$Bundle.format -ne 'controlfreaky-full-project') {
  throw 'Unexpected bundle format.'
}
if ([int]$Bundle.formatVersion -ne 1) {
  throw ('Unsupported bundle format version: ' + $Bundle.formatVersion)
}

$Files = @($Bundle.files)
if ($Files.Count -ne [int]$Bundle.fileCount) {
  throw ('Bundle file count mismatch: metadata=' + $Bundle.fileCount + ' records=' + $Files.Count)
}

function Cf-HashBytes([byte[]]$Bytes) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $hash = $sha.ComputeHash($Bytes)
    return (([BitConverter]::ToString($hash)) -replace '-', '').ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

function Cf-HashFile([string]$Path) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $stream = [IO.File]::OpenRead($Path)
  try {
    $hash = $sha.ComputeHash($stream)
    return (([BitConverter]::ToString($hash)) -replace '-', '').ToLowerInvariant()
  } finally {
    $stream.Dispose()
    $sha.Dispose()
  }
}

function Cf-ValidateRelativePath([string]$RelativePath) {
  if ([string]::IsNullOrWhiteSpace($RelativePath)) {
    throw 'Embedded file path is empty.'
  }
  if ($RelativePath.IndexOf([char]0) -ge 0) {
    throw 'Embedded file path contains a NUL character.'
  }
  if ([IO.Path]::IsPathRooted($RelativePath)) {
    throw ('Absolute embedded path rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '^[A-Za-z]:') {
    throw ('Drive-qualified embedded path rejected: ' + $RelativePath)
  }
  if ($RelativePath.StartsWith('\') -or $RelativePath.StartsWith('/')) {
    throw ('Rooted embedded path rejected: ' + $RelativePath)
  }

  $parts = $RelativePath -split '[\\/]'
  foreach ($part in $parts) {
    if ($part -eq '' -or $part -eq '.' -or $part -eq '..') {
      throw ('Unsafe embedded path rejected: ' + $RelativePath)
    }
    if ($part.IndexOf(':') -ge 0) {
      throw ('Unsafe embedded path rejected: ' + $RelativePath)
    }
    if ($part -ieq '.git') {
      throw ('Embedded .git path rejected: ' + $RelativePath)
    }
  }

  if ($RelativePath -match '(?i)(^|[\\/])(node_modules|dist|handoff)([\\/]|$)') {
    throw ('Generated/local embedded path rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)(^|[\\/])tools[\\/]\.cache([\\/]|$)') {
    throw ('Generated/local embedded path rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)(^|[\\/])docs[\\/]previews([\\/]|$)') {
    throw ('Generated/local embedded path rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)ControlFreaky_SIGNING') {
    throw ('Signing path rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)(^|[\\/])\.env(?:\.[^\\/]*)?([\\/]|$)') {
    throw ('Environment file rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)\.(p12|pfx|pem|key|cer|crt|zxp)$') {
    throw ('Sensitive file rejected: ' + $RelativePath)
  }
  if ($RelativePath -match '(?i)(password|token|secret|credentials|cert-password|ZXPSignCmd)') {
    throw ('Sensitive path rejected: ' + $RelativePath)
  }
}

$Destination = [IO.Path]::GetFullPath($Destination)
$DestinationRoot = [IO.Path]::GetPathRoot($Destination)
if ([string]::IsNullOrWhiteSpace($DestinationRoot)) {
  throw 'Destination must be an absolute filesystem path.'
}

$DestinationTrim = $Destination.TrimEnd([char[]]@('\', '/'))
$RootTrim = $DestinationRoot.TrimEnd([char[]]@('\', '/'))
if ($DestinationTrim -eq $RootTrim) {
  throw 'Destination cannot be a drive or share root.'
}
$Destination = $DestinationTrim
$DestinationWithSeparator = $Destination + [IO.Path]::DirectorySeparatorChar

$DestinationExisted = Test-Path -LiteralPath $Destination
if ($DestinationExisted) {
  if (-not (Test-Path -LiteralPath $Destination -PathType Container)) {
    throw 'Destination exists and is not a directory.'
  }
  $Existing = @(Get-ChildItem -LiteralPath $Destination -Force -ErrorAction Stop)
  if ($Existing.Count -gt 0) {
    throw 'Destination must be new or empty. Existing files were not changed.'
  }
} else {
  New-Item -ItemType Directory -Force -Path $Destination | Out-Null
}

$Restored = 0
try {
  foreach ($File in $Files) {
    $RelativePath = [string]$File.path
    Cf-ValidateRelativePath $RelativePath

    $Target = [IO.Path]::GetFullPath((Join-Path $Destination $RelativePath))
    if (-not $Target.StartsWith($DestinationWithSeparator, [StringComparison]::OrdinalIgnoreCase)) {
      throw ('Embedded path escapes destination: ' + $RelativePath)
    }
    if (Test-Path -LiteralPath $Target) {
      throw ('Refusing to overwrite existing file: ' + $RelativePath)
    }

    $Parent = Split-Path -Parent $Target
    if (-not (Test-Path -LiteralPath $Parent -PathType Container)) {
      New-Item -ItemType Directory -Force -Path $Parent | Out-Null
    }

    $Base64 = ([string]($File.data -join '') -replace '\s', '')
    $Bytes = [Convert]::FromBase64String($Base64)
    if ($Bytes.Length -ne [int]$File.size) {
      throw ('Size mismatch for ' + $RelativePath + ': expected ' + $File.size + ', got ' + $Bytes.Length)
    }
    $ExpectedHash = ([string]$File.sha256).ToLowerInvariant()
    $ActualHash = Cf-HashBytes $Bytes
    if ($ActualHash -ne $ExpectedHash) {
      throw ('SHA256 mismatch for ' + $RelativePath)
    }

    [IO.File]::WriteAllBytes($Target, $Bytes)
    $Restored++
  }

  foreach ($File in $Files) {
    $RelativePath = [string]$File.path
    $Target = [IO.Path]::GetFullPath((Join-Path $Destination $RelativePath))
    if (-not (Test-Path -LiteralPath $Target -PathType Leaf)) {
      throw ('Restored file missing: ' + $RelativePath)
    }
    $ActualSize = (Get-Item -LiteralPath $Target -ErrorAction Stop).Length
    if ($ActualSize -ne [int]$File.size) {
      throw ('Restored size mismatch for ' + $RelativePath)
    }
    $ActualHash = Cf-HashFile $Target
    $ExpectedHash = ([string]$File.sha256).ToLowerInvariant()
    if ($ActualHash -ne $ExpectedHash) {
      throw ('Restored SHA256 mismatch for ' + $RelativePath)
    }
  }

  if ($Restored -ne [int]$Bundle.fileCount) {
    throw ('Restored file count mismatch: expected ' + $Bundle.fileCount + ', got ' + $Restored)
  }

  Write-Host ''
  Write-Host 'Control Freaky project restored successfully.' -ForegroundColor Green
  Write-Host 'Integrity verification: PASS' -ForegroundColor Green
  Write-Host ('Files restored: ' + $Restored)
  Write-Host ('Destination: ' + $Destination)
  Write-Host ''
  Write-Host 'Next step:' -ForegroundColor Yellow
  Write-Host 'npm run dev:install'
  Write-Host 'That command was not run automatically.'
} catch {
  if ($DestinationExisted) {
    Get-ChildItem -LiteralPath $Destination -Force -ErrorAction SilentlyContinue |
      Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  } else {
    Remove-Item -LiteralPath $Destination -Recurse -Force -ErrorAction SilentlyContinue
  }
  throw
}
`;

const output = ('\ufeff' + script.replace(/\r?\n/g, '\r\n'));
fs.writeFileSync(TXT_PATH, output, 'utf8');
fs.writeFileSync(PS1_PATH, output, 'utf8');

console.log('Tracked files:', tracked.length);
console.log('Excluded tracked files:', excluded.length);
console.log('Embedded files:', records.length);
console.log('Project version:', bundle.projectVersion);
console.log('Source commit:', sourceCommit || '(unavailable)');
console.log('Working tree dirty:', 'no');
console.log('Content basis:', bundle.contentBasis);
console.log('Bundle size:', fs.statSync(TXT_PATH).size, 'bytes');
console.log('TXT SHA256:', sha256(fs.readFileSync(TXT_PATH)));
console.log('PS1 SHA256:', sha256(fs.readFileSync(PS1_PATH)));
console.log('Wrote', TXT_PATH);
console.log('Wrote', PS1_PATH);
