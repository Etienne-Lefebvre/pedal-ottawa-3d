// tools/sources.mjs — where the data tools read their sources: the whole map (FRAME.wide in js/ottawa-frame.js, outline in js/ottawa-area.js), whose files are in tools/data/cache/wide/.
//   OTTAWA_MAP=small   the centre alone, as in the first ride (tools/wide.mjs)
//   OTTAWA_CACHE=...   another place for tools/data/cache, for a second copy of the project
import './wide.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { WIDE, WORLD_BOUNDS } from '../js/ottawa-frame.js';
import { AREA } from '../js/ottawa-area.js';

export { WIDE };
export const ROOT = path.join(import.meta.dirname, '..');
export const CACHE = process.env.OTTAWA_CACHE || path.join(ROOT, 'tools', 'data', 'cache');
const NAMES = { 'osm_geneva.json': 'osm_ottawa.json', 'bike.json': 'osm_bike.json', 'ottawa_trees.json': 'trees.json', 'ottawa_sidewalks.json': 'sidewalks.json' };
/** The full path of a source */
export const source = (name) => (WIDE ? path.join(CACHE, 'wide', NAMES[name] || name) : path.join(CACHE, name));
export const readJson = (name) => JSON.parse(fs.readFileSync(source(name), 'utf8'));
/** The terrain, and the city's data */
export const TERRAIN_FILE = WIDE ? path.join(CACHE, 'wide', 'terrain.bin') : path.join(ROOT, 'data', 'ottawa-terrain.bin');
export const CITY_FILE = WIDE ? path.join(CACHE, 'wide', 'ottawa-geodata.js') : path.join(ROOT, 'js', 'ottawa-geodata.js');

const [X0, Z0, X1, Z1] = WORLD_BOUNDS, W = X1 - X0, H = Z1 - Z0;
/** The federal 1 m survey above the ground, trees and roofs: value(cell), NaN where there is none. Row 0 is the north edge */
export function aboveGround() {
  if (!WIDE) {
    const raw = fs.readFileSync(source('ottawa_roofs.f32'));
    if (raw.length !== W * H * 4) throw new Error(`ottawa_roofs.f32: expected ${W} x ${H} values`);
    const cells = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    return (k) => cells[k];
  }
  const raw = fs.readFileSync(source('above.i16'));
  if (raw.length !== W * H * 2) throw new Error(`above.i16: expected ${W} x ${H} values`);
  const cells = new Int16Array(raw.buffer, raw.byteOffset, W * H);
  return (k) => (cells[k] === -32768 ? NaN : cells[k] / 100);
}

/** Metres from (x, z) to the outline of the map: more than 0 outside it, less than 0 inside. Always inside the small map */
export function beyondArea(x, z) {
  if (!WIDE) return -1e3;
  let inside = false, best = Infinity;
  for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) {
    const [ax, az] = AREA[j], [bx, bz] = AREA[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
    if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) inside = !inside;
  }
  return inside ? -best : best;
}
/** The city goes on this far past the outline, so that nobody sees it end. Nothing further out is built in detail */
export const MARGIN = 260;

/** Things by squares of the map: add(thing, x0, z0, x1, z1), near(x, z, r) gives each one once */
export class Squares {
  constructor(size = 32) { this.size = size; this.map = new Map(); this.things = []; }
  add(thing, x0, z0, x1 = x0, z1 = z0) {
    const s = this.size, n = this.things.push(thing) - 1;
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) {
      const key = i * 65536 + j; let list = this.map.get(key);
      if (!list) this.map.set(key, list = []);
      list.push(n);
    }
  }
  // (always in the order they came in, so that "the first one that ..." doesn't depend on the squares)
  near(x, z, r = 0) { return this.box(x - r, z - r, x + r, z + r); }
  box(x0, z0, x1, z1) {
    const s = this.size, i0 = Math.floor(x0 / s), i1 = Math.floor(x1 / s), j0 = Math.floor(z0 / s), j1 = Math.floor(z1 / s);
    if (i0 === i1 && j0 === j1) return (this.map.get(i0 * 65536 + j0) || []).map((n) => this.things[n]);
    const out = new Set();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const n of this.map.get(i * 65536 + j) || []) out.add(n);
    return [...out].sort((a, b) => a - b).map((n) => this.things[n]);
  }
}
/** Outlines [x, z, x, z, ...] by squares, for "which one is this point in?" */
export function byOutline(list, ringOf = (b) => b.ring, size = 32) {
  const squares = new Squares(size);
  for (const b of list) {
    const r = ringOf(b); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    squares.add(b, x0, z0, x1, z1);
  }
  return squares;
}
