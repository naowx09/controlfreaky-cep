/* Applies a Copilot handoff bundle to the source tree. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const input = process.argv[2] || path.join(ROOT, 'handoff', 'incoming.txt');

const ALLOWED_EXT = new Set([
  '.js', '.jsx', '.css', '.html', '.json', '.md', '.txt',
  '.ps1', '.sh', '.yml', '.yaml'
]);

const BLOCKED = new Set([
  'js/config.js',
  'js/shapes.js',
  'js/paint-icons.js',
  'jsx/host.jsx',
  'docs/SHA256SUMS.txt',
  'ControlFreaky_CEP_WindowsBuilder.txt',
  'ControlFreaky_CEP_WindowsBuilder.ps1',
  'package-lock.json'
]);

function normalize(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').trim();
}

function isAllowed(rel) {
  if (!rel || rel.startsWith('/') || rel.split('/').indexOf('..') !== -1) return false;
  if (BLOCKED.has(rel)) return false;
  if (/^\.git\//.test(rel)) return false;
  if (/^node_modules\//.test(rel)) return false;
  if (/^dist\//.test(rel)) return false;
  if (/^handoff\//.test(rel)) return false;
  if (/^icons\//.test(rel)) return false;
  if (/^fonts\//.test(rel)) return false;
  if (/^docs\/previews\//.test(rel)) return false;
  if (/(^|\/)\.env/.test(rel)) return false;
  if (/\.(p12|pfx|zxp|b64|png|jpg|jpeg|gif|webp|woff2|ttf|otf)$/i.test(rel)) return false;
  if (/cert-password/i.test(rel)) return false;
  return ALLOWED_EXT.has(path.extname(rel).toLowerCase());
}

if (!fs.existsSync(input)) {
  console.error('Incoming bundle not found: ' + input);
  console.error('Save the Copilot output as handoff/incoming.txt first.');
  process.exit(1);
}

let text = fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, '');
const lines = text.split(/\r?\n/);
const results = [];
let current = null;
let buffer = [];

for (const line of lines) {
  const start = line.match(/^=== FILE: (.+?) ===\s*$/);
  const end = line.match(/^=== END FILE: (.+?) ===\s*$/);
  if (start) {
    if (current) {
      console.error('Nested FILE marker before END FILE for ' + current);
      process.exit(1);
    }
    current = normalize(start[1]);
    buffer = [];
  } else if (end) {
    if (!current) {
      console.error('END FILE without a matching FILE marker: ' + normalize(end[1]));
      process.exit(1);
    }
    if (normalize(end[1]) !== current) {
      console.error('Mismatched markers: ' + current + ' -> ' + normalize(end[1]));
      process.exit(1);
    }
    results.push({ path: current, content: buffer.join('\n') });
    current = null;
    buffer = [];
  } else if (current) {
    buffer.push(line);
  }
}

if (current) {
  console.error('Missing END FILE marker for ' + current);
  process.exit(1);
}
if (!results.length) {
  console.error('No FILE markers found. Did Copilot return the bundle format?');
  process.exit(1);
}

const invalid = results.filter(function (r) { return !isAllowed(r.path); });
if (invalid.length) {
  console.error('Refusing to write these paths:');
  invalid.forEach(function (r) { console.error('  ' + r.path); });
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupRoot = path.join(ROOT, 'handoff', 'backup', stamp);
const applied = [];

for (const result of results) {
  const full = path.resolve(ROOT, result.path);
  if (full.indexOf(ROOT + path.sep) !== 0) {
    console.error('Path escapes the repository: ' + result.path);
    process.exit(1);
  }
  const existing = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  if (existing) {
    const backup = path.join(backupRoot, result.path);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.copyFileSync(full, backup);
  }

  let content = result.content
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n+$/, '');
  content += '\n';
  const eol = existing.indexOf('\r\n') !== -1 ? '\r\n' : '\n';
  const output = content.replace(/\n/g, eol);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, output, 'utf8');

  const unchanged = existing.replace(/\r\n/g, '\n') === content;
  applied.push({ path: result.path, status: existing ? (unchanged ? 'unchanged' : 'changed') : 'new' });
}

console.log('Applied bundle:');
applied.forEach(function (item) { console.log('  ' + item.status + ': ' + item.path); });
console.log('Backup (existing files): ' + path.relative(ROOT, backupRoot));
try {
  const diff = execFileSync('git', ['diff', '--stat'], { cwd: ROOT, encoding: 'utf8' });
  if (diff.trim()) {
    console.log('\nGit diff:');
    console.log(diff.trim());
  }
} catch (e) {}
console.log('\nReview with: git diff');
console.log('Build and install dev: npm run dev:install');
