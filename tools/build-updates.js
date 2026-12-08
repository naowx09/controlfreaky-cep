/* Builds pages/updates.json from the signed release artifacts. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const repo = process.env.GITHUB_REPOSITORY || '';
const tag = process.env.GITHUB_REF_NAME || '';
const version = String(tag).replace(/^v/i, '');
if (!repo || !version) throw new Error('GITHUB_REPOSITORY and GITHUB_REF_NAME are required.');

const artifactDir = path.join(ROOT, 'artifacts');
const pagesDir = path.join(ROOT, 'pages');
const notesPath = path.join(ROOT, 'RELEASE_NOTES.md');
const markdownNotes = fs.existsSync(notesPath) ? fs.readFileSync(notesPath, 'utf8').trim() : '';
const notes = markdownNotes
  .replace(/^#+\s*/gm, '')
  .replace(/\*\*(.*?)\*\*/g, '$1')
  .replace(/`([^`]+)`/g, '$1')
  .trim();

function hashFor(file) {
  const hashFile = path.join(artifactDir, file + '.sha256');
  if (!fs.existsSync(hashFile)) throw new Error('Missing hash: ' + hashFile);
  return fs.readFileSync(hashFile, 'utf8').trim().split(/\s+/)[0];
}

function assetUrl(file) {
  return 'https://github.com/' + repo + '/releases/download/' + tag + '/' + file;
}

const files = {
  windows: 'ControlFreaky_CEP-Windows.zxp',
  macos: 'ControlFreaky_CEP-macOS.zxp'
};

const data = {
  version: version,
  published: new Date().toISOString(),
  releaseUrl: 'https://github.com/' + repo + '/releases/tag/' + tag,
  notes: notes,
  downloads: {
    windows: { file: files.windows, url: assetUrl(files.windows), sha256: hashFor(files.windows) },
    macos: { file: files.macos, url: assetUrl(files.macos), sha256: hashFor(files.macos) }
  }
};

fs.mkdirSync(pagesDir, { recursive: true });
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(pagesDir, 'updates.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(ROOT, 'dist', 'updates.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log('Wrote pages/updates.json for', version);
