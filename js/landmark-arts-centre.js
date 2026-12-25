import { LandmarkModel, WINDOW, ngon, outward } from './landmark-kit.js';

// The National Arts Centre: brown concrete halls on hexagonal plans, stacked over terraces between Elgin Street and
// the canal, with the glass lantern and foyer added on Elgin.
//
// The outer edge is OpenStreetMap's; the outlines and heights of the halls and terraces are traced from the federal
// 1 m surface survey in the building's own axes (x towards the canal, z towards the Mackenzie King Bridge). The dark
// panels, ribs and slots, the bronze front on Elgin, the lantern and the decks over the old entrance on the canal side
// follow openly licensed photographs, simplified: the banners are plain, the flags only have the provinces' colours.

export const ARTS_CENTRE_FRAME = { ox: -20, oz: -240, ux: 0.86, uz: -0.51 };
const FOOT = 19; // (below the canal bank)
const { SHOPFRONT } = WINDOW;

// The whole site (OpenStreetMap), the platform the terraces stand on
const SITE = [[-69, 22.8], [-62.3, 33.4], [-55.5, 33.2], [-52.8, 38], [-43.4, 37.6], [-40, 43.4], [-26.3, 43.2], [-21, 49.4], [55.1, 48.7], [67.6, 48.9], [66.5, 46.7], [67.7, 44.8], [76.5, 44.9], [77.8, 47], [76.6, 49.1], [90.6, 49.3], [85.4, 41.3], [90.8, 32.2], [56.9, -25.1], [21.7, -24.8], [25.2, -31.5], [8.7, -59], [2.3, -59], [-9.1, -77.5], [-17.3, -77.5], [-22, -68.5], [-64.6, -68.7], [-71, -57.8], [-71, -13]];

// The terraces on it
const SOUTH = [[-69, 22.8], [-62.3, 33.4], [-55.5, 33.2], [-52.8, 38], [-43.4, 37.6], [-40, 43.4], [-26.3, 43.2], [-21, 49.4], [55.1, 48.7], [60, 41], [79, 39.6], [81.6, 31], [57.5, -14], [36, -12], [10, -2], [-10, 0], [-58, 0], [-66, 8]];
const NORTH = [[-20, -34], [-13, -45], [6, -50], [9.5, -57.6], [25.6, -31], [36, -18], [36, -6], [10, 3], [-8, 4], [-8, -19]];
const UPPER = [[9.5, -53], [16.4, -60.4], [38.6, -23.6], [20, -10.5], [14.3, -13.4], [-5.7, -40.6], [7, -47]];
const LEVELS = [[SITE, 32.1], [SOUTH, 35.1], [NORTH, 36.2], [UPPER, 38]];

/** The height of the platform or the terrace under a point (for the trees standing on them), or -Infinity beside them */
export function terraceHeight(x, z) {
  const { ox, oz, ux, uz } = ARTS_CENTRE_FRAME, L = Math.hypot(ux, uz), dx = (x - ox) / L, dz = (z - oz) / L, p = [dx * ux + dz * uz, -dx * uz + dz * ux];
  const inside = (ring) => ring.reduce((odd, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
  return Math.max(...LEVELS.map(([ring, y]) => (inside(ring) ? y : -Infinity)));
}

/** The platform: the ground drawn inside it stays below its top (the terrain model follows the terraces, roughly) */
const world = ([x, z]) => { const { ox, oz, ux, uz } = ARTS_CENTRE_FRAME, L = Math.hypot(ux, uz); return { x: ox + (ux * x - uz * z) / L, z: oz + (uz * x + ux * z) / L }; };
export const ARTS_CENTRE_PLATFORM = { y: 32.1, ring: SITE.map(world) };
/** The terrace beside the Mackenzie King Bridge, where people walk */
export const ARTS_CENTRE_TERRACE = { y: 35.1, ring: SOUTH.map(world) };

export function buildArtsCentre() {
  const m = new LandmarkModel('National Arts Centre', ARTS_CENTRE_FRAME);
  // Exposed aggregate, in tall panels; the same with upright ribs; and the bronze sheets of the new front
  const PLAIN = { color: [0.074, 0.063, 0.052], data: [3.2, 1.25, 0.12, 0.78] }, RIBS = { color: [0.084, 0.071, 0.056], data: [3.2, 0.9, 0.12, 2] }, BRONZE = { color: [0.068, 0.053, 0.037], data: [3.6, 0.62, 0.12, 2] };
  const DARK = { kind: 'plain', color: [0.008, 0.008, 0.008], data: [0.5, 0.2, 0, 0] }, FRAME = { kind: 'plain', color: [0.03, 0.028, 0.026], data: [0.45, 0.5, 0, 0] };
  m.style.stone = PLAIN;
  m.style.trim = [0.15, 0.132, 0.108];
  const gravel = { kind: 'plain', color: [0.24, 0.225, 0.2], data: [0.95, 0, 0, 0] }, paving = { kind: 'stone', color: [0.22, 0.2, 0.172], data: [1.5, 1.5, 0, 0.4] };
  const edges = (poly, least, visit) => outward(poly).forEach((A, i, p) => {
    const B = p[(i + 1) % p.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < least) return;
    const tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L;
    visit({ A, B, L, i, rot: Math.atan2(tz, tx), at: (s, d = 0) => [A[0] + tx * s - tz * d, A[1] + tz * s + tx * d] });
  });

  // A hall: a flat roof behind a parapet with a thin pale coping
  const block = (poly, y0, y1, { roof = gravel, parapet = 0.9, stone = PLAIN } = {}) => {
    m.prism(poly, y0, y1 - parapet, { ...stone, top: { ...roof } });
    m.parapet(poly, y1 - parapet, parapet, 0.45, stone);
    edges(poly, 1, ({ at, L, rot }) => m.box(...at(L / 2, 0.02), L / 2 + 0.05, 0.1, y1 - 0.14, y1 + 0.02, { rot, bottom: true, color: m.style.trim, data: PLAIN.data }));
  };
  // Glass at the foot of a ribbed hall, set back between fins that come down from the ribs
  const fins = (poly, y0, y1, skip = []) => edges(poly, 6, ({ i, L, at, rot }) => {
    if (skip.includes(i)) return;
    const A = at(0.5, 0.03), B = at(L - 0.5, 0.03), n = Math.round((L - 1) / 1.25);
    m.wall(A, B, y0, y1, { kind: 'glass', color: [0.022, 0.026, 0.024], data: [2.5, 3.6, 0, 0.55] });
    for (let k = 0; k <= n; k++) m.box(...at(0.5 + ((L - 1) * k) / n, 0.24), 0.13, 0.22, y0 - 0.3, y1 + 0.25, { rot, color: RIBS.color, data: PLAIN.data });
  });
  // Dark slots down the corners of a tower, a strip of glass in each
  const slots = (poly, y0, y1, which) => { const p = outward(poly), n = p.length; for (const i of which) for (const [j, k] of [[(i + 1) % n, 1], [(i + n - 1) % n, -1]]) { const A = p[i], B = p[j], L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L, nx = -tz * k, nz = tx * k; m.box(A[0] + tx * 0.42 + nx * 0.03, A[1] + tz * 0.42 + nz * 0.03, 0.42, 0.05, y0, y1, { ...DARK, rot: Math.atan2(tz, tx) }); m.box(A[0] + tx * 0.5 + nx * 0.08, A[1] + tz * 0.5 + nz * 0.08, 0.06, 0.04, y0, y1, { kind: 'plain', color: [0.2, 0.2, 0.19], data: [0.4, 0.6, 0, 0], rot: Math.atan2(tz, tx) }); } };
  // A glass wall from A to B in slim dark frames: panes across, and the heights of the bars
  const sheet = (A, B, ys, across, { color = [0.03, 0.05, 0.08], light = 0.8, bar = 0.055, deep = 0 } = {}) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L, rot = Math.atan2(tz, tx), at = (s, d = 0) => [A[0] + tx * s - tz * d, A[1] + tz * s + tx * d];
    for (let i = 0; i < across; i++) for (let k = 0; k + 1 < ys.length; k++) { const u = [i + 0.5 + A[0], k + 0.5 + A[1]].map((v) => (Math.floor(v) + 0.5) * 3); m.wall(at((L * i) / across), at((L * (i + 1)) / across), ys[k], ys[k + 1], { kind: 'glass', color, data: [3, 3, 0, light], uvs: [u, u, u, u] }); }
    for (let i = 0; i <= across; i++) m.box(...at((L * i) / across, deep / 2 + 0.02), bar, 0.05 + deep / 2, ys[0], ys[ys.length - 1], { ...FRAME, rot });
    for (const y of ys) m.box(...at(L / 2, 0.02), L / 2, 0.05, y - bar, y + bar, { ...FRAME, rot, bottom: true });
  };

  // The platform and its terraces, going up from the canal
  m.prism(SITE, FOOT, ARTS_CENTRE_PLATFORM.y, { top: paving });
  m.parapet([[56.9, -25.1], [90.8, 32.2], [85.4, 41.3], [79, 39.6], [81.6, 31], [57.5, -14.4], [38.6, -19.5], [36, -25]], 32.1, 0.95, 0.4);
  { // (over the parking: a dark band between piers, on the canal side)
    const A = [90.8, 32.2], B = [56.9, -25.1], L = Math.hypot(A[0] - B[0], A[1] - B[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L, rot = Math.atan2(tz, tx), at = (s, d) => [A[0] + tx * s - tz * d, A[1] + tz * s + tx * d];
    m.wall(at(1, 0.03), at(L - 1, 0.03), 26.6, 30.3, { kind: 'glass', color: [0.012, 0.013, 0.013], data: [2.3, 3.7, 0, 0.3] });
    for (let k = 0; k <= 11; k++) m.box(...at(1 + ((L - 2) * k) / 11, 0.35), 0.4, 0.4, FOOT, 30.4, { rot });
    m.box(...at(L / 2, 0.45), L / 2, 0.5, 30.3, 33.05, { rot, bottom: true, top: { color: m.style.trim } });
  }
  { // The lane beside the canal stands on a wall (its deck and parapet belong to the map: WALL in next/tools/build_map.py): the openings below it, and planters on the terrace at its foot
    const { ox, oz, ux, uz } = ARTS_CENTRE_FRAME, L = Math.hypot(ux, uz), l = Math.hypot(26.7, 13.7), a = 26.7 / l, b = 13.7 / l, foot = 23.15;
    const at = (s, d) => { const x = 14.8 + a * s + b * d - ox, z = -294.5 + b * s - a * d - oz; return [(x * ux + z * uz) / L, (z * ux - x * uz) / L]; }, edge = (s) => (s < 16 ? 4.1 : 4.1 - (0.3 * (s - 16)) / 28) + 0.03;
    const p = at(0, 0), q = at(1, 0), rot = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let s = 3; s < 43; s += 4) {
      m.wall(at(s + 0.4, edge(s + 0.4)), at(s + 3.6, edge(s + 3.6)), foot - 0.3, foot + 2.5, { kind: 'glass', color: [0.012, 0.013, 0.013], data: [3.2, 2.8, 0, 0.35] });
      m.box(...at(s + 2, edge(s + 2) + 0.06), 1.75, 0.1, foot + 2.5, foot + 2.68, { rot, bottom: true, color: m.style.trim });
    }
    for (const s of [6, 14, 22, 30, 38]) { m.box(...at(s, 8), 1.9, 0.95, foot - 0.5, foot + 0.62, { rot, color: [0.3, 0.28, 0.25], top: { color: [0.05, 0.036, 0.022] } }); }
  }
  m.prism(SOUTH, 30, 35.1, { top: paving });
  m.parapet(SOUTH, 35.1, 0.95, 0.4);
  m.prism(NORTH, 26, 36.2, { top: paving });

  // The old entrance towards the canal: two decks over the driveway, on tall piers, coffers under the upper one
  {
    const C = [38.6, -23.6], D = [16.4, -60.4], L = Math.hypot(D[0] - C[0], D[1] - C[1]), tx = (D[0] - C[0]) / L, tz = (D[1] - C[1]) / L, rot = Math.atan2(tz, tx), at = (s, d) => [C[0] + tx * s + tz * d, C[1] + tz * s - tx * d]; // (d: inwards)
    m.flat(UPPER, 38, paving);
    edges(UPPER, 1, ({ A, B, i }) => { m.wall(A, B, 35.7, 38.95); });
    m.parapet(UPPER, 38, 0.95, 0.4);
    // (its underside: pyramid coffers between the piers)
    const deep = 9, cell = 1.5;
    m.quad('plain', ...[at(0, 0), at(L, 0), at(L, deep), at(0, deep)].map(([x, z]) => [x, 35.72, z]), { color: [0.085, 0.075, 0.06], data: [0.95, 0, 0.12, 0] });
    for (let s = cell / 2; s < L; s += cell) for (let d = cell / 2; d < deep; d += cell) m.lathe(...at(s, d), [[0.12, 35.25], [cell * 0.64, 35.71]], 4, { color: [0.17, 0.15, 0.12], phase: rot + Math.PI / 4, data: PLAIN.data });
    for (const s of [3, 11, 19, 27, 35, L - 1.5]) { m.box(...at(s, 1.4), 0.5, 0.7, 25, 35.6, { rot }); m.box(...at(s, 1.4), 0.62, 0.82, 27, 28.4, { rot, color: m.style.trim }); }
    // (the balcony between them)
    m.box(...at(L / 2, 4.6), L / 2, 2.1, 31.2, 33.2, { rot, bottom: true, top: { ...paving, y: 0 } });
    m.wall(at(0, 6.6), at(L, 6.6), 27, 31.3, { kind: 'glass', color: [0.02, 0.024, 0.024], data: [2.4, 4.2, 0, 0.8] });
    m.wall(at(0, 6.6), at(L, 6.6), 33.1, 35.7, { kind: 'glass', color: [0.02, 0.024, 0.024], data: [1.2, 2.6, 0, 0.7] });
    // The provinces' and territories' flags along the edge: only their colours, in three upright bands
    const [R, W, B, Y, G, N] = [[0.42, 0.02, 0.03], [0.65, 0.65, 0.63], [0.02, 0.07, 0.32], [0.62, 0.42, 0.03], [0.02, 0.2, 0.06], [0.25, 0.5, 0.75]];
    [[B, W, R], [W, R, B], [R, W, G], [B, W, B], [Y, R, B], [W, B, W], [R, G, R], [R, Y, R], [G, Y, G], [B, N, B], [G, W, B], [B, W, B], [Y, R, W]].forEach((bands, i) => {
      const s = 2 + i * 3.2, P = at(s, 0), Q = at(s, -1.6);
      m.beam([P[0], 37.2, P[1]], [Q[0], 39, Q[1]], 0.06, 0.06, { color: [0.55, 0.55, 0.53], data: [0.4, 0.5, 0, 0] });
      bands.forEach((color, k) => { const u = (v, y) => { const [x, z] = at(s + 0.05 + 0.04 * v, -1.55 + v * 0.42); return [x, y - v * 0.12, z]; }; m.quad('plain', u(k, 37.85 - k * 0.42), u(k + 1, 37.85 - (k + 1) * 0.42), u(k + 1, 38.9 - (k + 1) * 0.42), u(k, 38.9 - k * 0.42), { color, data: [0.8, 0, 0, 0] }); });
    });
  }

  // Southam Hall: the auditorium and its stage tower, the highest part
  const hall = [[-52, 1.5], [-17, 1.5], [-6.4, -18], [-15.7, -31.3], [-25, -31.3], [-30, -39], [-41.4, -39], [-46.5, -31.3], [-55.7, -31.3], [-63.6, -17]];
  block(hall, 30, 52.2);
  block([[-48.6, -2.7], [-20.7, -2.7], [-15, -15.6], [-20, -27.6], [-49.3, -27.6], [-55, -15.6]], 51, 54.6);
  const stage = [[-52.6, 24.4], [-17, 24.4], [-9.6, 11], [-17, 2.6], [-29, -0.8], [-46, -0.8], [-53.5, 2], [-60, 12.3]];
  block(stage, 30, 57.8);
  slots(stage, 36.4, 55.6, [0, 3]);
  // The back of the house towards Elgin and the north
  const back = [[-61.4, -32], [-51.4, -51.3], [-28.6, -51.3], [-20, -46], [-14, -41], [-17, -30], [-55, -30]];
  block(back, 30, 50.4, { stone: RIBS });
  const offices = [[-55, -34], [-60, -45], [-51.4, -68.4], [-20.5, -68.6], [-15.9, -77.4], [-9.4, -77.4], [6.2, -52.6], [3, -47.5], [-14, -45], [-20, -34]];
  block(offices, 28, 46.4, { stone: RIBS });
  fins(offices, 32.6, 37);
  block([[-20.4, -67.4], [-15.4, -76.4], [-9.8, -76.4], [4.6, -53.4], [-3, -48.4], [-24, -50]], 45, 48.6, { stone: RIBS });
  const shaft = ngon(-12.8, -52.2, 5.8, 6);
  block(shaft, 45, 53.2); slots(shaft, 38.5, 51.4, [0, 1, 2, 3, 4, 5]);
  block(ngon(-55.2, -36.6, 5.4, 6), 48, 52.6);

  // The Babs Asper Theatre with its stage tower, the Azrieli Studio, and the low hall on the terrace
  const theatre = [[1.4, 23.5], [36, 23.5], [40, 15.9], [35.6, 0.9], [30, -8.4], [10, -8.4], [5.7, -10], [1.4, -5], [5.7, 3.7], [1.4, 9.4], [-2.9, 16.6]];
  block(theatre, 30, 43.7, { stone: RIBS });
  fins(theatre, 35.6, 39);
  block([[1.8, 23], [35.4, 23], [39.2, 15.9], [35.4, 9.2], [28.6, 2], [11.4, 1], [5.2, 8.2], [-2.2, 16.6]], 42, 45.8);
  const fly = [[2.9, 41.8], [35, 41.8], [39.2, 31.8], [34, 22.6], [4.3, 22.6], [-0.7, 32.3]];
  block(fly, 30, 48.4); slots(fly, 36, 46.6, [0, 1]);
  const studio = [[44.3, 18], [62.9, 18], [68.6, 7.3], [60, -7.7], [47, -7.7], [39.3, 8]];
  block(studio, 28, 43.7);
  slots(studio, 36, 41.8, [1, 2, 3]);
  block([[40, -19], [57, -17.7], [60.7, -13.4], [60, -6.5], [47, -6.5], [38.8, -12]], 28, 42.3, { stone: RIBS });
  const lounge = [[20, -11.3], [35, -12], [38.3, -19], [32.9, -27], [18.6, -27], [13.6, -19]];
  block(lounge, 34, 44.5, { stone: RIBS });
  fins(lounge, 38.4, 41.6);

  // The front on Elgin Street, opened in 2017: a glazed corner, the lantern over the doors, and a long wall of bronze
  // sheets with a banner in every slot and windows along its foot
  const foyer = [[-71.4, -57.6], [-64.8, -68.5], [-51, -68.4], [-58.5, -52], [-60, -30], [-62, -17], [-52, 0], [-64.8, 0], [-71.4, -12]], top = 42.4;
  m.flat(foyer, top, gravel);
  m.parapet(foyer, top, 0.75, 0.45, { ...BRONZE, coping: m.style.trim });
  for (const [A, B, n] of [[[-51, -68.4], [-64.8, -68.5], 6], [[-64.8, -68.5], [-71.4, -57.6], 6], [[-71.4, -57.6], [-71.4, -52.5], 3]]) {
    m.wall(A, B, 28, 31.9, { color: [0.03, 0.03, 0.03], data: PLAIN.data });
    sheet(A, B, [31.8, 36.4, 41], n, { color: [0.05, 0.075, 0.09], deep: 0.45, light: 0.9 });
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]); m.wall(A, B, 41, top, { kind: 'plain', color: [0.085, 0.1, 0.12], data: [0.45, 0.4, 0, 0] });
    for (const b of m.bays(A, B, { n, margin: 0 })) m.box(b.x + b.nx * 0.03, b.z + b.nz * 0.03, 0.03, 0.03, 41, top, { ...FRAME, rot: b.rot });
    m.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, L / 2 + 0.2, 0.28, top - 0.05, top + 0.8, { ...FRAME, color: [0.07, 0.058, 0.045], rot: Math.atan2(B[1] - A[1], B[0] - A[0]), bottom: true });
  }
  {
    const X = -71.4, wall = (z0, z1, y0, y1, o = BRONZE, d = 0) => m.wall([X - d, z0], [X - d, z1], y0, y1, o);
    wall(-46, -35.5, 28, top); // (the first stretch is closed)
    const step = 5.7, wide = 1.7, first = -35.5, colours = [[0.13, 0.012, 0.018], [0.014, 0.014, 0.018], [0.02, 0.05, 0.085], [0.1, 0.024, 0.008]];
    for (let i = 0; i < 4; i++) {
      const z = first + i * step, a = z + wide, b = z + step;
      m.box(X + 0.25, z + wide / 2, 0.3, wide / 2, 28, top, DARK);
      m.wall([X - 0.12, z + 0.12], [X - 0.12, a - 0.12], 33.3, top - 0.35, { kind: 'plain', color: colours[i], data: [0.8, 0, 0.6, 0] });
      wall(a, b, 36, top); wall(a, b, 28, 31.9, { color: [0.03, 0.03, 0.03], data: PLAIN.data });
      m.wall([X, a], [X, b], 31.9, 36, { kind: 'glass', color: [0.02, 0.026, 0.028], data: [(b - a) / 3, 3, 0, 0.9] });
      for (const s of [a, b]) m.box(X - 0.12, s, 0.18, 0.08, 31.6, top, { ...FRAME, color: [0.09, 0.068, 0.045] });
      m.box(X - 0.05, (a + b) / 2, 0.12, (b - a) / 2, 35.9, 36.1, { ...FRAME, bottom: true });
    }
    m.wall([-71.4, -12.7], [-71.4, -12], 28, top, BRONZE);
    m.wall([-71.4, -12], [-64.8, 0], 28, top, BRONZE); m.wall([-64.8, 0], [-52, 0], 28, top, BRONZE);
    m.box(X - 0.1, -34.5, 0.14, 22.7, top - 0.12, top + 0.1, { ...FRAME, color: m.style.trim, bottom: true });
  }
  const lantern = outward(ngon(-65.9, -49.2, 8.3, 6)), roof = 52.6;
  lantern.forEach((A, i) => {
    const B = lantern[(i + 1) % 6], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, rot = Math.atan2(B[1] - A[1], B[0] - A[0]), mid = [(A[0] + B[0]) / 2 + nx * 0.1, (A[1] + B[1]) / 2 + nz * 0.1];
    sheet(A, B, [37.1, 41.8, 47.5, 51.2, roof], 3, { color: [0.022, 0.05, 0.095], light: 1.25, bar: 0.045 });
    m.box(...mid, L / 2 + 0.1, 0.14, 35.9, 37.1, { rot, bottom: true, kind: 'plain', color: [0.13, 0.1, 0.07], data: [0.5, 0.35, 0.8, 0] });
    sheet(A, B, [31, 34.6, 35.9], 5, { color: [0.03, 0.036, 0.036], light: 1.3, bar: 0.05 });
    m.box(...mid, L / 2 + 0.1, 0.16, roof - 0.05, roof + 0.3, { rot, bottom: true, ...FRAME, color: [0.12, 0.11, 0.1] });
    m.box(...A, 0.09, 0.09, 31, roof, { ...FRAME, rot });
  });
  m.flat(lantern, roof + 0.05, gravel);

  // Planters with shrubs along the terraces' edges
  for (const [A, B, y] of [[[-18, 47.2], [52, 46.6], 35.1], [[78.6, 30.6], [60.4, -5], 35.1]]) for (const b of m.bays(A, B, { pitch: 9 })) {
    m.box(b.x, b.z, 2.9, 0.75, y, y + 0.75, { rot: b.rot, color: m.style.trim, data: PLAIN.data });
    m.box(b.x, b.z, 2.6, 0.55, y + 0.7, y + 1.35, { rot: b.rot, kind: 'plain', color: [0.045, 0.085, 0.03], data: [0.95, 0, 0, 0] });
  }
  return m;
}
