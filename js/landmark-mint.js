import { LandmarkModel, WINDOW } from './landmark-kit.js';
import { ledge } from './landmark-classic.js';

// The gate of the Royal Canadian Mint on Sussex Drive (David Ewart, 1908): two eight-sided towers with battlements either side of
// the door, under a wide window and the royal arms. It stands before the plain building, whose own shape comes from OpenStreetMap.
//
// Place and heights: OpenStreetMap and the federal 1 m surface survey. The rest follows openly licensed photographs
// (tools/data/landmark-photos.md).
//
// Own axes: x along the front (to the right when facing it), z out of it, y in world heights.

export const MINT_FRAME = { ox: -437.35, oz: -1163.55, ux: -0.507, uz: -0.862 };
const G = 19.3, FOOT = 17.5, { RECT, DOOR } = WINDOW, STONE = { color: [0.25, 0.24, 0.205], data: [0.34, 0.75, 0.2, -0.5] }, CUT = [0.24, 0.245, 0.235], TRIM = { color: CUT, data: [1.1, 0.5, 0.05, 0.6] }, WOOD = [0.14, 0.07, 0.035], IRON = { kind: 'bronze', color: [0.035, 0.037, 0.04], data: [0.4, 0, 0, 0] };

export function buildMint() {
  const m = new LandmarkModel('Royal Canadian Mint', MINT_FRAME), oct = Math.PI / 8; m.style.stone = { ...STONE }; m.style.trim = CUT;
  // --- The gate between the towers ---
  m.box(0, -1.2, 3, 1.35, FOOT, G + 15.3, {}); m.box(0, 0.1, 2.6, 0.18, G + 14.9, G + 15.5, TRIM); m.box(0, 0.2, 0.85, 0.2, G + 14.6, G + 16.1, { ...TRIM, bottom: true });
  const A = [-2.6, 0.15], B = [2.6, 0.15]; for (const [y, h, d] of [[5.9, 1.15, 0.12], [5.7, 0.22, 0.25], [7.05, 0.3, 0.3], [13.9, 0.2, 0.15]]) ledge(m, A, B, G + y, h, d, TRIM);
  for (const x of [-1.12, 0, 1.12]) { m.window(x, 0.16, 0, 1, G + 10.1, 0.92, 1.75, RECT, { lights: 1, color: [0.08, 0.045, 0.03] }); m.window(x, 0.16, 0, 1, G + 12.1, 0.92, 0.75, RECT, { lights: 1, color: [0.08, 0.045, 0.03] }); }
  for (const x of [-1.72, -0.56, 0.56, 1.72]) m.box(x, 0.24, 0.1, 0.12, G + 9.9, G + 13, TRIM); for (const y of [9.75, 11.9, 12.95]) m.box(0, 0.24, 1.85, 0.14, G + y, G + y + 0.16, { ...TRIM, bottom: true });
  // the arms: a shield with its crown, the lion and the unicorn
  m.box(0, 0.35, 0.5, 0.18, G + 7.7, G + 9, { ...IRON, bottom: true }); m.lathe(0, 0.35, [[0.32, G + 9], [0.42, G + 9.25], [0.1, G + 9.6]], 8, IRON);
  for (const s of [-1, 1]) { m.tube([[s * 0.95, G + 7.45, 0.38], [s * 0.85, G + 8, 0.42], [s * 0.72, G + 8.6, 0.42], [s * 0.8, G + 9.1, 0.42], [s * 0.72, G + 9.35, 0.45]], [0.14, 0.22, 0.24, 0.17, 0.12], 7, IRON); m.tube([[s * 0.8, G + 8.5, 0.45], [s * 0.5, G + 8.7, 0.6]], [0.08, 0.06], 5, IRON); }
  // the door under its stepped hood
  for (const [w, y, d] of [[2.15, 5.3, 0.16], [1.9, 5.05, 0.3]]) { for (const s of [-1, 1]) m.box(s * w, 0.15 + d / 2, 0.14, d / 2, FOOT, G + y, TRIM); m.box(0, 0.15 + d / 2, w + 0.14, d / 2, G + y - 0.35, G + y, { ...TRIM, bottom: true }); }
  m.box(0, 0.12, 1.8, 0.1, FOOT, G + 4.7, TRIM); m.window(0, 0.24, 0, 1, G + 0.25, 2.3, 4, DOOR, { lights: 2, color: WOOD }); m.box(0, 0.24, 1.05, 0.05, G + 0.2, G + 2.7, { kind: 'stone', color: WOOD, data: [0.35, 2.6, 0, 0.4] });
  // --- The towers ---
  for (const s of [-1, 1]) {
    const x = s * 4, z = -0.5, o = { phase: oct }; m.lathe(x, z, [[2.18, FOOT], [2.18, G + 0.8], [2, G + 1.1], [2, G + 14.9]], 8, { ...o }); for (const y of [4.6, 9.1, 12.6]) m.lathe(x, z, [[2, G + y], [2.15, G + y + 0.08], [2.15, G + y + 0.25], [2, G + y + 0.4]], 8, { ...TRIM, ...o });
    m.lathe(x, z, [[2, G + 14.6], [2.3, G + 15.4], [2.3, G + 17], [2.42, G + 17.1], [2.42, G + 17.3]], 8, { ...TRIM, ...o });
    for (let i = 0; i < 16; i++) { const a = oct / 2 + i * oct, r = 2.18; m.box(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.13, 0.27, G + 17.2, G + 18.1, { rot: a, ...TRIM }); m.lathe(x + Math.cos(a) * r, z + Math.sin(a) * r, [[0.27, G + 18.1], [0, G + 18.5]], 4, { ...TRIM, phase: a + Math.PI / 4 }); }
    m.flat(Array.from({ length: 8 }, (_, i) => [x + Math.cos(oct + i * oct * 2) * 2.3, z + Math.sin(oct + i * oct * 2) * 2.3]), G + 17.1, TRIM);
    for (const k of [0, 1, 2, 3, 4]) { const a = k * Math.PI / 4, c = Math.cos(a), q = Math.sin(a), d = 2 * Math.cos(oct) + 0.02; for (const [y, h, w] of [[1.8, 1.9, 0.38], [6, 1.9, 0.38], [10.1, 1.7, 0.34], [13, 1.2, 0.26]]) if (k % 2 === (y > 5 && y < 12 ? 1 : 0)) m.window(x + c * d, z + q * d, c, q, G + y, w, h, RECT, { lights: 1, color: CUT }); }
  }
  return m;
}
