/* Builds inline PNG masks for the tinted APPEARANCE paintbrush icon.
   CSS masks cannot load file:// images inside CEP, so the replacement
   artwork is embedded as a data URL instead. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ICONS = path.join(ROOT, 'icons');

function dataUrl(file) {
  return 'data:image/png;base64,' + fs.readFileSync(path.join(ICONS, file)).toString('base64');
}

const masks = {
  light: dataUrl('replace_light.png'),
  dark: dataUrl('replace_dark.png')
};

const out = '/* Generated from icons/replace_*.png. Do not edit by hand. */\n'
  + 'window.CF_PAINT_MASKS = ' + JSON.stringify(masks, null, 2) + ';\n';

fs.mkdirSync(path.join(ROOT, 'js'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'js', 'paint-icons.js'), out, 'utf8');
console.log('Wrote js/paint-icons.js');
