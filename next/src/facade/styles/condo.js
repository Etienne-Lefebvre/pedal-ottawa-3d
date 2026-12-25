// Condominium towers since 2000: glass from floor to ceiling between white slab edges, panels of grey and dark brick, balconies behind glass, a brick podium at the street.
import { bar, balcony, bays, shops, isShop, storeys, over } from '../ottawa.js';
export const meta = { id: 'condo', name: 'Glass condominium' };
export function fits(p) { return p.wall === 'condo' ? 1 : 0; }
function plan(f, h) { const p = f.plot, n = f.W < 2.4 ? 0 : Math.max(1, Math.round(f.W / h.range(p, 'b', 3.4, 4.2))); return { p, n, B: f.W / Math.max(1, n), shop: isShop(f), on: f.W < 5 ? [] : bays(n, f, h), pod: f.H > 20 ? 2 : 1 }; }
export function layout(f, h) {
  const { p, n, B, shop, on, pod } = plan(f, h), hs = h.storeys(f.H - .7), solids = [], pale = h.pick(p, 'pale', [0xdadbd8, 0xc9ccca, 0xe2e0da, 0x8d9396]), dark = h.pick(p, 'panel', [0x5c6266, 0x3d4246, 0x7d8386, 0x6a5f55]), brick = h.pick(p, 'pod', [0x5a4038, 0x6e4a3c, 0x4a4643, 0x8a7a68, 0x7a3f33]), panel = p.known ? p.color : h.pick(p, 'mainc', [p.color, dark]);
  const floors = hs.map((H, i) => { const low = i && i <= pod; return { h: H, n, sills: false, ...(low ? { wall: 'red', color: brick } : { color: panel }), win: low ? { w: B - 1.3, h: Math.min(2.1, H - .8), sill: .4, cols: 2, rows: 1, fw: .05, depth: .2 } : { w: B - .55, h: H - .42, sill: .16, cols: 3, rows: 1, fw: .045, depth: .07 }, ...(on.length && i ? { doors: on.filter(b => b < 12), door: { w: B - .8, h: 2.35, fan: 0, sill: .05, color: 0x2e3336, kind: 'glazed', depth: .08 } } : {}) }; });
  if (shop) floors[0] = { h: hs[0], shops: shops(f, h, hs[0], { paints: [0x1c1e20, 0x2b2f33, 0x3a4044], unit: 6.4, stall: .15 }) }; else if (n) floors[0] = { h: hs[0], n: Math.max(1, Math.round(f.W / 4)), kind: 'curtain', post: .05, win: { h: hs[0] - .7, sill: .2, cols: 2, rows: 2 } };
  for (const [y, H, i] of storeys(hs)) { if (i > pod) solids.push(bar(0, f.W, y - .18, y + .1, .1, pale)); else if (i === 1) solids.push(bar(0, f.W, shop ? Math.max(y - .3, over(hs[0])) : y - .3, y, .12, brick, 1)); for (const b of on) balcony(solids, (b + .5) * B, B - .2, y, 1.5, 2, pale, 0x9db0b4); }
  solids.push(bar(0, f.W, f.H - .55, f.H + .02, .14, pale)); if (n > 1) for (let i = 0; i <= n; i++) if (!on.includes(i) && !on.includes(i - 1)) solids.push(bar(Math.max(0, i * B - .2), Math.min(f.W, i * B + .2), hs.slice(0, pod + 1).reduce((a, b) => a + b, 0), f.H - .5, .06, panel, 7));
  return { wall: 'metal', color: panel, trim: 0x59656b, frame: 0x2b3033, dirt: .1, cornice: null, floors, solids };
}
export function dress(f, h) { const { shop } = plan(f, h); if (shop) f.shopfront({ kind: 'plain', blinds: .05, signs: .2 }); }
