import { LandmarkModel, WINDOW, rect } from './landmark-kit.js';
import { arch, column, ledge } from './landmark-classic.js';

// The Senate of Canada Building, 2 Rideau Street, built as Ottawa's Union Station (Ross and Macfarlane, 1912): a front of
// pale stone with columns before a dark wall of glass, six more columns above the canal, and behind them the waiting hall
// under one great vault, with a round-headed window at either end.
//
// Outline, columns and heights: OpenStreetMap; heights checked against the federal 1 m surface survey. Windows, mouldings
// and the green canopy follow openly licensed photographs (tools/data/landmark-photos.md). The north side is assumed to
// repeat the one on the canal, without its columns.
//
// Own axes: x along the front (to the right when facing it, towards the canal), z out of it, y in world heights.

export const SENATE_FRAME = { ox: -78.4, oz: -416.7, ux: -0.433, uz: 0.901 };
const G = 30.1, FOOT = 20.5, { RECT, ROUND } = WINDOW;
const STONE = { color: [0.475, 0.435, 0.355], data: [1.6, 0.62, 0.03, 0.85] }, TRIM = [0.51, 0.47, 0.39], IRON = [0.022, 0.026, 0.03], DARK = { kind: 'plain', color: [0.02, 0.024, 0.028], data: [0.55, 0.3, 0, 0] };
const GREEN = { kind: 'copper', color: [0.05, 0.16, 0.115], data: [0.5, 0, 0, 0] }, ROOF = { kind: 'stone', color: [0.21, 0.21, 0.2], data: [4, 4, 0, 0.96] };
const COL = [G + 1.3, 44.3], ENT = [44.3, 47.3], TOP = 52;

/** The dark wall between the columns: storeys of wide windows with iron panels between them */
function dark(m, A, B, y0, y1, n) {
  m.wall(A, B, y0, y1, DARK); const rows = [[G + 1.6, 1.9], [G + 5, 2.6], [G + 8.6, 2.6], [G + 11.6, 2.3]];
  for (const b of m.bays(A, B, { n, margin: 0.1 })) for (const [y, h] of rows) if (y > y0 && y + h < y1 + 0.1) m.window(b.x, b.z, b.nx, b.nz, y, b.width * 0.86, h, RECT, { lights: 3, color: IRON });
}
/** Columns' beam, cornice with its teeth, and the storey above it with windows in pairs */
function crown(m, A, B, { top = TOP, n = 3, five = false, attic = true, d = 0.95 } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = -uz, nz = ux;
  ledge(m, A, B, ENT[0] + 1.15, 0.22, 0.16); m.corbels(A, B, ENT[1] - 0.75, { h: 0.7, d: 0.5, pitch: 0.42, trim: TRIM }); ledge(m, A, B, ENT[1] - 0.1, 0.42, d); ledge(m, A, B, ENT[1] + 0.32, 0.3, d * 0.6); ledge(m, A, B, top - 0.95, 0.35, 0.35); if (!attic) return;
  const at = (s) => [A[0] + ux * s, A[1] + uz * s], win = (s) => { const [x, z] = at(s); m.window(x, z, nx, nz, ENT[1] + 1.35, 1.15, 2, RECT, { lights: 1, color: IRON }); };
  if (five) for (let i = 0; i < 5; i++) win(L / 2 + (i - 2) * 1.75); else for (let i = 0; i < n; i++) for (const s of [-0.85, 0.85]) win((L * (i + 0.5)) / n + s);
}

export function buildSenate() {
  const m = new LandmarkModel('Senate of Canada Building', SENATE_FRAME); m.style.stone = { ...STONE }; m.style.trim = TRIM;
  // --- The front block: solid piers at its corners, dark walls set back between them, the beam above everything ---
  const flat = (p, y) => m.flat(p, y, ROOF);
  m.prism(rect(-21.1, -5.1, -17.6, 0), FOOT, ENT[0], {}); m.prism(rect(17.6, -4.1, 21.05, 0), FOOT, ENT[0], {}); m.prism(rect(-20.9, -34, 18.8, -2.1), FOOT, ENT[0], { top: false, color: STONE.color, data: STONE.data });
  m.prism(rect(-21.1, -34.8, 21.05, 0), ENT[0], TOP, { top: ROOF }); m.flat(rect(-21.1, -34.8, 21.05, 0), ENT[0], { ...STONE });
  for (const [a, b] of [[-17.6, -8.4], [8, 17.6]]) { dark(m, [a, -1.95], [b, -1.95], G + 0.4, ENT[0], 3); m.box((a + b) / 2, -1, (b - a) / 2, 1, FOOT, G + 1.3, {}); }
  for (const x of [-14.8, -11.2, 10.9, 14.7]) column(m, x, -0.8, ...COL, 0.78);
  for (const [a, b] of [[-21.1, -8.8], [8.1, 21.05]]) crown(m, [a, 0], [b, 0]);
  // the middle stands 2.6 m forward, with two columns and a canopy of green copper on chains
  m.prism(rect(-8.8, -2, -5.9, 2.1), FOOT, ENT[0], {}); m.prism(rect(5, -2, 8.1, 2.1), FOOT, ENT[0], {}); dark(m, [-5.9, 0.05], [5, 0.05], G + 4.8, ENT[0], 3); m.wall([-5.9, 0.05], [5, 0.05], G, G + 4.8, DARK); for (const x of [-4, -0.45, 3.1]) m.window(x, 0.05, 0, 1, G + 0.4, 2.6, 3.4, RECT, { lights: 2, color: [0.2, 0.15, 0.06], lit: true });
  for (const x of [-4.9, 3.95]) column(m, x, 1.05, G + 0.9, ENT[0], 0.78); m.box(-0.4, 1.2, 8.4, 1.3, FOOT, G + 0.35, {});
  const C = rect(-8.8, -1.5, 8.1, 2.5); m.prism(C, ENT[0], 53.6, { top: ROOF, bottom: true }); m.flat(C, ENT[0] + 0.01, STONE); crown(m, [-8.8, 2.5], [8.1, 2.5], { top: 53.6, five: true }); for (const [A, B] of [[[8.1, 2.5], [8.1, 0]], [[-8.8, 0], [-8.8, 2.5]]]) crown(m, A, B, { top: 53.6, attic: false });
  m.box(-0.4, 4.4, 6.5, 2.4, G + 5.1, G + 5.55, { ...GREEN, bottom: true }); m.box(-0.4, 4.4, 6.6, 2.5, G + 5.55, G + 5.7, { ...GREEN }); for (const x of [-6.6, -4.6, 3.8, 5.8]) m.beam([x, G + 5.6, 6.2], [x, G + 9.4, 2.15], 0.07, 0.07, DARK);
  m.prism(rect(-20.7, -26.4, 17.6, -6.2), TOP - 0.2, 54.4, { ...ROOF, top: ROOF }); m.prism(rect(-10, -24, 6, -9), 54.4, 56, { ...ROOF, top: ROOF });

  // --- The canal side: a plain storey down to the path, six columns, piers at either end ---
  m.prism(rect(18.8, -30.9, 21, -4), FOOT, G + 1.3, {}); dark(m, [18.85, -4.1], [18.85, -30.9], G + 1.3, ENT[0], 7); for (const z of [-7.9, -11.8, -15.6, -19.5, -23.4, -27.3]) column(m, 20.05, z, ...COL, 0.76);
  m.prism(rect(17.2, -35.3, 21, -30.9), FOOT, ENT[0], {}); crown(m, [21.05, 0], [21.05, -34.8], { n: 6 }); ledge(m, [21, 0], [21, -35.3], G + 0.9, 0.4, 0.2); for (const b of m.bays([21, -4], [21, -30.9], { n: 7 })) m.window(b.x, b.z, 1, 0, G - 4.4, 1.5, 2.8, RECT, { lights: 2, color: IRON });
  // the north side: windows in the same storeys
  for (const [A, B, n] of [[[-21.1, -34.5], [-21.1, -5.1], 7]]) { m.wall(A, B, FOOT, ENT[0], STONE); for (const b of m.bays(A, B, { n, margin: 1 })) for (const [y, h] of [[G + 1.4, 2], [G + 5, 2.6], [G + 8.6, 2.6], [G + 11.6, 2]]) m.window(b.x, b.z, -1, 0, y, 2, h, RECT, { lights: 2, color: IRON }); } crown(m, [-21.1, -34.8], [-21.1, 0], { n: 6 });

  // --- The waiting hall: a gable with a great arch at either end, lunettes high in its long walls ---
  const H = 51.5, S = 54, zc = -41.6;
  m.prism(rect(-21.5, -51.6, 20.7, -34.8), FOOT, H, { top: ROOF }); m.roof(rect(-21, -48, 20.2, -35.3), H, [-21, zc], [20.2, zc], H + 1.2, ROOF);
  for (const [x, s] of [[20.7, 1], [-21.5, -1]]) {
    m.box(x - s * 0.9, zc - 1.6, 1.1, 8.5, H, S - 1.4, { top: { color: TRIM } }); m.box(x - s * 0.9, zc - 0.2, 1.1, 5.6, S - 1.4, S, { top: { color: TRIM } }); for (const z of [-49.8, -35.2]) m.box(x + s * 0.1, z, 0.55, 1.7, FOOT, H - 3, {});
    m.window(x, zc, s, 0, G + 2.6, 9.4, 14.2, ROUND, { lights: 5, color: IRON, out: 0.1 }); arch(m, x, zc, s, 0, G + 12.1, 4.75, { w: 1.1, d: 0.55, n: 18 }); arch(m, x, zc, s, 0, G + 12.1, 6.2, { w: 0.45, d: 0.35, n: 18 });
    ledge(m, s > 0 ? [x, -34.8] : [x, -51.6], s > 0 ? [x, -51.6] : [x, -34.8], H - 3, 0.5, 0.75); ledge(m, s > 0 ? [x, -34.8] : [x, -51.6], s > 0 ? [x, -51.6] : [x, -34.8], G + 0.9, 0.4, 0.2);
  }
  ledge(m, [20.7, -51.6], [-21.5, -51.6], H - 0.6, 0.5, 0.3); for (const x of [-14, -0.4, 13.2]) { m.window(x, -51.6, 0, -1, 42.6, 7, 3.9, ROUND, { lights: 5, color: IRON }); arch(m, x, -51.6, 0, -1, 43, 3.5, { w: 0.6 }); }
  // --- The concourse over the old platforms, and the low new entrance behind it ---
  const lo = [[-21.8, -66], [20.2, -66], [20.2, -51.6], [-21.6, -51.6]]; m.prism(lo, FOOT, 42.2, { top: ROOF }); for (const [A, B] of [[[20.2, -51.6], [20.2, -66]], [[-21.8, -66], [-21.6, -51.6]]]) ledge(m, A, B, 41.4, 0.6, 0.35);
  for (const [x, s] of [[20.2, 1], [-21.7, -1]]) { m.window(x, -58.8, s, 0, 24.6, 6.4, 10.4, ROUND, { lights: 4, color: [0.03, 0.13, 0.085], out: 0.1 }); arch(m, x, -58.8, s, 0, 31.8, 3.25, { w: 0.8, d: 0.4 }); }
  const back = rect(-22, -85.1, 20.2, -66); m.prism(back, FOOT, 36.8, { top: false }); m.roof(back, 36.8, [-22, -75.5], [20.2, -75.5], 38.4, ROOF); for (const [A, B, n] of [[[20.2, -66], [20.2, -85.1], 4], [[20.2, -85.1], [-22, -85.1], 9], [[-22, -85.1], [-22, -66], 4]]) { ledge(m, A, B, 36.2, 0.5, 0.3); for (const b of m.bays(A, B, { n, margin: 1.2 })) m.window(b.x, b.z, b.nx, b.nz, 25.4, 3, 6.2, RECT, { lights: 3, color: IRON }); }
  for (const p of [rect(-21.5, -97.4, -4.9, -85.1), rect(6, -97, 22.4, -85.1)]) { m.prism(p, FOOT, 30.4, { top: ROOF }); m.facades(p, 23.5, 30.4, { rows: [{ y: 25, h: 3, w: 2.6, style: RECT, lights: 2, color: IRON }], pitch: 3.6 }); } m.prism(rect(-4.9, -103.8, 6, -85.1), FOOT, 32.6, { kind: 'glass', color: [0.05, 0.07, 0.075], data: [1.5, 2.6, 0, 1], top: { ...ROOF } });
  return m;
}
