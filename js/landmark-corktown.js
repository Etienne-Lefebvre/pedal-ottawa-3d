import { LandmarkModel } from './landmark-kit.js';
import { FOOTBRIDGES } from './underpass.js';

// The Corktown Footbridge over the Rideau Canal (2006): a slim deck with a hump, a long flat arch of grey-green steel below it whose two ribs stand apart on the banks and come together under the deck,
// railings that lean outwards, and the walls at the landing on the side of the university.
//
// The deck itself is drawn by next/src/deck-shapes.js: its place comes from OpenStreetMap, its height, with the hump, from the federal 1 m survey (js/underpass.js). Arch, struts, railings, parapets with
// their lights, the wall across the landing and the pines beside it: photographs (tools/data/landmark-photos.md). Assumed: the exact shape of the arch, how far the parapets reach, and the sizes of the walls.
//
// Axes: x along the bridge from its western end, z towards the south-east; y in world heights.

const A = [649.1, 76.4], B = [688, 40.9], LONG = Math.hypot(B[0] - A[0], B[1] - A[1]);
export const CORKTOWN_FRAME = { ox: A[0], oz: A[1], ux: (B[0] - A[0]) / LONG, uz: (B[1] - A[1]) / LONG };
const YS = FOOTBRIDGES.w264164459.ys, EDGE = 2.85; // half the deck with its curbs, as the map builds it
/** The height of the deck, x metres from its western end */
export const deckAt = (x) => { const t = Math.min(Math.max(x / LONG, 0), 1) * (YS.length - 1), i = Math.min(Math.floor(t), YS.length - 2); return YS[i] + (YS[i + 1] - YS[i]) * (t - i); };

const GREEN = { kind: 'plain', color: [0.42, 0.485, 0.46], data: [0.6, 0.15, 0, 0] }, STEEL = { kind: 'plain', color: [0.72, 0.73, 0.72], data: [0.38, 0.55, 0, 0] }, LIGHT = { kind: 'lamp', color: [1, 0.95, 0.84] };
const CONCRETE = { kind: 'stone', color: [0.79, 0.775, 0.74], data: [2.4, 2.6, 0, 0.86] }, CAP = { kind: 'plain', color: [0.84, 0.83, 0.79], data: [0.9, 0, 0, 0] }, ROCK = { kind: 'stone', color: [0.66, 0.64, 0.6], data: [0.24, 0.62, 0, 0.35] };
const SOIL = { kind: 'plain', color: [0.4, 0.33, 0.26], data: [1, 0, 0, 0] }, JOINT = { kind: 'plain', color: [0.3, 0.31, 0.32], data: [0.6, 0.4, 0, 0] };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]);

export function buildCorktown() {
  const m = new LandmarkModel('Corktown Footbridge', CORKTOWN_FRAME);
  const face = (o, P, n) => { const c = cross(sub(P[1], P[0]), sub(P[2], P[0])), d = cross(sub(P[2], P[0]), sub(P[3], P[0])), s = [0, 1, 2].reduce((v, i) => v + (c[i] + d[i]) * n[i], 0); m.quad(o.kind, ...(s < 0 ? [...P].reverse() : P), o); };
  const solid = (x0, z0, x1, z1, y0, y1) => m.solidWall(...m.world(x0, z0), ...m.world(x1, z1), y0, y1);

  // --- The arch: two ribs, apart where they stand on the banks, close together where they carry the deck ---
  const MID = 25.4, FOOT = [[3.6, 25.3], [47.2, 24.9]], TOP = deckAt(MID) - 1.16, side = (x) => (x < MID ? 0 : 1), reach = (x) => (x - MID) / (FOOT[side(x)][0] - MID);
  const rib = (x, s) => { const t = reach(x), e = Math.max(0, (t - 0.3) / 0.7); return [x, TOP - (TOP - FOOT[side(x)][1]) * t * t, s * (1.15 + 2.3 * e ** 1.5)]; };
  const xs = []; for (let k = 0; k <= 26; k++) xs.push(FOOT[0][0] + (FOOT[1][0] - FOOT[0][0]) * k / 26);
  const ring = (x, s) => { const [, y, z] = rib(x, s), d = 0.01, a = rib(x - d, s), b = rib(x + d, s), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, h = 0.31, w = 0.25; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([i, j]) => [x + nx * j, y + ny * j, z + i]); };
  for (const s of [-1, 1]) for (let k = 0; k + 1 < xs.length; k++) { const P = ring(xs[k], s), Q = ring(xs[k + 1], s); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(GREEN, [P[i], P[j], Q[j], Q[i]], [[0, -1, 0], [0, 0, 1], [0, 1, 0], [0, 0, -1]][i]); } }
  for (const x of [8.4, 13.2, 37.6, 42.4]) m.beam(rib(x, -1), rib(x, 1), 0.3, 0.3, GREEN); // between the ribs
  // the steel below the deck, and the short struts that hold it up where the arch falls away
  const under = (x) => deckAt(x) - 0.46, n = 16; for (let k = 0; k < n; k++) { const a = 0.6 + (LONG - 1.2) * k / n, b = 0.6 + (LONG - 1.2) * (k + 1) / n, P = (x, z, h) => [x, under(x) - h, z]; face(GREEN, [P(a, -1.2, 0.62), P(b, -1.2, 0.62), P(b, 1.2, 0.62), P(a, 1.2, 0.62)], [0, -1, 0]); for (const s of [-1, 1]) face(GREEN, [P(a, s * 1.2, 0.62), P(b, s * 1.2, 0.62), P(b, s * 1.75, 0), P(a, s * 1.75, 0)], [0, -0.6, s]); }
  for (const x of [10.6, 15.6, 35.2, 40.2]) for (const s of [-1, 1]) { const r = rib(x, s); m.beam([x, r[1] + 0.2, r[2]], [x, under(x) - 0.3, s * 1.3], 0.22, 0.16, GREEN); }
  // each rib stands on a block of concrete on the bank
  FOOT.forEach(([x, y], i) => { const d = i ? 1 : -1; for (const s of [-1, 1]) { const z = s * 3.45, P = [[x - d * 0.5, z - 0.65], [x + d * 1.7, z - 0.65], [x + d * 1.7, z + 0.65], [x - d * 0.5, z + 0.65]]; m.prism(P, y - 2.6, y + 0.42, { ...CONCRETE, top: CAP }); solid(x - d * 0.4, z, x + d * 1.6, z, y - 2, y + 0.6); } });
  for (const s of [-1, 1]) for (const [a, b] of [[3.6, 5.4], [45.2, 47.2]]) { const P = rib(a, s), Q = rib(b, s); solid(P[0], P[2], Q[0], Q[2], Math.min(P[1], Q[1]) - 0.4, Math.max(P[1], Q[1]) + 0.4); }

  // --- The railing: flat posts that lean outwards, a broad rail on top, thin rods between them, and a second rail to hold on to ---
  const WEST = 6.4, EAST = 42.6, tall = (x) => x < WEST || x > EAST, N = 32, at = (x, s, h, o = 0) => [x, deckAt(x) + 0.12 + h, s * (EDGE - 0.17 + h * 0.2 + o)];
  for (const s of [-1, 1]) {
    const X = Array.from({ length: N + 1 }, (_, k) => LONG * k / N);
    X.forEach((x, k) => { const y = tall(x) ? 0.58 : 0; m.beam(at(x, s, y), at(x, s, 1.24), 0.09, 0.035, STEEL); m.beam(at(x, s, 0.86, -0.01), at(x, s, 0.86, -0.13), 0.03, 0.03, STEEL); if (k === N) return; const q = X[k + 1], low = tall(x) || tall(q);
      m.beam(at(x, s, 1.26), at(q, s, 1.26), 0.15, 0.045, STEEL); m.beam(at(x, s, 0.88, -0.14), at(q, s, 0.88, -0.14), 0.045, 0.045, STEEL); for (const h of low ? [0.72, 0.99] : [0.14, 0.32, 0.5, 0.68, 0.99]) m.beam(at(x, s, h), at(q, s, h), 0.02, 0.02, STEEL); });
    // near its ends the railing stands on a parapet of concrete, with small lights set into it
    for (const [a, b, l] of [[0, WEST, 3], [EAST, LONG, 4]]) { const cut = 6, y = deckAt, zi = s * (EDGE - 0.42), zo = s * EDGE, zt = s * (EDGE - 0.2); for (let k = 0; k < cut; k++) { const p = a + (b - a) * k / cut, q = a + (b - a) * (k + 1) / cut; face(CONCRETE, [[p, y(p), zi], [q, y(q), zi], [q, y(q) + 0.7, zt], [p, y(p) + 0.7, zt]], [0, 0.3, -s]); face(CONCRETE, [[p, y(p) + 0.1, zo], [q, y(q) + 0.1, zo], [q, y(q) + 0.7, zo + s * 0.04], [p, y(p) + 0.7, zo + s * 0.04]], [0, 0, s]); face(CAP, [[p, y(p) + 0.7, zt], [q, y(q) + 0.7, zt], [q, y(q) + 0.7, zo + s * 0.04], [p, y(p) + 0.7, zo + s * 0.04]], [0, 1, 0]); }
      for (const [p, d] of [[a, -1], [b, 1]]) face(CONCRETE, [[p, y(p), zi], [p, y(p), zo], [p, y(p) + 0.7, zo + s * 0.04], [p, y(p) + 0.7, zt]], [d, 0, 0]);
      for (let k = 0; k < l; k++) { const c = a + (b - a) * (k + 0.5) / l, w = 0.2, z = (h) => zi + (zt - zi) * h / 0.7 - s * 0.012; face(LIGHT, [[c - w, y(c) + 0.3, z(0.3)], [c + w, y(c) + 0.3, z(0.3)], [c + w, y(c) + 0.39, z(0.39)], [c - w, y(c) + 0.39, z(0.39)]], [0, 0.3, -s]); } }
  }
  for (const x of [0.05, LONG - 0.05]) { const y = deckAt(x) + 0.012; face(JOINT, [[x - 0.14, y, -2.4], [x + 0.14, y, -2.4], [x + 0.14, y, 2.4], [x - 0.14, y, 2.4]], [0, 1, 0]); }

  // --- The landing on the eastern bank: walls faced with stone under caps of concrete, a wall to sit on across its end, and a bed between the two arms of the ramp ---
  const wall = (P, y0, h, t = 0.42, o = ROCK) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * t / 2, nz = (b[0] - a[0]) / l * t / 2, c = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], ya = a[2] ?? 0, yb = b[2] ?? 0, low = y0; const top = [ya, yb, yb, ya].map((v) => v + h);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, e = [c[j][0] - c[k][0], c[j][1] - c[k][1]], mid = [(c[k][0] + c[j][0]) / 2 - (a[0] + b[0]) / 2, (c[k][1] + c[j][1]) / 2 - (a[1] + b[1]) / 2]; void e; face(o, [[c[k][0], low, c[k][1]], [c[j][0], low, c[j][1]], [c[j][0], top[j], c[j][1]], [c[k][0], top[k], c[k][1]]], [mid[0], 0, mid[1]]); }
    const g = 0.05, r = (t / 2 + g) / (t / 2), C = [[a[0] + nx * r, a[1] + nz * r], [b[0] + nx * r, b[1] + nz * r], [b[0] - nx * r, b[1] - nz * r], [a[0] - nx * r, a[1] - nz * r]]; face(CAP, C.map((q, k) => [q[0], top[k] + 0.1, q[1]]), [0, 1, 0]); C.forEach((q, k) => { const j = (k + 1) % 4, w = C[j], mid = [(q[0] + w[0]) / 2 - (a[0] + b[0]) / 2, (q[1] + w[1]) / 2 - (a[1] + b[1]) / 2]; face(CAP, [[q[0], top[k] - 0.02, q[1]], [w[0], top[j] - 0.02, w[1]], [w[0], top[j] + 0.1, w[1]], [q[0], top[k] + 0.1, q[1]]], [mid[0], 0, mid[1]]); });
    solid(a[0], a[1], b[0], b[1], Math.min(ya, yb) - 0.5, Math.max(ya, yb) + h); } };
  { const y = 29.28 + 0.14; for (const s of [-1, 1]) face(CAP, [[LONG + 0.02, y, s * 1.35], [LONG + 2.6, y - 0.1, s * 1.35], [LONG + 2.6, y - 0.1, s * 2.6], [LONG + 0.02, y, s * 2.6]], [0, 1, 0]); } // the paving reaches from wall to wall
  const rail = (P, h = 0.36) => { for (let i = 0; i + 1 < P.length; i++) { const a = [P[i][0], P[i][2] + h, P[i][1]], b = [P[i + 1][0], P[i + 1][2] + h, P[i + 1][1]], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.7)); m.beam(a, b, 0.05, 0.05, STEEL); for (let j = 0; j <= k; j++) { const p = mix(a, b, j / k); m.beam([p[0], p[1] - h, p[2]], p, 0.04, 0.04, STEEL); } } };
  const L0 = 29.28, L1 = 28.78; // the landing at the bridge and at its end (js/underpass.js has the same)
  wall([[LONG + 0.1, 2.72, L0], [59.1, 2.72, 28.9]], 26.6, 0.62); rail([[LONG + 0.3, 2.72, L0 + 0.72], [59, 2.72, 28.9 + 0.72]]);
  wall([[61.45, -3.4, L1], [62.95, 1.9, L1]], 26.9, 0.52, 0.62);
  // the bed, a little higher than the paving round it
  { const P = [[55.1, -3.2], [60.7, -3.2], [57.2, -16.6], [55.1, -16.6]], Y = [28.95, 28.75, 28.55, 28.6], E = (a, b) => [[P[a][0], P[a][1], Y[a]], [P[b][0], P[b][1], Y[b]]]; wall(E(0, 1), 26.8, 0.34, 0.34, CONCRETE); wall(E(1, 2), 26.8, 0.26, 0.3, CONCRETE); wall(E(2, 3), 26.8, 0.26, 0.3, CONCRETE); wall(E(3, 0), 26.8, 0.26, 0.3, CONCRETE); face(SOIL, P.map(([x, z], i) => [x, Y[i] + 0.2, z]), [0, 1, 0]); rail([[55.1, -3.2, Y[0] + 0.44], [60.7, -3.2, Y[1] + 0.44]], 0.5); }
  return m;
}
