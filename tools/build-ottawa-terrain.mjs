// Converts the raw Float32 grid of tools/fetch-ottawa-terrain.py into the engine's terrain file (format ZTR1).
// usage: node tools/build-ottawa-terrain.mjs [tools/data/cache/ottawa_dtm.f32]
import fs from 'node:fs';
import { FRAME } from '../js/ottawa-frame.js';

const src = process.argv[2] || 'tools/data/cache/ottawa_dtm.f32';
const [minE, minN, maxE, maxN] = FRAME.lv95, cell = FRAME.terrainCell;
const cols = (maxE - minE) / cell + 1, rows = (maxN - minN) / cell + 1;
const raw = fs.readFileSync(src);
if (raw.length !== cols * rows * 4) throw new Error(`expected ${cols} x ${rows} Float32 values, got ${raw.length / 4}`);

const h = new Float32Array(cols * rows);
let lo = Infinity, hi = -Infinity, holes = 0;
for (let i = 0; i < h.length; i++) {
  const v = raw.readFloatLE(i * 4);
  if (!Number.isFinite(v) || v < -100 || v > 1000) { h[i] = NaN; holes++; continue; }
  h[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v);
}
if (!Number.isFinite(lo)) throw new Error('no valid heights in this file');
if (holes) console.warn(`${holes} empty cells filled with the lowest height; check them if they are not water`);

const out = Buffer.alloc(24 + cols * rows * 2);
out.write('ZTR1', 0, 'latin1');
out.writeUInt16LE(cols, 4); out.writeUInt16LE(rows, 6);
out.writeFloatLE(cell, 8);
out.writeFloatLE(minE - FRAME.E0, 12);
out.writeFloatLE(FRAME.N0 - maxN, 16);
out.writeFloatLE(0.01, 20); // centimetres
for (let i = 0; i < h.length; i++) out.writeInt16LE(Math.round(((Number.isNaN(h[i]) ? lo : h[i]) - FRAME.H0) * 100), 24 + i * 2);
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/ottawa-terrain.bin', out);
console.log(`${cols} x ${rows}, lowest ${lo.toFixed(2)} m, highest ${hi.toFixed(2)} m (FRAME.H0 is ${FRAME.H0})`);
