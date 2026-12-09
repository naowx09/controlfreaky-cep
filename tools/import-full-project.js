/* Safely previews, imports, or rolls back a portable full-project bundle. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const FORMAT = 'controlfreaky-full-project';
const FORMAT_VERSION = 1;
const CANONICAL_BASIS = 'git-blob-v1';
const GENERATED = new Set(['js/config.js', 'js/shapes.js', 'js/paint-icons.js', 'jsx/host.jsx']);
const BLOCKED_EXACT = new Set([
  ...GENERATED,
  'ControlFreaky_FULL_PROJECT.txt', 'ControlFreaky_FULL_PROJECT.ps1',
  'ControlFreaky_CEP_WindowsBuilder.txt', 'ControlFreaky_CEP_WindowsBuilder.ps1'
]);
const BLOCKED_PREFIXES = ['.git/', 'node_modules/', 'dist/', 'artifacts/', 'handoff/', 'docs/previews/', 'tools/.cache/', 'ControlFreaky_SIGNING/'];
const BLOCKED_PATH = [
  /(^|\/)\.env(?:\.|$)/i, /\.(p12|pfx|pem|key|cer|crt|zxp|b64)$/i,
  /(^|\/)[^/]*(password|token|secret|credential)[^/]*$/i,
  /(^|\/)cert-password/i, /ControlFreaky_SIGNING/i
];

function die(message) { throw new Error(message); }
function sha(data) { return crypto.createHash('sha256').update(data).digest('hex'); }
function norm(value) { return String(value || '').replace(/\\/g, '/').replace(/^\.\//, ''); }
function git(args, options = {}) {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: options.encoding === undefined ? 'utf8' : options.encoding,
    input: options.input,
    stdio: options.stdio || ['pipe', 'pipe', 'pipe']
  }).trim();
}
function safePath(value) {
  const rel = norm(value);
  if (!rel || path.posix.isAbsolute(rel) || /^[A-Za-z]:/.test(rel) || rel.startsWith('//')) die('Unsafe path: ' + value);
  const parts = rel.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) die('Unsafe path: ' + value);
  const lower = rel.toLowerCase();
  if (BLOCKED_EXACT.has(rel) || BLOCKED_PREFIXES.some((p) => lower === p.slice(0, -1).toLowerCase() || lower.startsWith(p.toLowerCase()))) die('Blocked path: ' + rel);
  if (BLOCKED_PATH.some((rx) => rx.test(rel))) die('Security-blocked path: ' + rel);
  const full = path.resolve(ROOT, ...parts);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) die('Path escapes repository: ' + rel);
  return { rel, full };
}
function attributesFor(paths) {
  if (!paths.length) return new Map();
  const input = Buffer.from(paths.join('\0') + '\0', 'utf8');
  const output = execFileSync('git', ['check-attr', '-z', '--stdin', 'text', 'eol'], { cwd: ROOT, input });
  const parts = output.toString('utf8').split('\0');
  const result = new Map();
  for (let i = 0; i + 2 < parts.length; i += 3) {
    const rel = norm(parts[i]);
    if (!rel) continue;
    const item = result.get(rel) || {};
    item[parts[i + 1]] = parts[i + 2];
    result.set(rel, item);
  }
  return result;
}
function isText(attrs) {
  if (!attrs || attrs.text === 'unset') return false;
  return attrs.eol === 'lf' || attrs.eol === 'crlf' || attrs.text === 'set' || attrs.text === 'auto';
}
function canonicalBytes(data, attrs) {
  if (!isText(attrs)) return data;
  return Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n').replace(/\r/g, '\n'), 'utf8');
}
function worktreeBytes(data, attrs) {
  if (!isText(attrs)) return data;
  const clean = canonicalBytes(data, attrs);
  return attrs.eol === 'crlf' ? Buffer.from(clean.toString('utf8').replace(/\n/g, '\r\n'), 'utf8') : clean;
}
function parseBundle(bundlePath) {
  const bytes = fs.readFileSync(bundlePath);
  const text = bytes.toString('utf8').replace(/^\uFEFF/, '');
  const match = text.match(/\$BundleJson\s*=\s*@'\r?\n([\s\S]*?)\r?\n'@/);
  if (!match) die('Bundle data block not found.');
  let bundle;
  try { bundle = JSON.parse(match[1]); } catch (err) { die('Bundle JSON is invalid: ' + err.message); }
  if (bundle.format !== FORMAT || bundle.formatVersion !== FORMAT_VERSION) die('Unsupported bundle format/version.');
  if (!/^\d+\.\d+\.\d+(?:[-+].*)?$/.test(String(bundle.projectVersion || ''))) die('Invalid project version.');
  if (!/^[0-9a-f]{40}$/i.test(String(bundle.sourceCommit || ''))) die('Invalid source commit.');
  if (bundle.contentBasis && bundle.contentBasis !== CANONICAL_BASIS) die('Unsupported bundle content basis: ' + bundle.contentBasis);
  if (!Array.isArray(bundle.files) || bundle.fileCount !== bundle.files.length) die('Bundle file count mismatch.');
  const seen = new Set();
  const decoded = [];
  for (const item of bundle.files) {
    const target = safePath(item.path);
    const key = target.rel.toLowerCase();
    if (seen.has(key)) die('Duplicate or case-colliding path: ' + target.rel);
    seen.add(key);
    if (!Number.isSafeInteger(item.size) || item.size < 0 || !/^[0-9a-f]{64}$/i.test(String(item.sha256 || '')) || !Array.isArray(item.data)) die('Invalid file metadata: ' + target.rel);
    let data;
    try {
      const joined = item.data.join('');
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(joined) || joined.length % 4 !== 0) die('Invalid Base64: ' + target.rel);
      data = Buffer.from(joined, 'base64');
    } catch (err) { die('Invalid Base64: ' + target.rel); }
    if (data.length !== item.size) die('Size mismatch: ' + target.rel);
    if (sha(data) !== item.sha256.toLowerCase()) die('SHA256 mismatch: ' + target.rel);
    decoded.push({ ...target, data, sha256: item.sha256.toLowerCase() });
  }
  return { bundle, decoded, bundleSha256: sha(bytes), bundlePath: path.resolve(bundlePath), canonical: bundle.contentBasis === CANONICAL_BASIS };
}
function currentState() {
  git(['rev-parse', '--is-inside-work-tree']);
  const head = git(['rev-parse', 'HEAD']);
  return { head, dirty: git(['status', '--porcelain']).length > 0 };
}
function compare(parsed) {
  const attrs = attributesFor(parsed.decoded.map((f) => f.rel));
  const changes = { added: [], modified: [], unchanged: [], attrs };
  for (const file of parsed.decoded) {
    if (!fs.existsSync(file.full)) changes.added.push(file.rel);
    else {
      const local = fs.readFileSync(file.full);
      const comparable = parsed.canonical ? canonicalBytes(local, attrs.get(file.rel)) : local;
      if (sha(comparable) !== file.sha256) changes.modified.push(file.rel);
      else changes.unchanged.push(file.rel);
    }
  }
  changes.added.sort(); changes.modified.sort(); changes.unchanged.sort();
  return changes;
}
function printSummary(parsed, state, changes) {
  console.log('Bundle:', parsed.bundlePath);
  console.log('Version:', parsed.bundle.projectVersion);
  console.log('Baseline:', parsed.bundle.sourceCommit);
  console.log('Local HEAD:', state.head);
  console.log('Bundle SHA256:', parsed.bundleSha256);
  console.log('Content basis:', parsed.bundle.contentBasis || 'legacy-worktree-bytes');
  console.log('Files:', parsed.decoded.length);
  console.log('Added:', changes.added.length);
  console.log('Modified:', changes.modified.length);
  console.log('Unchanged:', changes.unchanged.length);
  changes.added.forEach((p) => console.log('  ADDED    ' + p));
  changes.modified.forEach((p) => console.log('  MODIFIED ' + p));
}
function stamp() {
  const d = new Date(); const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}
function writeAtomic(target, data) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = target + '.cf-import-' + process.pid + '-' + crypto.randomBytes(4).toString('hex');
  fs.writeFileSync(temp, data);
  fs.renameSync(temp, target);
}
function apply(parsed, state, changes) {
  const dir = path.join(ROOT, 'handoff', 'import-backups', stamp());
  fs.mkdirSync(dir, { recursive: true });
  const manifest = { format: 'controlfreaky-import-backup', formatVersion: 1, createdUtc: new Date().toISOString(), bundlePath: parsed.bundlePath, bundleSha256: parsed.bundleSha256, sourceCommit: parsed.bundle.sourceCommit, localHead: state.head, added: changes.added, modified: changes.modified, originals: {} };
  for (const rel of changes.modified) {
    const data = fs.readFileSync(safePath(rel).full);
    manifest.originals[rel] = { size: data.length, sha256: sha(data), data: data.toString('base64') };
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const changed = new Set([...changes.added, ...changes.modified]);
  try {
    for (const file of parsed.decoded) if (changed.has(file.rel)) {
      const written = parsed.canonical ? worktreeBytes(file.data, changes.attrs.get(file.rel)) : file.data;
      writeAtomic(file.full, written);
      const readBack = fs.readFileSync(file.full);
      const verified = parsed.canonical ? canonicalBytes(readBack, changes.attrs.get(file.rel)) : readBack;
      if (sha(verified) !== file.sha256) die('Post-write verification failed: ' + file.rel);
    }
  } catch (err) {
    rollbackDir(dir, false);
    throw new Error(err.message + '\nAutomatic rollback completed.');
  }
  console.log('Import applied.'); console.log('Backup:', dir);
  console.log('\nGit status:'); console.log(git(['status', '--short']) || '(clean)');
  console.log('\nDiff stat:'); console.log(git(['diff', '--stat']) || '(no tracked diff)');
  console.log('\nNext: git diff'); console.log('Then: npm run dev:install'); console.log('Restart After Effects and test Control Freaky Dev before committing.');
}
function rollbackDir(input, report = true) {
  const dir = path.resolve(ROOT, input);
  if (dir !== ROOT && !dir.startsWith(ROOT + path.sep)) die('Rollback path must be inside the repository.');
  const file = path.join(dir, 'manifest.json');
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (m.format !== 'controlfreaky-import-backup' || m.formatVersion !== 1) die('Invalid backup manifest.');
  for (const rel of m.added || []) { const t = safePath(rel).full; if (fs.existsSync(t)) fs.rmSync(t, { force: true }); }
  for (const rel of m.modified || []) {
    const rec = m.originals[rel]; if (!rec) die('Missing backup data: ' + rel);
    const data = Buffer.from(rec.data, 'base64'); if (data.length !== rec.size || sha(data) !== rec.sha256) die('Corrupt backup: ' + rel);
    writeAtomic(safePath(rel).full, data);
  }
  for (const rel of m.modified || []) if (sha(fs.readFileSync(safePath(rel).full)) !== m.originals[rel].sha256) die('Rollback verification failed: ' + rel);
  if (report) { console.log('Rollback complete:', dir); console.log(git(['status', '--short']) || '(clean)'); }
}
function usage() {
  console.log('Preview:  npm run import:full -- "path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt" --preview');
  console.log('Apply:    npm run import:full -- "path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt"');
  console.log('Rollback: npm run import:full -- --rollback "handoff/import-backups/YYYYMMDD-HHMMSS"');
}
function main() {
  const args = process.argv.slice(2); if (!args.length) { usage(); process.exitCode = 2; return; }
  if (args[0] === '--rollback') { if (!args[1]) die('Rollback folder required.'); rollbackDir(args[1]); return; }
  const preview = args.includes('--preview'); const bundlePath = args.find((a) => !a.startsWith('--'));
  if (!bundlePath) die('Bundle path required.');
  const state = currentState(); if (state.dirty) die('Local Git working tree is not clean. Commit, stash, or discard local changes first.');
  const parsed = parseBundle(bundlePath); if (parsed.bundle.sourceCommit.toLowerCase() !== state.head.toLowerCase()) die('Bundle baseline does not equal local HEAD. Synchronise this machine through Git, then export or import again.');
  const changes = compare(parsed); printSummary(parsed, state, changes);
  if (preview) { console.log('\nPreview complete. No files changed and no backup created.'); return; }
  if (!changes.added.length && !changes.modified.length) { console.log('\nNo changes to apply.'); return; }
  apply(parsed, state, changes);
}
try { main(); } catch (err) { console.error('ERROR:', err.message); process.exitCode = 1; }
