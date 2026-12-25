import { LandmarkModel, WINDOW, inset, ngon, outward, rect, triangulate } from './landmark-kit.js';

// The Supreme Court of Canada, 301 Wellington Street (Ernest Cormier, 1939-1946): pale granite under steep copper roofs, a
// front of seven tall windows between two wings, two courts behind it.
//
// Outlines and every slope of the roofs are OpenStreetMap's; heights are the federal 1 m surface survey's (the ridge in
// the middle is 4 m lower there than on the map). The front
// follows openly licensed photographs (tools/data/landmark-photos.md). None shows the sides and the back up close: the
// size and the number of their windows are assumed.
//
// Its own axes: x along the front, z towards Wellington Street.

export const COURT_FRAME = { ox: -955.5, oz: -81, ux: 57, uz: -32 };
const G = 28.4, FOOT = 25, GRANITE = { color: [0.42, 0.405, 0.37], data: [1.05, 2.1, 0.14, 0.72] }, TRIM = [0.46, 0.445, 0.41];
const COPPER = { kind: 'copper', color: [0.074, 0.104, 0.097], data: [0.6, 0, 0.05, 0] }, GRAVEL = { kind: 'stone', color: [0.2, 0.2, 0.19], data: [4, 4, 0, 0.96] };
const { RECT } = WINDOW;
// the slopes: height of the upper edge and of the slope above the street, the way it looks, its outline
const SLOPES = [
  [38, 14, 'E', [[17.4, -22.8], [17.5, -18.5], [16.1, -13.5], [19.4, -3.7], [10, -13.5]]],
  [38, 14, 'W', [[-16.9, -22.2], [-9.2, -13.1], [-18, -3], [-15.2, -13.5], [-16.8, -17.6]]],
  [38, 14, 'N', [[-9.2, -13.1], [-16.9, -22.2], [-12.7, -22.3], [-12.7, -23.5], [-7.3, -23.6], [-4.9, -23.7], [0, -21.3], [4.8, -23.8], [7.3, -23.9], [13.1, -24], [13.1, -22.8], [17.4, -22.8], [10, -13.5]]],
  [38, 14, 'S', [[-18, -3], [-9.2, -13.1], [10, -13.5], [19.4, -3.7], [17.4, -3.6], [10.4, -3.5], [8.8, -3.5], [5.3, -3.4], [-3.7, -3.3], [-7.3, -3.2], [-9.1, -3.1], [-15.9, -3]]],
  [31, 10, 'N', [[27.2, -72.1], [22.9, -65.1], [-24.9, -64.2], [-28.7, -71.1]]],
  [31, 10, 'E', [[27.2, -72.1], [22.9, -65.1], [29.7, -69.7]]],
  [31, 10, 'W', [[-28.7, -71.1], [-24.9, -64.2], [-31.6, -67.9]]],
  [31, 11, 'S', [[-24.9, -64.2], [-17.8, -56.9], [-17.1, -56.9], [-17.1, -58.3], [-16.5, -59.1], [-13.8, -59.2], [-13.1, -58.5], [-13.1, -57], [-8, -57.1], [-8.1, -59.1], [-0.9, -63.3], [6.2, -59.6], [6.3, -57.5], [11.3, -57.6], [11.3, -59.2], [11.8, -59.9], [14.4, -60], [15.1, -59.4], [15.2, -57.6], [16.2, -57.7], [22.9, -65.1]]],
  [32, 11, 'N', [[20.9, -23.8], [21.2, -23.8], [23.9, -20.5], [30.6, -28.9], [32, -29], [24.2, -19.6]]],
  [32, 11, 'N', [[-30.8, -26.9], [-23.9, -19.8], [-21.5, -22.7], [-20.6, -22.7], [-24.1, -19.1], [-31.7, -26.9]]],
  [32, 11, 'E', [[24.5, -6.9], [32.6, -0.1], [32, -29], [24.2, -19.6]]],
  [32, 11, 'W', [[-23.8, -5.4], [-24.1, -19.1], [-31.7, -26.9], [-31.1, 1.6]]],
  [32, 11, 'S', [[24.5, -6.9], [32.6, -0.1], [17.5, 0.1]]],
  [32, 11, 'S', [[-23.8, -5.4], [-31.1, 1.6], [-15.7, 1.3]]],
  [30, 3, 'N', [[17.5, -18.5], [21, -18.7], [23, -13.6], [16.1, -13.5]]],
  [30, 3, 'N', [[-16.8, -17.6], [-20.5, -17.5], [-22.5, -13.3], [-15.2, -13.5]]],
  [30, 6, 'S', [[16.1, -13.5], [23, -13.6], [19.4, -3.7]]],
  [30, 6, 'S', [[-22.5, -13.3], [-15.2, -13.5], [-18, -3]]],
  [32, 11, 'W', [[17.4, -3.6], [17.5, 0.1], [24.5, -6.9], [24.2, -19.6], [20.9, -23.8], [21, -18.7], [23, -13.6], [19.4, -3.7]]],
  [32, 11, 'E', [[-18, -3], [-22.5, -13.3], [-20.5, -17.5], [-20.6, -22.7], [-24.1, -19.1], [-23.8, -5.4], [-15.7, 1.3], [-15.9, -3]]],
  [31, 10, 'E', [[22.9, -65.1], [29.7, -69.7], [30.5, -32.4], [30.6, -28.9], [23.9, -20.5]]],
  [31, 11, 'W', [[16.2, -57.7], [22.9, -65.1], [23.9, -20.5], [21.2, -23.8], [21, -33.8], [16.6, -33.6]]],
  [31, 11, 'E', [[-24.9, -64.2], [-17.8, -56.9], [-17.2, -32.4], [-21.7, -32.4], [-21.5, -22.7], [-23.9, -19.8]]],
  [31, 10, 'W', [[-31.6, -67.9], [-24.9, -64.2], [-23.9, -19.8], [-30.8, -26.9], [-30.9, -30.7]]],
];
const FLATS = [
  [21, [[-7.5, -31.7], [-7.3, -23.6], [-12.7, -23.5], [-12.7, -29.2], [-12.5, -29.5], [-12.5, -31.5]]],
  [21, [[12.9, -30.1], [12.4, -30.5], [12.3, -32], [7.2, -31.8], [7.3, -23.9], [13.1, -24]]],
  [24, [[17.4, -22.8], [17.5, -18.5], [21, -18.7], [20.9, -23.8], [21.2, -23.8], [21, -33.8], [16.6, -33.6], [16, -33.6], [16.1, -30.5], [15.7, -30.1], [12.9, -30.1], [13.1, -24], [13.1, -22.8]]],
  [24, [[-21.5, -22.7], [-21.7, -32.4], [-17.2, -32.4], [-16.8, -32.4], [-16.7, -29.5], [-16.1, -29], [-12.7, -29.2], [-12.7, -23.5], [-12.7, -22.3], [-16.9, -22.2], [-16.8, -17.6], [-20.5, -17.5], [-20.6, -22.7]]],
];
const WAY = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };

/** A body under one sloping sheet of copper */
function slope(m, poly, h, rise, way) {
  const p = outward(poly), [dx, dz] = WAY[way], t = p.map(([x, z]) => x * dx + z * dz), a = Math.min(...t), b = Math.max(...t), y = t.map((v) => G + h - rise * (v - a) / (b - a)), at = (i) => [p[i][0], y[i], p[i][1]];
  p.forEach((A, i) => { const j = (i + 1) % p.length, B = p[j]; if (Math.max(y[i], y[j]) > G + h - rise + 0.6 && rise > 6) return; m.quad('stone', [A[0], FOOT, A[1]], [B[0], FOOT, B[1]], [B[0], y[j], B[1]], [A[0], y[i], A[1]]); });
  for (const [i, j, k] of triangulate(p)) m.tri('copper', at(i), at(j), at(k), COPPER);
}

/** A little copper dormer on a slope facing z (or x, for way E and W): its sill at height y, `run` metres of slope for one of rise */
function dormer(m, x, z, way, y, w, h, run) {
  const [nx, nz] = WAY[way], tx = nz, tz = -nx, P = (u, v, d) => [x + tx * u + nx * d, y + v, z + tz * u + nz * d], a = w / 2, back = -(h + a) * run - 0.1, o = COPPER;
  m.quad('copper', P(-a, -0.2, 0.1), P(a, -0.2, 0.1), P(a, h, 0.1), P(-a, h, 0.1), o); m.tri('copper', P(-a, h, 0.1), P(a, h, 0.1), P(0, h + a * 1.1, 0.1), o);
  m.quad('copper', P(a, -0.2, 0.1), P(a, -0.2, back), P(a, h, back), P(a, h, 0.1), o); m.quad('copper', P(-a, -0.2, back), P(-a, -0.2, 0.1), P(-a, h, 0.1), P(-a, h, back), o);
  m.quad('copper', P(a + 0.12, h - 0.1, 0.25), P(a + 0.12, h - 0.1, back), P(0, h + a * 1.15, back), P(0, h + a * 1.15, 0.25), o); m.quad('copper', P(-a - 0.12, h - 0.1, back), P(-a - 0.12, h - 0.1, 0.25), P(0, h + a * 1.15, 0.25), P(0, h + a * 1.15, back), o);
  const c = P(0, 0, 0.12); m.window(c[0], c[2], nx, nz, y, w * 0.78, h, RECT, { lights: 2, color: [0.1, 0.075, 0.05] });
}

export function buildSupremeCourt() {
  const m = new LandmarkModel('Supreme Court of Canada', COURT_FRAME); m.style.stone = { ...GRANITE }; m.style.trim = TRIM;
  for (const [h, rise, way, poly] of SLOPES) slope(m, poly, h, rise, way);
  for (const [h, poly] of FLATS) m.prism(poly, FOOT, G + h, { top: GRAVEL });
  // the court room in the middle, under its own ridge
  m.prism(rect(-8, -58.4, 7.2, -24), FOOT, G + 23, { top: false }); m.roof(rect(-8.2, -61, 7.4, -22), G + 23, [-0.6, -61], [-0.4, -22], G + 32.4, COPPER);
  for (const z of [-29, -35, -41, -47, -53]) for (const s of [-1, 1]) m.window(s < 0 ? -8 : 7.2, z, s, 0, G + 12, 2.2, 8, RECT, { lights: 2 });
  // four chimneys like towers in the corners of the courts
  for (const [x, z] of [[-15.1, -57.3], [13.2, -58], [14.2, -32], [-14.6, -31]]) { m.lathe(x, z, [[2.35, FOOT], [2.35, G + 33]], 8, { phase: Math.PI / 8 }); m.lathe(x, z, [[2.6, G + 33], [2.1, G + 34.4], [0.05, G + 39]], 8, { ...COPPER, phase: Math.PI / 8 }); }

  // --- The front ---
  const eave = G + 21, X0 = -15.9, X1 = 17.45, Z = -3.35;
  m.wall([X0, Z], [X1, Z], FOOT, G + 24, {});
  // seven tall windows between eight flat piers, small ones and two doors under them
  const pitch = 4.1, mid = (X0 + X1) / 2;
  for (let i = 0; i < 7; i++) {
    const x = mid + (i - 3) * pitch; m.window(x, Z, 0, 1, G + 8.1, 2.35, 9.2, RECT, { lights: 3, color: [0.3, 0.29, 0.27], lit: true });
    if (i === 1 || i === 5) m.window(x, Z, 0, 1, G + 2.5, 2.2, 4.3, RECT, { lights: 2 }); else for (const s of [-0.62, 0.62]) m.window(x + s, Z, 0, 1, G + 3.9, 0.85, 2.3, RECT, { lights: 1 });
  }
  for (let i = 0; i < 8; i++) m.box(mid + (i - 3.5) * pitch, Z + 0.3, 0.72, 0.42, G + 2.4, G + 19.2, { color: TRIM });
  m.box(mid, Z + 0.35, (X1 - X0) / 2, 0.5, G + 19.2, G + 20.4, { color: TRIM, bottom: true }); m.box(mid, Z + 0.25, (X1 - X0) / 2, 0.55, G + 23.2, G + 24.1, { ...COPPER, bottom: true });
  // the wings: two windows one over the other in a tall recess, a pair at the foot
  for (const [a, b] of [[[-31.05, 1.6], [-15.75, 1.35]], [[17.5, 0.1], [32.6, -0.1]]]) {
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; m.box(x, z + 0.12, 1.75, 0.14, G + 3.6, G + 17.6, { color: TRIM });
    for (const y of [G + 4.4, G + 10.6]) m.window(x, z + 0.27, 0, 1, y, 1.9, 5, RECT, { lights: 2, color: TRIM }); m.box(x, z + 0.2, 1, 0.25, G + 16.2, G + 17.4, { color: TRIM });
    for (const s of [-0.8, 0.8]) m.window(x + s, z, 0, 1, G + 0.9, 1.1, 0.95, RECT, { lights: 1 });
  }
  // copper gutters and a ledge of stone at the foot all round
  const band = (A, B, y0, y1, d, o) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); m.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, L / 2 + d, d, y0, y1, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]), bottom: true, ...o }); };
  const W = [[-31.05, 1.6], [-15.75, 1.35], [17.5, 0.1], [32.6, -0.1], [32, -29], [30.55, -29], [29.75, -69.7], [27.2, -72.1], [-28.7, -71.1], [-31.6, -67.9], [-30.85, -27], [-31.7, -26.9]];
  W.forEach((A, i) => { if (i === 1) return; const B = W[(i + 1) % W.length]; band(A, B, eave - 0.15, eave + 0.55, 0.32, COPPER); band(A, B, G - 1.5, G + 0.45, 0.22, { color: TRIM }); });
  // the sides and the back: windows in two tall rows and a low one
  for (const [A, B, n] of [[[32.6, -1.5], [32, -28], 5], [[30.5, -30], [29.8, -69], 8], [[27, -72.1], [-28.5, -71.1], 12], [[-31.55, -67.5], [-30.9, -28], 8], [[-31.7, -26], [-31.1, 0.5], 5]]) for (const b of m.bays(A, B, { n, margin: 1.4 })) { m.window(b.x, b.z, b.nx, b.nz, G + 4.4, 1.7, 4.8, RECT, { lights: 2 }); m.window(b.x, b.z, b.nx, b.nz, G + 11, 1.7, 5.2, RECT, { lights: 2 }); m.window(b.x, b.z, b.nx, b.nz, G + 1, 1.4, 1.1, RECT, { lights: 1 }); }

  // --- Its roofs: two rows of dormers over the front, one dormer on each wing, iron points on the ridges ---
  const lean = 9.9 / 14;
  for (let i = 0; i < 9; i++) dormer(m, mid + (i - 4) * 3.3, Z - 1.7, 'S', G + 26.4, 0.95, 0.85, lean); for (let i = 0; i < 7; i++) dormer(m, mid + (i - 3) * 3.3, Z - 4.6, 'S', G + 30.5, 0.72, 0.6, lean);
  for (const [x, z] of [[-23.6, -0.9], [25, -2.2]]) dormer(m, x, z, 'S', eave + 3.4, 1.7, 2.1, 0.64);
  for (const z of [-12, -22, -38, -48, -58]) for (const [x, way] of [[29.6, 'E'], [-29.1, 'W']]) dormer(m, x, z, way, eave + 2.6, 1.1, 1.2, 0.76);
  const iron = { color: [0.03, 0.034, 0.03], data: [0.5, 0.4, 0, 0] }; for (const [x, z, y] of [[-9.2, -13.3, G + 38], [10, -13.4, G + 38], [-23.9, -5.4, G + 32], [24.5, -6.9, G + 32]]) { m.lathe(x, z, [[0.16, y - 0.3], [0.05, y + 1.2], [0.2, y + 1.45], [0.03, y + 1.7], [0.01, y + 2.6]], 6, { kind: 'plain', ...iron }); }
  m.beam([-9.2, G + 38, -13.3], [10, G + 38, -13.4], 0.3, 0.3, COPPER);
  for (const [x, z] of [[-29.2, -11], [30.3, -11]]) m.chimney(x, z, 0.7, 1.1, G + 22, G + 32, { pots: 0 });

  // --- The steps: a terrace before the doors, with stairs down on three sides ---
  m.prism([[-15.7, 2.4], [-7, 2.1], [-7.2, -3.3], [-15.9, -3.1]], FOOT, G + 2.5, { top: { color: TRIM } }); m.prism([[8.9, -3.4], [9, 1.7], [17.6, 1.4], [17.4, -3.5]], FOOT, G + 2.5, { top: { color: TRIM } }); m.prism(rect(-7.2, -3.4, 9, 1.9), FOOT, G + 1.9, { top: { color: TRIM } });
  for (let i = 0; i < 5; i++) { const d = i * 0.62; m.prism(rect(-7 - d * 0.7, 1.7, 8.8 + d * 0.7, 2.1 + d + 0.62), FOOT, G + 1.75 - i * 0.17, { top: { color: TRIM } }); }
  m.prism([[-11.3, 1.9], [13.4, 1.6], [13.6, 6.8], [-11.1, 7.2]], FOOT, G + 0.95, { top: { color: TRIM } }); for (let i = 0; i < 4; i++) { const d = i * 0.6; m.prism([[-11.2 - d, 2.4], [13.5 + d, 2.4], [13.6 + d, 7 + d], [-11.1 - d, 7.4 + d]], FOOT, G + 0.8 - i * 0.18, { top: { color: TRIM } }); }
  // Veritas and Ivstitia, two bronze figures on their blocks before the wings (simplified)
  for (const [x, z] of [[-14.2, 1.6], [15.9, 0.6]]) { const g = G + 2.5, b = { kind: 'plain', color: [0.05, 0.065, 0.055], data: [0.5, 0.25, 0, 0] }; m.box(x, z, 0.8, 0.8, g, g + 1.1, { color: TRIM }); m.tube([[x, g + 1.1, z], [x, g + 2.2, z], [x, g + 3.2, z + 0.05], [x, g + 3.7, z + 0.05]], [[0.55, 0.45], [0.42, 0.34], [0.46, 0.3], [0.16, 0.15]], 8, b); m.lathe(x, z + 0.06, [[0, g + 3.65], [0.2, g + 3.9], [0.19, g + 4.1], [0, g + 4.3]], 8, { ...b, smooth: true }); }
  return m;
}
