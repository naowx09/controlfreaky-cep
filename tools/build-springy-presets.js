/* Generates Control Freaky's own Springy pseudo-effect preset files (.ffx).
   The binary layout follows the standard RIFX/FaFX pseudo-effect preset
   structure so After Effects can add the grouped effect via applyPreset(). */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TEMPLATE = Buffer.from(fs.readFileSync(path.join(__dirname, 'springy-preset-template.b64'), 'utf8').trim(), 'base64');
const OUT_DIR = path.join(ROOT, 'pseudo-effects');

const TYPE_IDS = { angle: '0001', checkbox: '0002', color: '0003', point: '0007', point3d: '0008', popup: '0009', slider: '0010', group: '0011' };
const END_ID = '0022';

function u32(buf, o) { return ((buf[o] << 24) | (buf[o + 1] << 16) | (buf[o + 2] << 8) | buf[o + 3]) >>> 0; }
function fourcc(buf, o) { return String.fromCharCode(buf[o], buf[o + 1], buf[o + 2], buf[o + 3]); }

function parseChunks(buf, start, end) {
  const out = [];
  let a = start;
  while (a + 8 <= end) {
    const id = fourcc(buf, a);
    const size = u32(buf, a + 4);
    const i = a + 8, c = i + size;
    if (c > buf.length) break;
    const item = { id, size, dataStart: i, dataEnd: c, listType: null, children: null };
    if (id === 'LIST' && size >= 4) {
      item.listType = fourcc(buf, i);
      item.children = parseChunks(buf, i + 4, c);
    }
    out.push(item);
    a = c + (size % 2);
  }
  return out;
}

function findPath(chunks, types) {
  let list = chunks, found = null;
  for (const type of types) {
    found = (list || []).find(c => c.id === 'LIST' && c.listType === type) || null;
    if (!found) return null;
    list = found.children;
  }
  return found;
}

function readZeroString(buf, start, end) {
  let s = '';
  for (let i = start; i < end && buf[i] !== 0; i++) s += String.fromCharCode(buf[i]);
  return s;
}

function parseTemplate() {
  const root = parseChunks(TEMPLATE, 12, Math.min(TEMPLATE.length, 8 + u32(TEMPLATE, 4)));
  const parT = findPath(root, ['besc', 'sspc', 'parT']);
  if (!parT) throw new Error('Template missing parT');
  const raw = TEMPLATE.subarray(parT.dataStart + 4, parT.dataEnd);
  if (fourcc(raw, 0) !== 'parn') throw new Error('Template parT missing parn');
  const count = u32(raw, 4);
  let a = 8 + count + (count % 2);
  const controls = new Map();
  while (a + 8 <= raw.length && fourcc(raw, a) === 'tdmn' && u32(raw, a + 4) === 40) {
    const matchName = readZeroString(raw, a + 8, a + 48);
    a += 48;
    if (fourcc(raw, a) !== 'pard' || u32(raw, a + 4) !== 148) throw new Error('Template parT entry missing pard');
    const pard = Uint8Array.from(raw.subarray(a + 8, a + 156));
    a += 156;
    let pdnm = null;
    if (a + 8 <= raw.length && fourcc(raw, a) === 'pdnm') {
      const len = u32(raw, a + 4);
      pdnm = Uint8Array.from(raw.subarray(a + 8, a + 8 + len));
      a += 8 + len + (len % 2);
    }
    controls.set(matchName.slice(matchName.lastIndexOf('-') + 1), { matchName, pard, pdnm });
  }

  const tdgp = findPath(root, ['besc', 'sspc', 'tdgp']);
  if (!tdgp) throw new Error('Template missing tdgp');
  const traw = TEMPLATE.subarray(tdgp.dataStart + 4, tdgp.dataEnd);
  const runtime = new Map();
  let b = 0, current = '';
  while (b + 8 <= traw.length) {
    const id = fourcc(traw, b), size = u32(traw, b + 4);
    const c = b + 8, d = c + size;
    if (d > traw.length) break;
    if (id === 'tdmn' && size === 40) {
      current = readZeroString(traw, c, d);
    } else if (id === 'LIST' && size >= 4 && fourcc(traw, c) === 'tdbs') {
      const chunks = parseChunks(traw, b + 12, d);
      const flat = new Map(chunks.map(k => [k.id, k]));
      const blob = id => { const k = flat.get(id); return k ? Uint8Array.from(traw.subarray(k.dataStart, k.dataEnd)) : null; };
      const num = id => { const k = flat.get(id); return k ? u32(traw, k.dataStart) : null; };
      const tdsnChunk = flat.get('tdsn');
      runtime.set(current.slice(current.lastIndexOf('-') + 1), {
        tdsb: num('tdsb'), tdsn: tdsnChunk ? readZeroString(traw, tdsnChunk.dataStart, tdsnChunk.dataEnd) : '',
        tdb4: blob('tdb4'), cdat: blob('cdat'), tdpi: num('tdpi'), tdum: blob('tdum'), tduM: blob('tduM')
      });
    }
    b = d + (size % 2);
  }
  return { controls, runtime };
}

const TEMPLATE_DATA = parseTemplate();

class Writer {
  constructor() { this.buffer = []; }
  get length() { return this.buffer.length; }
  writeBytes(bytes) { for (let i = 0; i < bytes.length; i++) this.buffer.push(bytes[i] & 255); }
  writeU8(v) { this.buffer.push(v & 255); }
  writeU16BE(v) { this.buffer.push((v >> 8) & 255, v & 255); }
  writeU32BE(v) { this.buffer.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); }
  writeDoubleBE(v) { const b = Buffer.alloc(8); b.writeDoubleBE(v, 0); this.writeBytes(b); }
  writeString(s, len) { for (let i = 0; i < len; i++) this.buffer.push(i < s.length ? s.charCodeAt(i) & 127 : 0); }
  writeFourCC(s) { this.writeString(s, 4); }
  writeZeros(n) { for (let i = 0; i < n; i++) this.buffer.push(0); }
  writeTextChunk(id, text) {
    const b = ascii(text);
    this.writeFourCC(id); this.writeU32BE(b.length + 1); this.writeBytes(b); this.writeU8(0);
    if ((b.length + 1) % 2 === 1) this.writeU8(0);
  }
  writeDataChunk(id, bytes) {
    this.writeFourCC(id); this.writeU32BE(bytes.length); this.writeBytes(bytes);
    if (bytes.length % 2 === 1) this.writeU8(0);
  }
  startChunk(id) { const p = this.length; this.writeFourCC(id); this.writeU32BE(0); return p; }
  endChunk(p) {
    const n = this.length - p - 8;
    this.buffer[p + 4] = (n >>> 24) & 255; this.buffer[p + 5] = (n >>> 16) & 255;
    this.buffer[p + 6] = (n >>> 8) & 255; this.buffer[p + 7] = n & 255;
    if (n % 2 === 1) this.buffer.push(0);
  }
  startList(type) { const p = this.startChunk('LIST'); this.writeFourCC(type); return p; }
  toBytes() { return Uint8Array.from(this.buffer); }
}

function ascii(s) { const out = []; for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 127); return Uint8Array.from(out); }
function writePadded(target, offset, len, text) {
  const b = ascii(text); for (let i = 0; i < len; i++) target[offset + i] = i < b.length ? b[i] : 0;
}
function writeU32At(target, offset, value) {
  target[offset] = (value >>> 24) & 255; target[offset + 1] = (value >>> 16) & 255;
  target[offset + 2] = (value >>> 8) & 255; target[offset + 3] = value & 255;
}
function writeF32At(target, offset, value) { new DataView(target.buffer, target.byteOffset, target.byteLength).setFloat32(offset, value, false); }
function writeF64At(target, offset, value) { new DataView(target.buffer, target.byteOffset, target.byteLength).setFloat64(offset, value, false); }

function preparePard(entry, control) {
  const p = Uint8Array.from(entry.pard);
  writePadded(p, 16, 32, control ? control.name : '');
  if (control && control.type === 'slider') {
    const min = control.min === undefined ? -10 : control.min;
    const max = control.max === undefined ? 10 : control.max;
    writeF32At(p, 104, control.validMin === undefined ? min : control.validMin);
    writeF32At(p, 108, control.validMax === undefined ? max : control.validMax);
    writeF32At(p, 112, min);
    writeF32At(p, 116, max);
    writeF32At(p, 120, control.default === undefined ? 0 : control.default);
    p[124] = 0;
    p[125] = (control.precision === undefined ? 2 : control.precision) & 255;
    p[126] = 0;
    p[127] = control.displayPercent === true ? 1 : 0;
  }
  return p;
}

function runtimeFor(control) {
  const base = TEMPLATE_DATA.runtime.get(control ? TYPE_IDS[control.type] : '0000');
  if (!base) throw new Error('Template runtime missing for ' + (control ? control.type : 'empty'));
  const r = Object.assign({}, base);
  if (base.tdum) { r.tdum = Uint8Array.from(base.tdum); if (control && control.type === 'slider') writeF64At(r.tdum, 0, control.min === undefined ? -10 : control.min); }
  if (base.tduM) { r.tduM = Uint8Array.from(base.tduM); if (control && control.type === 'slider') writeF64At(r.tduM, 0, control.max === undefined ? 10 : control.max); }
  if (base.cdat) {
    r.cdat = Uint8Array.from(base.cdat);
    if (control) {
      if (control.type === 'checkbox') writeF64At(r.cdat, 0, control.default === true ? 1 : 0);
      else if (control.type === 'popup') writeF64At(r.cdat, 0, control.default === undefined ? 1 : control.default);
      else if (control.type === 'slider') writeF64At(r.cdat, 0, control.default === undefined ? 0 : control.default);
    }
  }
  return r;
}

function writeTdmn(w, matchName) { w.writeFourCC('tdmn'); w.writeU32BE(40); w.writeString(matchName, 40); }
function writeTdsi(w, value, matchName) {
  const p = w.startList('tdsi');
  w.writeFourCC('tdix'); w.writeU32BE(4); w.writeU32BE(value);
  writeTdmn(w, matchName);
  w.endChunk(p);
}
function writeTdsbGroup(w, runtime, displayName) {
  const p = w.startList('tdbs');
  w.writeFourCC('tdsb'); w.writeU32BE(4); w.writeU32BE(runtime.tdsb === null ? 1 : runtime.tdsb);
  w.writeTextChunk('tdsn', displayName);
  w.writeFourCC('tdb4'); w.writeU32BE(124); w.writeBytes(runtime.tdb4 || new Uint8Array(124));
  w.writeDataChunk('cdat', runtime.cdat || new Uint8Array(40));
  if (runtime.tdum) w.writeDataChunk('tdum', runtime.tdum);
  if (runtime.tduM) w.writeDataChunk('tduM', runtime.tduM);
  if (runtime.tdpi !== null && runtime.tdpi !== undefined) { w.writeFourCC('tdpi'); w.writeU32BE(4); w.writeU32BE(runtime.tdpi); }
  w.endChunk(p);
}

function buildPreset(matchName, displayName, controls) {
  if (!/^Pseudo\/[\x21-\x7e]{1,24}$/.test(matchName)) throw new Error('Invalid matchName: ' + matchName);
  if (!/^[\x20-\x7e]+$/.test(displayName)) throw new Error('Invalid displayName: ' + displayName);
  const flat = controls.slice();
  const seen = new Set();
  for (const c of flat) {
    if (!c || !c.name || c.name.length > 31) throw new Error('Bad control name');
    if (seen.has(c.name)) throw new Error('Duplicate control ' + c.name);
    seen.add(c.name);
    if (!TYPE_IDS[c.type]) throw new Error('Unsupported control type ' + (c.type || ''));
  }
  const getTpl = id => { const e = TEMPLATE_DATA.controls.get(id); if (!e) throw new Error('Template missing parT ' + id); return e; };
  const getRt = id => {
    if (!TEMPLATE_DATA.runtime.has(id)) throw new Error('Template missing runtime ' + id);
    return TEMPLATE_DATA.runtime.get(id);
  };
  const w = new Writer();
  w.writeFourCC('RIFX');
  const sizePos = w.length; w.writeU32BE(0);
  w.writeFourCC('FaFX'); w.writeFourCC('head'); w.writeU32BE(16);
  [3, 68, 1, 16777216].forEach(v => w.writeU32BE(v));
  const besc = w.startList('besc');
  w.writeFourCC('beso'); w.writeU32BE(56);
  [1, 1, 0, 23976, 1964114, 0].forEach(v => w.writeU32BE(v));
  [100, 100, 100, 100].forEach(v => w.writeU16BE(v));
  w.writeDoubleBE(1); w.writeDoubleBE(1); w.writeU32BE(0); w.writeU32BE(4294967295);

  const tdsp = w.startList('tdsp');
  w.writeFourCC('tdot'); w.writeU32BE(4); w.writeU32BE(4294967295);
  w.writeFourCC('tdpl'); w.writeU32BE(4); w.writeU32BE(2);
  writeTdsi(w, 4294967295, 'ADBE Effect Parade');
  writeTdsi(w, 0, matchName);
  w.endChunk(tdsp);
  w.writeTextChunk('tdsn', displayName);
  const tdsp2 = w.startList('tdsp');
  w.writeFourCC('tdot'); w.writeU32BE(4); w.writeU32BE(4294967295);
  w.writeFourCC('tdpl'); w.writeU32BE(4); w.writeU32BE(1);
  writeTdsi(w, 4294967295, 'ADBE End of path sentinel');
  w.endChunk(tdsp2);

  const sspc = w.startList('sspc');
  w.writeFourCC('fnam'); w.writeU32BE(48); w.writeZeros(48);
  const parT = w.startList('parT');
  w.writeFourCC('parn'); w.writeU32BE(4); w.writeU32BE(1 + flat.length);
  const rootPath = matchName + '-0000';
  const pathFor = idx => matchName + '-' + String(idx + 1).padStart(4, '0');
  writeTdmn(w, rootPath);
  const rootPard = preparePard(getTpl('0000'), null);
  writeU32At(rootPard, 56, flat.length);
  w.writeFourCC('pard'); w.writeU32BE(148); w.writeBytes(rootPard);
  flat.forEach((c, idx) => {
    const entry = getTpl(TYPE_IDS[c.type]);
    writeTdmn(w, pathFor(idx));
    w.writeFourCC('pard'); w.writeU32BE(148);
    const p = preparePard(entry, c);
    let restoreCount = false;
    if (idx === 0) {
      // Root parn count is stored in the first control entry? The original builder patches the root count in the first pard.
    }
    w.writeBytes(p);
    if (c.type === 'popup') {
      const text = c.options.join('|') + '\0';
      w.writeDataChunk('pdnm', ascii(text));
    } else if (entry.pdnm) {
      w.writeDataChunk('pdnm', entry.pdnm);
    }
  });
  w.endChunk(parT);

  const tdgp = w.startList('tdgp');
  w.writeFourCC('tdsb'); w.writeU32BE(4); w.writeU32BE(1);
  w.writeTextChunk('tdsn', displayName);
  writeTdmn(w, rootPath);
  writeTdsbGroup(w, getRt('0000'), '');
  flat.forEach((c, idx) => {
    writeTdmn(w, pathFor(idx));
    writeTdsbGroup(w, runtimeFor(c), c.name);
  });
  writeTdmn(w, 'ADBE Group End');
  w.endChunk(tdgp);
  w.endChunk(sspc);
  w.endChunk(besc);
  const bytes = w.toBytes();
  const total = bytes.length - 8;
  bytes[sizePos] = (total >>> 24) & 255; bytes[sizePos + 1] = (total >>> 16) & 255;
  bytes[sizePos + 2] = (total >>> 8) & 255; bytes[sizePos + 3] = total & 255;
  return bytes;
}

const PRESETS = [
  {
    id: 'overshoot', file: 'springy-overshoot.ffx', matchName: 'Pseudo/CFSpringyOvershoot', displayName: 'Springy - Overshoot',
    controls: [
      { type: 'slider', name: 'Bounce', min: 0, max: 100, default: 50, precision: 0, displayPercent: true },
      { type: 'slider', name: 'Settle', min: 0, max: 100, default: 50, precision: 0, displayPercent: true },
      { type: 'slider', name: 'Speed', min: 0.5, max: 8, default: 2.5, precision: 1, displayPercent: false }
    ]
  },
  {
    id: 'bounce', file: 'springy-bounce.ffx', matchName: 'Pseudo/CFSpringyBounce', displayName: 'Springy - Bounce',
    controls: [
      { type: 'slider', name: 'Height', min: 0, max: 95, default: 60, precision: 0, displayPercent: true },
      { type: 'slider', name: 'Gravity', min: 1, max: 100, default: 50, precision: 0, displayPercent: false }
    ]
  },
  {
    id: 'loop', file: 'springy-loop.ffx', matchName: 'Pseudo/CFSpringyLoop', displayName: 'Springy - Loop',
    controls: [
      { type: 'popup', name: 'Mode', options: ['Cycle', 'Ping-pong', 'Offset', 'Continue'], default: 1 },
      { type: 'checkbox', name: 'Loop In', default: false }
    ]
  },
  {
    id: 'wiggle', file: 'springy-wiggle.ffx', matchName: 'Pseudo/CFSpringyWiggle', displayName: 'Springy - Wiggle',
    controls: [
      { type: 'slider', name: 'Amount', min: 0, max: 500, default: 30, precision: 0, displayPercent: false },
      { type: 'slider', name: 'Speed', min: 0, max: 20, default: 2, precision: 1, displayPercent: false },
      { type: 'slider', name: 'Loop', min: 0, max: 20, default: 0, precision: 1, displayPercent: false },
      { type: 'popup', name: 'Axis', options: ['Both', 'X', 'Y'], default: 1 },
      { type: 'checkbox', name: 'Jagged', default: false }
    ]
  },
  {
    id: 'squash', file: 'springy-squash.ffx', matchName: 'Pseudo/CFSpringySquash', displayName: 'Springy - Squash',
    controls: [
      { type: 'slider', name: 'Strength', min: 0, max: 100, default: 50, precision: 0, displayPercent: true },
      { type: 'popup', name: 'Direction', options: ['Follow', 'Vertical'], default: 1 }
    ]
  }
];

function generate() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const preset of PRESETS) {
    const bytes = buildPreset(preset.matchName, preset.displayName, preset.controls);
    fs.writeFileSync(path.join(OUT_DIR, preset.file), Buffer.from(bytes));
    console.log('Wrote', preset.file, bytes.length, 'bytes');
  }
}

if (require.main === module) {
  if (process.argv[2] === '--self-test') {
    // Build the Motion Dock reference definitions and compare against the user's generated presets if present.
    const refs = [
      { file: 'SpringyOvershoot_udgql.ffx', matchName: 'Pseudo/SpringyOvershoot_udgql', displayName: 'Springy - Overshoot', controls: PRESETS[0].controls },
      { file: 'SpringyBounce_j4356.ffx', matchName: 'Pseudo/SpringyBounce_j4356', displayName: 'Springy - Bounce', controls: PRESETS[1].controls },
      { file: 'SpringyWiggle_f0vwr.ffx', matchName: 'Pseudo/SpringyWiggle_f0vwr', displayName: 'Springy - Wiggle', controls: PRESETS[3].controls }
    ];
    const dir = process.env.MOTION_FUN_DATA ? path.join(process.env.MOTION_FUN_DATA, 'pseudo-effects') : '';
    let ok = true;
    for (const ref of refs) {
      const ours = Buffer.from(buildPreset(ref.matchName, ref.displayName, ref.controls));
      const p = dir ? path.join(dir, ref.file) : '';
      if (!p || !fs.existsSync(p)) { console.log('SKIP (no reference)', ref.file); continue; }
      const theirs = fs.readFileSync(p);
      const same = ours.length === theirs.length && ours.equals(theirs);
      console.log(same ? 'MATCH' : 'DIFF', ref.file, ours.length, theirs.length);
      if (!same) {
        ok = false;
        for (let i = 0; i < Math.min(ours.length, theirs.length); i++) {
          if (ours[i] !== theirs[i]) { console.log('  first diff at', i, 'ours', ours[i], 'theirs', theirs[i], 'ctx ours', ours.slice(Math.max(0, i - 12), i + 12).toString('latin1'), 'theirs', theirs.slice(Math.max(0, i - 12), i + 12).toString('latin1')); break; }
        }
      }
    }
    if (!ok) process.exit(1);
  } else {
    generate();
  }
}
