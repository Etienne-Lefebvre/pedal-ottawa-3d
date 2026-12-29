// The traffic of Highway 417: cars, vans and trucks in their lanes, the ramps, and the way from the streets onto the highway and back. The lanes come from next/data/highway.z.
// The highway isn't part of the streets' network, so nobody is led there on a bike. A car that takes a ramp down becomes one of traffic.js at the street, and the other way round. Near the streets both kinds see each other (guests).
// Assumed: how many cars there are, how fast they drive (about 95 km/h where 100 is allowed), and who takes which exit.
import { U, clamp, damp, hash } from './data.js';
import { lanes } from './highway.js';
import { lightState } from './streets.js';
import { by } from './gentle.js';

export const DENSE = 9; // cars on a kilometre of lane by day
const LANE = 3.65, SIGHT = 430; // metres: how wide a lane is, how far from the rider cars drive
const FAST = 26, A = 1.6, B0 = 2.2, HEAD = 1.15, ROOM = 2.4; // how a driver follows: metres a second, how hard they speed up and slow down, seconds behind the next, metres when standing
const MIX = { car_small: 9, car_electric: 11, car_grand: 7, white_van: 4, box_truck: 2.5, semi: 3 };
const gap4 = (v, want, gap, ahead) => A * (1 - (v / want) ** 4 - ((ROOM + Math.max(0, v * HEAD + v * (v - ahead) / (2 * Math.sqrt(A * B0)))) / Math.max(gap, .3)) ** 2); // the intelligent driver model (Treiber, Hennecke and Helbing, 2000)

/** A line with a point every `step` metres. */
class Path {
  constructor(p, step) {
    const m = this.m = p.length / 2; this.p = p; this.step = step; this.L = (m - 2) * step + Math.min(step, Math.hypot(p[m * 2 - 2] - p[m * 2 - 4], p[m * 2 - 1] - p[m * 2 - 3])); this.d = new Float64Array(m * 2);
    for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(m - 1, i + 1) * 2, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1; this.d[i * 2] = dx / l; this.d[i * 2 + 1] = dz / l; }
  }
  /** The place s metres along and off metres to its right, and which way it runs there. */
  at(s, off, o) {
    const { p, d, m, step, L } = this, i = clamp(Math.floor(s / step), 0, m - 2), a = i * step, t = (s - a) / (i === m - 2 ? L - a || 1 : step), k = i * 2, w = clamp(t, 0, 1); let dx = d[k] + (d[k + 2] - d[k]) * w, dz = d[k + 1] + (d[k + 3] - d[k + 1]) * w; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    o.x = p[k] + (p[k + 2] - p[k]) * t - dz * off; o.z = p[k + 1] + (p[k + 3] - p[k + 1]) * t + dx * off; o.dx = dx; o.dz = dz; return o;
  }
  /** How far along the point x, z lies and how far to the right, looked for near `hint`. */
  find(x, z, hint, reach = 60) {
    const { p, m, step } = this; let best = 1e9, s = 0, off = 0; for (let i = Math.max(0, Math.floor((hint - reach) / step)), n = Math.min(m - 2, Math.ceil((hint + reach) / step)); i <= n; i++) { const k = i * 2, ax = p[k], az = p[k + 1], ex = p[k + 2] - ax, ez = p[k + 3] - az, l = Math.hypot(ex, ez) || 1, t = clamp(((x - ax) * ex + (z - az) * ez) / (l * l), 0, 1), dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz; if (d < best) { best = d; s = (i + t) * step; off = (dz * ex - dx * ez) / l; } } return [s, off, Math.sqrt(best)];
  }
}
/** A curve from one place and direction into another. */
function bend(a, b) {
  const D = Math.hypot(b.x - a.x, b.z - a.z), h = D * .38, q = [a.x, a.z, a.x + a.dx * h, a.z + a.dz * h, b.x - b.dx * h, b.z - b.dz * h, b.x, b.z], P = [], at = [0]; for (let i = 0; i <= 40; i++) { const u = i / 40, w = 1 - u, c = [w * w * w, 3 * w * w * u, 3 * w * u * u, u * u * u]; P.push([0, 1].map(k => c[0] * q[k] + c[1] * q[2 + k] + c[2] * q[4 + k] + c[3] * q[6 + k])); if (i) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const L = at[40], n = Math.max(2, Math.round(L / 1.2)), out = []; for (let i = 0, k = 0; i <= n; i++) { const s = L * i / n; while (k < 39 && at[k + 1] < s) k++; const t = (s - at[k]) / (at[k + 1] - at[k] || 1); out.push(P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t); } return new Path(out, L / n);
}

export class Freeway {
  constructor(traffic) { this.x = traffic; this.v = []; this.guests = []; this.k = 7; this.near = null; this.look = 0; this.o = {}; }
  rnd() { return hash(this.k++, 417); }
  clear() { this.v.length = this.guests.length = 0; this.near = null; }
  /** The highway as the cars need it: how fast each ramp can be driven, where it runs beside the lanes, what it starts from and leads to. */
  open() {
    const D = lanes(); if (!D?.main) return false; const S = this.x.s, o = {}; this.main = {}; this.on = new Map();
    for (const [k, q] of Object.entries(D.main)) { const path = new Path(q.p, 5), most = Math.max(...q.n), ends = Array.from({ length: most }, () => new Float32Array(path.m)); for (const [j, e] of ends.entries()) for (let i = path.m - 1; i >= 0; i--) e[i] = q.n[i] <= j ? i * 5 : i === path.m - 1 ? 1e6 : e[i + 1]; this.main[k] = { id: k, path, n: q.n, ends, up: q.up, exits: [], due: Array(most).fill(0), cars: [] }; }
    this.ramps = D.ramps.map((q, id) => { const path = new Path(q.p, 4); return { id, path, n: q.n, w: q.w, up: q.up, start: q.start, end: q.end, forks: [], cars: [], next: 0, a: null, b: null }; });
    for (const [r, q] of this.ramps.map((r, i) => [r, D.ramps[i]])) {
      const { path } = r, m = path.m, tie = e => { const M = this.main[e.main], T = new Float32Array(m * 2).fill(NaN), first = e === r.start; for (let k = 0; k < m; k++) { const i = first ? k : m - 1 - k, s = Math.min(path.L, i * 4), [ms, mo] = M.path.find(path.p[i * 2], path.p[i * 2 + 1], first ? e.at + s : e.at - (path.L - s)); if (mo > (e.full + 4) * LANE) break; T[i * 2] = ms; T[i * 2 + 1] = mo; } return T; };
      if (r.start.main) { r.a = tie(r.start); this.main[r.start.main].exits.push(r); } if (r.end.main) { r.b = tie(r.end); const mid = (r.end.full - r.end.many / 2) * LANE; let i = m - 1; while (i > 0 && Math.abs(r.b[i * 2 - 1] - mid) < .8) i--; r.join = Math.min(path.L - 2, i * 4);
        // the lane it becomes is counted only from a few metres on: whoever joins must not take that for its end
        const M = this.main[r.end.main], s = r.b[Math.round(r.join / 4) * 2]; for (let j = r.end.full - r.end.many; j < r.end.full; j++) { const E = M.ends[j], from = Math.floor(Math.min(s, r.end.at) / 5) - 1; let k = Math.floor(r.end.at / 5); while (k < r.end.at / 5 + 8 && M.n[k] <= j) k++; if (E && M.n[k] > j) for (let q = Math.max(0, from); q < k; q++) if (M.n[q] <= j) E[q] = E[k]; } }
      // how fast: no more than 2.3 m/s² to the side, and slow enough at the end
      const top = r.end.main ? FAST : q.speed / 3.6 * 1.15, cap = r.cap = new Float32Array(m); for (let i = 0; i < m; i++) { const a = Math.max(0, i - 2) * 2, b = Math.min(m - 1, i + 2) * 2, turn = Math.abs(Math.asin(clamp(path.d[a] * path.d[b + 1] - path.d[a + 1] * path.d[b], -1, 1))) / Math.max(1, (b - a) * 2); cap[i] = Math.min(top, Math.sqrt(2.3 / Math.max(turn, 1e-4))); }
    }
    for (const r of this.ramps) for (const [e, i] of [[r.start, 0], [r.end, r.path.m - 1]]) { // a ramp may start from another one or lead into it
      if (e.main) continue; const x = r.path.p[i * 2], z = r.path.p[i * 2 + 1]; let best = null; for (const q of this.ramps) { if (q === r) continue; const [s, , d] = q.path.find(x, z, q.path.L / 2, q.path.L); if (d < 4 && (!best || d < best[2]) && !(i ? s > q.path.L - 6 : s < 6 && q.start.node !== undefined)) best = [q, s, d]; }
      if (best) { if (i) r.into = { r: best[0], s: best[1] }; else { r.from = 1; best[0].forks.push({ s: best[1], r }); } continue; }
      const h = path => path.at(i ? path.L : 0, 0, {}), here = h(r.path); if (!i) { const node = e.node; if (node !== undefined) { if (!this.on.has(node)) this.on.set(node, []); this.on.get(node).push(r); } r.source = 1; continue; }
      const outs = r.outs = [], add = (n, d, s) => { const g = S.at(n, clamp(d > 0 ? s : S.len[n] - s, 0, S.len[n]), {}), c = (g.dx * here.dx + g.dz * here.dz) * d; if (c > -.6 && S.rank[n] <= 6 && !(S.one[n] && d < 0) && this.x.open(n * 2 + (d > 0 ? 1 : 0))) outs.push({ e: n, d, s: Math.min(s + clamp(S.len[n] * .4, 2, 11), S.len[n] - 1), c }); };
      if (e.node !== undefined) for (const n of S.adj[e.node]) add(n, S.a[n] === e.node ? 1 : -1, 0); else { const g = S.nearest(x, z, 18, 6); if (g) for (const d of [1, -1]) add(g.e, d, d > 0 ? g.s : S.len[g.e] - g.s); }
      e.hold ??= 6; e.group = e.lit ? S.group(Math.atan2(here.dz, here.dx), x, z) : null;
    }
    for (const r of this.ramps) { const c = r.cap, m = c.length; if (r.outs) c[m - 1] = r.end.lit ? 7.5 : 5; else if (r.into) c[m - 1] = Math.min(c[m - 1], r.into.r.cap[Math.min(r.into.r.cap.length - 1, Math.round(r.into.s / 4))]); for (let i = m - 2; i >= 0; i--) c[i] = Math.min(c[i], Math.sqrt(c[i + 1] ** 2 + 2 * 1.5 * 4)); r.forks.sort((a, b) => a.s - b.s); }
    for (const M of Object.values(this.main)) M.exits.sort((a, b) => a.start.at - b.start.at); return true;
  }
  /** Which ramp a driver takes who comes to the end of street n (street * 2 + direction), if any. */
  wants(n, T) { if (!this.live || T.slow || T.L > 9) return; const S = this.x.s, e = n >> 1, d = n & 1, L = this.on.get(d ? S.b[e] : S.a[e]); if (!L || S.len[e] < 9) return; const h = S.at(e, d ? S.len[e] - .5 : .5, {}), u = d ? 1 : -1, r = L[Math.floor(this.rnd() * L.length)], o = r.path.at(4, 0, this.o); if ((h.dx * o.dx + h.dz * o.dz) * u > -.35 && this.rnd() < .5) return r.id; }
  /** A driver of traffic.js turns onto a ramp: gives false if there is no room yet. */
  take(v, T, B) {
    if (!this.live) return this.x.unseen(v, B); const r = this.ramps[v.onto], S = this.x.s; for (const o of r.cars) if (o.s < 16) return false; for (const o of this.v) if (o.path && o.then.r === r && o.s < 13 + o.T.L / 2) return false; const n = r.n[0], j = Math.min(n - 1, Math.floor(v.lane * n)), to = Math.min(10, r.path.L / 3), b = r.path.at(to, this.mid(r, to, j), {}), path = bend({ x: v.x, z: v.z, dx: Math.sin(v.yaw), dz: -Math.cos(v.yaw) }, b);
    for (const o of this.v) if (o.path && o.then.r === r) { const d = o.then.s + o.s - o.path.L - to + path.L; if (Math.abs(d) < (T.L + o.T.L) / 2 + 4 + (d < 0 ? o.v : 0)) return false; } // two turns of different lengths that would meet on the ramp
    const g = this.car(T.id, { v: Math.max(1.5, v.v), hue: v.hue, lane: v.lane, state: v.state, dirt: v.dirt, brake: v.brake, max: v.max }); g.path = path; g.then = { r, s: to, j }; g.e = v.e; g.up = S.up[v.e]; g.off = 0; this.place(g); this.v.push(g); return true;
  }
  car(id, more) { const X = this.x, t = X.types.findIndex(q => q.id === id), T = X.types[t]; const v = { t, T, x: 0, z: 0, y: 0, yaw: 0, up: 0, s: 0, off: 0, vo: 0, j: 0, v: FAST, hue: this.rnd(), lane: this.rnd(), phase: this.rnd() * 9, max: .9 + this.rnd() * .2, brake: 0, goal: null, think: this.rnd(), ask: null, state: { roll: 0, crank: 0, speed: 0, siren: 0, brake: 0 }, P: new Float64Array(64), n: 1, c: 1, e: 0, wait: 0, bend: 0, bv: 0, body: 60, bd: 60, bs: 0, gap: 60, gv: 0, nt: null, nd: 0, to: null, td: 0, pull: 0, side: 0, gone: 0, M: null, r: null, path: null, then: null, turn: null, ms: 0, mo: 0, acc: 0, ...more }; v.color = T.c[Math.floor(v.hue * T.c.length)]; if (v.dirt === undefined && T.grime) v.dirt = T.grime + v.lane * (1 - T.grime); return v; }
  kind(ramp) { let all = 0; for (const [id, p] of Object.entries(MIX)) if (!(ramp && id === 'semi')) all += p; let q = this.rnd() * all; for (const [id, p] of Object.entries(MIX)) { if (ramp && id === 'semi') continue; if ((q -= p) <= 0) return id; } return 'car_electric'; }
  /** The middle of lane j, metres to the right of the line that the lanes are measured from. */
  mid(r, s, j) { if (r.exits) return (j + .5) * LANE; const i = clamp(Math.round(s / 4), 0, r.n.length - 1), n = r.n[i]; return (Math.min(j, n - 1) - (n - 1) / 2) * Math.min(LANE, r.w[i] / n); }
  count(M, s) { return M.n[clamp(Math.round(s / 5), 0, M.n.length - 1)]; }
  end(M, s, j) { return M.ends[j] ? M.ends[j][clamp(Math.floor(s / 5), 0, M.path.m - 1)] : 0; }
  aloft(up, s) { for (const [a, b] of up) if (s >= a && s <= b) return 1; return 0; }
  /** Where v stands; its nose follows the way no faster than wheels can turn it, m metres after the last time. */
  place(v, m) { const o = v.path ? v.path.at(v.s, 0, this.o) : (v.M || v.r).path.at(v.s, v.off, this.o); v.x = o.x; v.z = o.z; const yaw = Math.atan2(o.dx, -o.dz) + (v.path ? 0 : Math.atan2(v.vo, Math.max(v.v, 5))), k = m === undefined ? 9 : m * .16; v.yaw += clamp(Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw)), -k, k); if (!v.path) v.up = this.aloft((v.M || v.r).up, v.s); }
  /** Puts somebody on the highway, s metres along lane j. */
  add(M, s, j, speed) {
    const id = this.kind(0), semi = id === 'semi', n = this.count(M, s); if (semi && j < n - 3) return; const v = this.car(id, { M, s, j, off: (j + .5) * LANE }); if (!semi) for (const r of M.exits) { const d = r.start.at - s; if (d < 60 || this.rnd() > .15) continue; if (d < 600 && j < r.start.full - r.start.many - 1) continue; v.goal = r; break; }
    v.v = speed ?? FAST * v.max * .96; this.place(v); this.v.push(v); return v;
  }
  /** New cars come from where nobody looks: the upstream end of what is in sight, and the far ends of the ramps. */
  fill(B, dens, cold, dt) {
    const mean = 1000 / dens, next = () => 14 - Math.log(1 - this.rnd() * .98) * Math.max(4, mean - 14), most = by(110, 64, 36);
    for (const M of Object.values(this.main)) {
      const w = M.reach; if (!w) continue; const from = Math.max(0, M.s0 - w), to = Math.min(M.path.L - 5, M.s0 + w);
      if (cold) { for (let j = 0; j < M.ends.length; j++) for (let s = from + this.rnd() * mean; s < to; s += next() * (j ? 1 : 1.4)) if (j < this.count(M, s) && this.end(M, s, j) - s > 160) this.add(M, s, j); continue; }
      if (this.v.length >= most) continue; const n = this.count(M, from); for (let j = 0; j < n; j++) { if (this.end(M, from, j) - from < 160) continue; let back = 1e6, sp; for (const v of M.cars) if (v.ms > from - 50 && v.ms < back && Math.abs(v.mo - (j + .5) * LANE) < 2.4) { back = v.ms; sp = v.v; } if (back - from < (M.due[j] ||= next() * (j ? 1 : 1.4))) continue; M.due[j] = 0; this.add(M, from, j, back < 1e5 ? Math.min(sp + 1, FAST) : undefined); }
    }
    for (const r of this.ramps) {
      if (cold) { if (this.rnd() < .55 * dens / DENSE) { const s = r.path.L * (.15 + .6 * this.rnd()), p = r.path.at(s, 0, this.o); if (Math.hypot(p.x - B.x, p.z - B.z) < SIGHT) this.ramped(r, s); } continue; }
      if (!r.source || this.v.length >= most || (r.next -= dt) > 0) continue; r.next = (5 + this.rnd() * 14) * DENSE / dens; const p = r.path.at(2, 0, this.o), d = Math.hypot(p.x - B.x, p.z - B.z); if (d > SIGHT || d < 100 || r.cars.some(v => v.s < 18) || this.v.some(v => v.path && v.then.r === r)) continue; this.ramped(r, 2);
    }
  }
  ramped(r, s) { const n = r.n[Math.round(s / 4)] || 1, j = Math.floor(this.rnd() * n), v = this.car(this.kind(1), { r, s, j }); v.off = this.mid(r, s, j); v.v = Math.min(r.cap[Math.min(r.cap.length - 1, Math.round(s / 4))], s < 5 ? 8 : 99) * .9; this.place(v); this.v.push(v); }
  /** Is there room for v in lane j of the highway? must: 0 for pleasure, up to 1 when the lane ends. */
  room(v, j, must) {
    const mid = (j + .5) * LANE, w = v.T.w + 1.2, ease = 1 - must * .65; for (const o of v.M.cars) { if (o === v) continue; const d = o.ms - v.ms; if (d > 90 || d < -90) continue; const lo = Math.min(o.mo, o.aim) - o.T.w, hi = Math.max(o.mo, o.aim) + o.T.w; if (hi < mid - w || lo > mid + w) continue; const free = Math.abs(d) - (v.T.L + o.T.L) / 2; if (d > 0 ? free < 3 + v.v * .45 * ease + Math.max(0, v.v - o.v) * 1.6 : free < 3 + (v.wait > 3 ? (o.v * o.v) / 9 : o.v * .5 * ease + Math.max(0, o.v - v.v) * 2)) return false; } return true;
  }
  /** Does lane j lead to the exit of v? A lane may end at one exit and begin again before the next. */
  leads(v, j) { const e = v.goal.start; return this.end(v.M, v.s, j) > e.at - 20; }
  /** Which lane next: the one of the exit, away from one that ends, past somebody slow, or back to the right. */
  choose(v) {
    const M = v.M, n = this.count(M, v.s), c = v.j, G = v.goal, d = G ? G.start.at - v.s : 1e9, lo = G ? G.start.full - G.start.many : 99, semi = v.T.L > 15; let want = c, must = 0; v.ask = null;
    if (G && d < 1000 && c < lo && this.leads(v, Math.min(c + 1, n - 1))) { want = Math.min(c + 1, n - 1); must = clamp(1.4 - d / 700, .2, 1); } else if (!(G && c >= lo && d < 1200 && this.leads(v, c))) { const e = this.end(M, v.s, c) - v.s; if (e < 800) { want = c - 1; must = clamp(1.3 - e / 700, .3, 1); if (e < 90) { const r = M.exits.find(r => Math.abs(r.start.at - v.s) < 160 && c >= r.start.full - r.start.many); if (r && !semi) { v.goal = r; return; } } } }
    if (want === c) { if (v.lead < 40 && v.lv < v.want - 1.5) { for (const j of [c - 1, c + 1]) if (j >= (semi ? n - 3 : 0) && j < n && this.end(M, v.s, j) - v.s > 500 && this.room(v, j, 0)) { want = j; break; } } else if (c < n - 1 && v.lead > 60 && this.rnd() < .1 && this.end(M, v.s, c + 1) - v.s > 700) want = c + 1; if (want === c) return; }
    if (want < 0) return; if (this.room(v, want, must)) { v.j = want; v.aim = (want + .5) * LANE; v.think = 2.5; } else if (must) { v.ask = (want + .5) * LANE; v.think = .25; }
  }
  /** One step. dens: cars on a kilometre of lane, 0 for none; below that no new ones come. */
  update(dt, B, t, dens) {
    if (!this.main && !this.open()) return; const X = this.x, V = this.v; if (!dens) { if (V.length) this.clear(); this.live = false; return; }
    if (!this.near || (this.look -= dt) < 0 || Math.hypot(this.near[0] - B.x, this.near[1] - B.z) > 40) { if (this.near && Math.hypot(this.near[0] - B.x, this.near[1] - B.z) > 150) this.clear(); /* a jump on the map */ this.look = .5; this.near = [B.x, B.z]; let any = false; for (const M of Object.values(this.main)) { const p = M.path.p; let best = 1e9, at = 0; for (let i = 0; i < p.length; i += 12) { const d = Math.hypot(p[i] - B.x, p[i + 1] - B.z); if (d < best) { best = d; at = i / 2; } } M.s0 = at * 5; M.reach = best < SIGHT ? Math.sqrt(SIGHT * SIGHT - best * best) : 0; if (M.reach) any = true; } if (any !== this.live && !any) this.clear(); this.live = any; }
    if (!this.live) return; if (dens > 0) this.fill(B, dens, !V.length, dt);
    // who is where: along the highway, also those on a ramp beside it, and along each ramp
    for (const M of Object.values(this.main)) M.cars.length = 0; for (const r of this.ramps) r.cars.length = 0;
    for (const v of V) {
      v.aim = v.path ? 0 : this.mid(v.M || v.r, v.s, v.j); v.ms = NaN; if (v.M) { v.ms = v.s; v.mo = v.off; v.on = v.M; v.M.cars.push(v); } else if (v.r) { v.r.cars.push(v); const r = v.r, i = clamp(Math.floor(v.s / 4), 0, r.path.m - 2), u = v.s / 4 - i; for (const [T, e] of [[r.a, r.start], [r.b, r.end]]) if (T && T[i * 2] === T[i * 2] && T[i * 2 + 2] === T[i * 2 + 2]) { v.ms = T[i * 2] + (T[i * 2 + 2] - T[i * 2]) * u; v.mo = T[i * 2 + 1] + (T[i * 2 + 3] - T[i * 2 + 1]) * u + v.off; v.on = this.main[e.main]; v.aim = v.mo; if (e === r.end && v.s > r.join - 70) v.aim = (e.full - e.many + Math.min(v.j, e.many - 1) + .5) * LANE; v.on.cars.push(v); break; } }
    }
    for (const M of Object.values(this.main)) { M.cars.sort((a, b) => a.ms - b.ms); M.cars.forEach((v, i) => v.i = i); } for (const r of this.ramps) r.cars.sort((a, b) => a.s - b.s);
    for (const v of V) this.drive(v, dt, t, B);
    for (let i = V.length - 1; i >= 0; i--) { const v = V[i], d = Math.hypot(v.x - B.x, v.z - B.z), M = v.M; if (v.gone || (M ? v.s >= M.path.L - 4 || Math.abs(v.s - M.s0) > M.reach + 60 : d > SIGHT + 60)) { v.gone = 1; V.splice(i, 1); } }
    this.guests = V.filter(v => !v.M && (v.path || v.turn || (v.r.source && v.s < 22) || Math.hypot(v.x - B.x, v.z - B.z) < 45));
  }
  /** At the start of a ramp several turns come together. Everybody keeps behind those who are nearer to it or further along; s: where v is on it, below 0 while it still turns. */
  zip(v, r, s, mind, on = 0) { const H = v.T.L / 2; if (!on) for (const o of r.cars) if (o.s < 40 && o.s >= s) mind(o.s - s - H - o.T.L / 2, o.v); for (const o of this.guests) if (o !== v && !o.gone && o.path && o.then.r === r) { const d = o.then.s + o.s - o.path.L - s; if (d > 0) mind(d - H - o.T.L / 2, o.v); } }
  drive(v, dt, t, B) {
    const T = v.T, H = T.L / 2; let want, acc; v.lead = 99; v.lv = 0;
    if (v.M) want = v.want = T.L > 15 ? FAST * .93 * Math.min(1, v.max) : v.max * (FAST + (this.count(v.M, v.s) - 1 - v.j) * .7) * (T.L > 7 ? .95 : 1); else if (v.r) { const i = clamp(v.s / 4, 0, v.r.cap.length - 1.001), k = Math.floor(i); want = Math.max(3, (v.r.cap[k] + (v.r.cap[k + 1] - v.r.cap[k]) * (i - k)) * Math.min(1.05, v.max)); } else want = v.then.r ? 8 : 6.5;
    acc = A * (v.r?.end.main ? 1.4 : 1) * (1 - (v.v / want) ** 4); const mind = (gap, speed, soft) => { const a = gap4(v.v, Math.max(want, v.v * .9), gap, speed); if (a < acc) acc = soft ? Math.max(a, Math.min(acc, -1.6)) : a; };
    if (v.ms === v.ms) { const L = v.on.cars, lo = Math.min(v.mo, v.aim) - T.w, hi = Math.max(v.mo, v.aim) + T.w; let seen = 0; for (let i = v.i + 1; i < L.length && seen < 2; i++) { const o = L[i], d = o.ms - v.ms; if (d > 150) break; const g = d - H - o.T.L / 2, a = Math.min(o.mo, o.aim) - o.T.w, b = Math.max(o.mo, o.aim) + o.T.w; if (a < hi - .1 && b > lo + .1) { if (!seen) { v.lead = g; v.lv = o.v; } seen++; mind(g, o.v); } else if (o.ask !== null && g > 5 && Math.abs(o.ask - v.mo) < 2) mind(g + 2, o.v, 1); } }
    if (v.r) { const L = v.r.cars, i = L.indexOf(v); for (let k = i + 1; k < L.length; k++) { const o = L[k]; if (Math.abs(o.off - v.off) < o.T.w + T.w + .1 || o.s - v.s > 60) { mind(o.s - v.s - H - o.T.L / 2, o.v); break; } } if (v.s < 40) this.zip(v, v.r, v.s, mind, 1); this.leave(v, t, mind); } else if (v.path && v.then.r) this.zip(v, v.then.r, v.then.s + v.s - v.path.L, mind);
    if (v.M) { const e = this.end(v.M, v.s, v.j) - v.s - H - 3, G = v.goal; if (e < v.v * v.v / 7 + 14 && !(G && v.j >= G.start.full - G.start.many && this.leads(v, v.j))) mind(e, 0); if (v.ask !== null) acc = Math.min(acc, A * (1 - (v.v / (want * .88)) ** 4)); }
    if (v.guest) { v.guest = 0; if (v.gap < 50) mind(v.gap, v.gv); if (v.nt && v.nd < 50) mind(v.nd, 0); if (v.clear < 40) mind(v.clear, 0); }
    acc = clamp(acc, -7, 2.6); v.brake = damp(v.brake, acc < -.9 || v.v < .3 ? 1 : 0, 8, dt); v.v = Math.max(0, v.v + acc * dt); if (v.v < .05 && acc <= 0) v.v = 0; v.wait = v.v < .3 ? v.wait + dt : 0; v.s += v.v * dt;
    // to the side: smoothly, and never while standing
    const aim = v.path ? 0 : this.mid(v.M || v.r, v.s, v.j), side = clamp((aim - v.off) * .8, -1.25, 1.25) * clamp(v.v / 8, 0, 1); v.vo = damp(v.vo, side, 2.6, dt); v.off += v.vo * dt;
    if (v.M && (v.think -= dt) < 0) { v.think = .5 + this.rnd() * .4; this.choose(v); } this.pass(v); if (!v.gone) this.place(v, v.v * dt); const q = v.state; q.speed = v.v; q.brake = v.brake; q.roll += v.v * dt / .32;
  }
  /** The end of a ramp at a street: chooses where to go, waits for the light, and gives way while turning. */
  leave(v, t, mind) {
    const r = v.r, L = r.path.L, H = v.T.L / 2, to = r.into; if (to) { if (L - v.s < 40 && to.r.cars.some(o => o.s > to.s - 6 - o.v * 1.4 && o.s < to.s + 5)) mind(L - v.s - H - 1, 0); return; } if (!r.outs || L - v.s > 60) return;
    if (!v.turn && r.outs.length) { let best = null, k = -9; for (const q of r.outs) { const m = q.c * .5 + this.rnd(); if (m > k) { k = m; best = q; } } const at = Math.max(v.s + 1, L - r.end.hold - 1), a = r.path.at(at, this.mid(r, at, v.j), {}), b = this.x.lane({ lane: v.lane }, best.e * 2 + (best.d > 0 ? 1 : 0), best.s, {}); v.turn = { at, path: bend(a, b), to: best }; v.e = best.e; }
    if (!v.turn) return mind(L - v.s - H, 0); const stop = v.turn.at - H - v.s + .5; if (r.end.lit && stop > -1) { const st = lightState(r.end.group, t); if (st === 0 || st === 1 && stop > v.v * v.v / 6) mind(Math.max(.1, stop + 1), 0); }
  }
  /** From the highway to a ramp, from a ramp to the highway, another ramp or a street. */
  pass(v) {
    const go = (r, s, j, off) => { v.M = null; v.path = null; v.then = v.turn = null; v.r = r; v.s = s; v.j = j; v.off = off; v.goal = null; v.ask = null; };
    if (v.M) { const G = v.goal; if (!G || v.s < G.start.at + 2) return; const e = G.start, j = v.j - (e.full - e.many); if (j < 0 || Math.abs(v.off - (v.j + .5) * LANE) > 1.6) { if (v.s > e.at + 30) v.goal = null; return; } const p = v.M.path.at(v.s, v.off, this.o), [s, off] = G.path.find(p.x, p.z, v.s - e.at, 40); return go(G, s, Math.min(j, G.n[0] - 1), off); }
    if (v.path) { if (v.s < v.path.L - .05) return; const q = v.then; if (q.r) return go(q.r, q.s + v.s - v.path.L, q.j, this.mid(q.r, q.s, q.j)); const { e, d, s } = q.to, c = this.x.put(v.T.id, e, s, d, { v: Math.max(1, v.v), hue: v.hue, lane: v.lane, max: clamp(v.max, .8, 1.1), brake: v.brake, state: v.state, joins: 1 }); if (c) { v.gone = 1; return; } v.s = v.path.L; v.v = 0; if (v.wait > 5 && this.x.unseen(v, { x: this.near[0], z: this.near[1] })) v.gone = 1; return; }
    const r = v.r; if (v.turn && v.s >= v.turn.at) { v.path = v.turn.path; v.then = { to: v.turn.to }; v.s -= v.turn.at; v.off = 0; v.r = null; v.turn = null; v.up = 0; return; }
    if (r.end.main && v.s >= r.join) { const e = r.end; if (v.ms === v.ms) { v.r = null; v.M = this.main[e.main]; v.s = v.ms; v.off = v.mo; v.j = e.full - e.many + Math.min(v.j, e.many - 1); v.think = .3; } return; }
    for (const f of r.forks) if (v.s >= f.s + 1.2 && v.s - v.v * .06 < f.s + 1.2 && this.rnd() < .45) { const p = r.path.at(v.s, v.off, this.o), [s, off] = f.r.path.find(p.x, p.z, 4, 30); return go(f.r, s, 0, off); }
    if (r.into && v.s >= r.path.L - .3) { const p = r.path.at(v.s, v.off, this.o), [s, off] = r.into.r.path.find(p.x, p.z, r.into.s, 30); return go(r.into.r, s, Math.min(v.j, r.into.r.n[Math.round(s / 4)] - 1 || 0), off); }
    if (v.s >= r.path.L) v.gone = 1;
  }
  /** Where v will be in d metres, for whoever has to give way. */
  ahead(v, d, o) {
    let s = v.s + d; if (v.r) { if (!v.turn || s <= v.turn.at) return v.r.path.at(Math.min(s, v.r.path.L), v.off, o); s -= v.turn.at; } const p = v.path || v.turn.path, to = v.path ? v.then : { to: v.turn.to }; if (s <= p.L) return p.at(s, 0, o); s -= p.L; if (to.r) return to.r.path.at(to.s + s, this.mid(to.r, to.s, to.j), o); const S = this.x.s, q = to.to; return this.x.lane({ lane: v.lane }, q.e * 2 + (q.d > 0 ? 1 : 0), Math.min(q.s + s, S.len[q.e]), o);
  }
  /** Tells traffic.js about those near its streets: where they stand and will be. LOOK: how far ahead, step by step. */
  show(LOOK) { const o = {}; for (const g of this.guests) { const P = g.P, far = Math.min(LOOK.at(-1), g.v * g.v / 3.4 + 7); let n = 1; while (n < LOOK.length && LOOK[n - 1] < far) n++; g.n = n; g.bend = 0; for (let i = 0; i < n; i++) { this.ahead(g, LOOK[i], o); const k = i * 4; P[k] = o.x; P[k + 1] = o.z; P[k + 2] = o.dx; P[k + 3] = o.dz; if (LOOK[i] < 13) { const a = Math.atan2(P[2] * o.dz - P[3] * o.dx, P[2] * o.dx + P[3] * o.dz); if (Math.abs(a) > Math.abs(g.bend)) g.bend = a; } } g.B = this.x.box(g); g.c = 1; const claim = g.v * g.v / 4 + 4; while (g.c < n && LOOK[g.c] < claim) g.c++; g.gap = 60; g.gv = 0; g.body = g.bd; g.bv = g.bs; g.bd = 60; g.bs = 0; g.to = g.nt; g.td = g.nd; g.nt = null; g.nd = 0; g.guest = 1; g.clear = 99; } return this.guests; }
}
