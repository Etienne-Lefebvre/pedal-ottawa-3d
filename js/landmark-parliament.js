import { LandmarkModel, WINDOW, inset, mirrorX, ngon, rect } from './landmark-kit.js';

// Centre Block, the Peace Tower and the Library of Parliament.
//
// Outlines: OpenStreetMap. Heights and roof shapes: the federal 1 m surface survey, read in the building's own axes
// (x along the front, z out from it, y above FRAME.H0; the ground in front is at about 45). Everything smaller than
// the survey sees (windows, buttresses, dormers, tracery, stonework, the clock) is modelled from general knowledge of
// the building, simplified, and symmetrical about the tower.

export const PARLIAMENT_FRAME = { ox: -508.9, oz: -422.2, ux: 0.863, uz: -0.505 };
const FOOT = 42; // (walls start below the ground, which rises towards the back)

const { RECT, POINTED, LOUVRE, DOOR, CLOCK, ROSE, BLIND } = WINDOW;
const DARK_ROOF = [0.13, 0.15, 0.14];

// Four storeys of windows under the eaves of the front (63)
const STOREYS = [
  { y: 45.9, h: 2.9, w: 2.3, style: RECT, lights: 2 },
  { y: 50, h: 4.3, w: 2.8, style: POINTED, lights: 2 },
  { y: 55.6, h: 2.9, w: 2.5, style: RECT, lights: 3 },
  { y: 59.4, h: 2.8, w: 2.5, style: RECT, lights: 3 }
];
const STRINGS = [49.2, 54.9, [62.6, 0.6, 0.3]];

function squareTower(m, x, z, half, y0, y1, tip, { rows = STOREYS, louvre = true } = {}) {
  const p = rect(x - half, z - half, x + half, z + half);
  m.facades(p, y0, y1, { rows: y0 < 50 ? rows : [], strings: y0 < 50 ? [...STRINGS, [y1 - 0.5, 0.6, 0.35]] : [[y1 - 0.5, 0.6, 0.35]], n: 1, margin: 0.4 });
  if (louvre) for (const b of [[x, z + half, 0, 1], [x, z - half, 0, -1], [x + half, z, 1, 0], [x - half, z, -1, 0]]) m.window(...b, y1 - 4.6, half * 0.85, 3.9, LOUVRE, { lights: 2 });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.pinnacle(x + u * (half - 0.1), z + w * (half - 0.1), y0, y1 + 0.8, y1 + 3, 0.45);
  m.battlements(p, y1, { h: 0.9, pitch: 1.7 });
  m.slope(inset(p, 0.5), y1, inset(p, half - 0.45), tip - 0.8);
  m.lathe(x, z, [[0.6, tip - 0.8], [0.12, tip], [0.05, tip + 1.6]], 4, { kind: 'copper', phase: Math.PI / 4 });
}

function centreBlock(m) {
  // The front range between the tower and the end pavilions, and its steep copper roof
  const front = rect(-37.5, -29, 37.5, -11.9);
  for (const s of [-1, 1]) {
    const A = s < 0 ? [-37.5, -11.9] : [4.4, -11.9], B = s < 0 ? [-4.4, -11.9] : [37.5, -11.9];
    m.facade(A, B, FOOT, 63.2, { rows: STOREYS, strings: STRINGS, pitch: 4.7, buttress: { w: 0.95, d: 0.95, y: 61.2 } });
    m.battlement(A, B, 63.2);
    m.bays(A, B, { pitch: 4.7, margin: 0.6 }).forEach((b, i) => m.dormer(b.x, b.z - 0.9, 0, 1, 63.4, 2.5, 2.7, 1.9, 4, { lights: 2, finial: 1 }));
    for (const b of m.bays(A, B, { n: 4, margin: 3 })) m.dormer(b.x, -14.9, 0, 1, 68.3, 1.2, 1.1, 0.9, 2.5, { lights: 1 });
  }
  m.wall([-4.4, -11.9], [4.4, -11.9], FOOT, 63.2);
  m.wall([37.5, -29], [-37.5, -29], FOOT, 63.2);
  m.mansard(front, 63.2, 4.6, 72.4, { capColor: DARK_ROOF });

  for (const s of [-1, 1]) {
    const M = (p) => (s < 0 ? mirrorX(p) : p), side = (x0, z0, x1, z1) => M(rect(x0, z0, x1, z1)), N = (x) => s * x;
    const flip = (A, B) => (s < 0 ? [[-B[0], B[1]], [-A[0], A[1]]] : [A, B]);
    // The end pavilion: a block two bays deep between square corner towers
    const pavilion = side(36.6, -23, 71.4, 1.6);
    m.facades(pavilion, FOOT, 63.2, { rows: STOREYS, strings: STRINGS, pitch: 4.6, buttress: { w: 0.8, d: 0.7, y: 61.2 } });
    m.battlements(pavilion, 63.2);
    m.mansard(pavilion, 63.2, 5, 70.8, { capColor: DARK_ROOF });
    for (const b of m.bays(...flip([44, 1.6], [65, 1.6]), { n: 4 })) m.dormer(b.x, 0.7, 0, 1, 63.4, 2.4, 2.7, 1.9, 4, { finial: 1 });
    for (const z of [-9, -13.5, -18]) m.dormer(N(70.5), z, s, 0, 63.4, 2.4, 2.7, 1.9, 4, { finial: 1 });
    squareTower(m, N(39.9), -1.7, 3.7, FOOT, 70.4, 77);
    squareTower(m, N(68.6), -1.7, 3.7, FOOT, 70.4, 77);
    squareTower(m, N(69.2), -27.4, 4.2, FOOT, 69, 76);
    // its porch
    const porch = side(51.4, 1.4, 56.6, 5.6);
    m.prism(porch, FOOT, 49.6);
    m.window(N(54), 5.6, 0, 1, 44.7, 3.2, 4.3, DOOR);
    m.battlements(porch, 49.6, { h: 0.7 });

    // The two chambers (the Commons to the west, the Senate to the east): a high gabled hall with a low aisle outside
    const hall = side(44, -68, 66, -20);
    m.prism(hall, FOOT, 58, { top: false });
    for (const b of m.bays(...flip([66, -23], [66, -60]), { n: 7 })) {
      m.window(b.x, b.z, s, 0, 51.8, 3.3, 5.8, POINTED, { lights: 3 });
      m.pinnacle(b.x, b.z - 2.6, 50, 58.8, 60.8, 0.5);
    }
    m.roof(hall, 58, [N(55), -68], [N(55), -20], 74, { gables: 'both' });
    for (const [w] of [[1], [-1]]) for (const b of m.bays(...flip([66, -24], [66, -60]), { n: 5 })) m.dormer(N(55) + s * w * 8.6, b.z, s * w, 0, 60.6, 1.7, 1.7, 1.3, 3, { lights: 1 });
    const aisle = side(65, -58, 71.4, -30);
    m.facades(aisle, FOOT, 56, { rows: STOREYS.slice(0, 2), strings: [49.2, [55.4, 0.5, 0.25]], pitch: 4.4, buttress: { w: 0.8, d: 0.8, y: 54.4 } });
    m.flat(aisle, 56, { color: DARK_ROOF });
    m.battlements(aisle, 56);
    const inner = side(37.6, -58, 45, -24);
    m.facades(inner, FOOT, 57.6, { rows: STOREYS.slice(0, 3), pitch: 4.6 });
    m.flat(inner, 57.6, { color: DARK_ROOF });

    // Offices around the courts
    const wing = side(12, -59, 25.4, -28);
    m.facades(wing, FOOT, 66.4, { rows: STOREYS, strings: STRINGS.slice(0, 2), pitch: 4.4 });
    m.mansard(wing, 66.4, 2.2, 71.6, { capColor: DARK_ROOF });
    // The back corners
    const corner = side(46, -74.2, 71.5, -57);
    m.facades(corner, FOOT, 55.6, { rows: STOREYS.slice(0, 2), strings: [49.2, [55, 0.5, 0.25]], pitch: 4.5, buttress: { w: 0.8, d: 0.7, y: 54.4 } });
    m.flat(corner, 55.6, { color: DARK_ROOF });
    m.battlements(corner, 55.6);
    squareTower(m, N(42.3), -66.2, 3.7, FOOT, 78.4, 88);
    squareTower(m, N(63), -66.2, 3.7, FOOT, 78.4, 88);
    // Ventilation turrets on the roofs
    for (const [x, z, y, tip, r] of [[41.2, -18.8, 70, 80.4, 1.7], [14.8, -55.4, 71, 78.6, 1.9], [11.4, -25.4, 72, 77, 1.7]]) {
      m.lathe(N(x), z, [[r, y], [r, y + (tip - y) * 0.45], [r * 1.25, y + (tip - y) * 0.45], [0.1, tip]], 8, { kind: 'copper', phase: Math.PI / 8 });
    }
  }

  // The back range towards the library, its roof ridge at 72, and the Hall of Honour behind the tower
  const rear = rect(-47.8, -72.2, 47.8, -57.6);
  m.facades(rear, FOOT, 59, { rows: STOREYS.slice(0, 3), strings: [49.2, 54.9, [58.4, 0.5, 0.25]], pitch: 4.6, buttress: { w: 0.8, d: 0.6, y: 57.6 } });
  m.roof(rear, 59, [-41, -63.4], [41, -63.4], 72.2);
  for (const b of m.bays([47, -72.2], [-47, -72.2], { pitch: 9 })) m.dormer(b.x, -71, 0, -1, 59.6, 2.2, 2.5, 1.7, 4, { finial: 0.8 });
  const honour = rect(-6, -59, 6, -28);
  m.facades(honour, FOOT, 56.6, { rows: [{ y: 50.6, h: 5, w: 2.6, style: POINTED, lights: 2 }], pitch: 5 });
  m.roof([[-6, -28], [-6, -59], [6, -59], [6, -28]], 56.6, [0, -28], [0, -59], 60.4);
  // The way through to the library
  const link = rect(-4.2, -78, 4.2, -71);
  m.facades(link, FOOT, 54.6, { rows: [{ y: 47, h: 6, w: 2.6, style: POINTED, lights: 2 }], n: 1 });
  m.roof([[-4.2, -71], [-4.2, -78], [4.2, -78], [4.2, -71]], 54.6, [0, -71], [0, -78], 58.4);
  // and from the tower to the front range
  const neck = rect(-4.4, -12.4, 4.4, -5);
  m.facades(neck, FOOT, 61.5, { rows: STOREYS, strings: STRINGS.slice(0, 2), n: 1, skip: [0, 2] });
  m.roof([[-4.4, -5], [-4.4, -12.4], [4.4, -12.4], [4.4, -5]], 61.5, [0, -5], [0, -14], 65.5);
}

function peaceTower(m) {
  const z0 = -0.25, half = 5.15;
  const faces = [[0, 1, 0], [1, 0, 1], [0, -1, 2], [-1, 0, 3]];
  const on = (nx, nz, out, across = 0) => [nz * across + nx * out, z0 + nz * out - nx * across];
  const square = (h) => rect(-h, z0 - h, h, z0 + h);
  // The shaft, slightly narrower at the belfry
  m.prism(square(half), FOOT, 88.6, { top: false });
  m.slope(square(half), 88.6, square(half - 0.25), 89.4, { kind: 'stone', color: m.style.trim });
  m.prism(square(half - 0.25), 89.4, 110.6, { top: false });
  for (const [nx, nz, k] of faces) {
    if (k !== 2) {
      // the entrance arches at the foot, under a gable
      const [gx, gz] = on(nx, nz, half + 0.55);
      m.box(gx, gz, nx ? 0.55 : 3.6, nx ? 3.6 : 0.55, FOOT, 55.2, { top: false });
      const t = (u, y, o = half + 1.1) => { const [x, z] = on(nx, nz, o, u); return [x, y, z]; };
      m.tri('stone', t(-3.6, 55.2), t(3.6, 55.2), t(0, 60), { color: m.style.trim });
      m.quad('stone', t(3.6, 55.2), t(3.6, 55.2, half - 0.1), t(0, 60, half - 0.1), t(0, 60), { color: m.style.trim });
      m.quad('stone', t(-3.6, 55.2, half - 0.1), t(-3.6, 55.2), t(0, 60), t(0, 60, half - 0.1), { color: m.style.trim });
      m.window(...on(nx, nz, half + 1.1), nx, nz, 46.4, 5.4, 8.8, DOOR, { color: m.style.trim });
      m.window(...on(nx, nz, half + 1.1), nx, nz, 56, 1.8, 1.8, ROSE);
    }
    // the Memorial Chamber's great window, then the plain shaft with its long blind panels and slits
    m.window(...on(nx, nz, half), nx, nz, k === 2 ? 66 : 60.6, 5, 9.4, POINTED, { lights: 4, lit: true });
    for (const u of [-1.75, 1.75]) {
      m.window(...on(nx, nz, half, u), nx, nz, 72.2, 2.2, 14.6, BLIND);
      for (const y of [74.4, 78.4, 82.4]) m.window(...on(nx, nz, half, u), nx, nz, y, 0.62, 2, POINTED, { lights: 1, out: 0.1 });
      // the belfry
      m.window(...on(nx, nz, half - 0.25, u), nx, nz, 91, 2.9, 16.6, LOUVRE, { lights: 2 });
    }
    for (const u of [-3.45, 0, 3.45]) { const [x, z] = on(nx, nz, half - 0.1, u); m.pinnacle(x, z, 89.6, 107.4, 110, 0.3); }
    // the observation deck's parapet, and the clock under its gable
    m.window(...on(nx, nz, 4.62), nx, nz, 112.9, 5.1, 5.1, CLOCK, { color: m.style.trim, out: 0.35 });
    const c = (u, y, o) => { const [a, b] = on(nx, nz, o, u); return [a, y, b]; };
    m.quad('stone', c(-3.1, 111.6, 4.95), c(3.1, 111.6, 4.95), c(3.1, 118.6, 4.95), c(-3.1, 118.6, 4.95), { color: m.style.trim });
    m.quad('stone', c(3.1, 111.6, 4.95), c(3.1, 111.6, 4.4), c(3.1, 118.6, 4.4), c(3.1, 118.6, 4.95));
    m.quad('stone', c(-3.1, 111.6, 4.4), c(-3.1, 111.6, 4.95), c(-3.1, 118.6, 4.95), c(-3.1, 118.6, 4.4));
    m.tri('stone', c(-3.1, 118.6, 4.95), c(3.1, 118.6, 4.95), c(0, 122.4, 4.95), { color: m.style.trim });
    m.quad('copper', c(3.3, 118.4, 5.1), c(3.3, 118.4, 2), c(0, 122.6, 2), c(0, 122.6, 5.1));
    m.quad('copper', c(-3.3, 118.4, 2), c(-3.3, 118.4, 5.1), c(0, 122.6, 5.1), c(0, 122.6, 2));
  }
  // Corner buttresses in three steps, their pinnacles standing free around the clock
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const at = (r) => [u * r, z0 + w * r], o = { rot: Math.PI / 4, top: {} };
    m.box(...at(5.35), 1.5, 1.5, FOOT, 62, o);
    m.slope(ngon(...at(5.35), 1.5 * Math.SQRT2, 4), 62, ngon(...at(5.2), 1.25 * Math.SQRT2, 4), 63.6, { kind: 'stone', color: m.style.trim });
    m.box(...at(5.2), 1.25, 1.25, 63.5, 90, o);
    m.slope(ngon(...at(5.2), 1.25 * Math.SQRT2, 4), 90, ngon(...at(5), 1.05 * Math.SQRT2, 4), 91.4, { kind: 'stone', color: m.style.trim });
    m.box(...at(5), 1.05, 1.05, 91.3, 112.6, o);
    m.lathe(...at(5), [[1.3, 112.6], [1.3, 116.8], [1.5, 116.8], [1.5, 117.3]], 8, { phase: Math.PI / 8 });
    m.lathe(...at(5), [[1.4, 117.3], [0.12, 122.6]], 8, { kind: 'copper', phase: Math.PI / 8 });
  }
  m.box(0, z0, 5.75, 5.75, 110.4, 111.1, { color: m.style.trim, bottom: true });
  m.battlements(square(5.7), 111.1, { h: 1.2, low: 0.8, pitch: 1.4, color: m.style.trim });
  m.prism(square(4.4), 111, 119.4, { top: false });
  // The copper roof, its crown and the flag above it
  m.slope(square(4.75), 119.2, square(4.4), 120.4);
  m.slope(square(4.4), 120.4, square(1), 134.2);
  for (const [nx, nz] of faces) { const [x, z] = on(nx, nz, 2.75); m.dormer(x, z, nx, nz, 125.6, 1.2, 1.5, 1.3, 2, { lights: 1, style: LOUVRE }); }
  m.box(0, z0, 1.2, 1.2, 134.1, 134.7, { kind: 'copper' });
  m.lathe(0, z0, [[0.8, 134.7], [0.8, 135.8], [0.14, 137.4]], 8, { kind: 'copper' });
  m.lathe(0, z0, [[0.11, 137.2], [0.06, 143.6]], 6, { kind: 'plain', color: [0.7, 0.68, 0.6] });
  m.flag = { x: 0, z: z0, y: 141, w: 4.6, h: 2.3 };
  // The terrace around the foot, 1.3 m above the lawn, with the steps up to the door
  const paved = { color: [0.3, 0.27, 0.22], data: [1.2, 1.2, 0, 0] };
  m.prism(rect(-8.5, -4, 8.5, 6.4), FOOT, 46.6, { top: paved });
  for (const s of [-1, 1]) {
    m.prism([[s * 8.5, -4], [s * 18.6, -3.6], [s * 18.5, 4.8], [s * 8.5, 2.4]], FOOT, 46.5, { top: paved });
    m.box(s * 7.5, 7.65, 1, 1.25, FOOT, 47, { color: m.style.trim });
  }
  for (let i = 0; i < 7; i++) m.box(0, 6.4 + i * 0.24, 6.5, i * 0.24 + 0.1, FOOT, 46.6 - i * 0.2, { color: m.style.trim });
}

function library(m) {
  const cx = -0.4, cz = -94.1, n = 16, phase = (8.4 * Math.PI) / 180, step = (Math.PI * 2) / n;
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  m.lathe(cx, cz, [[20.4, FOOT], [20.4, 53.2], [20.75, 53.2], [20.75, 53.8]], n, { phase });
  m.lathe(cx, cz, [[20.75, 53.8], [15.8, 60.6]], n, { kind: 'copper', phase });
  m.lathe(cx, cz, [[16, 58], [16, 68.6], [16.4, 68.6], [16.4, 69.3]], n, { phase });
  m.lathe(cx, cz, [[16, 69.2], [12, 73.8], [7.4, 82]], n, { kind: 'copper', phase });
  m.lathe(cx, cz, [[6.5, 80], [6.5, 87.2], [6.9, 87.2], [6.9, 87.8]], n, { phase });
  m.lathe(cx, cz, [[6.9, 87.7], [4.6, 91], [2.5, 95.4]], n, { kind: 'copper', phase });
  m.lathe(cx, cz, [[2.1, 95], [2.1, 98.6], [2.5, 98.6], [2.5, 99]], 8, { phase });
  m.lathe(cx, cz, [[2.4, 99], [1.1, 104], [0.08, 110]], 8, { kind: 'copper', phase });
  for (let i = 0; i < n; i++) {
    const a = phase + i * step, mid = a + step / 2, cos = Math.cos(mid), sin = Math.sin(mid), flat = Math.cos(step / 2);
    const away = Math.abs(mid % (Math.PI * 2) - Math.PI / 2) > step * 0.7; // (all but the side joined to Centre Block)
    if (away) for (const u of [-1.9, 1.9]) { const [x, z] = at(20.4 * flat, mid); m.window(x - sin * u, z + cos * u, cos, sin, 47.6, 2.4, 4.6, POINTED, { lights: 2 }); }
    { const [x, z] = at(16 * flat, mid); m.window(x, z, cos, sin, 60.7, 4.1, 7.3, POINTED, { lights: 3, lit: true }); }
    // a gable over every window, and the ring of small ones in the lantern
    { const [x, z] = at(16.35 * flat, mid); m.dormer(x, z, cos, sin, 69.2, 3.4, 0.7, 2.7, 3.2, { style: ROSE, finial: 1.1 }); }
    { const [x, z] = at(6.5 * flat, mid); m.window(x, z, cos, sin, 82.4, 1.5, 4.2, POINTED, { lights: 1, lit: true }); }
    // buttresses: a pier outside, a pinnacle on it, and a flying arch to the drum's own pinnacle
    const [px, pz] = at(21.7, a), [qx, qz] = at(16.5, a);
    m.box(px, pz, 1.7, 0.65, FOOT, 57.8, { rot: a, color: m.style.stone.color });
    m.pinnacle(...at(22.4, a), 57.8, 61.4, 66.6, 0.62, { rot: a });
    m.pinnacle(qx, qz, 58, 71.4, 76.6, 0.6, { rot: a });
    m.beam([...at(21.6, a).slice(0, 1), 58.4, at(21.6, a)[1]], [qx, 65.4, qz], 0.6, 1.1, { kind: 'stone', color: m.style.trim, data: m.style.stone.data });
    if (i % 2 === 0) m.pinnacle(...at(6.75, a), 82, 88.8, 91.6, 0.32, { rot: a });
  }
}

export function buildParliament() {
  const m = new LandmarkModel('Parliament', PARLIAMENT_FRAME);
  // Nepean sandstone in rough courses, lighter dressed stone around the openings, green copper
  m.style.stone = { color: [0.3, 0.245, 0.17], data: [0.36, 0.8, 0.5, 0] };
  m.style.trim = [0.42, 0.36, 0.265];
  m.style.copper = { color: [0.13, 0.225, 0.16], data: [0.62, 0, 0.25, 0] };
  centreBlock(m);
  peaceTower(m);
  library(m);
  return m;
}
