import { LandmarkModel, inset, ngon, rect } from './landmark-kit.js';

// The National Gallery of Canada, 380 Sussex Drive (Moshe Safdie, 1988): the Great Hall of glass octagons, the long glass
// colonnade that climbs to it from the entrance, and the galleries of pale granite behind, with skylights in their roofs.
//
// Outlines are OpenStreetMap's, which has the octagons one by one; heights are the federal 1 m surface survey's, and so are
// the places of the ten pairs of columns along the colonnade. Colours, columns and the division of the glass follow openly
// licensed photographs (tools/data/landmark-photos.md). How the glass is divided behind the trees by the river is assumed.
//
// Its own axes: x along the colonnade from the Great Hall to the entrance, z towards the plaza.

export const GALLERY_FRAME = { ox: -431, oz: -904, ux: 75, uz: -45 };
const FOOT = 19, G = 24, S8 = Math.PI / 8, R = 6.55, r = 2.87;
const GRANITE = { color: [0.40, 0.335, 0.275], data: [1.15, 1.75, 0.06, 0.72] }, CONCRETE = { kind: 'stone', color: [0.41, 0.385, 0.34], data: [3.4, 3.4, 0.1, 0.93] }, ROOF = { kind: 'stone', color: [0.36, 0.35, 0.33], data: [4, 4, 0, 0.96] };
const STEEL = { kind: 'plain', color: [0.33, 0.37, 0.38], data: [0.45, 0.2, 0, 0] }, PANES = [0.075, 0.125, 0.145];
const glass = (w, h, night = 0.8) => ({ kind: 'glass', color: PANES, data: [w, h, 0, night] });

/** One crystal: eight sides of glass, then steep facets up to a small flat top, with steel along every edge */
function crystal(m, x, z, y0, eave, top, { a = R, b = r } = {}) {
  const lower = ngon(x, z, a, 8, S8), upper = ngon(x, z, b, 8, S8);
  m.prism(lower, y0, eave, { ...glass(1.67, 1.5), top: false });
  m.slope(lower, eave, upper, top, { ...glass(1.67, 1.55), cap: { ...glass(1.4, 1.4) } });
  for (let i = 0; i < 8; i++) {
    const [p, q] = [lower[i], lower[(i + 1) % 8]], [s, t] = [upper[i], upper[(i + 1) % 8]];
    m.beam([p[0], eave, p[1]], [s[0], top, s[1]], 0.2, 0.2, STEEL); m.beam([p[0], eave, p[1]], [q[0], eave, q[1]], 0.24, 0.3, STEEL); m.beam([s[0], top, s[1]], [t[0], top, t[1]], 0.18, 0.18, STEEL); m.beam([p[0], y0, p[1]], [p[0], eave, p[1]], 0.2, 0.2, STEEL);
  }
}

/** A long skylight: glass sides leaning together over a strip of roof */
function skylight(m, poly, y0, y1, run) { m.slope(poly, y0, inset(poly, run), y1, { ...glass(1.5, 1.5, 0.5), cap: glass(1.5, 1.5, 0.5) }); }

/** A frame of two columns under a lintel, standing free in front of the glass */
function portal(m, [ax, az], [bx, bz], y0, y1, { w = 0.95, deep = 1.1 } = {}) {
  const rot = Math.atan2(bz - az, bx - ax), L = Math.hypot(bx - ax, bz - az);
  for (const [x, z] of [[ax, az], [bx, bz]]) m.box(x, z, w / 2, w / 2, y0, y1, { ...CONCRETE, rot });
  m.box((ax + bx) / 2, (az + bz) / 2, L / 2 + w / 2, w / 2 + 0.02, y1 - deep, y1 + 0.02, { ...CONCRETE, rot, bottom: true });
}

export function buildGallery() {
  const m = new LandmarkModel('National Gallery of Canada', GALLERY_FRAME); m.style.stone = { ...GRANITE }; m.style.trim = CONCRETE.color;

  // --- The galleries: blank granite, two storeys of it above the plaza ---
  const low = [[1.4, -3.6], [86.3, -3.7], [86.4, -5.8], [94.4, -9.3], [94.5, -53.7], [36.9, -53.6], [37.4, -97.7], [37.1, -106.3], [-16.6, -106.4], [-23.4, -106.3], [-46.2, -83.6], [-46.4, -73.9], [-38.7, -66.2], [-38.9, -15.2], [-36.4, -15], [-36.2, -11.6], [-33.2, -8.5], [-24.5, -5], [-6.4, -5]];
  m.prism(low, FOOT, 42.2, { top: ROOF });
  const high = [[1.3, -5.8], [94.4, -5.8], [94.4, -53.6], [-13, -53.5], [-13.2, -20.6], [1.5, -20.5]]; m.prism(high, 42.2, 46.6, { top: ROOF });
  for (const poly of [low, high]) m.prism(poly, poly === low ? 41.9 : 46.3, poly === low ? 42.7 : 47.1, { color: [0.36, 0.33, 0.29], data: [3, 3, 0, 0.95], top: false });
  // the low wing on the river side, a storey under the others, and the walk round its foot
  m.prism([[-33, -6.6], [-36.2, -3.3], [-39.3, -3.3], [-41.2, -5.1], [-41.4, -8.5], [-44, -8.2], [-47.6, -11.7], [-47.6, -14.8], [-50.2, -14.8], [-55.2, -19.8], [-55.3, -26.5], [-52.7, -26.4], [-52.7, -74.4], [-46.2, -83.6], [-38, -74], [-38, -10]], FOOT, 35.4, { top: ROOF });
  m.prism([[-55.3, -26.5], [-55.8, -69.5], [-62.9, -77.4], [-62.9, -80.4], [-55.1, -87.7], [-51.8, -87.7], [-51.8, -26.5]], FOOT, 28.3, { top: ROOF });
  // skylights: two courts under glass, and the ridges over the picture galleries
  skylight(m, rect(1.7, -38.6, 28, -20.6), 46.6, 51.8, 5.5); skylight(m, rect(61.8, -38.6, 79.7, -20.8), 46.6, 52, 5.5);
  skylight(m, rect(-1.6, -82.4, 34, -75.4), 42.2, 46.6, 2.9); skylight(m, rect(-21.5, -71.5, -15.4, -21.5), 42.2, 45, 2.6);
  for (const x of [17.6, 26.4, 32.6]) skylight(m, rect(x - 1.7, -104, x + 1.7, -85.6), 42.2, 45, 1.3);
  for (const x of [17.6, 26.4, 32.6]) skylight(m, rect(x - 1.7, -72.4, x + 1.7, -54.5), 42.2, 45, 1.3);
  for (const z of [-45, -12.5]) m.box(45, z, 11, 1.7, 46.6, 49.6, { ...ROOF, top: {} });
  crystal(m, -18.5, -78.9, 42.2, 45.8, 49.6, { a: 5.5, b: 3 });
  crystal(m, -53.7, -78.8, 28.3, 34.8, 37.2, { a: 4.7, b: 2.6 });

  // --- The Great Hall: one crystal in the middle, four round it, eight round those ---
  const cx = -18.45, cz = -0.6, d = 5.92;
  crystal(m, cx, cz, 48, 60.2, 67.9);
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) crystal(m, cx + i * d, cz + j * d, 43, 49.8, 57);
  for (const [i, j] of [[2, 0], [1, 1], [0, 2], [-1, 1], [-2, 0], [-1, -1], [0, -2], [1, -1]]) crystal(m, cx + i * d, cz + j * d, FOOT, 42.6, 46.2);
  // its columns: tall frames in the corners between the crystals, and one before every side
  for (const [x, z] of [[-5.3, 6.7], [-11.2, 12.4], [-25.7, 12.5], [-31.5, 6.6]]) for (const [a, b] of [[[-1.4, -1.4], [1.4, -1.4]], [[-1.4, 1.4], [1.4, 1.4]]]) portal(m, [x + a[0], z + a[1]], [x + b[0], z + b[1]], FOOT, 41, { w: 0.8 });
  for (const [x, z] of [[-0.2, -3], [-0.2, 2], [-21, 17.6], [-15.9, 17.6], [-36.8, -3.2], [-36.8, 2]]) m.box(x, z, 0.4, 0.4, FOOT, 41, CONCRETE);
  m.beam([-21.4, 40.5, 17.6], [-15.5, 40.5, 17.6], 0.8, 1, CONCRETE); m.beam([-36.8, 40.5, -3.6], [-36.8, 40.5, 2.4], 0.8, 1, CONCRETE);

  // --- The colonnade: a hall of glass 85 m long, its ridge level while the floor inside climbs ---
  const x0 = 0.8, x1 = 87.2, front = 2.3, back = -3.7, ridge = 45.2, eave = 42;
  m.wall([x0, front], [x1, front], FOOT, eave, glass(1.55, 2.2));
  m.quad('glass', [x0, eave, front], [x1, eave, front], [x1, ridge, -0.7], [x0, ridge, -0.7], glass(1.55, 1.4)); m.quad('glass', [x1, eave, back], [x0, eave, back], [x0, ridge, -0.7], [x1, ridge, -0.7], glass(1.55, 1.4));
  m.wall([x1, front], [x1, back], 30, eave, glass(1.55, 2.2)); m.tri('glass', [x1, eave, front], [x1, eave, back], [x1, ridge, -0.7], glass(1.55, 1.4));
  m.beam([x0, ridge, -0.7], [x1, ridge, -0.7], 0.3, 0.3, STEEL); m.beam([x0, eave, front], [x1, eave, front], 0.35, 0.4, STEEL);
  for (let i = 0; i < 10; i++) { // ten pairs of columns, a beam across each and one along them all
    const x = 3.1 + i * 9.27; m.box(x, 3.1, 0.5, 0.65, FOOT, 41.6, CONCRETE); m.box(x, 5.7, 0.5, 0.5, FOOT, 38.6, CONCRETE);
    m.box(x, 4.4, 0.45, 1.9, 37.4, 38.6, { ...CONCRETE, bottom: true }); m.box(x, 4.4, 0.45, 1.9, 30.4, 31.4, { ...CONCRETE, bottom: true });
    if (i < 9) for (const f of [3.09, 6.18]) m.box(x + f, 2.75, 0.22, 0.3, FOOT, eave, CONCRETE);
    m.beam([x, eave, front], [x, ridge, -0.7], 0.22, 0.26, STEEL);
  }
  m.box((x0 + x1) / 2, 2.9, (x1 - x0) / 2, 0.35, 40.6, 41.6, { ...CONCRETE, bottom: true });

  // --- The entrance: a small crystal over a wide one, with frames of concrete at its corners ---
  const E = [99.85, -0.65];
  const ring = [[91.7, 4.6], [94.4, 7.2], [98.1, 10.5], [101.7, 10.4], [105.3, 7.1], [107.8, 4.5], [111.1, 1.3], [111, -2.4], [107.7, -6], [105.2, -8.6], [101.9, -11.9], [97.8, -12], [94.4, -9.3], [90.8, -5.8], [88.1, -2.7], [88.2, 0.9]];
  const eight = ngon(...E, 11.6, 8, S8), neck = ngon(...E, 5.75, 8, S8);
  m.prism(ring, FOOT, 32.4, { ...glass(1.5, 2.1), top: false }); m.slope(eight.map(([x, z]) => [E[0] + (x - E[0]) * 0.99, E[1] + (z - E[1]) * 0.99]), 32.4, neck, 35.6, glass(1.6, 1.5));
  m.flat(ring, 32.4, { ...ROOF });
  crystal(m, ...E, 35.4, 42, 46.2, { a: 5.75, b: 3 });
  for (const [ax, az, bx, bz] of [[91.6, 7.6, 94.8, 7.6], [91.6, 4.4, 91.6, 7.6], [105, 7.6, 108.2, 7.6], [108.2, 4.4, 108.2, 7.6], [105, -8.8, 108.2, -8.8], [108.2, -8.8, 108.2, -5.8]]) portal(m, [ax, az], [bx, bz], FOOT, 33.2);
  for (const [x, z] of [[97.6, 11.4], [102.2, 11.4], [111.9, 1.8], [111.9, -3]]) m.box(x, z, 0.45, 0.45, FOOT, 33.2, CONCRETE);
  m.beam([97.2, 32.7, 11.4], [102.6, 32.7, 11.4], 0.9, 1, CONCRETE); m.beam([111.9, 32.7, 2.2], [111.9, 32.7, -3.4], 0.9, 1, CONCRETE);
  // the covered way north to the garden court's pavilion
  m.prism([[94.5, -9.3], [97.8, -12], [101.9, -11.9], [102, -53.4], [94.5, -53.7]], FOOT, 28.4, { ...glass(2, 2.2, 0.5), top: ROOF }); for (let z = -15; z > -53; z -= 5.4) m.box(102.3, z, 0.4, 0.4, FOOT, 28.8, CONCRETE);
  crystal(m, 99.75, -58.7, FOOT, 29.2, 32.4, { a: 5.75, b: 2.6 });

  // the clean edge of the galleries against the plaza
  m.box(47, -4.6, 47, 0.9, 42.2, 43, { color: [0.36, 0.33, 0.29], data: [3, 3, 0, 0.95] });
  return m;
}

/** Louise Bourgeois' Maman on the plaza (1999, 9.27 m, OpenStreetMap node 1034338648): a spider of bronze on eight thin legs, a sac of eggs under her. Drawn from photographs, simplified. */
export const MAMAN = { x: -318.3, z: -927, ground: 23.7, height: 9.27 };
export function buildMaman() {
  const m = new LandmarkModel('Maman', { ox: MAMAN.x, oz: MAMAN.z, ux: 75, uz: -45 }), g = MAMAN.ground, o = { kind: 'plain', color: [0.034, 0.029, 0.026], data: [0.42, 0.3, 0, 0] }, egg = { kind: 'plain', color: [0.3, 0.29, 0.27], data: [0.5, 0, 0, 0] };
  // eight legs in four pairs: up from the body to a knee, out to a second joint, then straight down to a point
  for (const s of [-1, 1]) for (const [a, reach, knee] of [[0.42, 5.1, 9.05], [1.12, 4.5, 8.75], [1.85, 4.45, 8.8], [2.62, 5.2, 9.1]]) {
    const c = Math.cos(a), n = Math.sin(a) * s, at = (d, y) => [c * d, g + y, n * d];
    m.tube([at(0.45, 6.35), at(0.95, 7.7), at(1.65, knee - 0.1), at(2.1, knee), at(2.75, knee - 0.75), at(3.35, 7.1), at(3.75, 6.85), at(4.1, 6.1), at(reach * 0.93, 3.4), at(reach, 0)], [0.17, 0.14, 0.15, 0.2, 0.13, 0.12, 0.17, 0.11, 0.085, 0.035], 6, o);
    m.tube([at(0.4, 6.1), at(1.15, 7.35), at(1.9, knee - 0.25)], [0.11, 0.08, 0.09], 5, o);
  }
  m.tube([[0.9, g + 6.1, 0], [0.55, g + 6.15, 0], [0.1, g + 6.3, 0], [-0.4, g + 6.35, 0]], [[0.12, 0.12], [0.42, 0.36], [0.55, 0.5], [0.3, 0.3]], 9, o);
  m.tube([[-0.3, g + 6.3, 0], [-0.75, g + 6.75, 0], [-1.3, g + 7.2, 0], [-1.85, g + 7.35, 0], [-2.25, g + 7.2, 0]], [0.25, 0.72, 0.9, 0.62, 0.08], 10, o);
  // the cage under her with its marble eggs
  m.tube([[0, g + 5.9, 0], [0, g + 5.45, 0], [0, g + 4.95, 0], [0, g + 4.5, 0]], [0.2, 0.52, 0.5, 0.1], 8, { ...o, color: [0.055, 0.05, 0.045] });
  for (const [x, y, z] of [[0.42, 5.2, 0.12], [-0.3, 5.05, 0.36], [0.1, 5.4, -0.45], [-0.4, 5.35, -0.2], [0.2, 4.8, 0.3]]) m.lathe(x, z, [[0, g + y - 0.15], [0.15, g + y], [0, g + y + 0.15]], 6, { ...egg, smooth: true });
  return m;
}

/** Roxy Paine's One Hundred Foot Line on Nepean Point (2010, 30.5 m, OpenStreetMap node 4177235735): a bare trunk of stainless steel. */
export const LINE = { x: -581.6, z: -978.1, height: 30.5 };
export function buildHundredFootLine(ground = 28.3) {
  const m = new LandmarkModel('One Hundred Foot Line', { ox: LINE.x, oz: LINE.z, ux: 1, uz: 0 }), g = ground, o = { kind: 'plain', color: [0.5, 0.51, 0.52], data: [0.28, 0.6, 0, 0] }, H = LINE.height, P = [], W = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([Math.sin(t * 9) * 0.22 * t + Math.sin(t * 4.1) * 0.3 * t, g + H * t - (i ? 0 : 0.4), Math.cos(t * 7.3) * 0.24 * t - 0.24 * t]); W.push((0.5 * (1 - t) ** 0.8 + 0.035) * (i ? 1 : 1.35)); }
  m.tube(P, W, 9, o);
  for (const [i, a, l] of [[4, 0.6, 0.7], [6, 3.4, 0.9], [8, 5.2, 0.8], [9, 1.9, 1.1], [11, 4.1, 1], [12, 0.2, 0.9]]) { const [x, y, z] = P[i], w = W[i]; m.tube([[x, y, z], [x + Math.cos(a) * l * 0.6, y + l * 0.35, z + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, y + l * 0.9, z + Math.sin(a) * l]], [w * 0.5, w * 0.36, w * 0.14], 6, o); }
  return m;
}
