/* Stamps the release version into every file that the extension reads. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const pkgPath = path.join(ROOT, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const tagVersion = String(process.env.GITHUB_REF_NAME || '').replace(/^v/i, '').trim();
const version = tagVersion || pkg.version;

if (!/^\d+\.\d+\.\d+(?:[-+].*)?$/.test(version)) {
  throw new Error('Invalid version: ' + version);
}

function write(rel, text) {
  fs.writeFileSync(path.join(ROOT, rel), text, 'utf8');
  console.log('stamped', rel);
}

pkg.version = version;
write('package.json', JSON.stringify(pkg, null, 2) + '\n');

const manifestPath = path.join(ROOT, 'CSXS', 'manifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
manifest = manifest.replace(/ExtensionBundleVersion="[^"]+"/, 'ExtensionBundleVersion="' + version + '"');
manifest = manifest.replace(/(<Extension Id="com\.controlfreaky\.cep\.panel" Version=")[^"]+(")/, '$1' + version + '$2');
write('CSXS/manifest.xml', manifest);

const hostApiPath = path.join(ROOT, 'tools', 'host-api.js');
let hostApi = fs.readFileSync(hostApiPath, 'utf8');
hostApi = hostApi.replace(/version: "[^"]+", selection: cfSelectionSummary\(\)/, 'version: "' + version + '", selection: cfSelectionSummary()');
write('tools/host-api.js', hostApi);

const builderPath = path.join(ROOT, 'tools', 'build-windows-builder.js');
let builder = fs.readFileSync(builderPath, 'utf8');
builder = builder.replace(/const BUILD_VERSION = '[^']+';/, "const BUILD_VERSION = '" + version + "';");
write('tools/build-windows-builder.js', builder);

const notesPath = path.join(ROOT, 'docs', 'BUILD_NOTES.txt');
let notes = fs.readFileSync(notesPath, 'utf8');
notes = notes.replace(/^Version: .*$/m, 'Version: ' + version);
write('docs/BUILD_NOTES.txt', notes);

const handoverPath = path.join(ROOT, 'docs', 'HANDOVER.md');
let handover = fs.readFileSync(handoverPath, 'utf8');
handover = handover.replace(/^CONTROL FREAKY [0-9.]+ is /m, 'CONTROL FREAKY ' + version + ' is ');
write('docs/HANDOVER.md', handover);

console.log('Version stamped:', version);
