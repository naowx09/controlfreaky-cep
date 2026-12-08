/* Creates a plain-text bundle for editing in Copilot on another machine. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'handoff', 'context.txt');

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

const args = process.argv.slice(2).map(normalize).filter(Boolean);
if (!args.length) {
  console.log('Usage: npm run handoff:context -- <file> [file2 ...]');
  console.log('Example: npm run handoff:context -- js/main.js css/styles.css');
  console.log('Safe rule: include only the files Copilot needs; one or two files is easiest.');
  process.exit(1);
}

const files = [];
for (const rel of args) {
  if (files.indexOf(rel) !== -1) continue;
  if (!isAllowed(rel)) {
    console.error('Refusing to include (not an allowed source file): ' + rel);
    process.exit(1);
  }
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    console.error('File not found: ' + rel);
    process.exit(1);
  }
  files.push(rel);
}

const instructions = [
  '# CONTROL FREAKY - COPILOT HANDOFF CONTEXT',
  '',
  'You are helping edit the CONTROL FREAKY After Effects CEP extension.',
  'Make the requested change and return COMPLETE updated file contents.',
  '',
  'Rules:',
  '- Return only the files you change.',
  '- For each changed file return the entire file, not a snippet or diff.',
  '- Use exactly these markers, each on its own line:',
  '    === FILE: relative/path ===',
  '    ...complete file content...',
  '    === END FILE: relative/path ===',
  '- Do not wrap the output in Markdown code fences.',
  '- Do not edit generated files (js/config.js, js/shapes.js, js/paint-icons.js, jsx/host.jsx).',
  '- Do not change unrelated code, formatting, version numbers, or release files unless asked.',
  '- The user will review the output and run the build on the After Effects PC.',
  ''
].join('\n');

let out = instructions + '\n';
for (const rel of files) {
  const content = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n+$/, '');
  out += '=== FILE: ' + rel + ' ===\n';
  out += content + '\n';
  out += '=== END FILE: ' + rel + ' ===\n\n';
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out, 'utf8');
console.log('Wrote ' + path.relative(ROOT, OUT));
console.log('Files: ' + files.join(', '));
console.log('Next: send this text to your work laptop and paste it into Copilot.');
