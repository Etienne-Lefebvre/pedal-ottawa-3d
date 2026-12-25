// Main-street shops of Bank, Elgin, Dalhousie and Rideau: brick over a shop window, arched windows with raised brick hoods, a cornice of pressed metal; some were given a plain front later.
import { bar, shops, isShop } from '../ottawa.js';
export const meta = { id: 'main_street', name: 'Main-street shop' };
export function fits(p) { return p.wall === 'brick' && p.use === 'shop' && p.H < 14.5 ? 1 : 0; }
function plan(f, h) { const p = f.plot, plain = h.chance(p, 'plain', .38) || f.H < 6, n = f.W < 2 ? 0 : Math.max(1, Math.round(f.W / (plain ? 3.2 : 2.1))); return { p, plain, n, B: f.W / Math.max(1, n), shop: isShop(f) }; }
export function layout(f, h) {
  const { p, plain, n, B, shop } = plan(f, h), low = f.H < 6, hs = h.storeys(f.H - (p.roof === 'parapet' ? low ? .5 : 1 : .3)), look = h.pick(p, 'look', ['hood', 'arched', 'lintel']), w = plain ? Math.min(2, B - .7) : Math.min(1.05, B - .5), solids = [], tin = h.pick(p, 'tin', [0x5b4a40, 0x3c4a45, 0x8e8a7e, 0x7a3b30, 0xc4bdac, 0x44494d]);
  const floors = hs.map((H, i) => ({ h: H, n, head: plain ? 'none' : look === 'lintel' ? 'stone' : 'brick', headH: .28, win: { w, h: Math.min(plain ? 1.5 : 1.95, H - 1.05), sill: plain ? .9 : .66, arch: plain || look === 'lintel' ? 0 : look === 'arched' ? 1 : .3, cols: plain ? 2 : 1, rows: plain ? 1 : 2, meet: plain ? 0 : 1, fw: .06, depth: .13 } }));
  if (shop) floors[0] = { h: hs[0], shops: shops(f, h, hs[0], { unit: 5.6 }) }; const m = p.mat === 'red' ? 1 : 0, T = f.H;
  if (p.roof === 'parapet' && !low) { if (plain) solids.push(bar(0, f.W, T - .1, T + .03, .06, 'trim', 7)); else { solids.push(bar(0, f.W, T - .98, T - .84, .08, 'wall', m), bar(0, f.W, T - .5, T - .32, .2, tin, 7), bar(0, f.W, T - .32, T - .12, .42, tin, 7), bar(0, f.W, T - .12, T, .5, tin, 7)); const k = Math.max(2, Math.round(f.W / 1.25)); for (let i = 0; i <= k; i++) { const x = .14 + (f.W - .28) * i / k; solids.push(bar(x - .08, x + .08, T - .84, T - .32, .3, tin, 7)); } } }
  if (!plain && !low && shop && f.W > 4) for (const x of [.2, f.W - .2]) solids.push(bar(x - .2, x + .2, hs[0], T - .98, .09, 'wall', m)); // brick piers at both ends
  return { wall: m ? 'red' : 'stock', color: p.color, trim: h.pick(p, 'trim', [0xc0b6a2, 0xb0a690, 0xcfc8b8]), frame: h.pick(p, 'frame', [0xe0dcd2, 0x2a2d2e, 0x3c2d28, 0xcfcabd]), dirt: h.range(p, 'dirt', .25, .7), cornice: null, floors, solids };
}
export function dress(f, h) { const { p, plain, shop } = plan(f, h); if (shop) f.shopfront({ kind: plain ? 'plain' : h.pick(p, 'sf', ['old', 'plain']), blinds: .3, signs: .45 }); f.each(o => f.put('sill', o.x, o.y, { o: { w: o.w + .22 } }), { from: shop ? 1 : 0 }); if (f.H < 6 && f.W > 2) f.band('coping', f.H - .13, { far: true }); }
