// What Ottawa's building styles share: shops, and the solid things that belong to a wall at any distance (ribs, bands, balconies, porches).
// A solid is { x0, x1, y0, y1, z0, z1, c, m, far }: metres along the wall from its left end, height, and out from the wall. c: 'wall', 'trim' or a colour, m: the
// surface (1 red brick, 5 concrete, 7 metal ...), far: draw it as far away as something this thick. src/buildings.js builds them into the city, so they cast shadows and never pop.
const PAINT = [0x1b2a38, 0x1d3a30, 0x5a1a1f, 0x17181a, 0x4a4f52, 0x2b2430, 0x3b4a52, 0xc9c4b6, 0x243c4c, 0x6d2f22, 0x8b8f90, 0x2e2a26];
/** The shop units of a ground floor. Names and trades come from the map later (letOut in layout.js). */
export const shops = (f, h, H, o = {}) => Array.from({ length: Math.max(1, Math.round(f.W / (o.unit || 6))) }, (_, i) => ({ paint: h.pick(f.plot, 'paint' + i, o.paints || PAINT), sign: f.name(i), door: h.pick(f.plot, 'door' + i, ['left', 'right', 'middle']), sells: 'office', stall: o.stall ?? h.range(f.plot, 'stall' + i, .15, .55), fascia: o.fascia ?? .62, top: Math.min(H - .25, o.top ?? 4), recess: o.recess ?? .2 }));
/** Does this front get a shop floor? */
/** Where the shops of a ground floor of height H end: whatever lies on the wall over them starts here, or it hides their names. */
export const over = (H, top = 4) => Math.min(H - .25, top) + .02;
export const isShop = f => f.plot.use !== 'house' && f.W > 3.2;
/** The storeys above the ground floor as [foot, height] pairs, also those that the layout folds into one repeating floor. */
export function* storeys(hs) { let y = hs[0]; for (let i = 1; i < hs.length; i++) { yield [y, hs[i], i]; y += hs[i]; } }
export const bar = (x0, x1, y0, y1, z1, c = 'wall', m = 5, z0 = 0) => ({ x0, x1, y0, y1, z0, z1, c, m });
/** One balcony: a slab and a railing. rail: 0 bars (a top rail here, the bars are a moulding), 1 a solid front, 2 glass. */
export function balcony(out, x, w, y, d, rail, slab, front) { const a = x - w / 2, b = x + w / 2; out.push(bar(a, b, y - .19, y, d, slab)); if (rail === 1) out.push({ ...bar(a, b, y, y + 1.02, d, front), rail: 1 }); else if (rail === 2) out.push({ ...bar(a, b, y + .08, y + 1.06, d - .05, front, 7), rail: 1 }); else out.push({ ...bar(a, b, y + 1, y + 1.06, d - .03, front, 7), rail: 1, far: .16 }, { ...bar(a, b, y + .1, y + .14, d - .03, front, 7), rail: 1 }, ...posts(a, b, y, d - .03, front)); }
/** The posts of a railing of bars, less than a metre apart; the wall ends its two sides. */
const posts = (a, b, y, z, c) => { const n = Math.max(2, Math.ceil((b - a) / .8)), L = []; for (let i = 0; i <= n; i++) { const x = a + .02 + (b - a - .04) * i / n; L.push({ ...bar(x - .02, x + .02, y, y + 1.02, z, c, 7, z - .04), far: .08 }); } return L; };
export const RAILS = [0, 1, 2];
/** Which bays have a balcony: groups that repeat along the wall, the same on every floor. */
export const bays = (n, f, h) => { const p = f.plot, kind = h.pick(p, 'bays', ['pairs', 'every', 'ends', 'third']), a = []; for (let i = 0; i < n; i++) if (n < 3 ? i === 0 : kind === 'every' ? i % 2 === 0 : kind === 'pairs' ? i % 4 === 1 || i % 4 === 2 : kind === 'ends' ? i < 2 || i >= n - 2 : i % 3 === 1) a.push(i); return a; };
