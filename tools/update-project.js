/* Guided wrapper for safe full-project preview and apply. */
const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const IMPORTER = path.join(ROOT, 'tools', 'import-full-project.js');
const DEFAULT_DIR = path.join(os.homedir(), 'Downloads', 'ControlFreaky_Transfer');
const DEFAULT_NAME = 'ControlFreaky_FULL_PROJECT_UPDATED.txt';

function fail(message) { throw new Error(message); }
function usage() {
  console.log('Guided:   npm run update');
  console.log('Explicit: npm run update -- "/path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt"');
  console.log('Preview:  npm run update -- "/path/to/bundle.txt" --preview');
  console.log('CI/test:  npm run update -- "/path/to/bundle.txt" --yes');
}
function bundleCandidates() {
  if (!fs.existsSync(DEFAULT_DIR)) return [];
  return fs.readdirSync(DEFAULT_DIR)
    .filter((name) => /^ControlFreaky_FULL_PROJECT_UPDATED.*\.txt$/i.test(name))
    .map((name) => path.join(DEFAULT_DIR, name))
    .filter((file) => fs.statSync(file).isFile())
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
}
function chooseBundle(args) {
  const explicit = args.find((arg) => !arg.startsWith('--'));
  if (explicit) return path.resolve(explicit);
  const preferred = path.join(DEFAULT_DIR, DEFAULT_NAME);
  if (fs.existsSync(preferred) && fs.statSync(preferred).isFile()) return preferred;
  const candidates = bundleCandidates();
  if (!candidates.length) {
    fail('No incoming bundle found. Put ' + DEFAULT_NAME + ' in ' + DEFAULT_DIR + ' or pass an explicit path.');
  }
  if (candidates.length > 1) {
    console.error('Multiple incoming bundles found:');
    candidates.forEach((file) => console.error('  ' + file));
    fail('Rename the intended file to ' + DEFAULT_NAME + ' or pass its path explicitly.');
  }
  return candidates[0];
}
function runImporter(bundle, extraArgs) {
  const result = spawnSync(process.execPath, [IMPORTER, bundle].concat(extraArgs || []), {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'pipe']
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) fail('Importer stopped with exit code ' + result.status + '. No guided apply was performed.');
}
function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => { rl.close(); resolve(answer.trim().toLowerCase()); });
  });
}
async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { usage(); return; }
  const previewOnly = args.includes('--preview');
  const yes = args.includes('--yes');
  if (yes && previewOnly) fail('Use either --yes or --preview, not both.');
  const bundle = chooseBundle(args);
  if (!fs.existsSync(bundle)) fail('Incoming bundle not found: ' + bundle);

  console.log('Incoming bundle:', bundle);
  console.log('\nStep 1 of 2: validate and preview\n');
  runImporter(bundle, ['--preview']);
  if (previewOnly) {
    console.log('\nPreview-only update complete. Nothing was applied.');
    return;
  }

  if (!yes) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) fail('Interactive confirmation requires a terminal. Re-run in Terminal or use --yes only for an already-reviewed automation test.');
    const answer = await ask('\nApply the previewed changes and create a backup? [y/N] ');
    if (answer !== 'y' && answer !== 'yes') {
      console.log('Update cancelled. No files were changed.');
      return;
    }
  }

  console.log('\nStep 2 of 2: backup, apply, and verify\n');
  runImporter(bundle, []);
  console.log('\nUpdate complete. Review git diff, then run: npm run test');
}

main().catch((error) => {
  console.error('ERROR:', error.message);
  process.exitCode = 1;
});
