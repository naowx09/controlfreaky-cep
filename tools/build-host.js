const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] || path.join(__dirname, '..', 'source', 'ControlFreaky.jsx');
const OUT = process.argv[3] || path.join(__dirname, '..', 'jsx', 'host.jsx');
const API = fs.readFileSync(path.join(__dirname, 'host-api.js'), 'utf8');
const SUITE_DATA = fs.readFileSync(path.join(__dirname, 'suite-data.json'), 'utf8');
const SUITE_HOST = fs.readFileSync(path.join(__dirname, 'suite-host.js'), 'utf8');
const CURVY_HOST = fs.readFileSync(path.join(__dirname, 'curvy-host.js'), 'utf8');
const SPRINGY_HOST = fs.readFileSync(path.join(__dirname, 'springy-host.js'), 'utf8');
const SHAPE_HOST = fs.readFileSync(path.join(__dirname, 'shape-host.js'), 'utf8');
const COMP_PACKAGER_HOST = fs.readFileSync(path.join(__dirname, 'comp-packager-host.js'), 'utf8');
const DISPATCH_HOST = fs.readFileSync(path.join(__dirname, 'dispatch-host.js'), 'utf8');
const TRUE_COMP_HOST = fs.readFileSync(path.join(__dirname, 'true-comp-host.js'), 'utf8');
const JSON2 = fs.readFileSync(path.join(__dirname, 'json2.min.js'), 'utf8');

let src = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

const buildStartMarker = '    function buildUI(thisObj) {';
const invokeMarker = '    buildUI(thisObj);';
const start = src.indexOf(buildStartMarker);
const invoke = src.indexOf(invokeMarker, start);
if (start < 0 || invoke < 0) throw new Error('Could not locate buildUI block');

let core = src.slice(0, start);
const tail = src.slice(invoke + invokeMarker.length); // starts with newline + })(this);

// Suppress native alert() popups; collect messages for the CEP panel instead.
core = core.replace(/\balert\s*\(/g, 'cfAlert(');

// ---- Optional dialog overrides so the CEP HTML UI can own the modals ----
function replaceOnce(haystack, from, to, label) {
  const i = haystack.indexOf(from);
  if (i < 0) throw new Error('Transform failed: ' + label);
  return haystack.slice(0, i) + to + haystack.slice(i + from.length);
}

core = replaceOnce(
  core,
  'function doCreateIK(presetKey,options){',
  'function doCreateIK(presetKey,options,cfNamingOverride,cfSetupOverride){',
  'doCreateIK signature'
);
core = replaceOnce(
  core,
  'if(input)return createDirectPuppetIK(comp,presetKey,options,input);\n        return doCreateLayerIK(presetKey,options,true);',
  'if(input)return createDirectPuppetIK(comp,presetKey,options,input,cfSetupOverride);\n        return doCreateLayerIK(presetKey,options,true,undefined,undefined,cfNamingOverride);',
  'doCreateIK body'
);

core = replaceOnce(
  core,
  'function doCreateLayerIK(presetKey,options,allowFlipArt,manageUndo,explicitLayers){',
  'function doCreateLayerIK(presetKey,options,allowFlipArt,manageUndo,explicitLayers,cfNamingOverride){',
  'doCreateLayerIK signature'
);
core = replaceOnce(
  core,
  'createNaming=namingInfo.confident?{name:namingInfo.name,side:namingInfo.side,limb:namingInfo.limb}:showCreateRigNamingDialog(namingInfo);',
  'createNaming=cfNamingOverride||(namingInfo.confident?{name:namingInfo.name,side:namingInfo.side,limb:namingInfo.limb}:showCreateRigNamingDialog(namingInfo));',
  'doCreateLayerIK naming'
);

core = replaceOnce(
  core,
  'function createDirectPuppetIK(comp,presetKey,options,input){',
  'function createDirectPuppetIK(comp,presetKey,options,input,cfSetupOverride){',
  'createDirectPuppetIK signature'
);
core = replaceOnce(
  core,
  'var i,proxies=[],pin,setup=showPuppetIKSetupDialog(input),summary=null,role,stableName;',
  'var i,proxies=[],pin,setup=cfSetupOverride?cfPuppetSetupFromOverride(input,cfSetupOverride):showPuppetIKSetupDialog(input),summary=null,role,stableName;',
  'createDirectPuppetIK dialog'
);

core = replaceOnce(
  core,
  'function cloneCleanIKArtworkPhase1(presetKey,creationOptions){',
  'function cloneCleanIKArtworkPhase1(presetKey,creationOptions,cfSetupOverride){',
  'cloneCleanIKArtworkPhase1 signature'
);
core = replaceOnce(
  core,
  'setup=showDuplicateLimbDialog(info);if(!setup)return null;',
  'setup=cfSetupOverride||showDuplicateLimbDialog(info);if(!setup)return null;',
  'cloneCleanIKArtworkPhase1 dialog'
);

const puppetHelper = `
    function cfPuppetSetupFromOverride(input, override) {
        var roles = puppetPinRoles(input.pins);
        var a = input.pins[roles.ends[0]], b = input.pins[roles.ends[1]], mid = input.pins[roles.middle];
        var chosen = override.endIndex === 0 ? 0 : 1;
        var naming = override.naming || {};
        return {
            pins: chosen === 0 ? [b, mid, a] : [a, mid, b],
            naming: {
                name: trimText(naming.name) || "limb",
                side: naming.side || "None",
                limb: naming.limb || "None"
            }
        };
    }
`;

let host = '/* JSON polyfill - After Effects ExtendScript has no native JSON. */\n' + JSON2 + '\n' + core + '\n' + '\nvar CF_SUITE_DATA = ' + SUITE_DATA + ';\n' + SUITE_HOST + '\n' + CURVY_HOST + '\n' + SPRINGY_HOST + '\n' + SHAPE_HOST + '\n' + COMP_PACKAGER_HOST + '\n' + DISPATCH_HOST + '\n' + TRUE_COMP_HOST + '\n' + puppetHelper + '\n' + API + tail;

// Ensure the IIFE still closes exactly once.
if (!/\}\)\(this\);\s*$/.test(host)) throw new Error('IIFE tail looks wrong');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, host, 'utf8');
console.log('Wrote', OUT, host.length, 'chars');
