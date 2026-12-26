// The street network: where you are, what it is called, what is solid, and what surface is under the wheel.
import { hash } from './data.js';
import { KERB } from './ground.js';
import { LEVEL } from './land.js';
import { deckWalls, levelAt, onClosed, topAt } from './deck.js';
// OpenStreetMap knows a neighbourhood only as a point. Its name is on the street sign this near to it, in metres, and nowhere else: farther away it would often be the wrong one, and the sign says Ottawa
const REACH = { Centretown: 480, 'Byward Market': 290, Lowertown: 260, 'Sandy Hill': 480, 'Golden Triangle': 260 };
const C = 24, key = (i, j) => i * 73856 + j;
class Grid { constructor(c = C) { this.c = c; this.m = new Map(); } cell(x, z) { return this.m.get(key(Math.floor(x / this.c), Math.floor(z / this.c))); }
  add(v, x1, z1, x2, z2) { const c = this.c; for (let i = Math.floor(Math.min(x1, x2) / c); i <= Math.floor(Math.max(x1, x2) / c); i++) for (let j = Math.floor(Math.min(z1, z2) / c); j <= Math.floor(Math.max(z1, z2) / c); j++) { const k = key(i, j); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v); } }
  tight() { for (const [k, a] of this.m) this.m.set(k, a.slice()); }
  near(x, z, r) { const c = this.c, L = [], i1 = Math.floor((x + r) / c), j0 = Math.floor((z - r) / c), j1 = Math.floor((z + r) / c); for (let i = Math.floor((x - r) / c); i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this.m.get(key(i, j)); if (a) for (let k = 0; k < a.length; k++) L.push(a[k]); } return L; } }
/** Writes v into every spot of a picture of 512 x 512 whose middle lies in the triangle. */
function fill(r, ax, az, bx, bz, cx, cz, v) {
  const lo = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .5)), hi = Math.min(511, Math.floor(Math.max(az, bz, cz) - .5));
  for (let j = lo; j <= hi; j++) { const z = j + .5; let x0 = 1e9, x1 = -1e9, x; if (az <= z !== bz <= z) { x = ax + (bx - ax) * (z - az) / (bz - az); if (x < x0) x0 = x; if (x > x1) x1 = x; } if (bz <= z !== cz <= z) { x = bx + (cx - bx) * (z - bz) / (cz - bz); if (x < x0) x0 = x; if (x > x1) x1 = x; } if (cz <= z !== az <= z) { x = cx + (ax - cx) * (z - cz) / (az - cz); if (x < x0) x0 = x; if (x > x1) x1 = x; }
    const p = Math.max(0, Math.ceil(x0 - .5)), q = Math.min(511, Math.floor(x1 - .5)); if (p <= q) r.fill(v, j * 512 + p, j * 512 + q + 1); }
}
export { Grid };

export class Streets {
  constructor(pack, ground, gp) {
    this.names = pack.head.names; this.looks = pack.head.looks; this.hoods = pack.head.hoods; this.nodes = pack.get('nodes'); this.pts = pack.lines('edge'); const E = this.edges = pack.get('edges'), n = this.n = E.length / 8;
    this.a = new Int32Array(n); this.b = new Int32Array(n); this.name = new Int32Array(n); this.rank = new Uint8Array(n); this.one = new Uint8Array(n); this.w = new Float32Array(n); this.len = new Float32Array(n); this.speed = new Uint8Array(n); /* 1: this street is a bridge */ this.up = new Uint8Array(n); this.lanes = pack.get('lanes'); /* 1: a road for buses alone */ this.busway = pack.get('busway'); this.bike = pack.get('bike'); /* paths that run through a building, and how wide they are, in 10 cm */ this.arch = pack.lines('arch'); this.archw = pack.get('archw'); this.adj = Array.from({ length: this.nodes.length / 2 }, () => []); this.grid = new Grid(); this.segs = [];
    for (let e = 0; e < n; e++) { [this.a[e], this.b[e], this.name[e], this.rank[e], this.one[e]] = E.subarray(e * 8, e * 8 + 5); this.w[e] = E[e * 8 + 5] / 10; this.up[e] = E[e * 8 + 6]; this.speed[e] = E[e * 8 + 7]; const p = this.pts.of(e); let s = 0; for (let k = 0; k < p.length / 2 - 1; k++) { const x1 = p[k * 2], z1 = p[k * 2 + 1], x2 = p[k * 2 + 2], z2 = p[k * 2 + 3], L = Math.hypot(x2 - x1, z2 - z1); if (L > 1e-3) { this.grid.add(this.segs.length, x1, z1, x2, z2); this.segs.push([e, x1, z1, x2, z2, L, s]); } s += L; } this.len[e] = s; this.adj[this.a[e]].push(e); this.adj[this.b[e]].push(e); }
    const W = pack.lines('walk'), wn = pack.get('walkname'), wa = pack.get('walkat'); this.wgrid = new Grid(); this.wsegs = []; for (let i = 0; i < W.n; i++) { const p = W.of(i); for (let k = 0; k < p.length / 2 - 1; k++) { this.wgrid.add(this.wsegs.length, p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3]); this.wsegs.push([wn[i], p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3], (wa[i * 2] || 0) / 10, wa[i * 2 + 1] || 0]); } }
    // what is solid, once for the ground and once for the bridges
    this.levels = [200000, 40000].map(n => ({ solid: new Grid(12), sw: new Float64Array(n), ns: 0, posts: new Grid(12) })); const wall = this.wall = (a, b, c, d, up = LEVEL) => { const V = this.levels[up ? 1 : 0], n = V.ns++; V.solid.add(n, a, b, c, d); if (n * 4 + 4 > V.sw.length) { const o = V.sw; V.sw = new Float64Array(Math.ceil(o.length * 1.25) >> 2 << 2); V.sw.set(o); } const w = V.sw, q = n * 4; w[q] = a; w[q + 1] = b; w[q + 2] = c; w[q + 3] = d; };
    { const L = gp.lines('bank'), open = gp.get('bankopen'); for (let i = 0; i < L.n; i++) if (!open[i]) /* a street may cross the water's edge */ { const p = L.of(i); for (let q = 0; q < p.length / 2 - 1; q++) wall(p[q * 2], p[q * 2 + 1], p[q * 2 + 2], p[q * 2 + 3]); } }
    this.rails = new Grid(12); this.track = [];
    this.g = ground; this.rasters = new Map(); const s = pack.get('signals'); this.sig = new Map(); for (let i = 0; i < s.length; i += 4) { const e = s[i + 3]; if (!this.sig.has(e)) this.sig.set(e, []); this.sig.get(e).push([s[i], s[i + 1], s[i + 2]]); } this.phases([...this.sig.values()].flat()); const line = (e, x, z, y) => { const q = this.along(e, x, z), o = this.at(e, q); return { s: q, g: this.group(y, x, z), d: o.dx * Math.cos(y) + o.dz * Math.sin(y) < 0 ? -1 : 1 }; };
    for (const [e, L] of this.sig) this.sig.set(e, L.map(q => line(e, ...q))); // d: 1 for those who drive along the street as it is drawn, -1 for those who come the other way
    this.halt = new Map(); const b = gp.get('stops'); for (let i = 0; i < b.length; i += 7) if (b[i + 6] === 2) { const e = b[i + 4]; if (!this.halt.has(e)) this.halt.set(e, []); this.halt.get(e).push(line(e, b[i], b[i + 1], b[i + 2])); } deckWalls(this, gp);
  }
  /** The walls of buildings that have just been built: x, z, x, z ... */
  solids(walls) { for (let i = 0; i < walls.length; i += 4) { const a = walls[i], b = walls[i + 1], c = walls[i + 2], d = walls[i + 3]; this.wall(a, b, c, d, 0); if (onClosed(a, b, c, d)) this.wall(a, b, c, d, 1); } }
  /** The tracks of the light rail in a block. */
  tracks(T) { for (let i = 0; i < T.n; i++) { const p = T.of(i); for (let q = 0; q < p.length / 2 - 1; q++) { this.rails.add(this.track.length, p[q * 2], p[q * 2 + 1], p[q * 2 + 2], p[q * 2 + 3]); this.track.push([p[q * 2], p[q * 2 + 1], p[q * 2 + 2], p[q * 2 + 3]]); } } }
  /** What is solid on one level. */
  on(up = LEVEL) { return this.levels[up ? 1 : 0]; }
  get solid() { return this.on().solid; } get posts() { return this.on().posts; }
  along(e, x, z) { const p = this.pts.of(e); let s = 0, best = 0, bd = 1e9; for (let k = 0; k < p.length / 2 - 1; k++) { const ax = p[k * 2], az = p[k * 2 + 1], dx = p[k * 2 + 2] - ax, dz = p[k * 2 + 3] - az, L = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; best = s + t * L; } s += L; } return best; }
  at(e, s, o = {}) { const p = this.pts.of(e), n = p.length / 2; for (let k = 0; k < n - 1; k++) { const dx = p[k * 2 + 2] - p[k * 2], dz = p[k * 2 + 3] - p[k * 2 + 1], L = Math.hypot(dx, dz); if (s <= L || k === n - 2) { const t = L ? Math.min(1.2, s / L) : 0; o.x = p[k * 2] + dx * t; o.z = p[k * 2 + 1] + dz * t; o.dx = L ? dx / L : 1; o.dz = L ? dz / L : 0; return o; } s -= L; } return o; }
  /** The nearest street, of rank `max` or wider, that leads where one looks. `ok(x, z)` may refuse a place. */
  /** The pathway with a name that is closest to a spot: where on it, which way it runs, how wide it is, and on which level. */
  pathway(x, z, r = 60, ok) { let b = null, bd = r; for (const i of this.wgrid.near(x, z, r)) { const [, ax, az, cx, cz, w, up] = this.wsegs[i]; if (!w) continue; const dx = cx - ax, dz = cz - az, L = Math.hypot(dx, dz); if (L < .01) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd && (!ok || ok(px, pz))) { bd = d; b = { x: px, z: pz, dx: dx / L, dz: dz / L, d, w, up }; } } return b; }
  nearest(x, z, r = 30, max = 7, yaw, ok) { let b = null, bd = r; for (const i of this.grid.near(x, z, r)) { const g = this.segs[i]; if (this.rank[g[0]] > max || (yaw !== undefined && this.one[g[0]] && Math.sin(yaw) * (g[3] - g[1]) - Math.cos(yaw) * (g[4] - g[2]) < 0)) continue; const dx = g[3] - g[1], dz = g[4] - g[2], t = Math.max(0, Math.min(1, ((x - g[1]) * dx + (z - g[2]) * dz) / (g[5] * g[5]))), px = g[1] + dx * t, pz = g[2] + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd && (!ok || ok(px, pz))) { bd = d; b = { e: g[0], s: g[6] + t * g[5], x: px, z: pz, dx: dx / g[5], dz: dz / g[5], d }; } } return b; }
  where(x, z, fx, fz) {
    let nm = 0, bd = 26; for (const i of this.grid.near(x, z, 26)) { const g = this.segs[i], q = this.name[g[0]]; if (!q) continue; const d = Math.max(0, seg(x, z, g[1], g[2], g[3], g[4]) - this.w[g[0]] / 2 + .5); if (d < bd) { bd = d; nm = q; } } for (const i of this.wgrid.near(x, z, 14)) { const g = this.wsegs[i], d = seg(x, z, g[1], g[2], g[3], g[4]) - .5; if (d < bd - .3 && d < 10) { bd = d; nm = g[0]; } }
    let cross = 0, cd = 170; for (const i of this.grid.near(x, z, 170)) { const g = this.segs[i], q = this.name[g[0]]; if (!q || q === nm || this.rank[g[0]] > 6) continue; const mx = (g[1] + g[3]) / 2 - x, mz = (g[2] + g[4]) / 2 - z, d = Math.hypot(mx, mz), f = (mx * fx + mz * fz) / (d || 1), c = d * (1.35 - f * .5); if (c < cd && this.touches(g[0], nm)) { cd = c; cross = q; } }
    let h = '', hd = 1; for (const q of this.hoods) { const d = Math.hypot(q[0] - x, q[1] - z) / (REACH[q[2]] ?? 300); if (d < hd) { hd = d; h = q[2]; } } return { street: nm ? this.names[nm - 1] : '', cross: cross ? this.names[cross - 1] : '', hood: h };
  }
  /** What street e leaves to cars, in metres to the right of its line as it is drawn: from, to. The rest are bike lanes. */
  span(e) { const w = this.w[e] / 2, b = this.bike; return [b[e * 4] / 10 - w, w - b[e * 4 + 1] / 10]; }
  /** Lanes one way on street e, and how wide each is. A third lane of a two-way street is for turning, and nobody drives in it. */
  ways(e) { const [a, b] = this.span(e), W = b - a, one = this.one[e], n = b - a < this.w[e] ? Math.max(1, Math.min(this.lanes[e] || 1, Math.floor(W / 2.6))) : Math.max(1, this.lanes[e] || 1), k = one ? n : Math.max(1, Math.floor(n / 2)); return [k, Math.min(3.7, W / (one ? k : Math.max(2, n)))]; }
  /** Streets that cross at a slant: which of the two directions a street belongs to is asked per junction, not by the compass, or two sides of one street could get different lights. lines: the stop lines, [x, z, compass way of the traffic]. */
  phases(lines) {
    const n = lines.length, of = lines.map((_, i) => i), top = i => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.hypot(lines[i][0] - lines[j][0], lines[i][1] - lines[j][1]) < 38) of[top(i)] = top(j);
    const by = new Map(); lines.forEach(([, , y], i) => { const k = top(i), o = by.get(k) || [0, 0]; o[0] += Math.sin(y * 4); o[1] += Math.cos(y * 4); by.set(k, o); }); this.turned = new Grid(48); lines.forEach(([x, z], i) => { const [s, c] = by.get(top(i)); this.turned.add({ x, z, a: Math.atan2(s, c) / 4 }, x, z, x, z); }); // a: how far the crossing is turned from the compass, at most 45 degrees
  }
  /** 0 or 1: which of the two directions of the junction at x, z the way yaw belongs to. */
  group(yaw, x, z) { let a = 0, bd = 45; for (const o of this.turned.near(x, z, 45)) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; a = o.a; } } return greenGroup(yaw - a); }
  touches(e, nm) { for (const v of [this.a[e], this.b[e]]) for (const q of this.adj[v]) if (this.name[q] === nm) return true; return false; }
  post(x, z, r, up) { this.on(up).posts.add([x, z, r], x - r, z - r, x + r, z + r); }
  /** One wall, as [x, z, x, z]. */
  side(i, up) { const w = this.on(up).sw, o = i * 4; return [w[o], w[o + 1], w[o + 2], w[o + 3]]; }
  /** Everything is in place: the lists give back the room they kept for growing. */
  tight() { for (const V of this.levels) { V.sw = V.sw.slice(0, V.ns * 4 + 4000); V.solid.tight(); V.posts.tight(); } this.grid.tight(); this.wgrid.tight(); }
  /** Slim round things (posts, trees, stalls): pushes p out and says where it touched. */
  bumpPosts(p, r) { for (const q of this.on(p.up).posts.near(p.x, p.z, r)) { const dx = p.x - q[0], dz = p.z - q[1], d = Math.hypot(dx, dz), m = r + q[2]; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); return { hit: m - d, nx: dx / d, nz: dz / d }; } } return null; }
  resolve(p, r) { let hit = 0, nx = 0, nz = 0; const V = this.on(p.up); for (let k = 0; k < 2; k++) for (const i of V.solid.near(p.x, p.z, r)) { const w = V.sw, o = i * 4, g0 = w[o], g1 = w[o + 1], dx = w[o + 2] - g0, dz = w[o + 3] - g1, L = dx * dx + dz * dz; if (L < 1e-6) continue; const t = Math.max(0, Math.min(1, ((p.x - g0) * dx + (p.z - g1) * dz) / L)), qx = p.x - g0 - dx * t, qz = p.z - g1 - dz * t, d = Math.hypot(qx, qz); if (d < r && d > 1e-5) { p.x += qx / d * (r - d); p.z += qz / d * (r - d); hit = Math.max(hit, r - d); nx = qx / d; nz = qz / d; } } return hit ? { hit, nx, nz } : null; }
  clear(x1, z1, x2, z2) { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 8), seen = new Set(), c = (a, b, p, q, x, z) => (p - a) * (z - b) - (q - b) * (x - a); for (let k = 0; k <= n; k++) for (const i of this.solid.near(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, 5)) { if (seen.has(i)) continue; seen.add(i); const w = this.side(i); if (c(x1, z1, x2, z2, w[0], w[1]) * c(x1, z1, x2, z2, w[2], w[3]) < 0 && c(w[0], w[1], w[2], w[3], x1, z1) * c(w[0], w[1], w[2], w[3], x2, z2) < 0) return false; } return true; }
  /** 0 road, 1 sidewalk or path, 2 grass, 3 gravel, -1 nothing. Right at the edge of a bridge the other level knows. */
  surface(x, z, up = LEVEL) { const l = levelAt(x, z, up), v = this.look(x, z, l); return v < 0 && (up || topAt(x, z)) ? this.look(x, z, !l) : v; }
  look(x, z, up) {
    const T = this.g.tile, tx = Math.floor(x / T), tz = Math.floor(z / T), k = (up ? 'up' : '') + tx + ',' + tz; let r = this.rasters.get(k);
    if (r === undefined) { const t = (up ? this.g.over : this.g.tiles).get(tx + ',' + tz); r = null; if (t) { r = new Int8Array(262144).fill(-1); for (const L of [t, t.under]) if (L) for (const q of [1, 4, 2, 3, 0]) { const { V, I } = L, [vo, , io, n] = L.layers[q], v = q & 3 || q >> 2, X = i => (V[(vo + i) * 2] - 2000) / 50, Z = i => (V[(vo + i) * 2 + 1] - 2000) / 50; for (let i = io; i < io + n; i += 3) fill(r, X(I[i]), Z(I[i]), X(I[i + 1]), Z(I[i + 1]), X(I[i + 2]), Z(I[i + 2]), v); } } if (r) this.rasters.set(k, r); /* a block that hasn't arrived yet may come later */ if (this.rasters.size > 120) this.rasters.delete(this.rasters.keys().next().value); }
    return r ? r[Math.min(511, (z - tz * T) * 2 | 0) * 512 + Math.min(511, (x - tx * T) * 2 | 0)] : -1;
  }
  /** Is this spot on the light rail's tracks? */
  onRails(x, z, r = 2) { for (const i of this.rails.near(x, z, r)) if (seg(x, z, ...this.track[i]) < r) return true; return false; }
  height(x, z, up) { return this.surface(x, z, up) === 0 ? 0 : KERB; }
}
const seg = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, L = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)); return Math.hypot(a + dx * t - x, b + dz * t - z); };
// two traffic phases, split by compass direction, so every light and every driver agrees
export const greenGroup = yaw => Math.abs(Math.sin(yaw)) > .7071 ? 1 : 0;
export const lightState = (g, t) => { const p = (t + g * 17) % 34; return p < 13 ? 2 : p < 16 ? 1 : 0; }; // 0 red 1 amber 2 green
