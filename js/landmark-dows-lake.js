import { LandmarkModel, inset, outward } from './landmark-kit.js';

// Dow's Lake Pavilion on the Rideau Canal: restaurants under a wide roof of pale metal, with terraces over the boats.
//
// Outline: OpenStreetMap. The roof's ridge, the terraces and the open pavilion on the northern one: the federal 1 m surface survey.
// Walls, railings and colours follow the picture on the pavilion's own website (looked at for its facts, not used itself).
//
// Axes: metres east and south of the point below, y in world heights.

export const DOWS_FRAME = { ox: -1000, oz: 2734, ux: 1, uz: 0 };
const at = ([x, z]) => [x + 1000, z - 2734], FOOT = 18.5, DOCK = 20.6, DECK = 24.9, EAVE = 28.1, RIDGE = 32.9;
const METAL = { kind: 'copper', color: [0.43, 0.445, 0.46], data: [0.45, 0, 0, 0] }, FASCIA = { kind: 'plain', color: [0.4, 0.43, 0.47], data: [0.5, 0.1, 0, 0] }, WHITE = { kind: 'plain', color: [0.6, 0.61, 0.6], data: [0.6, 0, 0, 0] }, BRONZE = { kind: 'glass', color: [0.075, 0.042, 0.03], data: [1.7, 9, 0, 1] };
const DARK = { kind: 'plain', color: [0.075, 0.08, 0.09], data: [0.8, 0, 0, 0] }, WOOD = { kind: 'stone', color: [0.3, 0.28, 0.25], data: [40, 0.16, 0, 0.8] }, SHINGLES = { kind: 'stone', color: [0.15, 0.125, 0.1], data: [0.3, 0.16, 0.2, 0.7] };
const BODY = [[-1008.3, 2712.4], [-1001.3, 2711.1], [-985.7, 2721.2], [-981.5, 2741], [-991.9, 2757.7], [-998.3, 2759.1], [-1014.9, 2748.2], [-1018.9, 2728.5]].map(at), RING = [[-1003, 2720.5], [-1003, 2720.5], [-988.8, 2730], [-988.8, 2731], [-998, 2746.4], [-998, 2746.4], [-1012.8, 2736.6], [-1012.8, 2735.6]].map(at);
const ARC = [[-987.4, 2720], [-985.4, 2721.4], [-983.5, 2724], [-981.6, 2726.2], [-980.1, 2729.1], [-979.5, 2732.5], [-979.6, 2735], [-980.7, 2739.1], [-982.2, 2742.2]].map(at);
const NORTH = [[-1016.5, 2711], [-1013, 2699.6], [-1004, 2697.2], [-996.4, 2701.8], [-994.6, 2710], [-987.5, 2715.3], [-989.5, 2719], [-1001.3, 2711.4], [-1008.3, 2712.6], [-1012.4, 2718.7]].map(at), EAST = [[-988.4, 2719.6], [-987.2, 2716.6], [-977.2, 2720.6], [-974.4, 2738], [-981, 2747.5], [-984.5, 2745.4], [-980.7, 2739.1], [-979.4, 2733], [-981.6, 2726.2], [-985.4, 2721.4]].map(at), SOUTH = [[-1014.9, 2748.6], [-1017, 2751.4], [-1008.5, 2763.6], [-999, 2766.6], [-990.4, 2764.4], [-986.2, 2749.4], [-991.9, 2757.9], [-998.3, 2759.3]].map(at);

export function buildDowsLake() {
  const m = new LandmarkModel("Dow's Lake Pavilion", DOWS_FRAME), away = (poly, d) => inset(poly, -d);
  /** A railing from A to B: white posts, two rails and thin bars between them */
  const rail = (A, B, y, y2 = y) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 2.4)), P = (t, h) => [A[0] + (B[0] - A[0]) * t, y + (y2 - y) * t + h, A[1] + (B[1] - A[1]) * t]; m.beam(P(0, 1.05), P(1, 1.05), 0.09, 0.07, WHITE); m.beam(P(0, 0.14), P(1, 0.14), 0.06, 0.05, WHITE); for (let i = 0; i <= n; i++) m.beam(P(i / n, 0), P(i / n, 1.08), 0.09, 0.09, WHITE); const k = Math.round(L / 0.3); for (let i = 1; i < k; i++) m.beam(P(i / k, 0.14), P(i / k, 1.03), 0.025, 0.025, WHITE); };
  const post = (x, z) => { m.beam([x, FOOT, z], [x, DECK + 1.9, z], 0.26, 0.26, WHITE); m.lathe(x, z, [[0, DECK + 1.9], [0.17, DECK + 1.98], [0.22, DECK + 2.15], [0.17, DECK + 2.32], [0, DECK + 2.4]], 8, { kind: 'plain', color: [0.8, 0.79, 0.74], data: [0.4, 0, 1, 0], smooth: true }); };
  // --- The storey by the water, set back under the terraces, and the long windows of the restaurants above it ---
  const low = inset(BODY, 1.6); m.prism(low, FOOT, DECK - 0.4, { ...DARK, top: false }); outward(low).forEach((A, i, p) => { const B = p[(i + 1) % p.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 6 || i % 2) return; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, Q = (s) => [A[0] + ux * s - uz * 0.04, A[1] + uz * s + ux * 0.04]; m.wall(Q(1), Q(L - 1), DOCK + 0.5, DECK - 0.8, BRONZE); });
  m.prism(BODY, DECK - 0.45, DECK + 0.35, { ...FASCIA, top: false }); m.prism(inset(BODY, 0.35), DECK + 0.3, EAVE + 0.2, { ...BRONZE, top: false }); outward(BODY).forEach((A) => m.box(A[0], A[1], 0.35, 0.35, FOOT, EAVE, FASCIA));
  // the low entrance towards the parkway
  { const p = [[-1026, 2737.2], [-1023.9, 2736], [-1016.5, 2734.3], [-1015, 2742], [-1022.6, 2743.3]].map(at); m.prism(inset(p, 0.5), FOOT, 25.6, { ...BRONZE, top: false }); m.prism(p, 25.6, 26.5, { ...FASCIA, top: METAL }); }
  // --- The roof: sheets of metal rising to a ridge round a flat middle ---
  const eave = away(BODY, 0.9); m.prism(eave, EAVE - 0.1, EAVE + 0.45, { ...FASCIA, top: false }); m.flat([...eave].reverse(), EAVE - 0.1, FASCIA); m.slope(eave, EAVE + 0.45, RING, RIDGE, METAL); { const p = [RING[0], RING[2], RING[4], RING[6]]; m.prism(p, RIDGE - 0.6, RIDGE + 0.15, { ...FASCIA, top: false }); m.flat(p, RIDGE - 0.4, { ...DARK, color: [0.2, 0.2, 0.2] }); }
  for (const [x, z] of [[-996, 2731], [-1003, 2735], [-998, 2739]].map(at)) m.box(x, z, 1.1, 0.8, RIDGE - 0.4, RIDGE + 0.9, { ...FASCIA, rot: 0.575 });
  // --- The round corner towards the lake, a little higher, all windows ---
  const R = at([-989.4, 2730.8]), far = ARC.map(([x, z]) => { const d = Math.hypot(x - R[0], z - R[1]); return [x + (x - R[0]) / d * 0.9, z + (z - R[1]) / d * 0.9]; }), hi = EAVE + 1, V = ([x, z], y) => [x, y, z];
  for (let i = 0; i + 1 < ARC.length; i++) { const A = ARC[i + 1], B = ARC[i], C = far[i + 1], D = far[i]; m.wall(A, B, FOOT, DECK - 0.4, BRONZE); m.wall(A, B, DECK - 0.4, DECK + 0.3, FASCIA); m.wall(A, B, DECK + 0.3, hi, { ...BRONZE, data: [1.3, 1.15, 0, 1] }); m.wall(C, D, hi - 0.1, hi + 0.5, FASCIA); m.quad('plain', V(B, hi - 0.1), V(A, hi - 0.1), V(C, hi - 0.1), V(D, hi - 0.1), FASCIA); m.tri('copper', V(C, hi + 0.5), V(D, hi + 0.5), V(R, RIDGE + 0.5), METAL); m.box(A[0], A[1], 0.09, 0.09, FOOT, hi, FASCIA); }
  { const a = far[0], b = far.at(-1), top = V(R, RIDGE + 0.5), low0 = V(R, EAVE + 0.3); for (const [p, q, r] of [[V(a, EAVE), low0, top], [V(a, EAVE), top, V(a, hi + 0.5)], [low0, V(b, EAVE), top], [V(b, EAVE), V(b, hi + 0.5), top]]) { m.tri('copper', p, q, r, METAL); m.tri('copper', p, r, q, METAL); } }
  // --- The terraces on their white posts ---
  for (const deck of [NORTH, EAST, SOUTH]) { const p = outward(deck); m.prism(p, DECK - 0.4, DECK, { ...FASCIA, top: WOOD }); m.flat([...p].reverse(), DECK - 0.4, DARK); }
  const run = (p, i0, i1) => { for (let i = i0; i < i1; i++) { rail(p[i], p[i + 1], DECK); if (i > i0) post(...p[i]); } post(...p[i0]); post(...p[i1]); };
  run(NORTH, 0, 5); run(EAST, 2, 5); run(SOUTH, 0, 5);
  // the stairs down to the landing
  { const a = at([-977.4, 2720.8]), b = at([-986.6, 2712.2]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * 0.8, nz = -(b[0] - a[0]) / L * 0.8, n = 24; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = DECK - (DECK - DOCK) * (i + 1) / n; m.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, L / n / 2, 0.8, y - 0.12, y + 0.04, { ...WHITE, bottom: true, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) }); } for (const s of [-1, 1]) { const A = [a[0] + nx * s, a[1] + nz * s], B = [b[0] + nx * s, b[1] + nz * s]; m.beam([A[0], DECK - 0.15, A[1]], [B[0], DOCK - 0.1, B[1]], 0.1, 0.35, FASCIA); rail(A, B, DECK, DOCK); } }
  // --- The open pavilion with its shingled roof on the northern terrace ---
  const [gx, gz] = at([-1005.8, 2704.4]), oct = Math.PI / 8; for (let i = 0; i < 8; i++) { const a = oct + i * oct * 2; m.box(gx + Math.cos(a) * 4.4, gz + Math.sin(a) * 4.4, 0.09, 0.09, DECK, DECK + 2.7, WHITE); }
  m.lathe(gx, gz, [[5.1, DECK + 2.55], [5.1, DECK + 2.75], [1.3, DECK + 5.1], [0, DECK + 5.3]], 8, { ...SHINGLES, phase: oct }); m.lathe(gx, gz, [[0.2, DECK + 3.1], [5.1, DECK + 2.55]], 8, { ...DARK, phase: oct });
  // tables under their parasols, closed as in the picture
  for (const [x, z] of [[-1012, 2707.5], [-999.5, 2705], [-996.5, 2710.5], [-1010, 2756], [-1004, 2760], [-997, 2762.5], [-991, 2761]].map(at)) { m.lathe(x, z, [[0.55, DECK + 0.7], [0.55, DECK + 0.76], [0, DECK + 0.77]], 10, WHITE); m.lathe(x, z, [[0.03, DECK], [0.03, DECK + 1.3], [0.16, DECK + 1.35], [0.12, DECK + 2.2], [0, DECK + 2.5]], 6, { kind: 'plain', color: [0.03, 0.05, 0.16], data: [0.9, 0, 0, 0] }); }
  return m;
}
