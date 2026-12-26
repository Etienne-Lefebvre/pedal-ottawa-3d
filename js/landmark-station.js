import { LandmarkModel, outward } from './landmark-kit.js';

// Ottawa Station (John B. Parkin Associates, 1966): one black roof of steel trusses, carried on concrete pylons far over the forecourt
// and the platforms, with a hall of glass under it and low concrete wings on both sides.
//
// Outlines, the two pylons in front and the heights of roof and wings: OpenStreetMap and the federal 1 m surface survey. The trusses,
// the glass, the doors and the lettering follow openly licensed photographs (tools/data/landmark-photos.md). Assumed: how deep the
// trusses are, where the pylons at the back stand, and the walls of the eastern wing, which no photograph shows.
//
// Own axes: x along the front (to the right when facing it, which is west), z out of it (north), y in world heights.

export const STATION_FRAME = { ox: 3228.885, oz: 484.66, ux: -0.9947, uz: 0.1028 };
const G = 23.7, FOOT = 22.2, TOP = 34.5, LOW = TOP - 3.4, SOFFIT = TOP - 0.55, WING = 27.85, BAND = [G + 2.85, G + 4.5];
const STEEL = { kind: 'plain', color: [0.03, 0.033, 0.037], data: [0.55, 0.3, 0, 0] }, CONCRETE = { kind: 'stone', color: [0.33, 0.31, 0.275], data: [40, 0.62, 0, 0.8] }, DECK = { kind: 'plain', color: [0.16, 0.16, 0.155], data: [0.9, 0, 0, 0] }, GRAVEL = { kind: 'plain', color: [0.3, 0.3, 0.29], data: [0.95, 0, 0, 0] };
const GLASS = { kind: 'glass', color: [0.045, 0.055, 0.058], data: [1.5, 3.1, 0, 1] }, DOORS = { kind: 'glass', color: [0.06, 0.07, 0.072], data: [2.4, 2.75, 0, 1] }, WHITE = { kind: 'plain', color: [0.78, 0.78, 0.74], data: [0.6, 0, 0, 0] };
const ROOF = [[-24, 0], [24, 0], [24, -103.4], [-23.6, -103.4]], HALL = [[-21.1, -30.8], [21.4, -30.8], [21.3, -93.8], [-20.4, -93.8]];

/** The strokes of the letters over the doors, on a field 1 high: [width, lines of points] */
const ABC = {
  O: [0.86, [[[0.43, 0], [0.13, 0.13], [0, 0.5], [0.13, 0.87], [0.43, 1], [0.73, 0.87], [0.86, 0.5], [0.73, 0.13], [0.43, 0]]]], T: [0.7, [[[0, 1], [0.7, 1]], [[0.35, 1], [0.35, 0]]]], A: [0.8, [[[0, 0], [0.4, 1], [0.8, 0]], [[0.15, 0.34], [0.65, 0.34]]]],
  W: [1.1, [[[0, 1], [0.28, 0], [0.55, 0.95], [0.82, 0], [1.1, 1]]]], S: [0.68, [[[0.66, 0.84], [0.36, 1], [0.06, 0.8], [0.12, 0.58], [0.56, 0.42], [0.64, 0.2], [0.34, 0], [0, 0.17]]]], I: [0.06, [[[0.03, 0], [0.03, 1]]]], N: [0.74, [[[0, 0], [0, 1], [0.74, 0], [0.74, 1]]]],
  G: [0.8, [[[0.78, 0.82], [0.45, 1], [0.12, 0.86], [0, 0.5], [0.12, 0.13], [0.45, 0], [0.8, 0.16], [0.8, 0.48], [0.46, 0.48]]]], R: [0.7, [[[0, 0], [0, 1], [0.45, 1], [0.66, 0.78], [0.45, 0.5], [0, 0.5]], [[0.36, 0.5], [0.7, 0]]]], E: [0.6, [[[0.6, 1], [0, 1], [0, 0], [0.6, 0]], [[0, 0.51], [0.52, 0.51]]]],
  D: [0.78, [[[0, 0], [0, 1], [0.4, 1], [0.7, 0.8], [0.78, 0.5], [0.7, 0.2], [0.4, 0], [0, 0]]]], "'": [0.08, [[[0.05, 1], [0.03, 0.74]]]], ' ': [0.5, []]
};

export function buildStation() {
  const m = new LandmarkModel('Ottawa Station', STATION_FRAME), at = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], P = ([x, z], y) => [x, y, z];
  // --- The roof: a flat deck with trusses under its four edges and across the forecourt ---
  m.prism(ROOF, SOFFIT, TOP, { ...STEEL, top: GRAVEL }); m.flat([...outward(ROOF)].reverse(), SOFFIT, DECK);
  for (const [x0, x1, z0, z1] of [[-14, -6, -44, -54], [6, 14, -44, -54], [-14, -6, -70, -80], [6, 14, -70, -80]]) m.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z0 - z1) / 2, TOP, TOP + 0.5, GRAVEL); // skylights
  /** A truss from A to B in n bays: the lower beam, slanting bars between the beams, and an upright in every node */
  const truss = (A, B, n, w) => {
    m.beam(P(A, LOW), P(B, LOW), w, w, STEEL); if (w < 0.4) m.beam(P(A, SOFFIT - 0.2), P(B, SOFFIT - 0.2), w, w, STEEL);
    for (let i = 0; i < n; i++) { const a = at(A, B, i / n), c = at(A, B, (i + 0.5) / n), b = at(A, B, (i + 1) / n); m.beam(P(a, LOW), P(c, SOFFIT), w * 0.85, w * 0.85, STEEL); m.beam(P(c, SOFFIT), P(b, LOW), w * 0.85, w * 0.85, STEEL); m.beam(P(c, LOW), P(c, SOFFIT), w * 0.4, w * 0.4, STEEL); if (i) m.beam(P(a, LOW), P(a, SOFFIT), w * 0.4, w * 0.4, STEEL); }
  };
  ROOF.forEach((A, i) => truss(A, ROOF[(i + 1) % 4], i % 2 ? 11 : 5, 0.42)); for (const [x, z] of ROOF) m.beam([x, LOW - 0.2, z], [x, TOP, z], 0.45, 0.45, STEEL);
  for (const z of [-9.9, -19.3]) truss([-24, z], [24, z], 5, 0.26); for (const x of [-16.3, -8.1, 0, 8.1, 16.3]) truss([x, 0], [x, -30.6], 3, 0.26);
  // --- The pylons: concrete, wider at the foot ---
  for (const x of [-16.35, 16.2]) for (const z of [-9.9, -97.5]) { const y = z < -50 ? G + 0.8 : G, foot = [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]].map(([a, b]) => [x + a, z + b]), head = foot.map(([a, b]) => [x + (a - x) * 0.56, z + (b - z) * 0.56]); m.slope(foot, y - 1.6, head, LOW - 0.35, { kind: 'stone', color: CONCRETE.color, data: CONCRETE.data }); m.box(x, z, 0.3, 0.3, LOW - 0.36, LOW + 0.05, STEEL); foot.forEach((A, i) => { const B = foot[(i + 1) % 4]; m.solidWall(...m.world(...A), ...m.world(...B), FOOT, LOW); }); }
  // --- The hall: glass between black posts, up into the trusses ---
  outward(HALL).forEach((A, i, p) => { const B = p[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 3); m.wall(A, B, WING - 0.2, SOFFIT, GLASS); m.wall(A, B, FOOT, WING - 0.2, A[1] < -60 && B[1] < -60 ? DOORS : CONCRETE); for (let k = 0; k <= n; k++) { const q = at(A, B, k / n); m.box(q[0], q[1], 0.09, 0.09, WING - 0.2, SOFFIT, { ...STEEL, rot: Math.atan2(B[1] - A[1], B[0] - A[0]) }); } });
  // --- The wings ---
  const west = [[21.2, -28.5], [60.8, -28.5], [60.9, -74.9], [21.2, -74.9]], east = [[-56.1, -28.7], [-21, -28.4], [-20.6, -75], [-56.5, -75.1]];
  for (const w of [west, east]) { m.prism(w, FOOT, WING, { ...CONCRETE, top: GRAVEL }); const p = outward(w); p.forEach((A, i) => { const B = p[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), o = [(B[1] - A[1]) / L * -0.05, (B[0] - A[0]) / L * 0.05], q = (t) => { const c = at(A, B, t); return [c[0] + o[0], c[1] + o[1]]; }; m.wall(q(0), q(1), WING - 0.45, WING + 0.12, STEEL); }); }
  for (const [x0, x1, z] of [[-68, -56, -28.5], [-68, -56, -75.4], [60.7, 68.7, -28.3], [60.7, 68.2, -74.8]]) m.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.2, FOOT, WING, CONCRETE); // free walls that run on from the wings
  m.wall([46, -28.42], [60.7, -28.42], G + 0.35, WING - 0.45, { ...GLASS, data: [1.6, 3.4, 0, 0.7] });
  // --- The way in: a row of glass doors under a black band with the station's name in both languages ---
  const porch = [[-19.3, -27.9], [19.6, -27.9], [19.6, -30.9], [-19.3, -30.9]]; m.prism(porch, FOOT, BAND[0], { ...DOORS, top: false }); m.prism(porch.map(([x, z]) => [x * 1.008, z > -29 ? z + 0.15 : z]), BAND[0], BAND[1], { ...STEEL, top: GRAVEL }); for (let x = -19.2; x < 19.7; x += 2.42) m.box(x, -27.85, 0.1, 0.1, FOOT, BAND[0], STEEL); m.box(0.15, -27.86, 19.4, 0.06, FOOT, G + 0.12, STEEL);
  const h = 0.86, write = (text, x) => { for (const c of text) { const [w, lines] = ABC[c]; for (const l of lines) for (let i = 0; i + 1 < l.length; i++) m.beam([x + l[i][0] * h, BAND[0] + 0.4 + l[i][1] * h, -27.71], [x + l[i + 1][0] * h, BAND[0] + 0.4 + l[i + 1][1] * h, -27.71], 0.05, 0.13, WHITE); x += (w + 0.42) * h; } return x; };
  write('OTTAWA STATION', -17.4); write("GARE D'OTTAWA", 2.1);
  return m;
}
