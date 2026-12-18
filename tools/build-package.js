/* Stages a clean production extension folder in dist/ControlFreaky_CEP. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'ControlFreaky_CEP');

function copy(rel, filter) {
  const src = path.join(ROOT, rel);
  const dst = path.join(OUT, rel);
  fs.cpSync(src, dst, { recursive: true, filter: filter });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const rel of ['CSXS', 'css', 'js', 'jsx', 'icons', 'fonts', 'pseudo-effects']) copy(rel);
copy('docs', (src) => {
  const rel = path.relative(ROOT, src).replace(/\\/g, '/');
  if (rel.indexOf('docs/previews') === 0) return false;
  if (rel === 'docs/SHA256SUMS.txt') return false;
  return true;
});
for (const rel of ['index.html', 'LICENSE', 'README.md']) {
  if (fs.existsSync(path.join(ROOT, rel))) copy(rel);
}

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(path.relative(OUT, full).replace(/\\/g, '/'));
  }
}
walk(OUT);

const inventory = files.sort().map((rel) => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(OUT, rel))).digest('hex');
  return hash + '  ' + rel;
}).join('\n') + '\n';
fs.mkdirSync(path.join(OUT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'docs', 'SHA256SUMS.txt'), inventory, 'utf8');

console.log('Staged', OUT);
console.log('Files:', files.length + 1);
console.log('Package version:', JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version);
