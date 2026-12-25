import { LandmarkModel, outward, triangulate } from './landmark-kit.js';

// The Canadian War Museum, 1 Vimy Place (Moriyama & Teshima with Griffiths Rankin Cook, 2005): slabs of raw concrete leaning
// out of the ground under roofs of grass one can walk on, and a fin of dark copper pointing at the Peace Tower.
//
// Every body, its height and the way its roof falls are OpenStreetMap's, and agree with the federal 1 m surface survey.
// Colours and the glass of the lobby follow openly licensed photographs (tools/data/landmark-photos.md). The fin's small
// windows say LEST WE FORGET in Morse code; where exactly they sit on it is assumed.
//
// Axes: metres east and south of the point below.

export const WAR_MUSEUM_FRAME = { ox: -1870, oz: 420, ux: 1, uz: 0 };
const G = 14.2, FOOT = 10;
const WALL = {
  concrete: { kind: 'stone', color: [0.33, 0.325, 0.295], data: [2.6, 5.2, 0.05, 0.86] }, glass: { kind: 'glass', color: [0.045, 0.062, 0.066], data: [1.6, 2.3, 0, 0.9] },
  copper: { kind: 'copper', color: [0.062, 0.043, 0.038], data: [0.5, 0, 0, 0] }, open: { kind: 'stone', color: [0.33, 0.325, 0.295], data: [2.6, 5.2, 0.05, 0.86] },
};
const ROOF = { grass: { kind: 'plain', color: [0.13, 0.155, 0.055], data: [0.95, 0, 0, 0] }, grey: { kind: 'stone', color: [0.24, 0.24, 0.23], data: [4, 4, 0, 0.96] }, copper: { kind: 'copper', color: [0.075, 0.055, 0.047], data: [0.6, 0, 0, 0] } };
// height of the upper edge above the ground, how far the roof falls, towards which compass direction, height of its underside, wall, roof, outline
const BODIES = [
  [7, 0, 0, 0, 'concrete', 'grass', [[-19.4, 47.1], [-19.1, 48.5], [-93.1, 74.1], [-110.7, 44.3], [-119, 31.2], [-115.7, 19.1], [-129.7, 22.5], [-112.3, 6.3], [-70.9, 6.7], [-69.8, 8.9], [-79.8, 10.3], [-103, 24.6], [-83.4, 58], [-67.2, 52.6], [-29.5, 29.4], [-24.1, 41.8], [-20.8, 41.2]]],
  [11, 3, 220, 0, 'concrete', 'grass', [[-34.9, 11.4], [-7, -5.7], [24.9, -27.8], [39.6, -39.1], [53.7, -52], [41.3, -65.4], [29.9, -60.7], [19.8, -71.9], [-6.7, -58.7], [-43, -32.3], [-59.9, -10.6]]],
  [13, 5, 240, 0, 'concrete', 'grass', [[-26.6, 23.8], [-16.3, 17.4], [-3.6, 14.7], [-4.5, 9.8], [74.7, -39.9], [84.3, -8.1], [63.9, 12.6], [-0.6, 30.6], [-22.4, 36.7]]],
  [7, 7, 331, 0, 'concrete', 'grass', [[-43, -32.3], [-44.2, -34.4], [-47.6, -31.8], [-50.3, -35.1], [-56.7, -45.4], [-61, -47.8], [8.9, -85], [19.8, -71.9], [-6.7, -58.7]]],
  [7, 7, 239, 0, 'concrete', 'grass', [[-110.7, 44.3], [-93.1, 74.1], [-121.5, 84.3], [-158.8, 97.5], [-177.3, 65.8]]],
  [7, 7, 268, 0, 'concrete', 'grey', [[-68.2, 6.7], [-70.9, 6.7], [-112.3, 6.3], [-112.4, 3.4], [-85.4, 2.8], [-68.3, 2.8]]],
  [7, 0, 0, 0, 'concrete', 'grey', [[-69.8, 8.9], [-70.9, 6.7], [-68.2, 6.7], [-68.3, 2.8], [-68.6, -9.2], [-62.1, -17.8], [-59.8, -16], [-53.5, -24.2], [-47.6, -31.8], [-44.2, -34.4], [-43, -32.3], [-59.9, -10.6], [-34.9, 11.4], [-29.5, 16.1], [-26.6, 23.8], [-22.4, 36.7], [-20.8, 41.2], [-24.1, 41.8], [-29.5, 29.4], [-39, 13.1], [-60, 25.3]]],
  [10, 0, 0, 0, 'concrete', 'grey', [[-103, 24.6], [-79.8, 10.3], [-69.8, 8.9], [-60, 25.3], [-39, 13.1], [-29.5, 29.4], [-67.2, 52.6], [-83.4, 58]]],
  [5, 0, 0, 4.4, 'open', 'grey', [[-20.8, 41.2], [-8.1, 39.4], [-3.5, 38.7], [-2.9, 41.4], [-19.4, 47.1]]],
  [7, 7, 70, 0, 'concrete', 'grey', [[74.8, 21.8], [75.9, 26.2], [3, 42.7], [-1.4, 41.3], [-1, 38.1], [-3.5, 38.7], [-8.1, 39.4], [-20.8, 41.2], [-22.4, 36.7], [-0.6, 30.6], [3.8, 34.1]]],
  [12, 4, 240, 0, 'concrete', 'grey', [[74.7, -39.9], [78.9, -45.8], [72.3, -56], [68.6, -54.3], [40.5, -33], [-6.6, -5], [-7, -5.7], [-34.9, 11.4], [-29.5, 16.1], [-26.6, 23.8], [-16.3, 17.4], [-3.6, 14.7], [-4.5, 9.8]]],
  [7, 0, 0, 0, 'glass', 'grey', [[77.9, 18.8], [78.2, 16.3], [110.3, 3.8], [108.4, -26.6], [88.3, -63.7], [72.3, -56], [78.9, -45.8], [74.7, -39.9], [84.3, -8.1], [63.9, 12.6]]],
  [13, 5, 173, 0, 'concrete', 'copper', [[77.9, 18.8], [74.8, 21.8], [3.8, 34.1], [-0.6, 30.6], [63.9, 12.6]]],
  [13, 6, 130, 7, 'copper', 'copper', [[84.3, -8.1], [63.9, 12.6], [77.9, 18.8], [101.4, 11.1], [114.8, 4.6]]],
  [14, 7, 85, 7, 'copper', 'copper', [[74.7, -39.9], [84.3, -8.1], [114.8, 4.6], [112.6, -23.8]]],
  [14, 7, 62, 7, 'copper', 'copper', [[90.6, -64.8], [88.3, -63.7], [72.3, -56], [78.9, -45.8], [74.7, -39.9], [112.6, -23.8]]],
  [6, 0, 0, 0, 'concrete', 'copper', [[68.8, -77.6], [77.4, -77.9], [84.1, -68.7], [73, -64.2]]],
  [24, 15, 310, 0, 'copper', 'copper', [[68.6, -54.3], [40.5, -33], [-6.6, -5], [-7, -5.7], [24.9, -27.8], [39.6, -39.1], [53.7, -52], [61.9, -59.4], [73, -64.2], [84.1, -68.7], [93, -68.6], [94.3, -66.6], [90.6, -64.8], [88.3, -63.7], [72.3, -56]]],
];
const MORSE = '.-.. . ... - / .-- . / ..-. --- .-. --. . -';

/** A body with a tilted top; `low`: it hangs in the air from that height up */
function body(m, [h, fall, compass, low, wall, roof, poly]) {
  const p = outward(poly), a = compass * Math.PI / 180, t = p.map(([x, z]) => x * Math.sin(a) - z * Math.cos(a)), lo = Math.min(...t), hi = Math.max(...t), y = t.map((v) => G + h - (hi > lo ? fall * (v - lo) / (hi - lo) : 0)), y0 = low ? G + low : FOOT;
  p.forEach((A, i) => { const j = (i + 1) % p.length, B = p[j]; m.quad(WALL[wall].kind, [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y[j], B[1]], [A[0], y[i], A[1]], WALL[wall]); });
  for (const [i, j, k] of triangulate(p)) { m.tri(ROOF[roof].kind, ...[i, j, k].map((q) => [p[q][0], y[q], p[q][1]]), ROOF[roof]); if (low) m.tri('stone', ...[k, j, i].map((q) => [p[q][0], y0, p[q][1]]), WALL.concrete); }
}

export function buildWarMuseum() {
  const m = new LandmarkModel('Canadian War Museum', WAR_MUSEUM_FRAME); m.style.stone = { ...WALL.concrete }; m.style.trim = [0.36, 0.355, 0.325];
  for (const b of BODIES) body(m, b);
  // the slit of glass in the tip of the fin
  m.quad('glass', [93.6, G, -68.75], [94.55, G, -66.55], [94.55, G + 23.5, -66.55], [93.6, G + 23.5, -68.75], { ...WALL.glass, data: [1.2, 1.4, 0, 1.2] });
  // LEST WE FORGET, a dot 0.35 m wide and a dash 1 m
  const A = [40.5, -33], B = [68.6, -54.3], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]]; let s = 1.2;
  for (const c of MORSE) { if (c === ' ') { s += 0.55; continue; } if (c === '/') { s += 0.6; continue; } const w = c === '-' ? 1 : 0.35, x = A[0] + u[0] * (s + w / 2), z = A[1] + u[1] * (s + w / 2), y = G + 14.6 + s * 0.1; m.window(x + n[0] * 0.08, z + n[1] * 0.08, n[0], n[1], y, w, 0.42, 0, { lights: 1, lit: true, color: WALL.copper.color }); s += w + 0.32; if (s > L - 1.5) break; }
  // long low windows in the wall along the river path, and the glass of the shop beside the doors
  for (const [P, Q, k] of [[[-103, 24.6], [-83.4, 58], 5], [[-93, 74.1], [-19.4, 47.1], 9]]) for (const b of m.bays(P, Q, { n: k, margin: 4 })) m.window(b.x, b.z, b.nx, b.nz, G + (k === 9 ? 1.2 : 7.4), Math.min(5, b.width * 0.62), k === 9 ? 1.5 : 1.3, 0, { lights: 4 });
  return m;
}
