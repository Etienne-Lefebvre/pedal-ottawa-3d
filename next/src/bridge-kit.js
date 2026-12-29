// The tools for bridges that look like the real ones (bridges.js): trusses with laced bars, girders, arches, piers of stone and concrete. Everything follows the middle line of a bridge:
// s metres along it, t metres to its right (seen from its first point), y in metres above the first ride's base, as in js/landmark-kit.js. The deck itself, its curbs and railings are drawn by deck-shapes.js.
import { LandmarkModel } from '../ours/js/landmark-kit.js';
import { land } from './land.js';
import { deckAt, rimsOf } from './deck.js';

/** A colour as photographs show it, for the models' shaders. */
export const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
const paint = (h, rough = .62) => ({ kind: 'plain', color: hex(h), data: [rough, .2, 0, 0] });
export const STEEL = { grey: paint(0x7f847c), rust: paint(0x43322a, .85), green: paint(0x6f9f93), white: paint(0xdcdedb), black: paint(0x2b2f33), blue: paint(0x8fa3a8), laurier: paint(0x6d8872), pale: paint(0xb4b7b0), dark: paint(0x3d4246), forest: paint(0x4f6c62) };
export const ROCK = { kind: 'stone', color: hex(0x8f8778), data: [.55, 1.25, 0, .3] }, CONCRETE = { kind: 'plain', color: hex(0xa9a69c), data: [.92, 0, 0, 0] }, PALE = { kind: 'plain', color: hex(0xc4c1b6), data: [.92, 0, 0, 0] }, RUBBLE = { kind: 'stone', color: hex(0x8b7f6c), data: [.3, .52, 0, -.55] }, CUT = { kind: 'stone', color: hex(0xaaa79d), data: [.6, 1.3, 0, .8] };
export const LIGHT = { kind: 'lamp', color: [1, .95, .84] };
const lerp = (a, b, t) => a + (b - a) * t, val = (v, s) => typeof v === 'function' ? v(s) : v;
/** A number that changes along the bridge: [[s, v], …], straight between them, or in a soft curve. */
export const course = (L, soft) => s => { if (s <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (s <= L[i][0]) { let t = (s - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); if (soft) t = t * t * (3 - 2 * t); return lerp(L[i - 1][1], L[i][1], t); } return L.at(-1)[1]; };
/** The lower edge of an arch between two feet: as deep as `rise` at the feet, 0 at its crown. n: 2 an ellipse, more: flatter with rounder shoulders; 'arc': a flat arc */
export const curve = (a, b, rise, n = 2) => s => { const x = Math.min(1, Math.abs((s - (a + b) / 2) / ((b - a) / 2))); return n === 'arc' ? rise * x * x : rise * (1 - (1 - x ** n) ** (1 / n)); };

export class Bridge extends LandmarkModel {
  /** line: the middle of the bridge as points [x, z]; n: its number among the decks (from 0) */
  constructor(name, line, zero, n) {
    super(name, { ox: 0, oz: 0, ux: 1, uz: 0 }); this.zero = zero; this.n = n; this.line = line; this.rails = []; this.S = [0]; for (let i = 1; i < line.length; i++) this.S.push(this.S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); this.L = this.S.at(-1);
    // the deck's height and its two edges, every metre
    const N = Math.ceil(this.L) + 1, R = rimsOf(n); this.Y = new Array(N).fill(null); this.E = new Array(N).fill(null); for (let i = 0; i < N; i++) { const s = Math.min(i, this.L), o = this.at(s), d = this.dir(s); let lo = -1e9, hi = 1e9; for (const p of R) for (let k = 2; k < p.length; k += 2) { const a = (p[k - 2] - o[0]) * d[0] + (p[k - 1] - o[1]) * d[1], b = (p[k] - o[0]) * d[0] + (p[k + 1] - o[1]) * d[1]; if (a > 0 === b > 0) continue; const f = a / (a - b), t = -(p[k - 2] + (p[k] - p[k - 2]) * f - o[0]) * d[1] + (p[k - 1] + (p[k + 1] - p[k - 1]) * f - o[1]) * d[0]; if (t < 0) lo = Math.max(lo, t); else hi = Math.min(hi, t); }
      if (lo > -60 && hi < 60 && deckAt(...this.at(s, (lo + hi) / 2)) === n + 1) { this.E[i] = [lo, hi]; this.Y[i] = land(...this.at(s, (lo + hi) / 2), 1) + zero; } }
    for (const A of [this.Y, this.E]) { let k = A.findIndex(v => v !== null); if (k < 0) throw new Error(`${name}: its line misses the bridge`); for (let i = 0; i < N; i++) if (A[i] === null) A[i] = A[k]; else k = i; k = A.findIndex(v => v !== null); }
  }
  seg(s) { let i = 1; while (i < this.S.length - 1 && s > this.S[i]) i++; return i; }
  dir(s) { const i = this.seg(s), a = this.line[i - 1], b = this.line[i], l = this.S[i] - this.S[i - 1]; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  /** Across the bridge at s: at a bend halfway between the two directions */
  side(s) { const i = this.seg(s), d = this.dir(s); let w = 0, j = i; const l = this.S[i] - this.S[i - 1], r = Math.min(6, l / 2); if (s - this.S[i - 1] < r && i > 1) { j = i - 1; w = .5 - (s - this.S[i - 1]) / r / 2; } else if (this.S[i] - s < r && i < this.S.length - 1) { j = i + 1; w = .5 - (this.S[i] - s) / r / 2; } if (!w) return [-d[1], d[0]]; const e = this.dir((this.S[j] + this.S[j - 1]) / 2), x = lerp(d[0], e[0], w), z = lerp(d[1], e[1], w), q = Math.hypot(x, z); return [-z / q, x / q]; }
  at(s, t = 0) { const i = this.seg(s), a = this.line[i - 1], d = this.dir(s), k = s - this.S[i - 1], o = t ? this.side(s) : [0, 0]; return [a[0] + d[0] * k + o[0] * t, a[1] + d[1] * k + o[1] * t]; }
  P(s, t, y) { const [x, z] = this.at(s, t); return [x, y, z]; }
  /** The deck's height, and where its left (-1) or right (1) edge lies */
  y(s) { const v = Math.max(0, Math.min(this.L, s)), i = Math.min(this.Y.length - 2, Math.floor(v)); return lerp(this.Y[i], this.Y[i + 1], v - i); }
  rim(s, k) { const v = Math.max(0, Math.min(this.L, s)), i = Math.min(this.E.length - 2, Math.floor(v)), j = k < 0 ? 0 : 1; return lerp(this.E[i][j], this.E[i + 1][j], v - i); }
  /** The ground or the river's bed below */
  ground(s, t = 0) { return land(...this.at(s, t), 0) + this.zero; }

  /** A sheet with corners a, b, c, d, its front towards n */
  face(o, a, b, c, d, n, uvs) { const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]), w = [0, 1, 2].map(i => d[i] - a[i]), x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], e = x(u, v), f = x(v, w), k = [0, 1, 2].reduce((m, i) => m + (e[i] + f[i]) * n[i], 0), q = uvs ? { ...o, uvs: k < 0 ? [...uvs].reverse() : uvs } : o; if (k < 0) this.quad(o.kind, d, c, b, a, q); else this.quad(o.kind, a, b, c, d, q); }
  steps(a, b, every = 4) { const n = Math.max(1, Math.ceil((b - a) / every - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); }
  /** An upright surface along the bridge at t, from lo to hi, facing k = 1 (right) or -1 (left) */
  band(a, b, t, lo, hi, k, o, every) { const S = this.steps(a, b, every); for (let i = 1; i < S.length; i++) { const [p, q] = [S[i - 1], S[i]], n = this.side((p + q) / 2); this.face(o, this.P(p, val(t, p), val(lo, p)), this.P(q, val(t, q), val(lo, q)), this.P(q, val(t, q), val(hi, q)), this.P(p, val(t, p), val(hi, p)), [n[0] * k, 0, n[1] * k]); } }
  /** A lying surface between t0 and t1, facing up (1) or down (-1) */
  sheet(a, b, t0, t1, y, k, o, every) { const S = this.steps(a, b, every); for (let i = 1; i < S.length; i++) { const [p, q] = [S[i - 1], S[i]]; this.face(o, this.P(p, val(t0, p), val(y, p)), this.P(q, val(t0, q), val(y, q)), this.P(q, val(t1, q), val(y, q)), this.P(p, val(t1, p), val(y, p)), [0, k, 0]); } }
  /** A long box along the bridge, w wide around t. top: false leaves its upper side open */
  girder(a, b, t, w, lo, hi, o, { every, top = false, ends = true } = {}) { const l = s => val(t, s) - w / 2, r = s => val(t, s) + w / 2; this.band(a, b, l, lo, hi, -1, o, every); this.band(a, b, r, lo, hi, 1, o, every); this.sheet(a, b, l, r, lo, -1, o, every); if (top) this.sheet(a, b, l, r, hi, 1, o, every);
    if (ends) for (const [s, k] of [[a, -1], [b, 1]]) { const d = this.dir(s); this.face(o, this.P(s, l(s), val(lo, s)), this.P(s, r(s), val(lo, s)), this.P(s, r(s), val(hi, s)), this.P(s, l(s), val(hi, s)), [d[0] * k, 0, d[1] * k]); } }
  /** An I-beam along the bridge: its web, its lower flange, and stiffeners at every `rib` metres on side `out` */
  ibeam(a, b, t, lo, hi, o, { flange = .45, rib = 0, out = 0, every } = {}) { this.girder(a, b, t, .04, lo, hi, o, { every, ends: false }); this.girder(a, b, t, flange, lo, s => val(lo, s) + .05, o, { every, top: true, ends: false }); if (rib) for (let s = a + rib; s < b - .1; s += rib) for (const k of out ? [out] : [-1, 1]) { const p = val(t, s), q = p + k * flange * .42, d = this.dir(s); this.quad(o.kind, this.P(s, p, val(lo, s)), this.P(s, q, val(lo, s)), this.P(s, q, val(hi, s)), this.P(s, p, val(hi, s)), o); void d; } }
  /** A straight bar between two points [s, t, y] */
  strut(a, b, w, h, o) { this.beam(this.P(...a), this.P(...b), w, h, o); }

  /** A bar of a truss in the upright plane along the bridge, from [s, y] to [s, y]: two plates `deep` high, `b` apart, and between them, above and below, crossed laces (`lace`: the length of one cross) or plain sheets */
  bar(t, a, b, deep, wide, o, lace = 0) {
    const ds = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(ds, dy); if (l < .05) return; const n = [-dy / l * deep / 2, ds / l * deep / 2], ta = val(t, a[0]), tb = val(t, b[0]), c = (e, k, side) => this.P(e[0] + n[0] * k, (e === a ? ta : tb) + side * wide / 2, e[1] + n[1] * k), q = this.side((a[0] + b[0]) / 2), d = this.dir((a[0] + b[0]) / 2);
    for (const k of [-1, 1]) this.face(o, c(a, -1, k), c(b, -1, k), c(b, 1, k), c(a, 1, k), [q[0] * k, 0, q[1] * k]);
    for (const k of [-1, 1]) { const m = [d[0] * n[0] * k, n[1] * k, d[1] * n[0] * k]; if (lace) this.face({ kind: 'lace', color: o.color, data: [wide, lace, l, .07] }, c(a, k, -1), c(b, k, -1), c(b, k, 1), c(a, k, 1), m, [[0, 0], [l, 0], [l, wide], [0, wide]]); else this.face(o, c(a, k, -1), c(b, k, -1), c(b, k, 1), c(a, k, 1), m); }
  }
  /** A thin lattice across the bridge between the two trusses at s: from t0 to t1, y to y + h, with a slim angle at its upper and lower edge */
  web(s, t0, t1, y, h, o, lace = h * .9) { const L = Math.abs(t1 - t0), d = this.dir(s); this.face({ kind: 'lace', color: o.color, data: [h, lace, L, .06] }, this.P(s, t0, y), this.P(s, t1, y), this.P(s, t1, y + h), this.P(s, t0, y + h), [d[0], 0, d[1]], [[0, 0], [L, 0], [L, h], [0, h]]); for (const v of [y, y + h]) this.strut([s, t0, v], [s, t1, v], .16, .08, o); }

  /** A truss on both sides of the way. s: the panel points; top, low: heights above the deck there (null: no joint on the top chord). web: bars [from, to, size] as 'U3', 'L4' and one of post, tie, rod.
      T: [t of the left truss, of the right one], S: sizes { chord, end, post, tie, rod } as [deep, wide, lace] */
  truss({ s, top, low, web, T, S, steel, across = {} }) {
    const Y = (k, i) => this.y(s[i]) + (k === 'U' ? top : low)[i], pt = q => { const i = +q.slice(1); return [s[i], Y(q[0], i)]; }, n = s.length, bar = (t, a, b, z) => this.bar(t, a, b, S[z][0], S[z][1], steel, S[z][2] || 0);
    for (const t of T) { for (let i = 1; i < n; i++) { bar(t, [s[i - 1], Y('L', i - 1)], [s[i], Y('L', i)], 'low'); if (top[i - 1] !== null && top[i] !== null) bar(t, [s[i - 1], Y('U', i - 1)], [s[i], Y('U', i)], 'chord'); } for (const [a, b, z] of web) bar(t, pt(a), pt(b), z);
      // the plates where the bars meet
      const g = S.plate || 0; if (g) for (let i = 0; i < n; i++) for (const [k, L] of [['U', top], ['L', low]]) if (L[i] !== null) for (const e of [-1, 1]) { const u = this.side(s[i]), y = Y(k, i), w = val(t, s[i]) + e * (S.chord[1] / 2 + .02), c = [[-g, -g * .55], [g, -g * .55], [g * .72, g * .55], [-g * .72, g * .55]].map(([a, b]) => this.P(s[i] + a, w, y + b * (k === 'U' ? -1 : 1))); this.face(steel, ...c, [u[0] * e, 0, u[1] * e]); } }
    // across the way: a lattice at every joint of the top chord, thin crosses between them, and the portals over the two ends
    const { deep = .7, every = 1, cross = true, knee = 0 } = across, up = s.map((_, i) => i).filter(i => top[i] !== null); up.forEach((i, j) => { const [a, b] = T.map(t => val(t, s[i])), y = Y('U', i); if (!(j % every)) this.web(s[i], a, b, y - deep, deep, steel); if (knee) for (const [t, k] of [[a, 1], [b, -1]]) this.strut([s[i], t, y - deep - knee], [s[i], t + k * knee, y - deep], .1, .1, steel); const q = up[j + 1]; if (!cross || q === undefined) return; const [c, d] = T.map(t => val(t, s[q])), Y2 = Y('U', q); this.strut([s[i], a, y], [s[q], d, Y2], .14, .05, steel); this.strut([s[i], b, y], [s[q], c, Y2], .14, .05, steel); });
  }
  /** The slanting frame over the entrance, in the plane of the end posts: laced panels, and a crown if the bridge has one */
  portal(a, b, T, o, { deep = 1.1, solid = false, arch = 0 } = {}) { // a: [s, y] at the foot, b: at the top
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = deep / l, c = [lerp(b[0], a[0], f), lerp(b[1], a[1], f)], [p, q] = T.map(t => val(t, b[0])), W = Math.abs(q - p), m = [this.P(c[0], p, c[1]), this.P(c[0], q, c[1]), this.P(b[0], q, b[1]), this.P(b[0], p, b[1])], d = this.dir(a[0]), n = [d[0], 0, d[1]];
    this.face(solid ? o : { kind: 'lace', color: o.color, data: [deep, deep * .9, W, .08] }, ...m, n, [[0, 0], [W, 0], [W, deep], [0, deep]]); for (const e of [b, c]) this.strut([e[0], p, e[1]], [e[0], q, e[1]], .22, .14, o);
    if (arch) for (const [t, k] of [[p, 1], [q, -1]]) for (let i = 0; i < 4; i++) { const w = j => { const u = j / 4 * Math.PI / 2, x = arch * (1 - Math.cos(Math.PI / 2 - u)), g = arch * (1 - Math.sin(Math.PI / 2 - u)) / l; return [lerp(c[0], a[0], g), t + k * (arch - x), lerp(c[1], a[1], g)]; }; const A = w(i), B = w(i + 1); this.strut(A, B, .2, .12, o); }
  }

  /** A pier: a block across the bridge from t0 to t1 (slant: how many metres it moves along the bridge for each metre across), `thick` along it, from the ground up to `hi`, wider at its foot by `batter`. nose: how far its upstream (-1), downstream (1) or both (2) ends stick out in a point */
  pier(s, t0, t1, thick, hi, o, { batter = .4, nose = 0, both = false, cap = 0, foot = 1.5, capOf = CONCRETE, slant = 0 } = {}) {
    const g0 = t => this.ground(s + slant * t, t), lo = Math.min(g0(t0), g0(t1), g0((t0 + t1) / 2)) - foot, ring = (g, x) => { const h = thick / 2 + g, a = t0 - g, b = t1 + g, p = [[-h, a], [-h, b]]; if (nose > 0 || both) p.push([0, b + Math.abs(nose || 1) + g * x]); p.push([h, b], [h, a]); if (nose < 0 || both) p.push([0, a - Math.abs(nose || 1) - g * x]); return p.map(([u, t]) => this.at(s + u + slant * t, t)); };
    this.slope(ring(batter, 1), lo, ring(0, 1), hi, { ...o, cap: { kind: o.kind, color: o.color, data: o.data } }); if (cap) this.prism(ring(.18, 1), hi, hi + cap, { ...capOf, top: {} });
    const c = [[-thick / 2, t0], [-thick / 2, t1], [thick / 2, t1], [thick / 2, t0]].map(([u, t]) => this.at(s + u + slant * t, t)); for (let i = 0; i < 4; i++) this.solidWall(...c[i], ...c[(i + 1) % 4], lo, hi);
  }
  /** Walls for the game around something slim or round, without drawing it */
  pillar(s, t, r, hi) { const [x, z] = this.at(s, t); this.ring(x, z, r, this.ground(s, t) - 1, hi); }
  ring(x, z, r, lo, hi) { const n = r > 1 ? 8 : 4; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; this.solidWall(x + r * Math.cos(a), z + r * Math.sin(a), x + r * Math.cos(b), z + r * Math.sin(b), lo, hi); } }
  /** A round or square column */
  column(s, t, r, hi, o, { square = false, foot = 1, top = r } = {}) { const lo = this.ground(s, t) - foot, [x, z] = this.at(s, t), d = this.dir(s), f = Math.atan2(d[1], d[0]); if (square) this.slope([[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + d[0] * a - d[1] * b, z + d[1] * a + d[0] * b]), lo, [[-top, -top], [top, -top], [top, top], [-top, top]].map(([a, b]) => [x + d[0] * a - d[1] * b, z + d[1] * a + d[0] * b]), hi, o); else this.lathe(x, z, [[r, lo], [top, hi]], 10, { ...o, smooth: true, phase: f }); this.solidWall(x - r, z - r, x + r, z + r, lo, hi); this.solidWall(x - r, z + r, x + r, z - r, lo, hi); }

  /** A wall over an arch, on both sides, and the arch's vault between them. open: the lower edge (a height for every s), hi: the upper one */
  vault(a, b, t0, t1, open, hi, o, soffit = o, every = 1) { this.band(a, b, t0, open, hi, -1, o, every); this.band(a, b, t1, open, hi, 1, o, every); this.sheet(a, b, t0, t1, open, -1, soffit, every); }
  /** Somebody up on the deck can't pass here: a barrier along the bridge at t */
  bar1(a, b, t) { const S = this.steps(a, b, 5); for (let i = 1; i < S.length; i++) this.rails.push([...this.at(S[i - 1], val(t, S[i - 1])), ...this.at(S[i], val(t, S[i]))]); }
  /** A steel guard rail on posts, on the deck */
  guard(a, b, t, o, { posts = 3.6, hi = .74 } = {}) { this.girder(a, b, t, .1, s => this.y(s) + hi - .3, s => this.y(s) + hi, o, { every: 8, top: true }); for (const s of this.steps(a, b, posts)) this.strut([s, val(t, s), this.y(s) - .1], [s, val(t, s), this.y(s) + hi - .04], .12, .09, o); this.bar1(a, b, t); }
  /** A railing on the deck away from its edges: bars, a rail above and one below */
  rail(a, b, t, kind, o, { h = 1.15, posts = 2.4 } = {}) { const S = this.steps(a, b, posts); for (let i = 1; i < S.length; i++) { const [p, q] = [S[i - 1], S[i]], n = this.side((p + q) / 2), l = q - p; this.face({ kind: 'lace', color: o.color, data: [h - .14, -.125, l, .02] }, this.P(p, val(t, p), this.y(p) + .1), this.P(q, val(t, q), this.y(q) + .1), this.P(q, val(t, q), this.y(q) + h - .04), this.P(p, val(t, p), this.y(p) + h - .04), [n[0], 0, n[1]], [[0, 0], [l, 0], [l, h - .14], [0, h - .14]]); }
    for (const v of [.08, h - .05]) this.girder(a, b, t, .05, s => this.y(s) + v, s => this.y(s) + v + .05, o, { every: 8, top: true }); for (const s of S) this.strut([s, val(t, s), this.y(s) - .1], [s, val(t, s), this.y(s) + h], .07, .07, o); this.bar1(a, b, t); }
  /** A white globe on an arm from something upright at t, towards side k */
  globe(s, t, k, h, arm, o, r = .24) { const y = this.y(s) + h; this.strut([s, t, y - .5], [s, t + k * arm, y], .06, .06, o); const [x, z] = this.at(s, t + k * arm); this.lathe(x, z, [[r * .5, y - r * .8], [r, y], [r * .5, y + r * .87], [.001, y + r]], 7, { ...LIGHT, smooth: true }); }
  /** A row of arches from pier to pier: a wall over them on both sides, and the vaults between. P: the middles of the piers, w: how thick those are, crown: metres from the deck down to an arch's highest point, spring: how high above the ground an arch begins, n: its shape (curve) */
  arches(P, t0, t1, o, { w = 2.4, crown = 1.3, spring = 2, n = 2.3, top = .5, soffit = o, from = 0, to = P.length } = {}) {
    for (let i = Math.max(1, from); i < to; i++) { const a = P[i - 1] + w / 2, b = P[i] - w / 2, m = (a + b) / 2, r = (b - a) / 2, c = this.y(m) - crown, lo = Math.min(c - r * .28, Math.max(c - r, val(spring, m) + Math.max(this.ground(a), this.ground(b)))), K = Math.max(8, Math.round(r * 1.6)), S = Array.from({ length: K + 1 }, (_, k) => m - Math.cos(k / K * Math.PI) * r), y = s => c - (c - lo) * (1 - (1 - Math.min(1, Math.abs((s - m) / r)) ** n) ** (1 / n));
      for (let k = 1; k <= K; k++) { const p = S[k - 1], q = S[k], Yp = y(p), Yq = y(q); for (const [t, e] of [[t0, -1], [t1, 1]]) { const u = this.side((p + q) / 2); this.face(o, this.P(p, val(t, p), Yp), this.P(q, val(t, q), Yq), this.P(q, val(t, q), this.y(q) - top), this.P(p, val(t, p), this.y(p) - top), [u[0] * e, 0, u[1] * e]); } const x = (p + q) / 2, slope = [m - x, -(c - lo) || -1], d = this.dir(x); this.face(soffit, this.P(p, val(t0, p), Yp), this.P(q, val(t0, q), Yq), this.P(q, val(t1, q), Yq), this.P(p, val(t1, p), Yp), [slope[0] * d[0], slope[1], slope[0] * d[1]]); } }
  }
  /** Haunched beams from support to support: `mid` deep in the middle, `deep` over the inner supports, `end` at the two outer ones. T: their places across; box: how wide a hollow one is (else a plate with a flange) */
  haunched(P, T, o, { mid = 1.2, deep = 2.6, end = mid, top = .4, flange = .5, rib = 0, box = 0, every = 3, pow = 2 } = {}) {
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = (a + b) / 2, A = i === 1 ? end : deep, B = i === P.length - 1 ? end : deep, f = s => { const x = Math.min(1, Math.abs((s - m) / (m - a))); return mid + ((s < m ? A : B) - mid) * x ** pow; }, lo = s => this.y(s) - top - f(s), hi = s => this.y(s) - top + .03; for (const t of T) if (box) this.girder(a, b, t, box, lo, hi, o, { every, ends: false }); else this.ibeam(a, b, t, lo, hi, o, { flange, rib: t === T[0] || t === T.at(-1) ? rib : 0, out: Math.sign(t - (T[0] + T.at(-1)) / 2), every }); }
  }
  /** A globe on a post: [r, height of the post, thickness] */
  lamp(s, t, y, h, o, { globes = 1, r = .2, arm = .45, thick = 1 } = {}) { const [x, z] = this.at(s, t), d = this.dir(s); this.lathe(x, z, [[.15 * thick, y], [.12 * thick, y + .5], [.075 * thick, y + .75], [.055 * thick, y + h]], 8, o); const G = globes === 1 ? [[0, h + r * .8]] : globes === 2 ? [[-arm, h - .25], [arm, h - .25]] : [[-arm, h - .2], [arm, h - .2], [0, h + .25]]; for (const [k, v] of G) { const gx = x + d[0] * k, gz = z + d[1] * k; if (k) this.beam([x, y + h - .35, z], [gx, y + v - r, gz], .04, .04, o); this.lathe(gx, gz, [[r * .5, y + v - r * .87], [r, y + v], [r * .5, y + v + r * .87], [.001, y + v + r]], 7, { ...LIGHT, smooth: true }); } }
  /** A tall street lamp at t: a pole h metres high with an arm of `arm` metres towards side k */
  mast(s, t, k, h = 9, arm = 2.4, o = STEEL.pale) { const [x, z] = this.at(s, t), [X, Z] = this.at(s, t + k * arm), [u, w] = this.at(s, t + k * (arm + .7)), y = this.y(s); this.lathe(x, z, [[.13, y], [.07, y + h - .4]], 6, o); this.beam([x, y + h - .45, z], [X, y + h, Z], .07, .07, o); this.beam([X, y + h, Z], [u, y + h + .03, w], .3, .12, o); this.beam([X, y + h - .08, Z], [u, y + h - .05, w], .24, .04, LIGHT); }
  /** What one sees of the deck from far away, where its own pieces aren't built: a strip just below its surface, and its edges */
  far(o, { a = 0, b = this.L, deep = .5, road = { kind: 'plain', color: [.1, .1, .105], data: [.95, 0, 0, 0] } } = {}) { const l = s => this.rim(s, -1) + .12, r = s => this.rim(s, 1) - .12, y = s => this.y(s) - .14; this.sheet(a, b, l, r, y, 1, road, 8); this.sheet(a, b, l, r, s => this.y(s) - deep, -1, o, 8); this.band(a, b, l, s => this.y(s) - deep, y, -1, o, 8); this.band(a, b, r, s => this.y(s) - deep, y, 1, o, 8); }
}
