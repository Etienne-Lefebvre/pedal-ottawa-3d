// A front: one plot's wall on one street. A style fills in its layout; this file turns that into the record the wall shader reads
// and into the list of openings the mouldings are placed by. See docs/FACADES.md.
import { hash, clamp } from '../data.js';
import { aged } from './lived.js';

export const SURF = { stock: 0, red: 1, brick: 0, stucco: 2, paint: 2, stone: 3, concrete: 5, smooth: 6, metal: 7, tile: 8, faience: 8, granite: 9, timber: 10, painted: 11, siding: 12 }; // names a style may use for a surface
const HEAD = { none: 0, brick: 1, stone: 2, hood: 3 }, DOOR = { panel: 0, glazed: 1, boarded: 2, flush: 3 }, SIDE = { none: 0, left: 1, middle: 2, right: 3 }, SHOP = { shelves: 1, cafe: 2, clothes: 3, office: 4, shut: 6 }, KIND = { windows: 0, shop: 1, house: 2, curtain: 3, blank: 4 };
const key = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h & 0xffff; }, keys = new Map(), num = k => typeof k === 'number' ? k : keys.get(k) ?? (keys.set(k, key(k)), keys.get(k));

/** Small tools handed to every style. o is a plot or a front: anything with a seed. k names the question, so each answer is steady. */
export const H = {
  /** The building whose wall is being laid out: its storeys are the same all round, on every part of it. */
  now: null,
  hash, clamp,
  rnd: (o, k) => hash(o.seed, num(k)), range: (o, k, a, b) => a + (b - a) * hash(o.seed, num(k)), chance: (o, k, p) => hash(o.seed, num(k)) < p, pick: (o, k, list) => list[Math.floor(hash(o.seed, num(k)) * list.length)],
  /** Mixes two colours. */
  mix(a, b, t) { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; },
  /** Lighter (k > 1) or darker (k < 1). */
  tone(a, k) { let o = 0; for (const s of [16, 8, 0]) o |= Math.min(255, Math.round((a >> s & 255) * k)) << s; return o; },
  /** Divides a wall of height h into storeys: ground, then first, then as many upper ones as fit, then an optional attic. Returns their heights; they add up to h exactly. */
  storeys(h, { ground = 3.6, first, upper = 3, attic = 0, min = 0, max = 8 } = {}) {
    const s = H.now?.storey; if (s) { h = Math.max(h, .3); if (h < s.g + s.u * .6) return [h]; const n = Math.max(1, Math.floor((h - s.g) / s.u + .3)), a = [s.g, ...Array(n).fill(s.u)], r = h - s.g - n * s.u; if (r < 0) a[n] += r; return a; }
    h = Math.max(h, .3); if (h < ground + 1.9) return [h]; const f = first ?? upper, rest = h - ground; let a = [f], best = 1e9; for (let n = 0; n < max - 1; n++) for (const top of attic ? [attic] : [0]) { const b = [f]; for (let i = 0; i < n; i++) b.push(upper); if (top) b.push(top); if (!n && attic) { const q = Math.abs(Math.log(rest / f)); if (q < best && min < 3) { best = q; a = [f]; } } if (b.length + 1 > max || b.length + 1 < min && n < max - 2) continue; const e = Math.abs(Math.log(rest / b.reduce((s, v) => s + v, 0))); if (e < best) { best = e; a = b; } } // whichever count needs the least stretching
    let t = 0; for (const v of a) t += v; const g = clamp(ground * (1 + (rest / t - 1) * .35), 2.6, h - 1), k = (h - g) / t; return [g, ...a.map(v => v * k)];
  },
};

export class Front {
  /** pts: [x, z, x, z, ...] along the wall, left to right as seen from the street. */
  constructor(plot, pts, H0, o) { this.plot = plot; pts = this.pts = Array.from(pts); const n = pts.length / 2, S = this.S = [0]; for (let i = 1; i < n; i++) S[i] = Math.fround(S[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])); this.W = S[n - 1]; this.H = H0; this.y0 = 0; this.main = true; this.pave = 99; this.street = ''; this.rank = 9; this.e = -1; this.joinL = this.joinR = 0; this.seed = plot.seed; this.gaps = null; Object.assign(this, o); }
  /** World place and direction at x metres from the left. */
  at(x, o = {}) { const { S, pts } = this, n = S.length; let i = 1; while (i < n - 1 && x > S[i]) i++; const L = S[i] - S[i - 1] || 1, tx = (pts[i * 2] - pts[i * 2 - 2]) / L, tz = (pts[i * 2 + 1] - pts[i * 2 - 1]) / L, d = x - S[i - 1]; o.x = pts[i * 2 - 2] + tx * d; o.z = pts[i * 2 - 1] + tz * d; o.tx = tx; o.tz = tz; o.nx = -tz; o.nz = tx; o.i = i; return o; }
  rnd(k) { return H.rnd(this, k); } range(k, a, b) { return H.range(this, k, a, b); } chance(k, p) { return H.chance(this, k, p); } pick(k, list) { return H.pick(this, k, list); }
}

/** Dark letters on pale paint, gold or cream on dark; the same rule as in relief.js. */
const inkOn = (c, i) => { const l = v => ((v & 255) / 255) ** 2.2; return l(c >> 16) * .3 + l(c >> 8) * .6 + l(c) * .1 > .22 ? 0x2a2a2a : i & 1 ? 0xedc46b : 0xe8e6da; };
export const told = () => undefined;
// the pictures behind the glass (shops.js): room, middle, display, for each kind of shop on the map
const ROOM = Object.fromEntries('cafe pub pub2 bar rest study books gallery wool lobby lounge salon wine bakery store clothes'.split(' ').map((k, i) => [k, i])), MID = { shop: 0, goods: 1, cafe: 2, rest: 3, cloth: 4, office: 5, bar: 6, empty: 7 }, SHOW = { cloth: 0, dress: 1, books: 2, wine: 3, bake: 6, antiques: 7, veg: 8, tools: 9, flowers: 10, media: 11, frames: 12, bags: 13, table: 14, none: 15, cards: 5, fish: 16, meat: 17, cheese: 18, shoes: 19, vacant: 20 };
const INSIDE = { vacant: ['salon empty vacant'], restaurant: ['rest rest table', 'rest rest none', 'cafe cafe table'], cafe: ['cafe cafe table', 'lounge cafe table', 'cafe cafe bake'], pub: ['pub bar none', 'pub2 bar none', 'bar bar none'], bakery: ['bakery cafe bake', 'bakery shop bake'], grocery: ['store goods veg', 'store goods none', 'store goods tools'], pharmacy: ['study shop none', 'store shop none'], bank: ['lobby office none', 'lounge office none'], hair: ['salon empty none', 'salon shop none'], books: ['books shop books'], boutique: ['clothes cloth cloth', 'clothes shop dress', 'clothes shop bags', 'clothes shop shoes'], other: ['study shop none', 'gallery shop none', 'store shop none', 'lounge office none'], office: ['lobby office none', 'salon office none', 'lounge office none'], shelves: ['store shop none'], clothes: ['clothes cloth none'], shut: ['salon empty vacant'] };
const LOBBY = 30; // in place of a display: the glass of a public building, without bills or doors for shops
const SELLS = { vacant: 'shelves', restaurant: 'cafe', cafe: 'cafe', pub: 'cafe', bakery: 'cafe', grocery: 'shelves', pharmacy: 'shelves', bank: 'office', hair: 'office', books: 'shelves', boutique: 'clothes', other: 'office', office: 'office' };
/** Lettering: 0 painted, 1 cut letters standing off the board, 2 the same under small lamps, 3 painted under lamps, 4 gilded, 5 letters lit from behind, 6 a glowing box, 7 a glass tube. */
const LETTERS = { old: [0, 0, 1, 2, 3, 3, 1, 5, 2, 1], plain: [1, 1, 5, 6, 6, 1, 5, 7, 2, 1] };
function look(s, f, i) { const r = k => hash(f.seed + i * 53, 900 + k), L = INSIDE[s.kind || s.sells] || INSIDE.office, [a, b, c] = L[Math.floor(r(1) * L.length)].split(' '), dark = (s.paint >> 16 & 255) + (s.paint >> 8 & 255) * 2 + (s.paint & 255) < 480; let y = LETTERS[r(2) < .4 || s.kind === 'pub' ? 'old' : 'plain'][Math.floor(r(3) * 10)]; if (!dark && (y === 4 || y > 5)) y = 3; return ROOM[a] + 16 * MID[b] + 128 * SHOW[c] + 4096 * y; }
/** Puts the real shops of a front (f.real: where along it, which name, what kind) into the units its style drew. A front without any gets windows, or an office behind the glass. */
function letOut(L, f) {
  const g = L.floors[0], p = f.plot; if (!g) return;
  if (g.shops && p.use === 'house') { const u = L.floors[1], w = u?.win ?? { w: 1.2, h: 1.7 }; L.floors[0] = { h: g.h, n: u?.n ?? Math.max(1, Math.round(f.W / 3)), win: { ...w, h: Math.min(w.h ?? 1.7, g.h - 1.4), sill: .95 }, head: u?.head, headH: u?.headH, trimW: u?.trimW, ...(f.main && f.W > 3 ? { doors: [(u?.n ?? 1) >> 1], door: { color: 0x2b2f33, kind: 'glazed', w: 1.5 } } : {}) }; if (u?.kind === 'curtain') L.floors[0] = { ...u, h: g.h, band: 0 }; return; }
  if (g.shops) {
    const real = [...(f.real || [])].sort((a, b) => a.s - b.s); if (g.bw === undefined && real.length > g.shops.length) { const n = Math.min(real.length, Math.max(g.shops.length, Math.floor(f.W / 3.4))); for (let i = g.shops.length; i < n; i++) g.shops.push({ ...g.shops[i % g.shops.length] }); }
    const n = g.shops.length, x0 = g.x0 ?? 0, bw = g.bw ?? (f.W - x0 * 2) / n, got = Array(n).fill(null); for (const r of real) { const want = clamp(Math.floor((r.s - x0) / bw), 0, n - 1); for (const d of [0, -1, 1]) if (want + d >= 0 && want + d < n && !got[want + d]) { got[want + d] = r; break; } }
    g.shops.forEach((s, i) => { const r = got[i]; s.sign = r ? r.cell : -1; s.kind = r ? r.kind : 'office'; s.sells = SELLS[s.kind]; s.look = undefined; s.ink = undefined; s.paint ??= 0x1c2a33; s.look = look(s, f, i); if (p.lobby) { s.look = ROOM.lobby + 16 * MID.office + 128 * LOBBY; s.door = f.main && i === n >> 1 ? 'middle' : 'none'; } });
  } else if (g.doors?.length > 1) { const k = Math.max(1, Math.round(f.W / 28)), D = g.doors; if (D.length > k) g.doors = Array.from({ length: k }, (_, i) => D[Math.floor((i + .5) * D.length / k)]); } // one building has a door or two, not one for every house of a terrace
}
const FL = { h: 3, n: 1, kind: 'windows' };
/** Checks and completes what a style returned. Every floor gets y (its base), x0, bw (bay width), win and a list of openings on demand. */
export function finish(L, f) {
  letOut(L, f);
  L.wall ??= 'stock'; L.color ??= 0xa58d62; L.trim ??= 0xc9c2b2; L.frame ??= 0xe4e2da; L.dirt ??= .5; if (L.floors.length > 8) { const more = L.floors.splice(8); L.floors[7].h += more.reduce((a, q) => a + q.h, 0); L.floors[7].repeat = more.length + 1; } let y = f.y0;
  L.floors.forEach((q, i) => { for (const k in FL) q[k] ??= FL[k]; q.i = i; q.y = y; y += q.h; if (q.shops) { q.kind = 'shop'; q.n = q.shops.length; } if (q.doors?.length && q.kind === 'windows') q.kind = 'house'; q.x0 ??= 0; q.n = Math.max(0, Math.round(q.n)); q.bw ??= (f.W - q.x0 * 2) / Math.max(1, q.n); const rep = q.repeat || 1, lh = q.h / rep; q.lh = lh; if (q.kind !== 'shop' && (q.bw < .8 || !q.n)) { q.n = 0; q.kind = 'blank'; }
    if (q.win && q.kind !== 'shop') { const w = q.win; w.sill ??= .8; w.arch ??= 0; w.cols ??= 1; w.rows ??= 1; w.meet ??= 0; w.lights ??= 1; w.fw ??= .06; w.depth ??= .13; w.w = Math.min(w.w ?? 1.1, q.bw - .24); w.h = Math.min(w.h ?? 1.7, lh - w.sill - .12); if (w.h < .3 || w.w < .3) q.kind = 'blank'; } else if (q.kind === 'windows') q.kind = 'blank';
    if (q.doors?.length) { const d = q.door ??= {}; d.w ??= .95; d.fan ??= .5; d.h = Math.min(d.h ?? 2.1 + d.fan, q.h - .25); d.sill ??= .15; d.arch ??= 0; d.color ??= 0x1a1c1e; d.kind ??= 'panel'; d.depth ??= .22; d.w = Math.min(d.w, q.bw - .2); }
    for (const s of q.shops || []) { s.paint ??= 0x1c2a33; s.sign ??= -1; s.ink ??= inkOn(s.paint, s.sign); s.door ??= 'right'; if (s.sells !== 'shut') s.sells ??= 'shelves'; s.look ??= look(s, f, 0); s.stall ??= .5; s.recess ??= .16; s.fascia ??= .62; s.top ??= Math.min(q.h - .16, 3.9); } });
  L.parapet = f.H - y; return aged(L, f);
}
/** Every opening of floor q: {x (middle), y (bottom), w, h, i, floor, door, blank, arch}. */
export function openings(L, f, q) {
  const out = []; if (!q.n || q.kind === 'shop' || q.kind === 'blank' || q.kind === 'curtain') return out; const lh = q.lh; for (let r = 0; r < (q.repeat || 1); r++) for (let i = 0; i < q.n; i++) { const door = !!q.doors?.includes(i), o = door ? q.door : q.win, x = q.x0 + (i + .5) * q.bw; out.push({ x, y: q.y + r * lh + o.sill, w: o.w, h: o.h, arch: o.arch, i, floor: q.i + r, door, blank: !!q.blanks?.includes(i), q }); } return out;
}

/** The records of all fronts, four numbers to a texel, 2048 texels to a row. */
export class Records {
  constructor() { this.a = new Float32Array(1 << 20); this.n = 0; }
  need(k) { if ((this.n + k) * 4 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } }
  put(x, y, z, w) { const i = this.n++ * 4, a = this.a; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; }
  /** Writes a finished layout and returns where it starts. */
  add(L, f) {
    const F = L.floors, n = F.length, R = this.n; this.need(8 + n * 6 + 90); let ex = 4 + n * 4; const c = L.cornice, last = F[n - 1], put = this.put.bind(this);
    put(SURF[L.wall] ?? 0, (f.seed % 997) / 7, n, last.repeat ? last.lh : 0); put(L.trim, L.frame, L.dirt, c ? Math.round(clamp(c.top ?? 0, 0, 20) * 100) * 256 + Math.round(clamp(c.h, 0, 2.5) * 100) : 0); const b = i => i < n ? F[i].y + F[i].h : 1e9; put(b(0), b(1), b(2), b(3)); put(b(4), b(5), b(6), b(7));
    for (const q of F) { const w = q.win || { w: 1, h: 1, sill: 1, arch: 0, cols: 1, rows: 1, meet: 0, fw: .06, lights: 1, depth: .13 }, k = KIND[q.kind] ?? 0; put(q.x0, q.bw, q.n, k);
      if (k === 1) put(q.panes ?? Math.max(1, Math.round((q.bw - .5) / 1.7)), q.lh, 0, 0); else if (k === 3) put(q.post ?? .04, w.h, w.sill, 0); else put(w.w / 2, w.h, w.sill, w.arch); let m = 0; for (const d of q.doors || []) if (d < 12) m += 2 ** d; for (const d of q.blanks || []) if (d < 12) m += 2 ** (d + 12);
      put(w.cols + w.rows * 16 + (w.meet ? 256 : 0) + Math.round(w.fw * 100) * 512 + w.lights * 16384, (HEAD[q.head] ?? 0) + Math.min(31, Math.round((q.headH ?? .25) / .05)) * 8 + Math.round((q.trimW ?? 0) * 100) * 256 + (q.sills === false ? 0 : 16384), m, q.band ?? 0); put(q.color ?? -1, (SURF[q.wall ?? L.wall] ?? 0) + Math.round((q.rust ?? 0) * 100) * 16, w.depth, k === 1 || q.doors?.length ? ex : 0); if (k === 1) ex += q.n * 2; else if (q.doors?.length) ex += 2; }
    for (const q of F) if (q.kind === 'shop') for (const [i, s] of q.shops.entries()) { put(s.paint, s.ink, s.sign, (SIDE[s.door] ?? 0) + (SHOP[s.sells] ?? 1) * 4 + s.look * 32); put(s.top - s.fascia, s.top, s.stall, s.recess); } else if (q.doors?.length) { const d = q.door; put(d.w / 2, d.h, d.sill, d.arch); put(d.color, DOOR[d.kind] ?? 0, d.fan, d.depth); }
    return R;
  }
  data() { const h = Math.max(1, Math.ceil(this.n / 2048)), a = this.a.slice(0, h * 2048 * 4); if (a.length === h * 8192) return { a, h }; const b = new Float32Array(h * 8192); b.set(a); return { a: b, h }; }
}
/** Styles ask for a name for each shop. Real ones are put in by letOut(), so there is none to make up. */
export const sign = () => -1;
