/* Cross-platform development installer for Windows and macOS. */
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BUILD_NAME = 'ControlFreaky_CEP_DEV';
const FIXED = ['CSXS/manifest.xml','index.html','css/styles.css','js/CSInterface.js','js/update-bridge.js','js/config.js','js/rig-icons.js','js/main.js','js/suite.js','js/springy.js','js/shape-tools.js','js/shapes.js','js/paint-icons.js','jsx/host.jsx','docs/BUILD_NOTES.txt','docs/HANDOVER.md','docs/TEST_MATRIX.md'];
function sha(data) { return crypto.createHash('sha256').update(data).digest('hex'); }
function filesIn(rel) { return fs.readdirSync(path.join(ROOT,rel)).filter((n)=>fs.statSync(path.join(ROOT,rel,n)).isFile()).sort().map((n)=>rel+'/'+n); }
function devManifest() { return fs.readFileSync(path.join(ROOT,'CSXS','manifest.xml'),'utf8').replace(/ExtensionBundleId="com\.controlfreaky\.cep"/g,'ExtensionBundleId="com.controlfreaky.cep.dev"').replace(/com\.controlfreaky\.cep\.panel/g,'com.controlfreaky.cep.dev.panel').replace(/ExtensionBundleName="Control Freaky"/g,'ExtensionBundleName="Control Freaky Dev"').replace(/<Menu>Control Freaky<\/Menu>/g,'<Menu>Control Freaky Dev</Menu>'); }
function destination() {
  if (process.platform==='win32') return path.join(process.env.APPDATA || path.join(os.homedir(),'AppData','Roaming'),'Adobe','CEP','extensions',BUILD_NAME);
  if (process.platform==='darwin') return path.join(os.homedir(),'Library','Application Support','Adobe','CEP','extensions',BUILD_NAME);
  throw new Error('Development installation supports Windows and macOS only.');
}
function enableDebug() {
  if (process.platform==='win32') for (let v=9;v<=12;v++) execFileSync('reg',['add','HKCU\\Software\\Adobe\\CSXS.'+v,'/v','PlayerDebugMode','/t','REG_SZ','/d','1','/f'],{stdio:'ignore'});
  else for (let v=9;v<=12;v++) execFileSync('defaults',['write','com.adobe.CSXS.'+v,'PlayerDebugMode','1'],{stdio:'ignore'});
}
const dest=destination(); const files=[...FIXED,...filesIn('fonts'),...filesIn('icons'),...filesIn('pseudo-effects')];
fs.rmSync(dest,{recursive:true,force:true}); fs.mkdirSync(dest,{recursive:true});
const inventory=[];
try {
  for (const rel of files) {
    let data=rel==='CSXS/manifest.xml'?Buffer.from(devManifest(),'utf8'):fs.readFileSync(path.join(ROOT,rel));
    if (rel==='js/config.js') data=Buffer.from(data.toString('utf8').replace(/"dev"\s*:\s*false/,'"dev": true'),'utf8');
    const target=path.join(dest,...rel.split('/')); fs.mkdirSync(path.dirname(target),{recursive:true}); fs.writeFileSync(target,data); inventory.push(sha(data)+'  '+rel);
  }
  const sums=Buffer.from(inventory.join('\n')+'\n','utf8'); const sumsPath=path.join(dest,'docs','SHA256SUMS.txt'); fs.mkdirSync(path.dirname(sumsPath),{recursive:true}); fs.writeFileSync(sumsPath,sums);
  for (const line of inventory) { const expected=line.slice(0,64), rel=line.slice(66); if (sha(fs.readFileSync(path.join(dest,...rel.split('/'))))!==expected) throw new Error('Integrity failure: '+rel); }
  enableDebug(); console.log('Installed '+BUILD_NAME); console.log('Location:',dest); console.log('Integrity verification: PASS'); console.log('Restart After Effects, then open Control Freaky Dev.');
} catch (err) { fs.rmSync(dest,{recursive:true,force:true}); throw err; }
