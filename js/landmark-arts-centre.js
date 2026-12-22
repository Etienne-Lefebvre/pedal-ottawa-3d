import { LandmarkModel, WINDOW, ngon, outward } from './landmark-kit.js';

// The National Arts Centre: brown concrete halls on hexagonal plans, stacked over terraces between Elgin Street and
// the canal, with the glass lantern and foyer added on Elgin.
//
// The outer edge is OpenStreetMap's; the outlines and heights of the halls and terraces are traced from the federal
// 1 m surface survey in the building's own axes (x towards the canal, z towards the Mackenzie King Bridge). Panels,
// windows, parapets and planters are modelled from general knowledge of the building, simplified.

export const ARTS_CENTRE_FRAME = { ox: -20, oz: -240, ux: 0.86, uz: -0.51 };
const FOOT = 19; // (below the canal bank)
const { RECT, SHOPFRONT } = WINDOW;

// The whole site (OpenStreetMap), the platform the terraces stand on
const SITE = [[-69, 22.8], [-62.3, 33.4], [-55.5, 33.2], [-52.8, 38], [-43.4, 37.6], [-40, 43.4], [-26.3, 43.2], [-21, 49.4], [55.1, 48.7], [67.6, 48.9], [66.5, 46.7], [67.7, 44.8], [76.5, 44.9], [77.8, 47], [76.6, 49.1], [90.6, 49.3], [85.4, 41.3], [90.8, 32.2], [56.9, -25.1], [21.7, -24.8], [25.2, -31.5], [8.7, -59], [2.3, -59], [-9.1, -77.5], [-17.3, -77.5], [-22, -68.5], [-64.6, -68.7], [-71, -57.8], [-71, -13]];

// The terraces on it
const SOUTH = [[-69, 22.8], [-62.3, 33.4], [-55.5, 33.2], [-52.8, 38], [-43.4, 37.6], [-40, 43.4], [-26.3, 43.2], [-21, 49.4], [55.1, 48.7], [60, 41], [79, 39.6], [81.6, 31], [57.5, -14], [36, -12], [10, -2], [-10, 0], [-58, 0], [-66, 8]];
const NORTH = [[-20, -34], [-13, -45], [8, -51], [16.4, -60.4], [39.4, -21], [36, -6], [10, 3], [-8, 4], [-8, -19]];
const UPPER = [[9.5, -53], [16.4, -60.4], [38.6, -23.6], [20, -10.5], [14.3, -13.4], [-5.7, -40.6], [7, -47]];
const LEVELS = [[SITE, 32.1], [SOUTH, 35.1], [NORTH, 36.2], [UPPER, 38]];

/** The height of the platform or the terrace under a point (for the trees standing on them), or -Infinity beside them */
export function terraceHeight(x, z) {
  const { ox, oz, ux, uz } = ARTS_CENTRE_FRAME, L = Math.hypot(ux, uz), dx = (x - ox) / L, dz = (z - oz) / L, p = [dx * ux + dz * uz, -dx * uz + dz * ux];
  const inside = (ring) => ring.reduce((odd, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
  return Math.max(...LEVELS.map(([ring, y]) => (inside(ring) ? y : -Infinity)));
}

/** The platform: the ground drawn inside it stays below its top (the terrain model follows the terraces, roughly) */
export const ARTS_CENTRE_PLATFORM = {
  y: 32.1,
  ring: SITE.map(([x, z]) => { const { ox, oz, ux, uz } = ARTS_CENTRE_FRAME, L = Math.hypot(ux, uz); return { x: ox + (ux * x - uz * z) / L, z: oz + (uz * x + ux * z) / L }; })
};

export function buildArtsCentre() {
  const m = new LandmarkModel('National Arts Centre', ARTS_CENTRE_FRAME);
  m.style.stone = { color: [0.155, 0.122, 0.09], data: [2.5, 1.25, 0.12, 0.55] };
  m.style.trim = [0.21, 0.172, 0.13];
  const gravel = { kind: 'plain', color: [0.24, 0.225, 0.2], data: [0.95, 0, 0, 0] }, paving = { kind: 'stone', color: [0.27, 0.245, 0.21], data: [1.5, 1.5, 0, 0.4] };
  const strip = { data: [0.6, 3.2, 0.12, 0.8], color: m.style.trim };

  // A block of precast panels: a parapet, a lighter band under it, and a flat roof
  const block = (poly, y0, y1, { roof = gravel, parapet = 0.9, band = true } = {}) => {
    const top = y1 - parapet;
    m.prism(poly, y0, top, { top: { ...roof } });
    m.parapet(poly, top, parapet, 0.45);
    if (band) outward(poly).forEach((A, i, p) => { const B = p[(i + 1) % p.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L; if (L > 2) m.box((A[0] + B[0]) / 2 + nx * 0.08, (A[1] + B[1]) / 2 + nz * 0.08, L / 2 + 0.1, 0.14, y1 - 2.1, y1 - 1.5, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]), bottom: true, ...strip }); });
  };
  // Tall slots of glass at the foot of a hall, along the edges longer than 6 m
  const slots = (poly, y, h = 3.4, skip = []) => outward(poly).forEach((A, i, p) => {
    const B = p[(i + 1) % p.length];
    if (skip.includes(i) || Math.hypot(B[0] - A[0], B[1] - A[1]) < 6) return;
    for (const b of m.bays(A, B, { pitch: 2.5, margin: 1.4 })) m.window(b.x, b.z, b.nx, b.nz, y, 1.15, h, RECT, { lights: 1 });
  });

  // The platform and its terraces, going up from the canal
  m.prism(SITE, FOOT, ARTS_CENTRE_PLATFORM.y, { top: paving });
  m.parapet([[56.9, -25.1], [90.8, 32.2], [85.4, 41.3], [79, 39.6], [81.6, 31], [57.5, -14.4], [38.6, -19.5], [36, -25]], 32.1, 0.95, 0.4);
  for (const b of m.bays([90.8, 32.2], [56.9, -25.1], { pitch: 4.6, margin: 2 })) m.window(b.x, b.z, b.nx, b.nz, 27.6, 4, 3.3, SHOPFRONT);
  m.prism(SOUTH, 30, 35.1, { top: paving });
  m.parapet(SOUTH, 35.1, 0.95, 0.4);
  m.prism(NORTH, 30, 36.2, { top: paving });
  m.prism(UPPER, 35, 38, { top: paving });
  m.parapet(UPPER, 38, 0.95, 0.4);

  // Southam Hall: the auditorium and its stage tower, the highest part
  const hall = [[-52, 1.5], [-17, 1.5], [-6.4, -18], [-15.7, -31.3], [-25, -31.3], [-30, -39], [-41.4, -39], [-46.5, -31.3], [-55.7, -31.3], [-63.6, -17]];
  block(hall, 30, 52.2);
  slots(hall, 36.6);
  block([[-48.6, -2.7], [-20.7, -2.7], [-15, -15.6], [-20, -27.6], [-49.3, -27.6], [-55, -15.6]], 51, 54.6, { band: false });
  const stage = [[-52.6, 24.4], [-17, 24.4], [-9.6, 11], [-17, 2.6], [-29, -0.8], [-46, -0.8], [-53.5, 2], [-60, 12.3]];
  block(stage, 30, 57.8);
  // The back of the house towards Elgin and the north
  block([[-61.4, -32], [-51.4, -51.3], [-28.6, -51.3], [-20, -46], [-14, -41], [-17, -30], [-55, -30]], 30, 50.4);
  const offices = [[-55, -34], [-60, -45], [-51.4, -68.4], [-20.5, -68.6], [-15.9, -77.4], [-9.4, -77.4], [6.2, -52.6], [3, -47.5], [-14, -45], [-20, -34]];
  block(offices, 30, 46.4);
  slots(offices, 33, 3.2);
  slots(offices, 39.2, 2.6);
  block([[-20.4, -67.4], [-15.4, -76.4], [-9.8, -76.4], [4.6, -53.4], [-3, -48.4], [-24, -50]], 45, 48.6, { band: false });
  block(ngon(-12.8, -52.2, 5.8, 6), 45, 53.2);
  block(ngon(-55.2, -36.6, 5.4, 6), 48, 52.6, { band: false });

  // The Babs Asper Theatre with its stage tower, the Azrieli Studio, and the low hall on the terrace
  const theatre = [[1.4, 23.5], [36, 23.5], [40, 15.9], [35.6, 0.9], [30, -8.4], [10, -8.4], [5.7, -10], [1.4, -5], [5.7, 3.7], [1.4, 9.4], [-2.9, 16.6]];
  block(theatre, 30, 43.7);
  slots(theatre, 36.4);
  block([[1.8, 23], [35.4, 23], [39.2, 15.9], [35.4, 9.2], [28.6, 2], [11.4, 1], [5.2, 8.2], [-2.2, 16.6]], 42, 45.8);
  block([[2.9, 41.8], [35, 41.8], [39.2, 31.8], [34, 22.6], [4.3, 22.6], [-0.7, 32.3]], 30, 48.4);
  const studio = [[44.3, 18], [62.9, 18], [68.6, 7.3], [60, -7.7], [47, -7.7], [39.3, 8]];
  block(studio, 28, 43.7);
  slots(studio, 36.2, 3);
  block([[40, -19], [57, -17.7], [60.7, -13.4], [60, -6.5], [47, -6.5], [38.8, -12]], 28, 42.3);
  const lounge = [[20, -11.3], [35, -12], [38.3, -19], [32.9, -27], [18.6, -27], [13.6, -19]];
  block(lounge, 34, 44.5);
  slots(lounge, 38.8, 3.2);

  // The glass foyer along Elgin Street, and the lantern standing in it
  const lamp = { color: [0.03, 0.038, 0.042], data: [1.7, 2.2, 0, 0.75] };
  const foyer = [[-71.4, -57.6], [-64.8, -68.5], [-51, -68.4], [-58.5, -52], [-60, -30], [-62, -17], [-52, 0], [-64.8, 0], [-71.4, -12]];
  m.prism(foyer, 30, 42.4, { kind: 'glass', ...lamp, top: { ...gravel } });
  m.parapet(foyer, 42.4, 0.8, 0.5, { color: m.style.trim });
  { // slim fins in front of the glass
    const p = outward(foyer);
    p.forEach((A, i) => { const B = p[(i + 1) % p.length]; if (Math.max(A[0], B[0]) < -64) for (const b of m.bays(A, B, { pitch: 3.4 })) m.box(b.x + b.nx * 0.25, b.z + b.nz * 0.25, 0.09, 0.3, 30, 42.6, { rot: b.rot, kind: 'plain', color: [0.3, 0.27, 0.23], data: [0.6, 0.1, 0, 0] }); });
    for (const b of m.bays([-71.4, -30], [-71.4, -20], { n: 3 })) m.window(b.x, b.z, -1, 0, 32, 2.6, 3, SHOPFRONT, { out: 0.1 });
  }
  const lantern = ngon(-65.9, -49.2, 8.3, 6);
  m.prism(lantern, 30, 52.4, { kind: 'glass', color: [0.04, 0.05, 0.056], data: [1.4, 1.4, 0, 1.25], top: { ...gravel } });
  lantern.forEach(([x, z], i) => {
    const [u, w] = lantern[(i + 1) % 6];
    m.box(x, z, 0.28, 0.28, 30, 53, { kind: 'plain', color: [0.2, 0.2, 0.19], data: [0.45, 0.4, 0, 0], rot: Math.PI / 6 });
    for (const y of [36, 40.2, 44.4, 48.6, 52.6]) m.beam([x, y, z], [u, y, w], 0.3, 0.3, { color: [0.2, 0.2, 0.19], data: [0.45, 0.4, 0, 0] });
    // the triangular bracing
    for (let k = 0; k < 4; k++) { const y = 36 + k * 4.2, mid = [(x + u) / 2, y + 4.2, (z + w) / 2]; m.beam([x, y, z], mid, 0.16, 0.16, { color: [0.2, 0.2, 0.19], data: [0.45, 0.4, 0, 0] }); m.beam(mid, [u, y, w], 0.16, 0.16, { color: [0.2, 0.2, 0.19], data: [0.45, 0.4, 0, 0] }); }
  });

  // Planters with shrubs along the terraces' edges
  for (const [A, B, y] of [[[-18, 47.2], [52, 46.6], 35.1], [[78.6, 30.6], [60.4, -5], 35.1]]) for (const b of m.bays(A, B, { pitch: 9 })) {
    m.box(b.x, b.z, 2.9, 0.75, y, y + 0.75, { rot: b.rot, color: m.style.trim, data: strip.data });
    m.box(b.x, b.z, 2.6, 0.55, y + 0.7, y + 1.35, { rot: b.rot, kind: 'plain', color: [0.045, 0.085, 0.03], data: [0.95, 0, 0, 0] });
  }
  return m;
}
