// Public buildings with few windows: limestone cut by tall slits, as on the Court House, or ribbed concrete with none upstairs, as at the police station.
import { bar, shops, isShop, over } from '../ottawa.js';
export const meta = { id: 'court', name: 'Public building of 1960 to 1990' };
export function fits(p) { return p.wall === 'strips' || p.wall === 'blank' ? 1 : 0; }
export function layout(f, h) {
  const p = f.plot, slit = p.wall === 'strips', shop = isShop(f), hs = h.storeys(f.H - .9), n = slit && f.W > 3 ? Math.max(1, Math.round(f.W / 4.4)) : 0, B = f.W / Math.max(1, n), solids = [], y1 = hs[0], lo = shop ? over(y1, 4.2) : 0;
  const floors = hs.map(H => ({ h: H, n, sills: false, win: { w: .85, h: H - .14, sill: .02, cols: 1, rows: 1, depth: .45, fw: .05 } })); if (shop) floors[0] = { h: y1, shops: shops(f, h, y1, { paints: [0x24282b], unit: 7, stall: .12, recess: .6, top: 4.2 }) }; else if (f.main && f.W > 5) floors[0] = { h: y1, n: Math.max(1, Math.round(f.W / 4)), kind: 'curtain', post: .06, win: { h: y1 - .9, sill: .2, cols: 2, rows: 2 } };
  if (f.W > 2.5) { if (!slit) for (let x = .5; x < f.W; x += 1.05) solids.push(bar(x - .2, x + .2, hs.length > 1 ? y1 : lo, f.H - .5, .1, 'wall', 5)); else for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i + .5) * B + s * .62; solids.push(bar(x - .16, x + .16, hs.length > 1 ? y1 : lo, f.H - .9, .3, 'wall', 6)); } solids.push(bar(0, f.W, f.H - .6, f.H + .02, .16, 'wall', slit ? 6 : 5)); if (hs.length > 1) solids.push(bar(0, f.W, Math.max(y1 - .4, lo), y1 + .15, .35, 'wall', slit ? 6 : 5)); }
  return { wall: slit ? 'stone' : 'concrete', color: p.color, trim: h.tone(p.color, .8), frame: 0x2b2f31, dirt: h.range(p, 'dirt', .15, .4), cornice: null, floors, solids };
}
export function dress(f) { if (isShop(f)) f.shopfront({ kind: 'plain', blinds: 0, signs: 0 }); }
