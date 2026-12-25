// Ottawa's churches: the walls, windows, towers and spires of the first ride (js/churches.js), on this ride's ground and with roofs of slate, shingles or copper.
// next/tools/gather.mjs puts the outlines, the survey's parts and the distance to the street in front of every wall into the map (split.mjs hands it out).
import * as THREE from 'three';
import { land } from './land.js';
import { LandmarkModel } from '../ours/js/landmark-kit.js';
import { besideTowers, buildChurch, capped, churchLook, hexColour, towerCorners } from '../ours/js/churches.js';
import { isFlat, mainHeight, piecesOf, roofFaces, widen } from '../ours/js/building-shapes.js';
import { standBuilding } from '../ours/js/terrain-grid.js';

const CELL = 400, EAVES = .4, THICK = .17, V = ([x, z]) => new THREE.Vector2(x, z);
/** Where roofs can't lie flat: a slab as thick as its eaves, with its underside. */
function roof(m, part, lift, colour, eaves) {
  const flat = isFlat(part), wide = flat ? part : widen(part, part.m ? Math.min(.1, eaves) : eaves), [x0, z0] = wide.r, up = lift + (flat ? .035 : .07), copper = part.t === 'copper', kind = copper ? 'copper' : flat ? 'plain' : 'slate', c = copper ? undefined : hexColour(typeof part.t === 'string' && part.t[0] === '#' ? part.t : colour), o = copper ? {} : flat ? { color: c.map(v => v * .8), data: [.9, 0, 0, 0] } : { color: c, data: [.21, .3, 0, 0] }, edge = { color: copper ? [.2, .33, .27] : c.map(v => v * .6), data: [.8, 0, 0, 0] };
  for (const { plane: [a, b, c0], polygons } of roofFaces(wide)) for (const { outline, holes } of polygons) {
    const ring = outline.map(V), inner = holes.map(h => h.map(V)), all = [...ring, ...inner.flat()], P = (p, d = 0) => [p.x, a + b * (p.x - x0) + c0 * (p.y - z0) + up - d, p.y];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring, inner)) { const [p, q, r] = [all[i], all[j], all[k]], w = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); if (Math.abs(w) < 1e-6) continue; const [s, t] = w > 0 ? [r, q] : [q, r]; m.tri(kind, P(p), P(s), P(t), o); if (!flat) m.tri('plain', P(p, THICK), P(t, THICK), P(s, THICK), edge); }
    if (!flat) for (const r of [ring, ...inner]) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; m.quad('plain', P(p, THICK), P(q, THICK), P(q), P(p), edge); });
  }
  if ((part.y || 0) > 2.2) { const all = Array.from({ length: part.r.length / 2 }, (_, i) => V([part.r[i * 2], part.r[i * 2 + 1]])); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(all, [])) m.tri('plain', ...[i, j, k].map(n => [all[n].x, lift + part.y, all[n].y]), edge); }
}
/** Does one outline reach into another? Eaves would stick out of a tower's front. */
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const meets = (flat, tower) => { const r = Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]), along = (p, q) => p.some(([x, z], i) => { const [u, w] = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(u - x, w - z)); for (let k = 0; k < n; k++) if (inside(q, x + (u - x) * k / n, z + (w - z) * k / n)) return true; return false; }); return along(r, tower) || along(tower, r); };
/** One church in model m. zero: what heights are counted from (the first ride's models use the height above its own base). */
function build(m, b, zero) {
  const look = churchLook(b), parts = capped(besideTowers(b.parts, look), look), outline = [], ground = (x, z) => land(x, z) + zero;
  b.walls.forEach(([ax, az, bx, bz, d, court]) => { const dx = bx - ax, dz = bz - az; outline.push({ a: { x: ax, z: az }, b: { x: bx, z: bz }, dx, dz, length: Math.hypot(dx, dz), road: d > 0 ? { distance: d } : null, street: d > 0, court: !!court }); });
  const pieces = piecesOf(parts, outline), low = pieces.filter(w => w.from < .5); if (!low.length) return; const H = mainHeight(parts), stand = standBuilding(low, { height: H, storey: 4, groundAt: ground }), lift = stand.top - H;
  for (const w of pieces) w.plain = !!parts[w.part].n; low.forEach((w, i) => { const { lowest, mean } = stand.walls[i]; w.ground = lowest; w.floor = mean > stand.floor || mean < stand.floor - 1.5 ? mean : stand.floor; });
  buildChurch(m, look, pieces, { lift, floor: stand.floor }); for (const p of parts) roof(m, p, lift, look.roof, look.towers.some(t => meets(p.r, towerCorners(t, .5))) ? -.04 : EAVES);
}
/** The churches as landmark models, one for each part of town: [{ name, build() }] */
export function churches(list, zero) {
  const cells = new Map(); for (const b of list) { const k = Math.floor(b.walls[0][0] / CELL) + ',' + Math.floor(b.walls[0][1] / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
  return [...cells.values()].map(L => ({ buildings: [], build() { const m = new LandmarkModel('Churches', { ox: 0, oz: 0, ux: 1, uz: 0 }); for (const b of L) build(m, b, zero); return m; } }));
}
