const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const preview = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'shapes.preview.json'), 'utf8'));
const out = '/* Generated from the original SHAPE_LIBRARY. Do not edit by hand. */\nwindow.CF_PREVIEWS = ' + JSON.stringify(preview, null, 2) + ';\n';
fs.mkdirSync(path.join(root, 'js'), { recursive: true });
fs.writeFileSync(path.join(root, 'js', 'shapes.js'), out, 'utf8');
console.log('Wrote js/shapes.js');
