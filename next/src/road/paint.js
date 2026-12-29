// Road markings the way Ontario paints them: yellow between the two directions, white dashes between lanes that go the same way, a stop bar
// across the lanes that arrive, and crosswalks as two lines, a ladder or bars. All paint is one material and one mesh per block.
// Everything here follows from the map: lanes, traffic lights, stop signs and the look of each crosswalk are OpenStreetMap's. Bike lanes: cycling.js.
import * as THREE from 'three';
import { hash } from '../data.js';
import { Grid } from '../streets.js';
import { drape, on } from '../land.js';
import { paintLanes, paintTracks } from './cycling.js';
export const WHITE = [150, 148, 140], YELLOW = [150, 96, 14]; // out of 255, as light reflected (not screen values)
const BL = 512, Y = .010;

class Buf { constructor() { this.n = 0; this.c = 4096; this.P = new Float32Array(this.c * 3); this.U = new Float32Array(this.c * 3); this.C = new Uint8Array(this.c * 4); this.I = []; }
  v(x, z, u, v, c, w, h = .05) { if (this.n === this.c) { this.c *= 2; for (const k of 'PUC') { const a = new this[k].constructor(this[k].length * 2); a.set(this[k]); this[k] = a; } } const n = this.n++; this.P[n * 3] = x; this.P[n * 3 + 1] = this.y; this.P[n * 3 + 2] = z; this.U[n * 3] = u; this.U[n * 3 + 1] = v * h; this.U[n * 3 + 2] = h; this.C[n * 4] = c[0]; this.C[n * 4 + 1] = c[1]; this.C[n * 4 + 2] = c[2]; this.C[n * 4 + 3] = w * 255; return n; } }
export class Paint {
  constructor() { this.b = new Map(); this.up = 0; this.lift = 0; } // up: 1 for paint on a bridge; lift: how far above the street it lies, on a path beside it
  at(x, z) { const k = Math.floor(x / BL) + ',' + Math.floor(z / BL) + (this.up ? 'up' : ''); let b = this.b.get(k); if (!b) { this.b.set(k, b = new Buf()); b.up = this.up; } b.y = Y + this.lift; return b; }
  /** A straight mark centred on x, z: `len` metres along (dx, dz) and `wid` across. wear: .15 fresh to .5 nearly gone. */
  mark(x, z, dx, dz, len, wid, c = WHITE, wear = .3) { const b = this.at(x, z), l = len / 2, h = wid / 2, o = b.v(x - dx * l + dz * h, z - dz * l - dx * h, 0, -1, c, wear, h); b.v(x + dx * l + dz * h, z + dz * l - dx * h, len, -1, c, wear, h); b.v(x + dx * l - dz * h, z + dz * l + dx * h, len, 1, c, wear, h); b.v(x - dx * l - dz * h, z - dz * l + dx * h, 0, 1, c, wear, h); b.I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  bar(x1, z1, x2, z2, wid, c, wear) { const L = Math.hypot(x2 - x1, z2 - z1); if (L > .02) this.mark((x1 + x2) / 2, (z1 + z2) / 2, (x2 - x1) / L, (z2 - z1) / L, L, wid, c, wear); }
  /** A line that follows flat points [x, z, ...], shifted sideways by off (plus is right). */
  line(p, off, wid, c = WHITE, wear = .3, from = 0, to = p.length / 2 - 1) { if (to <= from) return; const b = this.at(p[from * 2], p[from * 2 + 1]); let s = 0, o = 0; for (let k = from; k <= to; k++) { const a = Math.max(from, k - 1), q = Math.min(to, k + 1); let x1 = p[k * 2] - p[a * 2], z1 = p[k * 2 + 1] - p[a * 2 + 1], x2 = p[q * 2] - p[k * 2], z2 = p[q * 2 + 1] - p[k * 2 + 1]; const l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2); if (l1 < 1e-5) { x1 = x2; z1 = z2; } if (l2 < 1e-5) { x2 = x1; z2 = z1; } const m1 = Math.hypot(x1, z1) || 1, m2 = Math.hypot(x2, z2) || 1; let nx = -(z1 / m1 + z2 / m2), nz = x1 / m1 + x2 / m2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const cs = 1 / Math.max(.5, nx * -z1 / m1 + nz * x1 / m1); s += l1; const A = (off - wid / 2) * cs, B = (off + wid / 2) * cs; o = b.v(p[k * 2] + nx * A, p[k * 2 + 1] + nz * A, s, -1, c, wear, wid / 2); b.v(p[k * 2] + nx * B, p[k * 2 + 1] + nz * B, s, 1, c, wear, wid / 2); if (k > from) b.I.push(o - 2, o - 1, o, o, o - 1, o + 1); } }
  build(mat, group) { const out = []; for (const b of this.b.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.P.slice(0, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.n * 4).fill(127), 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(b.U.slice(0, b.n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(b.C.slice(0, b.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(b.n > 65535 ? new Uint32Array(b.I) : new Uint16Array(b.I), 1)); const d = on(b.up, () => drape(g)); d.computeBoundingSphere(); const m = new THREE.Mesh(d, mat); m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false; group.add(m); out.push(m); } this.b = null; return out; }
}

/** Goes `d` metres along from s on street e (way: 1 or -1), on through plain joints between two pieces. Null at a junction or the end. */
export function follow(S, e, s, way, d, o = {}) { s += way * d; for (let k = 0; k < 9; k++) { const L = S.len[e], past = s < 0 ? -s : s > L ? s - L : 0; if (!past) { S.at(e, s, o); if (way < 0) { o.dx = -o.dx; o.dz = -o.dz; } o.e = e; o.s = s; o.way = way; return o; } const v = s < 0 ? S.a[e] : S.b[e], n = S.adj[v]; if (n.length !== 2) return null; const f = n[0] === e ? n[1] : n[0]; if (f === e) return null; if (S.a[f] === v) { way = 1; s = past; } else { way = -1; s = S.len[f] - past; } e = f; } return null; }

const DASH = [3, 9], EDGE = .3; // metres painted and left out between lanes; how far a line across the street stays from the curb

/** Which crosswalks lie on which street, and which streets, crosswalks and stop bars belong to which block of the city (key: where the middle lies). Asked once. */
export function sort(S, cross, stops, key) {
  const on = new Map(), at = new Map(), o = {}, by = (x, z) => { const k = key(x, z); if (!at.has(k)) at.set(k, { edges: [], cross: [], stops: [] }); return at.get(k); };
  for (const c of cross) { const q = S.nearest(c.x, c.z, 6, 7); c.up = q ? S.up[q.e] : 0; if (q) { if (!on.has(q.e)) on.set(q.e, []); on.get(q.e).push(q.s); } by(c.x, c.z).cross.push(c); }
  for (let e = 0; e < S.n; e++) { S.at(e, S.len[e] / 2, o); by(o.x, o.z).edges.push(e); } for (let i = 0; i < stops.length; i += 7) by(stops[i], stops[i + 1]).stops.push(stops.subarray(i, i + 7)); return { on, at };
}
/** Everything painted in one block that follows from the map. sorted: from sort(), k: the block's name there, near(x, z): whether a crosswalk is within 4 m. */
export function* markings({ S, sp, trim, sorted, k, near }) {
  const P = new Paint(), { on } = sorted, { edges, cross, stops } = sorted.at.get(k) || { edges: [], cross: [], stops: [] }, o = {};
  const age = (e, k = 0) => .20 + .17 * hash(S.name[e] || e, 61 + k), dash = (p, off, wear) => { let next = 0, s = 0; for (let k = 2; k < p.length; k += 2) { const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, L = Math.hypot(dx, dz); if (L < 1e-4) continue; while (next + DASH[0] <= s + L + .01) { const t = Math.max(0, next + DASH[0] / 2 - s) / L; P.mark(ax + dx * t - dz / L * off, az + dz * t + dx / L * off, dx / L, dz / L, DASH[0], .11, WHITE, wear); next += DASH[0] + DASH[1]; } s += L; if (next < s) next = s; } };
  // ---- crosswalks, from curb to curb the way people walk, which isn't always square to the street
  cross.forEach(c => {
    const kind = c.look; P.up = c.up; const wear = .18 + .18 * hash(Math.round(c.x), 64);
    let ax = Math.cos(c.way), az = Math.sin(c.way); const nx = -c.s, nz = c.c, across = ax * nx + az * nz; if (Math.abs(across) < .5) { ax = nx; az = nz; } else if (across < 0) { ax = -ax; az = -az; } const sin = Math.abs(ax * nx + az * nz), lo = -(c.side[0]?.t ?? c.w / 2) / sin + EDGE, hi = (c.side[1]?.t ?? c.w / 2) / sin - EDGE, m = (lo + hi) / 2, len = hi - lo; if (len < 2) return;
    const at = (u, v) => [c.x + ax * u + c.c * v, c.z + az * u + c.s * v], W = kind === 2 ? 0 : 1.4; // half the space between the two lines
    if (kind < 2) for (const v of [-W, W]) { const [x, z] = at(m, v); P.mark(x, z, ax, az, len, .15, WHITE, wear); }
    if (kind > 0) { const n = Math.max(2, Math.round(len / 1.2)), st = len / n; for (let k = 0; k < n; k++) { const [x, z] = at(lo + st * (k + .5), 0); P.mark(x, z, c.c, c.s, 2.7, .55, WHITE, wear + .05 * hash(k, Math.round(c.z))); } }
  });
  // ---- lines along the street, between the stop bars at its two ends and never through a crosswalk
  yield; let done = 0; for (const e of edges) {
    if (++done % 12 === 0) yield; const r = S.rank[e], L = S.len[e]; const bikes = S.bike[e * 4 + 2] || S.bike[e * 4 + 3]; if (r > 5 && !bikes) continue; P.up = S.up[e]; const [n, lw] = S.ways(e), [A, B] = S.span(e), mid = (A + B) / 2, one = S.one[e], both = !one && r < 4 && B - A > 6; if (!both && n < 2 && !bikes) continue;
    const gaps = (on.get(e) || []).slice().sort((a, b) => a - b), pieces = []; let a = trim[e * 2]; for (const s of [...gaps, 1e9]) { const b = Math.min(L - trim[e * 2 + 1], s - 2.6); if (b - a > 2.5) pieces.push([a, b]); a = Math.max(a, s + 2.6); }
    for (const [a, b] of pieces) { const p = cutLine(S.pts.of(e), a, b); if (!p) continue; if (both) for (const off of n > 1 ? [-.12, .12] : [0]) P.line(p, mid + off, .11, YELLOW, age(e)); if (one) for (let i = 1; i < n; i++) dash(p, mid + (i - n / 2) * lw, age(e, 2)); else for (let i = 1; i < n; i++) { dash(p, mid + i * lw, age(e, 2)); dash(p, mid - i * lw, age(e, 2)); } if (bikes) paintLanes(P, S, e, p, a, age(e, 3)); }
  }
  // ---- stop bars, over the half of the street that arrives
  for (const [x, z, yaw, w, e] of stops) { const dx = Math.cos(yaw), dz = Math.sin(yaw), q = S.at(e, S.along(e, x, z), o), d = q.dx * dx + q.dz * dz < 0 ? -1 : 1, [A, B] = S.span(e), b = d > 0 ? B : -A, a = d > 0 ? A : -B, bar = (lo, hi) => { const m = (lo + hi) / 2; if (hi - lo > .8) P.mark(x - dz * m, z + dx * m, -dz, dx, hi - lo, .45, WHITE, age(e, 5)); }; if (S.rank[e] > 6) continue; P.up = S.up[e]; bar(S.one[e] ? a + EDGE : (a + b) / 2 + .15, b - EDGE); if (b < w / 2 - 1) bar(b + .5, w / 2 - EDGE); }
  highway(P, sp);
  yield; paintTracks(P, sp, near, S); yield;
  return P;
}
/** The lines of the highways: every one is a line of its own with a style (next/tools/highway.py). 0 the yellow edge, 1 the white one, 2 between the lanes, 3 beside a lane that ends or leaves, 4 a stroke in the wedge where a ramp leaves, 5 where a ramp waits for a street. Lengths and widths follow Ontario's usual ones. */
function highway(P, sp) {
  const H = sp.lines('hwy'), q = sp.get('hwyat'), on = [[YELLOW, .13, 0, 0], [WHITE, .13, 0, 0], [WHITE, .11, 3, 9], [WHITE, .2, 3, 3], [WHITE, .22, 0, 0], [WHITE, .45, 0, 0]]; if (!H?.n) return;
  for (let i = 0; i < H.n; i++) { const p = H.of(i), [hex, w, len, gap] = on[q[i * 2]], wear = .46 + .06 * hash(i, 31) /* (.3 more: a road that is ploughed well, see PAINT in shade.js) */; P.up = q[i * 2 + 1]; if (!len) { P.line(p, 0, w, hex, wear); continue; } let L = 0; for (let k = 2; k < p.length; k += 2) L += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); for (let s = gap / 2; s + len / 2 < L; s += len + gap) { const c = cutLine(p, s, Math.min(L, s + len)); if (c) P.line(c, 0, w, hex, wear); } }
}
/** The piece of a flat polyline between two distances. */
export function cutLine(p, a, b) { if (b - a < 1) return null; const out = []; let s = 0; for (let k = 2; k < p.length; k += 2) { const x = p[k - 2], z = p[k - 1], dx = p[k] - x, dz = p[k + 1] - z, L = Math.hypot(dx, dz); if (L < 1e-6) continue; const e = s + L; if (e > a && s < b) { const t0 = Math.max(0, (a - s) / L), t1 = Math.min(1, (b - s) / L); if (!out.length) out.push(x + dx * t0, z + dz * t0); out.push(x + dx * t1, z + dz * t1); } s = e; } return out.length > 3 ? out : null; }
