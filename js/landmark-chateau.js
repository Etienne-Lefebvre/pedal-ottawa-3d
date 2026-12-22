import { LandmarkModel, WINDOW, inset, rect } from './landmark-kit.js';

// The Château Laurier: limestone walls under steep copper roofs, around a courtyard beside the locks.
//
// Outline: OpenStreetMap. Eaves, ridges and towers: the federal 1 m surface survey, read in the building's own axes
// (x along the canal wing towards the north-west, z away from the canal). The windows, dormers, turrets and mouldings
// are modelled from general knowledge of the building, simplified.

export const CHATEAU_FRAME = { ox: -165, oz: -455, ux: -0.747, uz: -0.665 };
const FOOT = 20; // (below the ground on the canal's side)
const EAVE = 61.6;
const { CASEMENT, ROUND, DOOR } = WINDOW;

const ROWS = [{ y: 32.4, h: 4.5, w: 2.3, style: ROUND, lights: 2 }, ...[38.9, 42.5, 46.1, 49.7, 53.3, 57.1].map((y) => ({ y, h: 2.2, w: 1.75, style: CASEMENT, lights: 2 }))];
const STRINGS = [31.4, 37.7, 56, [59.9, 0.4, 0.25], [60.5, 1, 0.5]];
const LOW = [{ y: 31, h: 4.6, w: 2.4, style: ROUND, lights: 2 }];

export function buildChateau() {
  const m = new LandmarkModel('Château Laurier', CHATEAU_FRAME);
  m.style.stone = { color: [0.33, 0.292, 0.225], data: [0.45, 1.05, 0.3, 0.7] };
  m.style.trim = [0.4, 0.36, 0.285];
  m.style.copper = { color: [0.13, 0.225, 0.16], data: [0.62, 0, 0.12, 0] };
  const roofTop = { color: [0.16, 0.17, 0.16] };

  // Walls with their storeys, and dormers standing on the eaves over every second bay
  const walls = (poly, { eave = EAVE, dormers = true, skip = [], bare = [], pitch = 3.7 } = {}) => {
    const p = inset(poly, 0);
    p.forEach((A, i) => {
      if (skip.includes(i)) return;
      const B = p[(i + 1) % p.length];
      m.facade(A, B, FOOT, eave, { rows: ROWS, strings: STRINGS.map((s) => (Array.isArray(s) ? [s[0] + eave - EAVE, s[1], s[2]] : s)), pitch, margin: 1.2 });
      if (!dormers || bare.includes(i) || Math.hypot(B[0] - A[0], B[1] - A[1]) < 9) return;
      m.bays(A, B, { pitch: pitch * 2, margin: 1.6 }).forEach((b) => {
        m.dormer(b.x + b.nx * 0.25, b.z + b.nz * 0.25, b.nx, b.nz, eave - 0.2, 2.5, 3.4, 2.7, 4.5, { style: CASEMENT, finial: 1.1 });
        m.dormer(b.x + (B[0] - A[0]) / Math.hypot(B[0] - A[0], B[1] - A[1]) * pitch - b.nx * 4.4, b.z + (B[1] - A[1]) / Math.hypot(B[0] - A[0], B[1] - A[1]) * pitch - b.nz * 4.4, b.nx, b.nz, eave + 4.1, 1.3, 1.3, 1.1, 2.6, { style: CASEMENT, lights: 1, sides: 'copper' });
      });
    });
  };
  // A round tower or a corbelled corner turret with a pointed roof
  const turret = (x, z, r, y0, y1, tip, { corbel = 0 } = {}) => {
    const n = 14, foot = corbel ? [[0.15, y0 - corbel], [r * 0.7, y0 - corbel * 0.35], [r, y0]] : [[r, y0]];
    m.lathe(x, z, [...foot, [r, y1 - 1.3], [r + 0.35, y1 - 0.9], [r + 0.35, y1]], n);
    m.lathe(x, z, [[r + 0.5, y1 - 0.05], [r * 0.62, y1 + (tip - y1) * 0.42], [0.1, tip]], n, { kind: 'copper' });
    m.lathe(x, z, [[0.12, tip - 0.4], [0.04, tip + 1.8]], 5, { kind: 'copper' });
    for (let i = 0; i < n; i += 2) {
      const a = -((i + 0.5) / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), R = r * Math.cos(Math.PI / n);
      for (let y = y0 + 1.2; y + 2.6 < y1; y += 3.6) m.window(x + c * R, z + s * R, c, s, y, Math.min(1, r * 0.4), 2, CASEMENT, { lights: 1 });
    }
  };
  // A taller block in a wing, under a steep hipped roof of its own
  const pavilion = (poly, eave, ridge, run) => {
    walls(poly, { eave, dormers: false });
    m.slope(poly, eave, inset(poly, run), ridge, { cap: roofTop });
    const top = inset(poly, run - 0.1);
    for (const [x, z] of top) m.lathe(x, z, [[0.14, ridge - 0.2], [0.04, ridge + 1.8]], 4, { kind: 'copper' });
  };

  // The canal wing
  walls([[-22.4, 12.8], [-20.2, 5.6], [-16, 2.7], [69.2, 2.2], [69.2, 22.6], [-2.8, 22.7], [-22, 20.4]]);
  m.roof([[-21, 2.6], [69.2, 2.2], [69.2, 22.6], [-21, 22.4]], EAVE, [-11, 12.4], [60, 12.4], 70.8);
  pavilion(rect(-3, 1.6, 10, 23), 64.6, 78, 5.3);
  pavilion(rect(51.5, 1.6, 65, 23), 64.6, 78.8, 5.5);
  turret(-9.6, 7.6, 4.3, FOOT, 71.5, 85.5);
  for (const [x, z] of [[-2.8, 1.8], [9.8, 1.8], [51.7, 1.8], [64.8, 1.8]]) turret(x, z, 1.35, 52, 66.4, 73.2, { corbel: 4 });
  for (const [x, z] of [[69.2, 2.2], [69.2, 22.6]]) turret(x, z, 1.8, 47, 64.4, 72, { corbel: 5 });
  for (const [x, z] of [[27.2, 13], [40.6, 12.4]]) m.lathe(x, z, [[1.5, 69], [1.5, 71.6], [1.9, 71.6], [0.08, 75]], 8, { kind: 'copper' });

  // The street wing, with the gable over the entrance
  walls([[-22, 20.4], [-28.2, 32.9], [-31.8, 44.6], [-20, 48.5], [-0.6, 49.8], [-7.2, 43.8], [-6.7, 33.8], [-2.8, 22.7]], { skip: [2, 3], bare: [1], pitch: 3.6 });
  m.roof([[-22.6, 16], [-29.5, 46], [-6, 49], [-4, 20]], EAVE, [-12, 16], [-16.4, 46], 71.6);
  {
    const back = [0.955, 0.295], F0 = [-28.4, 32.8], F1 = [-32, 44.5], mid = [(F0[0] + F1[0]) / 2, (F0[1] + F1[1]) / 2], to = ([x, z], d) => [x + back[0] * d, z + back[1] * d];
    m.roof([F0, F1, to(F1, 19), to(F0, 19)], EAVE, mid, to(mid, 19), 76, { gables: 'start' });
    m.window(mid[0], mid[1], -back[0], -back[1], 63.2, 3.4, 5.4, ROUND, { lights: 2 });
    turret(...F0, 1.7, 47, 65, 73.5, { corbel: 5 });
    turret(...F1, 1.7, 47, 65, 73.5, { corbel: 5 });
  }

  // The great tower at the corner, turned with the north-east wing
  walls([[-23.6, 69.6], [-7, 74.8], [-0.5, 52], [-19, 46.8]], { skip: [], dormers: false });
  m.roof([[-23.6, 69.6], [-7, 74.8], [-0.5, 52], [-19, 46.8]], EAVE, [-16, 60], [-7.5, 62.5], 74.4);
  {
    const c = [-9.6, 56.2], rot = 0.3, half = 7.4, corner = (r, i) => { const a = rot + Math.PI / 4 + i * Math.PI / 2; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; };
    const square = (h) => [0, 1, 2, 3].map((i) => corner(h * Math.SQRT2, i));
    m.facades(square(half), 60, 76.4, { rows: [64, 67.6, 71.4].map((y) => ({ y, h: 2.3, w: 1.8, style: CASEMENT, lights: 2 })), strings: [[74.6, 0.5, 0.3], [75.3, 1.1, 0.55]], n: 3, margin: 1.8 });
    m.slope(square(half + 0.3), 76.3, square(half * 0.52), 87.4);
    m.slope(square(half * 0.52), 87.4, square(0.7), 93.4, { cap: roofTop });
    m.lathe(...c, [[0.16, 93], [0.05, 96]], 5, { kind: 'copper' });
    for (let i = 0; i < 4; i++) {
      turret(...corner(half * Math.SQRT2, i), 1.6, 66, 78.6, 86, { corbel: 4 });
      const a = rot + (i * Math.PI) / 2, n = [Math.cos(a), Math.sin(a)];
      m.dormer(c[0] + n[0] * 6.9, c[1] + n[1] * 6.9, n[0], n[1], 76.6, 2.6, 3.4, 2.8, 4, { style: CASEMENT, finial: 1.2 });
    }
  }

  // The north-east wing
  walls([[-6, 73.3], [32.5, 85.9], [33, 60.4], [1.7, 51.6]], { skip: [1, 3] });
  m.roof([[-6, 73.3], [32.5, 85.9], [33, 60.4], [1.7, 51.6]], EAVE, [-2, 62.4], [36, 72.4], 71.2);
  walls([[31, 83.6], [82.1, 83.6], [82.1, 59.6], [31, 59.6]], { skip: [3] });
  m.roof([[31, 83.6], [82.1, 83.6], [82.1, 59.6], [31, 59.6]], EAVE, [31, 71.6], [73, 71.6], 71.4);
  pavilion(rect(37.2, 58.2, 50.3, 88), 63.8, 75.2, 5.6);
  pavilion(rect(59.5, 59, 69.5, 84.4), 63, 74.4, 4.4);
  turret(33.9, 83.2, 3.6, FOOT, 68.4, 80.6);
  for (const [x, z] of [[82.1, 59.6], [82.1, 83.6]]) turret(x, z, 1.8, 47, 64.4, 72, { corbel: 5 });
  for (const [x, z] of [[37.4, 87.8], [50.1, 87.8]]) turret(x, z, 1.35, 52, 65.6, 72.4, { corbel: 4 });

  // Lower parts: the ballrooms in the courtyard, the entrance and corner halls, the porch and the terrace on the canal
  const low = (poly, y, rows = LOW) => { m.facades(poly, FOOT, y, { rows, strings: [[y - 0.6, 0.6, 0.25]], pitch: 4.4 }); m.flat(poly, y, roofTop); m.parapet(poly, y, 0.9, 0.4); };
  low([[2, 22], [68, 22], [68, 60.4], [31, 60.4], [2, 52]], 39.6);
  low([[-5, 22], [4, 22], [1, 47], [-2, 51], [-8, 46]], 46.4);
  low([[-22.4, 12.8], [-30.8, 10.4], [-36.9, 30], [-28, 33]], 37.2);
  low([[-33, 44.6], [-38.4, 58.8], [-37.1, 60.6], [-30.4, 65], [-23.4, 67.6], [-18, 48.4]], 39.8);
  low(rect(37.2, 87, 50.3, 91.9), 38, []);
  { const a = [(-30.8 - 36.9) / 2, (10.4 + 30) / 2], L = Math.hypot(6.1, 19.6), n = [-19.6 / L, -6.1 / L]; m.window(...a, ...n, 29.2, 4.4, 6.4, DOOR); }
  m.window(43.7, 91.9, 0, 1, 28.6, 3.4, 5, DOOR);
  // The pavilion beside the street (outline and roof heights as surveyed; its windows are a guess)
  const hall = [[-152.2, -437.9], [-156, -433.3], [-176.7, -450.4], [-173, -455]].map(([x, z]) => m.local(x, z)), along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  m.facades(hall, FOOT, 35.4, { rows: [{ y: 32, h: 2.6, w: 1.5, style: ROUND, lights: 2 }], strings: [[31.5, 0.35, 0.15], [34.8, 0.6, 0.4]], pitch: 3.4, margin: 0.8 });
  { const from = along(hall[0], hall[1], 0.5), to = along(hall[3], hall[2], 0.5); m.roof(hall, 35.4, along(from, to, 0.14), along(from, to, 0.86), 39, roofTop); }
  const terrace = [[19.8, 3], [19.8, -5.9], [80.4, -5.8], [85.8, -0.6], [85.7, 5.8], [69.2, 5.8]];
  m.prism(terrace, FOOT, 31.4, { top: { color: [0.3, 0.28, 0.24], data: [1.2, 1.2, 0, 0] } });
  m.parapet(terrace, 31.4, 1, 0.35);
  return m;
}
