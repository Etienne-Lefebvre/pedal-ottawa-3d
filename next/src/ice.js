// Where one can skate in the season: the Rideau Canal Skateway, its stairs and changing huts and the outdoor rinks, as OpenStreetMap maps them (next/tools/ice.mjs),
// and how high the ice is. Numbers only; skateway.js draws it, skating.js skates on it. The rules are the first ride's own (js/ice.js there).
import { ARMS, MIDDLE, SKATEWAY, W, along, inside, nearest, points, round } from './canal.js';
export { SKATEWAY, along, inside, nearest };
import { FROZEN, land } from './land.js';
import { KERB } from './ground.js';
export const LIFT = .06, RINK = KERB + .07; // metres of the swept ice above the water, and of a rink's ice above the ground it is flooded on
let wet = null, level = 0; // the canal's water: its triangles by squares of 8 m, and its height

/** Where the canal is: read once from the map. */
export function readIce(gp) {
  const v = gp.get('river.v'), ix = gp.get('river.i'), y = gp.get('river.y'), X0 = SKATEWAY.map(p => p[0]), Z0 = SKATEWAY.map(p => p[1]), box = [Math.min(...X0) - 6, Math.min(...Z0) - 6, Math.max(...X0) + 300, Math.max(...Z0) + 6], [mx, mz] = MIDDLE.pts[MIDDLE.pts.length >> 1]; wet = new Map();
  // its height is that of the water in the middle of the skateway. What lies higher or lower there is a lock or a river
  for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 2, ix[i + 1] * 2, ix[i + 2] * 2], side = (a, b) => Math.sign((v[b] - v[a]) * (mz - v[a + 1]) - (v[b + 1] - v[a + 1]) * (mx - v[a])), s = side(a, b); if (s && side(b, c) === s && side(c, a) === s) { level = y[ix[i]]; break; } }
  for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 2, ix[i + 1] * 2, ix[i + 2] * 2]; if (Math.abs(y[ix[i]] - level) > .02 || Math.max(v[a], v[b], v[c]) < box[0] || Math.min(v[a], v[b], v[c]) > box[2] || Math.max(v[a + 1], v[b + 1], v[c + 1]) < box[1] || Math.min(v[a + 1], v[b + 1], v[c + 1]) > box[3]) continue; const X = [v[a], v[b], v[c]], Z = [v[a + 1], v[b + 1], v[c + 1]], T = [X[0], Z[0], X[1], Z[1], X[2], Z[2]]; if ((T[2] - T[0]) * (T[5] - T[1]) - (T[3] - T[1]) * (T[4] - T[0]) < 0) T.splice(2, 4, T[4], T[5], T[2], T[3]);
    for (let p = Math.floor(Math.min(...X) / 8); p <= Math.max(...X) / 8; p++) for (let q = Math.floor(Math.min(...Z) / 8); q <= Math.max(...Z) / 8; q++) { const k = p * 4096 + q; let L = wet.get(k); if (!L) wet.set(k, L = []); L.push(T); } }
}
/** On the canal above the locks, between its walls. */
export function onCanal(x, z) { const L = wet?.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (L) for (const t of L) if ((t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0]) >= 0 && (t[4] - t[2]) * (z - t[3]) - (t[5] - t[3]) * (x - t[2]) >= 0 && (t[0] - t[4]) * (z - t[5]) - (t[1] - t[5]) * (x - t[4]) >= 0) return true; return false; }
export const iceHeight = () => level + LIFT;
const iceAt = (x, z) => onCanal(x, z) ? level + LIFT : NaN;
/** In the season the canal is ground like any other: land() answers with the ice. */
export function freeze(on) { FROZEN.at = on && wet ? iceAt : null; }

// ---------- the stairs: a landing over the canal's wall, then a flight as long as its height asks for
const STAIR = { half: 1.15, landing: .9, run: 1.7 }; // metres to each side, of the landing past the wall, and along for every metre down
export const stairs = () => STAIRS ??= W.stairs.map(({ name, pts }) => {
  const [a, b] = onCanal(pts[0], pts[1]) ? [[pts[2], pts[3]], [pts[0], pts[1]]] : [[pts[0], pts[1]], [pts[2], pts[3]]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let wall = 0; while (wall < L + 6 && !onCanal(a[0] + ux * wall, a[1] + uz * wall)) wall += .05;
  const ground = s => land(a[0] + ux * s, a[1] + uz * s, 0), was = FROZEN.at; FROZEN.at = null; const top = Math.max(ground(0), ground(Math.max(0, wall - .5))) + KERB + .1, foot = level + LIFT, from = wall + STAIR.landing, to = from + (top - foot) * STAIR.run; FROZEN.at = was;
  return { name, x: a[0], z: a[1], ux, uz, wall, from, to, top, foot, half: STAIR.half, yaw: Math.atan2(ux, -uz) }; }); let STAIRS = null;
/** Is this spot under or on a flight of stairs? */
export const onStairs = (x, z, more = 0) => stairs().some(s => { const dx = x - s.x, dz = z - s.z, l = dx * s.ux + dz * s.uz; return Math.abs(dz * s.ux - dx * s.uz) < s.half + more && l > s.wall - 1 && l < s.to + .3 + more; });

/** The ice one can be on: its edge, its track, and how high it lies above land(). Rinks at the very edge of the map are left out. */
export const SHEETS = [{ name: 'Rideau Canal Skateway', fr: 'Patinoire du canal Rideau', canal: true, ring: SKATEWAY, track: MIDDLE, y: 0 }, ...ARMS.map(track => ({ name: 'Rideau Canal Skateway', fr: 'Patinoire du canal Rideau', canal: true, ring: SKATEWAY, track, y: 0 })), ...W.rinks.map(points).map(ring => ({ name: 'Outdoor rink', fr: 'Patinoire extérieure', ring, track: round(ring), y: RINK }))];

/** The canal's track closest to a point: the middle of the canal, or the way across Dow's Lake. [track, metres along, metres off] */
export const canalTrack = (x, z) => SHEETS.filter(q => q.canal).map(q => [q.track, ...nearest(q.track, x, z)]).sort((a, b) => a[2] - b[2])[0];

// ---------- the changing huts: on the ice against the canal's wall (where they are mapped, moved in until they stand on it)
export const huts = () => HUTS ??= W.huts.map(points).map(r => {
  const [a, b, c] = r, one = Math.hypot(b[0] - a[0], b[1] - a[1]), two = Math.hypot(c[0] - b[0], c[1] - b[1]), [p, q] = two > one ? [b, c] : [a, b], long = Math.max(one, two), wide = Math.min(one, two), ux = (q[0] - p[0]) / long, uz = (q[1] - p[1]) / long; let x = r.reduce((s, p) => s + p[0], 0) / r.length, z = r.reduce((s, p) => s + p[1], 0) / r.length;
  const m = along(SHEETS[0].track, nearest(SHEETS[0].track, x, z)[0], {}), t = Math.sign((m.x - x) * -uz + (m.z - z) * ux), nx = -uz * t, nz = ux * t, dry = () => [-1, 1].some(i => [-1, 0, 1].some(k => !onCanal(x + nx * i * (wide / 2 + .3) + ux * k * long / 2, z + nz * i * (wide / 2 + .3) + uz * k * long / 2))); for (let i = 0; i < 60 && dry(); i++) { x += nx * .25; z += nz * .25; }
  return { x, z, ux, uz, nx, nz, long, wide, yaw: Math.atan2(nx, -nz) }; }); let HUTS = null;
export const byHut = (x, z, more = 0) => huts().some(h => Math.abs((x - h.x) * h.ux + (z - h.z) * h.uz) < h.long / 2 + .6 + more && Math.abs((x - h.x) * h.nx + (z - h.z) * h.nz) < h.wide / 2 + 1.8 + more);
/** What stands on the canal's ice and stops a skater: huts and flights of stairs, as walls [x, z, x, z]. */
export function things() { const L = [], box = (x, z, ux, uz, a, b, half) => { const p = (s, o) => [x + ux * s - uz * o, z + uz * s + ux * o], q = [p(a, -half), p(b, -half), p(b, half), p(a, half)]; q.forEach((c, i) => L.push([...c, ...q[(i + 1) % 4]])); }; for (const s of stairs()) box(s.x, s.z, s.ux, s.uz, s.wall - .3, s.to, s.half); for (const h of huts()) box(h.x, h.z, h.ux, h.uz, -h.long / 2, h.long / 2, h.wide / 2 + .4); return L; }
