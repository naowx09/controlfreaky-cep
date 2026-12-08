/* Extracts SHAPE_LIBRARY and embedded PNG icon maps from the original ControlFreaky.jsx
   into JSON / PNG assets for the CEP panel. */
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] || 'C:\\Users\\nicho\\OneDrive\\Desktop\\ControlFreaky\\ControlFreaky.jsx';
const OUT = process.argv[3] || path.join(__dirname, '..');
const src = fs.readFileSync(SRC, 'utf8');

function findAssignment(name) {
  const marker = 'var ' + name;
  let i = src.indexOf(marker);
  if (i < 0) return null;
  i = src.indexOf('=', i);
  if (i < 0) return null;
  // find first { or [
  let start = -1;
  for (let j = i + 1; j < src.length; j++) {
    const ch = src[j];
    if (ch === '{' || ch === '[') { start = j; break; }
    if (ch === ';') return null;
  }
  if (start < 0) return null;
  const open = src[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0, inStr = null, esc = false;
  for (let j = start; j < src.length; j++) {
    const ch = src[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        // must be followed by optional whitespace then ;
        let k = j + 1;
        while (k < src.length && /\s/.test(src[k])) k++;
        if (src[k] !== ';') return null;
        return src.slice(start, j + 1);
      }
    }
  }
  return null;
}

function evalLiteral(name) {
  const lit = findAssignment(name);
  if (!lit) throw new Error('Could not extract ' + name);
  return { lit, value: eval('(' + lit + ')') };
}

// ---------- shapes ----------
const shapes = evalLiteral('SHAPE_LIBRARY').value;
fs.writeFileSync(path.join(OUT, 'tools', 'shapes.raw.json'), JSON.stringify(shapes, null, 2));

let trueStrokeShapes = {};
try {
  trueStrokeShapes = evalLiteral('TRUE_STROKE_PRESETS').value;
  fs.writeFileSync(path.join(OUT, 'tools', 'shapes.stroke.raw.json'), JSON.stringify(trueStrokeShapes, null, 2));
} catch (err) {
  console.error('skip TRUE_STROKE_PRESETS', err.message);
}

function round(n) { return Math.round(n * 1000) / 1000; }

/* Convert a preset into 0..100 SVG path data, using the preset's own
   bounding box the same way the original drawPresetButton() does. */
function presetPaths(preset) {
  const ySign = preset.coordinateSpace === 'svg' ? 1 : -1;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const g of preset.groups) for (const p of g.paths) for (const v of p.vertices) {
    minX = Math.min(minX, v[0]); maxX = Math.max(maxX, v[0]);
    minY = Math.min(minY, v[1]); maxY = Math.max(maxY, v[1]);
  }
  const w = Math.max(0.0001, maxX - minX), h = Math.max(0.0001, maxY - minY);
  const pad = 6;
  const scale = Math.min((100 - pad * 2) / w, (100 - pad * 2) / h);
  const ox = (100 - w * scale) / 2 - minX * scale;
  const oy = (100 - h * scale) / 2 - minY * scale;
  const paths = [];
  let rule = 'nonzero';
  for (const g of preset.groups) {
    if (g.rule) rule = g.rule;
    for (const p of g.paths) {
      const v = p.vertices, n = v.length;
      const inT = p.inTangents, outT = p.outTangents;
      const T = (q) => [round(ox + q[0] * scale), round(oy + q[1] * scale * ySign)];
      if (!n) continue;
      let d = 'M ' + T(v[0]).join(' ');
      const segments = p.closed ? n : n - 1;
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % n;
        const p0 = v[i], p3 = v[j], o = outT[i], inn = inT[j];
        if (!o[0] && !o[1] && !inn[0] && !inn[1]) d += ' L ' + T(p3).join(' ');
        else d += ' C ' + T([p0[0] + o[0], p0[1] + o[1]]).join(' ') + ' ' + T([p3[0] + inn[0], p3[1] + inn[1]]).join(' ') + ' ' + T(p3).join(' ');
      }
      if (p.closed) d += ' Z';
      paths.push(d);
    }
  }
  return { paths, rule };
}

const preview = {};
const fillKeyFor = (key) => key === 'eye' ? 'eyeFill' : (key === 'head' ? 'headFill' : key);
for (const key of Object.keys(shapes)) {
  if (key === 'eyeFill' || key === 'headFill') continue;
  const fillPreset = shapes[fillKeyFor(key)] || shapes[key];
  const strokePreset = trueStrokeShapes[key] || shapes[key];
  const fill = presetPaths(fillPreset);
  const stroke = presetPaths(strokePreset);
  preview[key] = {
    defaultName: shapes[key].defaultName,
    fillPaths: fill.paths,
    strokePaths: stroke.paths,
    rule: fill.rule
  };
}
fs.writeFileSync(path.join(OUT, 'tools', 'shapes.preview.json'), JSON.stringify(preview, null, 2));

// ---------- icons ----------
const iconMaps = {};
for (const name of ['B087_RIG_ICON_PNG_HEX', 'RIG_ICON_PNG_HEX', 'RIG_CREATE_ICON_PNG_HEX', 'SOLVER_ICON_PNG_HEX', 'DESTINATION_ICON_PNG_HEX', 'MATCH_ICON_PNG_HEX']) {
  try {
    iconMaps[name] = evalLiteral(name).value;
    fs.writeFileSync(path.join(OUT, 'tools', name + '.json'), JSON.stringify(iconMaps[name], null, 2));
  } catch (e) {
    console.error('skip', name, e.message);
  }
}

// Merge maps in the same priority order used by the original loadEmbeddedRigImage
const merged = {};
for (const name of ['B087_RIG_ICON_PNG_HEX', 'RIG_ICON_PNG_HEX', 'RIG_CREATE_ICON_PNG_HEX', 'SOLVER_ICON_PNG_HEX', 'DESTINATION_ICON_PNG_HEX', 'MATCH_ICON_PNG_HEX']) {
  const map = iconMaps[name];
  if (!map) continue;
  for (const kind of Object.keys(map)) {
    if (!merged[kind]) merged[kind] = {};
    for (const tone of Object.keys(map[kind])) {
      if (!merged[kind][tone]) merged[kind][tone] = map[kind][tone];
    }
  }
}

const iconDir = path.join(OUT, 'icons');
fs.mkdirSync(iconDir, { recursive: true });
const inventory = [];
for (const kind of Object.keys(merged)) {
  for (const tone of Object.keys(merged[kind])) {
    const hex = merged[kind][tone];
    if (typeof hex !== 'string') continue;
    const file = kind + '_' + tone + '.png';
    fs.writeFileSync(path.join(iconDir, file), Buffer.from(hex, 'hex'));
    inventory.push({ kind, tone, file });
  }
}
fs.writeFileSync(path.join(OUT, 'tools', 'icons.inventory.json'), JSON.stringify(inventory, null, 2));

console.log('shape keys:', Object.keys(shapes).join(', '));
console.log('icon kinds:', Object.keys(merged).join(', '));
console.log('icons written:', inventory.length);
