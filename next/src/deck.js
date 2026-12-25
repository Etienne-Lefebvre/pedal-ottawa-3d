// Bridges: a second level over the ground, for the rider, the cars, the people and everything that stands on them. Numbers only here; what is drawn is in deck-shapes.js.
// Outlines come from OpenStreetMap and the City, heights from the federal survey (next/tools/build_map.py, ground.mjs). The deck is level from side to side.
import * as THREE from 'three';
import { land, GRID, GRID2 } from './land.js';
import { MIDDLE, along, nearest } from './canal.js';
export const HEAD = 2.3; // headroom somebody needs to pass; where there is less, the bridge stands on solid ground
export const RAIL = 1.1; // height of the railings and walls beside a deck
const STEP = .3; // a deck that lies this much higher than the ground beside it needs a railing
let D = null; // { list, rims, box, map, w, h, x0, z0 }

/** Reads the outlines from ground.json. */
export function readDecks(gp) {
  const H = gp.head, [x0, z0, x1, z1] = H.bounds, w = Math.ceil(x1 - x0), h = Math.ceil(z1 - z0), map = new Uint8Array(w * h), R = gp.lines('rim'), of = gp.get('rimof'), rims = [];
  for (let i = 0; i < R.n; i++) { const p = R.of(i); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < p.length; k += 2) { a = Math.min(a, p[k]); c = Math.max(c, p[k]); b = Math.min(b, p[k + 1]); d = Math.max(d, p[k + 1]); } rims.push({ p, n: of[i], a, b, c, d }); }
  D = { list: H.decks.map((q, n) => ({ ...q, n })), rims, map, w, h, x0, z0 };
  for (let n = 0; n < H.decks.length; n++) { const L = rims.filter(r => r.n === n); for (let j = Math.max(0, Math.floor(Math.min(...L.map(r => r.b)) - z0)); j <= Math.min(h - 1, Math.max(...L.map(r => r.d)) - z0); j++) { const z = z0 + j + .5, X = []; for (const { p } of L) for (let k = 2; k < p.length; k += 2) if (p[k - 1] > z !== p[k + 1] > z) X.push(p[k - 2] + (p[k] - p[k - 2]) * (z - p[k - 1]) / (p[k + 1] - p[k - 1])); X.sort((a, b) => a - b); for (let k = 1; k < X.length; k += 2) for (let i = Math.max(0, Math.ceil(X[k - 1] - x0 - .5)); i <= Math.min(w - 1, X[k] - x0 - .5); i++) map[j * w + i] = n + 1; } }
  for (const { p } of rims) for (let k = 2; k < p.length; k += 2) { const L = Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]), m = Math.ceil(L * 2) || 1; for (let q = 0; q <= m; q++) { const i = Math.floor(p[k - 2] + (p[k] - p[k - 2]) * q / m - x0), j = Math.floor(p[k - 1] + (p[k + 1] - p[k - 1]) * q / m - z0); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && j + b >= 0 && i + a < w && j + b < h) map[(j + b) * w + i + a] = 255; } }
}
/** The bridge at x, z: its number from 1 on, or 0. */
export function deckAt(x, z) {
  if (!D) return 0; const i = Math.floor(x - D.x0), j = Math.floor(z - D.z0); if (i < 0 || j < 0 || i >= D.w || j >= D.h) return 0; const m = D.map[j * D.w + i]; if (m < 255) return m;
  let c = false, n = 0; for (const r of D.rims) { if (x < r.a || x > r.c || z < r.b || z > r.d) continue; const p = r.p; for (let k = 2; k < p.length; k += 2) if (p[k - 1] > z !== p[k + 1] > z && x < p[k - 2] + (p[k] - p[k - 2]) * (z - p[k - 1]) / (p[k + 1] - p[k - 1])) { c = !c; n = r.n + 1; } } return c ? n : 0;
}
/** How far the deck lies above the ground. */
export const rise = (x, z) => land(x, z, 1) - land(x, z, 0);
/** Which level somebody is on: beside the bridges there is only one, and on or under them it stays what it was. A deck begins where the ground meets it. */
export const levelAt = (x, z, up) => !deckAt(x, z) ? 0 : up ? 1 : rise(x, z) < .8 ? 1 : 0;
/** Does this line touch a street on a wall? Whoever is up there meets the buildings beside it as well: they stand on the ground behind the wall. */
export function onClosed(a, b, c, d) { const n = Math.ceil(Math.hypot(c - a, d - b)) || 1; for (let i = 0; i <= n; i++) { const k = deckAt(a + (c - a) * i / n, b + (d - b) * i / n); if (k && D.list[k - 1].closed) return true; } return false; }
/** What is `up` for something put down here from above. */
export const topAt = (x, z) => deckAt(x, z) ? 1 : 0;
export const allDecks = () => D.list;
/** The rise that leaves enough headroom under bridge n (from 0). */
export const need = n => D.list[n].closed ? 99 : D.list[n].slab + HEAD; // (a closed one is a street on a wall: nothing is under it)

/** Every edge of every bridge in pieces of about 1 m: f(deck, a, b, outward, rise at a, rise at b, metres along). Points outside the map are left out. */
export function alongRims(f, box) {
  for (const { p, n, a: A, b: B, c: C, d: E } of D.rims) { if (box && (A > box[2] || C < box[0] || B > box[3] || E < box[1])) continue; let s = 0; for (let k = 2; k < p.length; k += 2) { const x = p[k - 2], z = p[k - 1], X = p[k], Z = p[k + 1], L = Math.hypot(X - x, Z - z); if (L < 1e-3) continue; const m = Math.max(1, Math.round(L)), o = [(Z - z) / L, (x - X) / L]; if (box && (Math.max(x, X) < box[0] || Math.min(x, X) > box[2] || Math.max(z, Z) < box[1] || Math.min(z, Z) > box[3])) { s += L; continue; } let a = [x, z], ra = side(x, z, o); for (let q = 1; q <= m; q++) { const b = [x + (X - x) * q / m, z + (Z - z) * q / m], rb = side(...b, o); if (!box || within(box, a[0], a[1])) f(D.list[n], a, b, o, ra, rb, s + L * (q - 1) / m, L / m); a = b; ra = rb; } s += L; } }
}
/** Does x, z belong to this block? */
export const within = (box, x, z) => x >= box[0] && x < box[2] && z >= box[1] && z < box[3];
const side = (x, z, o) => land(x, z, 1) - land(x + o[0] * .3, z + o[1] * .3, 0);
/** The line on the ground under each bridge where the headroom becomes too little, as pieces { n, a, b } with the room on the left of a to b. */
export function footLines() {
  if (footLines.all) return footLines.all; const out = footLines.all = [], G = GRID, H = GRID2.heights, h = G.heights, C = G.cols, c = G.cell; for (const d of D.list) { const L = D.rims.filter(r => r.n === d.n), lim = need(d.n), x0 = Math.min(...L.map(r => r.a)), x1 = Math.max(...L.map(r => r.c)), z0 = Math.min(...L.map(r => r.b)), z1 = Math.max(...L.map(r => r.d));
    for (let j = Math.max(0, Math.floor((z0 - G.minZ) / c)); j <= Math.min(G.rows - 2, (z1 - G.minZ) / c); j++) for (let i = Math.max(0, Math.floor((x0 - G.minX) / c)); i <= Math.min(C - 2, (x1 - G.minX) / c); i++) for (const T of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) {
      const P = T.map(([a, b]) => { const k = (j + b) * C + i + a; return [G.minX + (i + a) * c, G.minZ + (j + b) * c, H[k] - h[k] - lim]; }), Q = []; for (let k = 0; k < 3; k++) { const p = P[k], q = P[(k + 1) % 3]; if (p[2] > 0 !== q[2] > 0) { const t = p[2] / (p[2] - q[2]); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } if (Q.length !== 2) continue;
      const w = P.find(p => p[2] > 0); let [a, b] = Q; if ((b[0] - a[0]) * (w[1] - a[1]) - (b[1] - a[1]) * (w[0] - a[0]) < 0) [a, b] = [b, a]; for (const [u, v] of inside(a, b, d.n)) out.push({ n: d.n, a: u, b: v }); } } return out;
}
/** The parts of a line that lie under bridge n. */
function inside(a, b, n) { const dx = b[0] - a[0], dz = b[1] - a[1], T = [0, 1]; for (const r of D.rims) if (r.n === n) for (let k = 2; k < r.p.length; k += 2) { const p = r.p, ex = p[k] - p[k - 2], ez = p[k + 1] - p[k - 1], q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const t = ((p[k - 2] - a[0]) * ez - (p[k - 1] - a[1]) * ex) / q, u = ((p[k - 2] - a[0]) * dz - (p[k - 1] - a[1]) * dx) / q; if (t > 0 && t < 1 && u >= 0 && u <= 1) T.push(t); } T.sort((x, y) => x - y); const out = []; for (let k = 1; k < T.length; k++) { const m = (T[k] + T[k - 1]) / 2; if (T[k] - T[k - 1] > 1e-4 && deckAt(a[0] + dx * m, a[1] + dz * m) === n + 1) out.push([[a[0] + dx * T[k - 1], a[1] + dz * T[k - 1]], [a[0] + dx * T[k], a[1] + dz * T[k]]]); } return out; }
/** Walls for the street network: railings stop those on a bridge; what carries it stops those below. */
export function deckWalls(S, gp) {
  alongRims((d, a, b, o, ra, rb) => { const r = Math.max(ra, rb); if (r > STEP) /* the same rule draws the railing */ S.wall(...a, ...b, 1); if (r > (d.closed ? STEP : .45) && Math.min(ra, rb) < need(d.n)) S.wall(...a, ...b, 0); }); for (const { a, b } of footLines()) S.wall(...a, ...b, 0);
  for (const q of piers(gp)) for (let k = 0; k < 4; k++) S.wall(...q.ring[k], ...q.ring[(k + 1) % 4], 0);
}
/** The piers: rectangles under the decks. Where they stand is a guess: no data has them. */
export function piers(gp) { if (piers.all) return piers.all; const P = gp.get('pier'), out = piers.all = []; for (let i = 0; i < P.length; i += 5) { let [n, x, z, a, w] = P.subarray(i, i + 5); const t = .55, [m, off] = nearest(MIDDLE, x, z), o = along(MIDDLE, m, {}); if (off < o.half + 5) { /* in the canal they follow the water, as far as the deck above lets them */ let d = Math.atan2(o.dz, o.dx) - a - Math.PI / 2; d = Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2; d = Math.max(-1, Math.min(1, d)); a += d; w = w / Math.cos(d) - t * Math.tan(Math.abs(d)); } const c = Math.cos(a), s = Math.sin(a); out.push({ n, x, z, a, w, ring: [[-t, -w], [t, -w], [t, w], [-t, w]].map(([u, v]) => [x + c * u - s * v, z + s * u + c * v]) }); } return out; }
export { STEP };

/** For the light: how high the deck lies above the ground (two bytes for 0 to 32 m) and how much it covers, for a map of W x H spots of `res` metres from x0, z0. */
export function deckPicture(x0, z0, W, H, res) {
  const a = new Uint8Array(W * H * 4), c = new Float32Array(W * H), at = (i, j) => [x0 + (i + .5) * res, z0 + (j + .5) * res]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, z] = at(i, j); let n = 0; for (const [u, v] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) n += deckAt(x + u * res, z + v * res) ? .25 : 0; c[j * W + i] = n; }
  for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { let near = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) near = Math.max(near, c[(j + v) * W + i + u]); if (!near) continue; const [x, z] = at(i, j), h = Math.max(0, Math.min(65535, Math.round(rise(x, z) / 32 * 65535))), k = (j * W + i) * 4; a[k] = h >> 8; a[k + 1] = h & 255; a[k + 2] = c[j * W + i] * 255; }
  const p = new THREE.DataTexture(a, W, H); p.needsUpdate = true; return p;
}
