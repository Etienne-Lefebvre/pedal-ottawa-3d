// The houses of Centretown, Sandy Hill and Lowertown, about 1880 to 1920: two and a half storeys of red brick, tall windows under brick arches or stone lintels, a wooden porch.
import { bar } from '../ottawa.js'; import { masonry } from './seen.js';
export const meta = { id: 'redbrick_house', name: 'Red-brick house', chimneys: true };
const FRAME = [0xe6e2d8, 0xe6e2d8, 0xdcd6c6, 0x2c3b33, 0x3a2622, 0x1f2123], PORCH = [0xe2ddd1, 0xd8d3c6, 0x5a3a30, 0x3b4a44, 0xb9b4a8, 0x7b8488], DOOR = [0x3b1d1a, 0x1d2f28, 0x20303f, 0x5a4632, 0x141516, 0x7a2e25, 0x8a8d86];
export function fits(p) { return p.wall === 'brick' && p.use === 'house' && p.H < 13.5 && (p.what === 1 || p.area < 300 && p.what !== 5) ? 1 : 0; }
function plan(f, h) {
  const p = f.plot, street = f.k === 2 && f.e >= 0, n = f.W < (street ? 1.8 : 2.2) ? 0 : f.main ? (f.W < 4 ? 1 : f.W < 7.4 ? 2 : Math.round(f.W / 2.9)) : street ? Math.max(1, Math.round(f.W / 3.3)) : Math.floor(f.W / 3.6), kind = h.pick(p, 'kind', ['arched', 'arched', 'lintel', 'lintel', 'plain']), units = Math.max(1, Math.round(f.W / 7)), side = h.chance(p, 'side', .5) ? 0 : 1;
  const B = f.W / Math.max(1, n), doors = f.main && n ? Array.from({ length: Math.min(units, n) }, (_, u) => { const a = Math.floor(u * n / units), b = Math.max(a, Math.floor((u + 1) * n / units) - 1); return side ? b : a; }) : [], sill = f.pave > 4.2 ? .48 : .2;
  const room = Math.min(f.pave - 2.8, p.room - .25), porch = f.main && n && f.H > 5 && room > 1.1 && h.chance(p, 'porch', .78) ? Math.min(2, room) : 0, two = porch && f.H > 6.4 && h.chance(p, 'two', .22), wide = h.chance(p, 'wide', .5); return { p, n, kind, B, doors, sill, porch, two, wide, street };
}
export function layout(f, h) {
  const { p, n, kind, B, doors, sill, porch, two, wide, street } = plan(f, h), flat = p.roof === 'parapet', hs = h.storeys(f.H - (flat && f.H > 5 ? .7 : .3)), arch = kind === 'arched' ? .3 : 0, sash = { cols: 1, rows: 2, meet: 1, fw: .06, depth: .11, arch };
  const floors = hs.map((H, i) => ({ h: H, n, head: kind === 'lintel' ? 'stone' : 'brick', headH: kind === 'lintel' ? .22 : .24, win: { ...sash, w: Math.min(i || !f.main ? .98 : B < 2.4 ? 1 : 1.5, B - .7), h: Math.min(i ? 1.6 : 1.65, H - 1.1), sill: i ? .72 : Math.max(.85, sill + .45), arch: i || !f.main ? arch : kind === 'arched' ? .22 : 0 } })), g = floors[0];
  if (doors.length) { g.doors = doors; g.door = { w: .95, h: Math.min(2.42, hs[0] - sill - .2), fan: .34, sill, color: h.pick(p, 'door', DOOR), kind: h.chance(p, 'glazed', .4) ? 'glazed' : 'panel', depth: .16 }; }
  if (!f.main && n) { const b = []; for (let i = 0; i < Math.min(n, 12); i++) if (h.hash(p.seed + i, 31) < (street ? n > 2 ? .2 : 0 : .35)) b.push(i); for (const q of floors) q.blanks = b; }
  const trim = kind === 'lintel' ? h.pick(p, 'stone', [0xb9ae9a, 0xa89d88, 0xc4bba8]) : p.color, frame = h.pick(p, 'frame', FRAME), paint = h.pick(p, 'porchc', PORCH), solids = [];
  if (flat && f.H > 5) solids.push(bar(0, f.W, f.H - .62, f.H - .5, .12, paint, 10), bar(0, f.W, f.H - .5, f.H - .28, .34, paint, 10), bar(0, f.W, f.H - .28, f.H - .2, .4, paint, 10)); // a wooden cornice under a flat roof
  if (porch) for (const i of wide ? [doors[0]] : doors) {
    const x = (i + .5) * B, full = wide && f.W < 9.5, w = full ? f.W - .3 : Math.min(2.5, B * 1.1), c = full ? f.W / 2 : Math.max(w / 2 + .05, Math.min(f.W - w / 2 - .05, x)), a = c - w / 2, b = c + w / 2, top = Math.min(hs[0] - .12, 3.1), P = (x, y0, y1) => solids.push(bar(x - .07, x + .07, y0, y1, porch - .04, paint, 10, porch - .18));
    solids.push({ ...bar(a, b, 0, sill, porch, 0x8d8a83, 5), hit: true }, bar(a - .12, b + .12, top, top + .2, porch + .15, paint, 10), bar(a - .18, b + .18, top + .2, top + .26, porch + .22, two ? paint : 0x4a4845, two ? 10 : 5)); const k = full ? Math.max(2, Math.round(w / 2.6)) : 1; for (let j = 0; j <= k; j++) P(a + .1 + (w - .2) * j / k, sill, top);
    if (sill > .3) { for (const s of full ? [[a, x - .75], [x + .75, b]] : []) if (s[1] - s[0] > .4) solids.push(bar(s[0], s[1], sill + .78, sill + .85, porch - .05, paint, 10, porch - .13)); for (let s = 1; s < 3 && Math.min(f.pave - 2.2, p.room) > porch + .35 * s; s++) solids.push(bar(x - .65, x + .65, 0, sill * (1 - s / 3), porch + .32 * s, 0x9a978f, 5, porch)); }
    if (two) { const y = top + .26, t2 = Math.min(f.H - .3, y + 2.35); for (let j = 0; j <= k; j++) P(a + .1 + (w - .2) * j / k, y, t2); solids.push({ ...bar(a + .04, b - .04, y + .85, y + .92, porch - .05, paint, 10), rail: 1 }, bar(a - .12, b + .12, t2, t2 + .14, porch + .15, paint, 10)); }
  }
  return { wall: p.mat === 'red' ? 'red' : 'stock', color: p.color, trim, frame, dirt: h.range(p, 'dirt', .2, .6), cornice: null, floors, solids };
}
export function dress(f, h) {
  const { p, kind, porch } = plan(f, h); f.each((o, q) => { f.put('sill', o.x, o.y, { o: { w: o.w + .2 } }); if (kind === 'lintel' && masonry(p)) f.put('lintel', o.x, o.y + o.h, { o: { w: o.w + .3 } }); });
  if (f.main) for (const o of f.open(0)) if (o.door) { if (!porch) f.put('steps', o.x, .12, { o: { w: o.w + .4 } }); if (h.chance(p, 'lamp', .6)) f.put('lantern', o.x + .75, 2.1, {}); }
  if (p.roof !== 'parapet') f.band('gutter', f.H - .16, { far: true, slot: 'metal', color: 0xd9d7d0 });
}
export const parts = { lintel: { meta: { size: { w: 1.4 } }, build: (k, detail, { w }) => ({ trim: k.box(w, .22, .05, 0xffffff, 0, .11, .025) }) } };
