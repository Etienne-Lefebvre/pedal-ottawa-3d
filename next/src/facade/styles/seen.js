// Walls that somebody looked at on a photograph: drawn from the words written down for that one building (js/seen-walls.js, js/look.js) instead of a guess.
import { bar, balcony, shops, isShop, over } from '../ottawa.js';
import { SURFACES, faces } from '../../../ours/js/look.js';
export const meta = { id: 'seen', name: 'As on its photograph' };
export function fits(p) { return p.look && !p.look.house ? 2 : 0; }
/** A house of which only the surface and its colour are known (js/seen-houses.js): drawn like the others of its kind, but in what it is made of */
export function asSeen(L, p) { const o = p.look; if (!o?.house) return L; const boards = !['brick', 'buff', 'stone'].includes(o.surface); L.wall = surf(o.surface); L.floors.forEach((q, i) => { if (o.up && i >= o.up[0] - 1 && !q.wall) { q.wall = surf(o.up[1]); q.color = o.up[2]; } if (boards || o.up && i >= o.up[0] - 1) { q.head = 'none'; q.trimW = .09; if (q.win?.arch) q.win = { ...q.win, arch: 0 }; } /* no brick arches in boards or plaster */ }); if (boards) L.trim = 0xe9e8e4; return L; }
/** Boards and plaster have no stone over their windows */
export const masonry = (p) => !p.look?.house || ['brick', 'buff', 'stone'].includes(p.look.surface);
/** Which way a wall looks: from its two ends, left to right as seen from outside */
const toward = (list, f) => { const p = f.pts, n = p.length; return faces(list, -(p[n - 1] - p[1]), p[n - 2] - p[0]); };
/** Is this wall one of the two sides of the building, seen from its street? */
const aside = (f) => { const p = f.pts, n = p.length, a = f.plot.face, x = p[n - 1] - p[1], z = p[n - 2] - p[0]; return !!a && !f.main && Math.abs(-x * a[0] + z * a[1]) < .6 * Math.hypot(x, z); };
/** What was written down for this wall: a side of the building can have words of its own */
const wordsOf = (f) => { const o = f.plot.look; return o.sides?.find(([list]) => list ? toward(list, f) : aside(f))?.[1] ?? o; };
const shut = (f) => { const o = wordsOf(f); return f.W < (o.blank || 0) || !!o.shut && toward(o.shut, f); };
const at = (mask, i) => mask[i % mask.length] === 'x', NAME = ['stock', 'red', 'stucco', 'stone', 'glass', 'concrete', 'smooth', 'metal', 'tile', 'granite', 'timber', 'painted', 'siding'], surf = (s) => NAME[SURFACES[s]];
/** The storeys: the same on every side and part of the building. [ground floor, all others, how many of them] */
function heights(p, o, top, down) { const skip = o.skip || 0, H = p.H - down - top - skip, n = o.levels || Math.max(1, Math.round((H - .8) / (H > 14 ? 3.4 : 3.05))); if (n < 2) return [H, H]; let g = o.groundH || Math.min(H / n * (H > 14 ? 1.25 : 1.05), 6); let u = (H - g) / (n - 1); if (u < 2.35 || u > 6) { u = H / (n - 1 + 1.15); g = u * 1.15; if (u > 6 || u < 2.35) { const k = Math.max(2, Math.round(H / 3.3)); u = H / (k + .15); g = u * 1.15; } } return [g, u]; }
function plan(f, h) {
  const p = f.plot, o = wordsOf(f), down = f.down || 0, top = Math.min(o.top ?? (o.cornice !== undefined ? 1 : f.H > 12 ? .9 : .45), f.H * .4), [g0, u] = heights(p, o, Math.min(o.top ?? (o.cornice !== undefined ? 1 : p.H > 12 ? .9 : .45), p.H * .4), down), g = g0 + down /* the ground falls away along a shop front */, skip = f.H > g + (o.skip || 0) + u ? o.skip || 0 : 0;
  const rest = f.H - top - g - skip, many = rest < u * .6 ? 0 : Math.max(1, Math.floor(rest / u + .3)), hs = many ? Array(many).fill(u) : []; if (many) hs[many - 1] += Math.min(0, rest - many * u);
  const usual = { grid: 3, bands: 6, piers: 1.8, curtain: 1.6, punch: 3, plain: 3 }[o.kind], bare = o.kind === 'plain' || f.W < 1.5 || shut(f), n = bare ? 0 : Math.max(1, Math.round(f.W / (o.bay || usual))), B = f.W / Math.max(1, n);
  return { p, o, top, g, u, skip, hs, n, B, shop: isShop(f), low: f.from < .5 };
}
export function layout(f, h) {
  const { p, o, top, g, u, skip, hs, n, B, shop, low } = plan(f, h), S = [], end = o.ends && (o.blank || o.shut ? shut(f) : aside(f)) ? o.ends : null, m = SURFACES[end ? end[0] : o.surface], c = end ? end[1] : o === p.look ? p.color : o.colour, trim = o.trim ?? (o.kind === 'curtain' ? h.tone(c, .8) : h.tone(c, m < 2 ? 1.25 : 1.06)), k = o.kind, other = (i) => o.up && i >= o.up[0] - 1 ? o.up : o.low && i < o.low[0] ? o.low : null;
  const usual = { grid: [.76, 1.6], bands: [1, 1.7], piers: [.7, 2.1], curtain: [1, u - .8], punch: [.45, 1.5], plain: [.5, 1.4] }[k], w0 = o.win ? o.win[0] : B * usual[0], wh = (H) => Math.min(o.win ? o.win[1] : usual[1], H - .35), ww = k === 'bands' || k === 'curtain' ? B : Math.min(w0, B - .12), sill = (H) => Math.min(o.sill ?? Math.max(.12, (H - wh(H)) * (k === 'punch' ? .62 : .55)), H - wh(H) - .1);
  const deep = o.depth ?? { grid: .32, bands: .14, piers: .34, curtain: .06, punch: .12, plain: .1 }[k], cols = o.panes?.[0] ?? (k === 'bands' ? Math.max(2, Math.round(B / 1.5)) : k === 'curtain' ? 1 : ww > 1.4 ? 2 : 1), rows = o.panes?.[1] ?? 1, off = []; if (o.mask) for (let i = 0; i < Math.min(12, n); i++) if (!at(o.mask, i)) off.push(i);
  const bal = o.bal && n && f.W > 4 && (!o.balon || toward(o.balon, f)) ? Array.from({ length: n }, (_, i) => i).filter(i => at(o.bal, i) && !off.includes(i)) : [];
  const win = (H) => ({ w: ww, h: wh(H), sill: sill(H), cols, rows, fw: .05, depth: k === 'grid' ? .22 : .12, ...(o.arch ? { arch: 1 } : {}), ...(m < 2 && ww < 1.3 && !o.panes ? { cols: 1, rows: 2, meet: 1 } : {}) });
  const storey = (H, i) => { const q = other(i); return { h: H, n, sills: k === 'punch' && m < 3, ...(off.length ? { blanks: off } : {}), ...(k === 'curtain' ? { kind: 'curtain', post: .04, win: { h: H - .75, sill: .7, cols, rows } } : { win: win(H) }), ...(o.lintel ? { head: 'stone', headH: .24 } : o.arch ? { head: 'brick', headH: .24 } : {}), ...(o.in !== undefined ? { color: o.in, wall: 'smooth' } : {}), ...(q ? { wall: surf(q[1]), color: q[2] } : {}), ...(bal.length && i ? { doors: bal.filter(b => b < 12), door: { w: Math.min(2, B - .4), h: Math.min(2.1, H - .4), fan: 0, sill: .05, color: 0xc9c7c0, kind: 'glazed', depth: .1 } } : {}) }; };
  const floors = [], q0 = other(0), dark = 0x2d3134; let y1 = g;
  if (!hs.length && f.H < g + 1) y1 = Math.max(2.2, f.H - top);
  if (shop) floors.push({ h: y1, shops: shops(f, h, y1, { paints: [0x24282b, 0x3a4044, 0x4a4238, 0x5a4c3c], unit: 6.4, top: 4.3 }), ...(q0 ? { wall: surf(q0[1]), color: q0[2] } : {}) });
  else if (o.ground === 'columns' && low) floors.push({ h: y1, n: Math.max(n ? 1 : 0, Math.round(f.W / 4)), kind: 'curtain', post: .06, color: dark, win: { h: y1 - .7, sill: .2, cols: 2, rows: 2 } });
  else if (o.ground === 'glazed' && low) floors.push({ h: y1, n: Math.max(n ? 1 : 0, Math.round(f.W / 3.6)), kind: 'curtain', post: .05, win: { h: y1 - .8, sill: .2, cols: 2, rows: 1 } });
  else if (o.ground === 'closed') floors.push({ ...storey(y1, 0), n: 0, doors: undefined });
  else { const G = storey(y1, 0), d = f.main && n && low ? n >> 1 : -1; if (d >= 0 && k !== 'curtain') { G.doors = [Math.min(d, 11)]; G.door = { w: Math.min(p.H > 11 ? 2 : 1, B - .3), h: Math.min(2.5, y1 - .35), fan: .35, sill: .12, color: 0x2f3336, kind: p.H > 8 ? 'glazed' : 'panel', depth: .2 }; } floors.push(G); }
  if (skip) floors.push({ h: skip, n: 0 }); hs.forEach((H, i) => floors.push(storey(H, i + 1)));
  // what stands out from the wall
  const y2 = y1 + skip, upto = y2 + hs.reduce((a, b) => a + b, 0), lo = shop ? over(y1, 4.3) : low ? (o.ground === 'columns' || o.ground === 'glazed' ? y1 : 0) : 0, solid = (a, b, y0, y3, z, col = 'wall', mm = m > 10 ? 10 : m) => { if (b - a > .02 && y3 - y0 > .02) S.push(bar(Math.max(0, a), Math.min(f.W, b), Math.max(y0, 0), Math.min(y3, f.H), z, col, mm)); };
  const rows3 = []; { let y = y2; hs.forEach((H, i) => { rows3.push([y, H, i + 1]); y += H; }); if (!shop && !(low && (o.ground === 'columns' || o.ground === 'glazed' || o.ground === 'closed'))) rows3.unshift([0, y1, 0]); }
  if (n && f.W > 2.4) {
    if (k === 'grid') { const e = (B - ww) / 2; for (let i = 0; i <= n; i++) solid(i * B - e, i * B + e, rows3[0]?.[0] ?? lo, upto, deep); let last = null; for (const [y, H] of rows3) { const s = sill(H), a = last ?? y; solid(0, f.W, a, y + s, deep - .04); last = y + s + wh(H); } if (last !== null) solid(0, f.W, last, upto, deep - .04); }
    if (k === 'bands') { let last = null; for (const [y, H] of rows3) { const s = sill(H); solid(0, f.W, last ?? Math.max(y, lo), y + s, deep); last = y + s + wh(H); } if (last !== null) solid(0, f.W, last, upto, deep); }
    if (k === 'piers') { const e = (B - ww) / 2; for (let i = 0; i <= n; i++) solid(i * B - e, i * B + e, lo, upto, deep); }
    if (k === 'curtain' && o.trim !== undefined) for (let i = 0; i <= n; i++) solid(i * B - .05, i * B + .05, lo, upto, .14, o.trim, 7);
    if (o.ground === 'columns' && low && !shop) { const each = Math.max(3.6, B * Math.max(1, Math.round(6 / B))), q = Math.max(1, Math.round(f.W / each)); for (let i = 0; i <= q; i++) { const x = Math.min(f.W - .45, Math.max(.45, i * f.W / q)); solid(x - .45, x + .45, 0, y1, .55); } }
  }
  const out = k === 'grid' || k === 'bands' || k === 'piers' ? deep : .02;
  if (n && (k !== 'punch' && k !== 'plain' || o.top || skip)) { if (skip) solid(0, f.W, y1 - .05, y2, out + .03); if (k !== 'curtain') solid(0, f.W, upto, f.H, out + .03); else solid(0, f.W, f.H - Math.max(.5, o.top || 0), f.H, .16, o.cap ?? trim, 7); }
  if (o.slab !== undefined && !(m < 2 && shut(f))) for (const [y, , i] of rows3) if (i) solid(0, f.W, y - .16, y + .08, out + .05, o.slab, 5);
  if (bal.length) { const rail = { bars: 0, panel: 1, glass: 2 }[o.rail || 'bars'], d = o.inset ? .35 : o.bd || 1.5, sl = o.slab ?? 0xb9b4a8, front = o.rc ?? (rail === 1 ? h.tone(c, 1.05) : rail === 2 ? 0x9fb2b4 : 0x33383b); for (const [y, , i] of rows3) { if (!i) continue; let run = null; for (const b of [...bal, -9]) { if (run && b === run[1] + 1) { run[1] = b; continue; } if (run) { const a = run[0] * B + .12, e = (run[1] + 1) * B - .12; balcony(S, (a + e) / 2, e - a, y, d, rail, sl, front); } run = [b, b]; } } }
  if (o.cornice !== undefined) S.push(bar(0, f.W, f.H - .85, f.H - .6, .14, o.cornice, 6), bar(0, f.W, f.H - .6, f.H - .3, .4, o.cornice, 6), bar(0, f.W, f.H - .3, f.H - .14, .5, o.cornice, 6)); else if (o.cap !== undefined) solid(0, f.W, f.H - .35, f.H + .02, out + .1, o.cap, 7);
  if (f.main && low && !shop && f.W > 8 && p.H > 11 && o.ground !== 'columns') { const x = n ? (Math.min(n >> 1, 11) + .5) * B : f.W / 2; S.push(bar(x - 2.2, x + 2.2, Math.min(y1 - .4, 3.1), Math.min(y1 - .15, 3.35), Math.min(2.2, Math.max(.7, f.pave - 1.6)), o.trim ?? 0x565b5e, 7)); }
  return { wall: surf(end ? end[0] : o.surface), color: k === 'curtain' && !end ? o.glass ?? c : c, trim, frame: o.fr ?? (k === 'curtain' ? 0x3b4347 : m < 2 ? 0xd9d5ca : 0x3a3f42), dirt: h.range(p, 'dirt', .1, .35), cornice: null, floors, solids: S };
}
export function dress(f, h) { const { shop, o } = plan(f, h); if (shop) f.shopfront({ kind: 'plain', blinds: .12, signs: .2 }); else if (o.kind === 'punch' && SURFACES[o.surface] < 4) f.each((q) => f.put('sill', q.x, q.y, { o: { w: q.w + .2 } })); if (f.plot.roof !== 'parapet') f.band('gutter', f.H - .16, { far: true, slot: 'metal', color: 0xd9d7d0 }); }
