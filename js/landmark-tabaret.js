import { LandmarkModel, WINDOW, outward, rect } from './landmark-kit.js';

// Tabaret Hall, the University of Ottawa's oldest great building (A. O. Von Herbulis, begun in 1903): pale stone on a grey
// base, two storeys between flat pilasters, a heavy cornice with the third storey above it, and a porch of four Ionic
// columns over a double stair on Laurier Avenue East.
//
// Outline: OpenStreetMap. Heights: the federal 1 m surface survey. The front and its north-east end follow openly licensed
// photographs (tools/data/landmark-photos.md); the sides towards the campus repeat them, and the roofs' colours are assumed.
//
// Own axes: x along the front on Laurier (to the right when facing it), z out of it, y in world heights.

export const TABARET_FRAME = { ox: 555, oz: -346, ux: 0.8746, uz: -0.4848 };
const G = 28.2, FOOT = 25.5, { RECT, ROUND } = WINDOW;
const STONE = { color: [0.45, 0.395, 0.3], data: [1.15, 0.46, 0.035, 0.88] }, GREY = { color: [0.4, 0.4, 0.38], data: [1.5, 0.8, 0.05, 0.82] }, TRIM = [0.5, 0.445, 0.345], DARK = [0.06, 0.062, 0.066];
const ROOF = { kind: 'stone', color: [0.2, 0.2, 0.195], data: [4, 4, 0, 0.96] }, GREEN = { color: [0.16, 0.25, 0.2], data: [0.55, 0, 0, 0] };
const BASE = 3.2, CORNICE = 12.4, TOP = 17.3;
const ROWS = [{ y: G + 4.4, h: 2.75, w: 1.45, style: RECT, lights: 1 }, { y: G + 8.35, h: 2.35, w: 1.45, style: RECT, lights: 1 }, { y: G + 13.75, h: 1.75, w: 1.3, style: RECT, lights: 1 }];

/** One wall in three layers: grey base, two storeys between pilasters, cornice and top storey */
function wall(m, A, B, { n, base = true, pilasters = true, door } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.4) return; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = -uz, nz = ux, rot = Math.atan2(uz, ux), at = (s, d) => [A[0] + ux * s + nx * d, A[1] + uz * s + nz * d], margin = L > 8 ? 0.9 : 0.4;
  m.wall(A, B, FOOT, G + BASE, GREY); m.wall(A, B, G + BASE, G + TOP, STONE); const bays = m.bays(A, B, { n, pitch: 3.7, margin });
  bays.forEach((b, i) => { for (const r of ROWS) if (door !== i || r !== ROWS[0]) m.window(b.x, b.z, b.nx, b.nz, r.y, Math.min(r.w, b.width * 0.7), r.h, r.style, { lights: 1, color: DARK }); if (base) m.window(b.x, b.z, b.nx, b.nz, G + 0.5, Math.min(1.5, b.width * 0.7), 2, RECT, { lights: 1, color: DARK });
    for (const r of ROWS.slice(0, 2)) m.box(b.x + nx * 0.1, b.z + nz * 0.1, 0.95, 0.16, r.y - 0.22, r.y, { rot, bottom: true, color: TRIM }); });
  if (pilasters) for (let i = 0; i <= bays.length; i++) { const s = margin + (i * (L - 2 * margin)) / Math.max(1, bays.length), hw = i && i < bays.length ? 0.42 : 0.62; for (const [y0, y1] of [[G + BASE + 0.3, G + CORNICE - 0.7], [G + 13.5, G + 15.7]]) m.box(...at(Math.min(L - hw, Math.max(hw, s)), 0.02), hw, 0.16, y0, y1, { rot, top: { color: TRIM }, ...STONE }); }
  const run = (y, h, d) => m.box(...at(L / 2, d / 2), L / 2 + d, d / 2 + 0.05, y, y + h, { rot, bottom: true, color: TRIM, top: { color: TRIM } });
  run(G + BASE, 0.28, 0.16); run(G + CORNICE - 0.7, 0.55, 0.14); run(G + CORNICE + 0.35, 0.5, 0.85); run(G + 15.75, 0.25, 0.14); run(G + TOP - 0.4, 0.4, 0.32); m.corbels(A, B, G + CORNICE - 0.15, { h: 0.55, d: 0.45, pitch: 0.7, trim: TRIM });
}
/** A wing: walls along the edges named, a flat roof just under the parapet */
function wing(m, poly, sides, o = {}) { const p = outward(poly); p.forEach((A, i) => { const B = p[(i + 1) % p.length]; if (sides.includes(i)) wall(m, A, B, o[i] || {}); else { m.wall(A, B, FOOT, G + TOP, STONE); } }); m.flat(p, G + TOP - 0.25, ROOF); }

export function buildTabaret() {
  const m = new LandmarkModel('Tabaret Hall', TABARET_FRAME); m.style.stone = { ...STONE }; m.style.trim = TRIM;
  // the wing on Laurier, its twin at the back, and the long middle between them
  wing(m, rect(-20, -18, 19.8, 0.4), [0, 1, 2, 3], { 0: { n: 11, door: 5 }, 1: { n: 4 }, 3: { n: 4 } });
  wing(m, rect(-24.5, -92.4, 18.8, -74.2), [0, 1, 2, 3]); wing(m, rect(-7.4, -97.3, 4.5, -92.2), [1, 2, 3], { 1: { n: 1 }, 3: { n: 1 } });
  wing(m, rect(-13.4, -74.4, 8.8, -17.8), [1, 3]); m.box(-0.8, -45.6, 3.6, 24.6, G + TOP - 0.3, 46.9, { color: ROOF.color, data: ROOF.data, top: { color: ROOF.color, data: ROOF.data } });
  m.lathe(-2.5, -46.4, [[5.4, 46.9], [5.4, 47.5], [5, 48.6], [3.9, 49.7], [2.2, 50.4], [0, 50.7]], 20, { kind: 'copper', smooth: true, ...GREEN });
  // --- The gabled hall in the middle of the side towards Cumberland Street ---
  const E = 42.4, R = 46.7, hx0 = 8.6, hx1 = 15, z0 = -54, z1 = -37.5, zm = (z0 + z1) / 2, hall = outward(rect(hx0, z0, hx1, z1));
  hall.forEach((A, i) => { const B = hall[(i + 1) % 4]; m.wall(A, B, FOOT, G + BASE, GREY); m.facade(A, B, G + BASE, E, { rows: i === 3 ? [] : [{ y: G + 4.6, h: 5.6, w: 1.7, style: ROUND, lights: 2 }], pitch: 4, margin: 0.8, strings: [[E - 0.7, 0.7, 0.3]] }); });
  m.tri('stone', [hx1, E, z1], [hx1, E, z0], [hx1, R, zm], STONE);
  m.quad('copper', [hx0 - 5, E, z1 + 0.5], [hx1 + 0.4, E, z1 + 0.5], [hx1 + 0.4, R + 0.2, zm], [hx0 - 5, R + 0.2, zm], GREEN); m.quad('copper', [hx1 + 0.4, E, z0 - 0.5], [hx0 - 5, E, z0 - 0.5], [hx0 - 5, R + 0.2, zm], [hx1 + 0.4, R + 0.2, zm], GREEN);
  // --- The parts towards the campus: a tall hall, a low wing behind it, one storey before it ---
  const tall = rect(-42.4, -54, -13.2, -37.2); m.facades(tall, FOOT, 50, { rows: [{ y: G + 4.4, h: 2.4, w: 1.5, style: RECT, lights: 1 }, { y: G + 8.4, h: 2.4, w: 1.5, style: RECT, lights: 1 }, { y: G + 13.4, h: 2.4, w: 1.5, style: RECT, lights: 1 }], strings: [[G + BASE, 0.3, 0.15], [49.4, 0.6, 0.25]], pitch: 4.6, skip: [1] }); m.flat(tall, 49.8, ROOF);
  const low = [[-41, -55], [-37.2, -90.3], [-24.6, -90.6], [-25.8, -54]]; m.facades(low, FOOT, 39.2, { rows: [{ y: G + 1.4, h: 2.2, w: 1.7, style: RECT, lights: 2 }, { y: G + 5.6, h: 2.2, w: 1.7, style: RECT, lights: 2 }], strings: [[38.7, 0.5, 0.2]], pitch: 4 }); m.flat(low, 39, ROOF);
  const annex = [[-31, -0.4], [-31.5, -37], [-9.8, -36.4], [-10, -17.9], [-19.4, -17.9], [-19.8, -0.4]]; m.facades(annex, FOOT, 33.4, { rows: [{ y: G + 1, h: 2.4, w: 2.4, style: RECT, lights: 3 }], strings: [[33, 0.4, 0.2]], pitch: 4.2 }); m.flat(annex, 33.2, ROOF);

  // --- The porch: a granite podium, four Ionic columns, the cornice carried round it and a balustrade ---
  const floor = G + BASE, px = 6.1, pz = 4.1; m.prism(rect(-px, 0.2, px, pz), FOOT, floor, { ...GREY, top: { ...GREY } }); m.box(0, pz / 2 + 0.2, px + 0.12, pz / 2 + 0.1, floor - 0.35, floor + 0.02, { color: GREY.color, data: GREY.data });
  for (const x of [-4.95, -1.75, 1.75, 4.95]) { const y1 = G + CORNICE - 0.9; m.box(x, 3.35, 0.62, 0.62, floor, floor + 0.22, { color: TRIM }); m.lathe(x, 3.35, [[0.6, floor + 0.22], [0.62, floor + 0.36], [0.52, floor + 0.5], [0.52, floor + 3.2], [0.49, floor + 5.5], [0.44, y1 - 0.5]], 14, { smooth: true, color: TRIM, data: [4, 20, 0, 0.8] });
    m.box(x, 3.35, 0.6, 0.4, y1 - 0.42, y1 - 0.14, { color: TRIM, bottom: true }); for (const s of [-1, 1]) m.tube([[x + s * 0.52, y1 - 0.32, 2.92], [x + s * 0.52, y1 - 0.32, 3.78]], [0.2, 0.2], 8, { kind: 'stone', color: TRIM }); m.box(x, 3.35, 0.56, 0.52, y1 - 0.14, y1, { color: TRIM, bottom: true }); }
  const y = G + CORNICE - 0.9; m.box(0, 2.3, 5.75, 1.9, y, y + 1.35, { ...STONE, bottom: true }); m.box(0, 2.45, 6.35, 2.6, y + 1.35, y + 1.75, { color: TRIM, bottom: true, top: { color: TRIM } }); for (const [A, B] of [[[-5.75, 4.2], [5.75, 4.2]], [[5.75, 4.2], [5.75, 0.4]], [[-5.75, 0.4], [-5.75, 4.2]]]) { m.corbels(A, B, y + 0.9, { h: 0.45, d: 0.4, pitch: 0.7, trim: TRIM }); m.balustrade(A, B, y + 1.75, { h: 1.15, pitch: 3.8, color: TRIM }); }
  m.window(0, 0.4, 0, 1, floor + 0.05, 2.1, 3.9, RECT, { lights: 2, color: DARK }); for (const s of [-1, 1]) for (const x of [3.35]) m.beam([s * 4.95, floor + 1, x], [s * 1.75, floor + 1, x], 0.06, 0.06, { kind: 'plain', color: [0.02, 0.02, 0.022], data: [0.5, 0.4, 0, 0] });
  // --- The double stair: a flight from either side up to a landing, behind a wall with a half-round window ---
  const s0 = pz, s1 = 7.2, steps = 16, rise = (floor - 0.7 - G) / steps, far = 8.4;
  m.prism(rect(-2, s0, 2, s1), FOOT, floor - 0.7, { ...GREY, top: { ...GREY } }); for (let i = 0; i < 4; i++) m.box(0, s0 + 0.2 + i * 0.32, 1.7, 0.2, floor - 0.7, floor - (i + 1) * 0.16, { ...GREY });
  for (const s of [-1, 1]) for (let i = 0; i < steps; i++) { const w = (far - 2) / steps, x = s * (2 + w * (i + 0.5)); m.box(x, (s0 + s1) / 2, w / 2, (s1 - s0) / 2, FOOT, floor - 0.7 - rise * (i + 1) + rise * 0.02, { ...GREY }); }
  const w0 = s1, w1 = s1 + 0.75, prof = [[-9.4, G + 0.95], [-8.2, G + 0.95], [-2.7, G + 3.4], [2.7, G + 3.4], [8.2, G + 0.95], [9.4, G + 0.95]];
  for (let i = 0; i + 1 < prof.length; i++) { const [xa, ya] = prof[i], [xb, yb] = prof[i + 1]; m.quad('stone', [xa, FOOT, w1], [xb, FOOT, w1], [xb, yb, w1], [xa, ya, w1], GREY); m.quad('stone', [xb, FOOT, w0], [xa, FOOT, w0], [xa, ya, w0], [xb, yb, w0], GREY); m.quad('stone', [xa, ya, w1], [xb, yb, w1], [xb, yb, w0], [xa, ya, w0], { ...GREY, color: [0.47, 0.47, 0.45] }); }
  for (const s of [-1, 1]) m.quad('stone', ...(s > 0 ? [[9.4, FOOT, w1], [9.4, FOOT, w0], [9.4, G + 0.95, w0], [9.4, G + 0.95, w1]] : [[-9.4, FOOT, w0], [-9.4, FOOT, w1], [-9.4, G + 0.95, w1], [-9.4, G + 0.95, w0]]), GREY);
  m.window(0, w1, 0, 1, G + 0.75, 2.3, 1.25, ROUND, { lights: 3, color: DARK }); for (const x of [-2.4, 2.4]) m.lamp(x, (w0 + w1) / 2, G + 3.4, { h: 1.7, globes: 1, r: 0.24 });
  return m;
}
