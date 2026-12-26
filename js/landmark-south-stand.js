import { LandmarkModel } from './landmark-kit.js';

// The south stand of TD Place at Lansdowne Park (Cannon Design, 2014): two tiers of red seats under a roof that curves down to the ground on the side of the canal, all behind
// a veil of weathered cedar slats on bent steel ribs.
//
// Outline: OpenStreetMap. The height of the roof from end to end, where its edge and the upper tier begin, and the slope the lower tier lies on: the federal 1 m survey.
// How far the veil bulges, its slats, the rows of seats, the dark storeys between the tiers and the press box follow openly licensed photographs (tools/data/landmark-photos.md).
//
// Own axes: x along the stand to the east, z towards the canal, y in world heights.

export const SOUTH_STAND_FRAME = { ox: 758, oz: 2594, ux: Math.cos(-0.41779), uz: Math.sin(-0.41779) };
const BASE = 29.3, WEST = -69, EAST = 77.5, WOOD = [0.262, 0.262, 0.262], CONCRETE = { kind: 'stone', color: [0.4, 0.4, 0.39], data: [6, 3, 0.02, 0.9] }, STEEL = { kind: 'plain', color: [0.34, 0.35, 0.36], data: [0.55, 0.4, 0, 0] }, DARK = { kind: 'plain', color: [0.03, 0.031, 0.033], data: [0.85, 0, 0, 0] };
const RED = [0.4, 0.028, 0.034], BLACK = [0.05, 0.052, 0.056], GREY = { kind: 'plain', color: [0.3, 0.3, 0.295], data: [0.9, 0, 0, 0] };
const curve = (points) => (x) => { let i = 1; while (i < points.length - 1 && points[i][0] < x) i++; const [a, p] = points[i - 1], [b, q] = points[i], t = Math.max(0, Math.min(1, (x - a) / (b - a))); return p + (q - p) * t; };
// along the stand: the foot of the veil, the height of the roof over the concourse, the roof's edge, the front of the upper tier, the lowest row of seats
const FOOT = curve([[-73.3, 24.8], [-62.5, 28.7], [-51.7, 31.9], [-40.4, 34.3], [-29.2, 35.9], [-17.9, 36.8], [-6.4, 36.9], [5, 36.3], [16.3, 35], [27.5, 32.9], [38.6, 30.1], [49.3, 26.6], [60, 22.4], [70.3, 17.4], [80.2, 11.8]]);
const TOP = curve([[-69, 18], [-60, 19.2], [-44, 21.4], [-28, 23.4], [-12, 24.6], [4, 25.2], [20, 25.6], [30, 25.2], [44, 23.6], [52, 22.4], [60, 20.8], [68, 19], [78, 16.4]]);
const EDGE = curve([[-69, 17.5], [-60, 18.5], [-44, 16], [-28, 14], [-12, 13.3], [4, 12.3], [20, 11], [44, 10.3], [60, 8.6], [68, 7], [78, 4.6]]);
const UPPER = curve([[-69, 6], [-52, 7], [-36, 7], [-20, 5.4], [-4, 4], [12, 2], [28, 0], [44, -1.2], [52, -2.6], [60, -4.2], [68, -6], [78, -7.2]]);
const LOWER = curve([[-73, -16.8], [-58.7, -13.4], [-43.7, -12.8], [-20.2, -12.8], [-4.4, -13.9], [7.6, -15.1], [20.9, -16.8], [34.9, -19], [51.5, -22.1], [63.9, -25], [69.4, -28]]);
// a section through the veil, from the ground to the edge of the roof: how far in from its foot (metres), how high (share of the roof's height)
const SECTION = [[1.3, -0.03], [0.35, 0.16], [0, 0.34], [0.35, 0.52], [1.4, 0.7], [3.4, 0.85], [6.6, 0.945], [11, 0.99]];

export function buildSouthStand() {
  const m = new LandmarkModel('TD Place south stand', SOUTH_STAND_FRAME), n = 34, X = Array.from({ length: n + 1 }, (_, i) => WEST + (EAST - WEST) * i / n); let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // --- The veil ---
  const section = X.map((x) => { const f = FOOT(x), t = TOP(x), p = SECTION.map(([d, h]) => [f - d, BASE + t * h]).filter(([z]) => z > EDGE(x) + 1); p.push([EDGE(x), BASE + t + 0.3]); const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, l }; });
  /** a point on station i, at a share s of the way over the veil, `out` metres off its skin */
  const on = (i, s, out = 0) => { const { p, l } = section[i], d = Math.max(0, Math.min(1, s)) * l.at(-1); let k = 1; while (k < l.length - 1 && l[k] < d) k++; const t = (d - l[k - 1]) / (l[k] - l[k - 1]), dz = p[k][0] - p[k - 1][0], dy = p[k][1] - p[k - 1][1], q = Math.hypot(dz, dy); return [X[i], p[k - 1][1] + dy * t - dz / q * out, p[k - 1][0] + dz * t + dy / q * out]; };
  const slats = 44, fold = 12;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < fold; k++) { const a = k / fold, b = (k + 1) / fold, q = [on(i, a, -0.35), on(i + 1, a, -0.35), on(i + 1, b, -0.35), on(i, b, -0.35)]; m.quad('plain', ...q, DARK); m.quad('plain', q[1], q[0], q[3], q[2], { ...DARK, color: [0.09, 0.085, 0.078] }); }
    for (let k = 0; k < slats; k++) { const a = (k + 0.18) / slats, b = (k + 0.82) / slats, v = 0.86 + rand() * 0.26; m.quad('plain', on(i, a), on(i + 1, a), on(i + 1, b), on(i, b), { color: WOOD.map((c) => c * v), data: [0.9, 0, 0, 0] }); }
  }
  for (let i = 0; i <= n; i += 2) for (let k = 0; k < fold; k++) m.beam(on(i, k / fold, 0.05), on(i, (k + 1) / fold, 0.05), 0.16, 0.22, STEEL);
  for (let i = 0; i < n; i++) m.beam(on(i, 1, 0), on(i + 1, 1, 0), 0.3, 0.45, STEEL);
  // the green board on the side of the canal
  { const i = n - 9, q = [on(i, 0.3, 0.3), on(i + 1, 0.3, 0.3), on(i + 1, 0.42, 0.3), on(i, 0.42, 0.3)]; m.quad('plain', ...q, { color: [0.012, 0.2, 0.04], data: [0.5, 0, 0, 0] }); }
  // --- The seats: steps of concrete with a strip of seat backs on each, and an aisle at every third rib ---
  const tier = (rows, front, depth, y, rise, dark) => {
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) {
      const z = (j) => front(X[j]) + k * depth, y0 = y + k * rise, a = [X[i], z(i)], b = [X[i + 1], z(i + 1)], black = rand() < dark, v = 0.85 + rand() * 0.3, cut = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], from = cut(i % 3 ? 0 : 0.16), to = cut(1);
      m.quad('plain', [a[0], y0, a[1]], [a[0], y0, a[1] + depth], [b[0], y0, b[1] + depth], [b[0], y0, b[1]], GREY); m.quad('plain', [b[0], y0 - rise, b[1]], [a[0], y0 - rise, a[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], GREY);
      m.quad('plain', [to[0], y0 + 0.12, to[1] + 0.42], [from[0], y0 + 0.12, from[1] + 0.42], [from[0], y0 + 0.86, from[1] + 0.56], [to[0], y0 + 0.86, to[1] + 0.56], { color: (black ? BLACK : RED).map((c) => c * v), data: [0.55, 0, 0, 0] });
    }
  };
  const FIRST = 26, low = 16, high = 19, up = BASE + 7.6; tier(low, LOWER, 0.88, FIRST, 0.25, 0.3); tier(high, UPPER, 0.86, up, 0.43, 0.12);
  for (let i = 0; i < n; i++) {
    const at = (j, z, y) => [X[j], y, z], j = i + 1, face = (z, y0, y1, o) => m.quad(o.kind, at(j, z(X[j]), y0), at(i, z(X[i]), y0), at(i, z(X[i]), y1), at(j, z(X[j]), y1), o), lid = (z0, z1, y, o) => { m.quad(o.kind, at(i, z0(X[i]), y), at(i, z1(X[i]), y), at(j, z1(X[j]), y), at(j, z0(X[j]), y), o); }, d = (f, by) => (x) => f(x) + by;
    // the wall along the field, the concourse behind the lower tier, and between the tiers two dark storeys with a balcony
    face(LOWER, 24.2, FIRST, CONCRETE); face(d(LOWER, 0.06), FIRST, FIRST + 0.9, { ...STEEL, color: [0.12, 0.12, 0.125] }); lid(d(LOWER, low * 0.88), d(UPPER, 5), FIRST + low * 0.25, GREY);
    face(d(UPPER, 4.4), BASE, up, { kind: 'glass', color: [0.03, 0.034, 0.037], data: [2.1, 3.4, 0, 0.9] }); lid(d(UPPER, 1), d(UPPER, 4.5), BASE + 3.6, GREY); face(d(UPPER, 1), BASE + 3.1, BASE + 4.6, CONCRETE);
    face(UPPER, up - 1.1, up + 0.75, CONCRETE); { const a = at(i, UPPER(X[i]), up - 1.1), b = at(j, UPPER(X[j]), up - 1.1), c = at(j, UPPER(X[j]) + high * 0.86, up + high * 0.43 - 1), e = at(i, UPPER(X[i]) + high * 0.86, up + high * 0.43 - 1); m.quad('plain', a, b, c, e, DARK); }
  }
  // the press box over the top rows
  { const y = up + high * 0.43 - 0.4, box = X.filter((x) => x > -14 && x < 34); for (let i = 0; i + 1 < box.length; i++) { const z = (x) => UPPER(x) + high * 0.86 - 1.6, [a, b] = [box[i], box[i + 1]], top = BASE + Math.min(TOP(a), TOP(b)) - 1.4, w = (y0, y1, o, k = 0) => m.quad(o.kind, [b, y0, z(b) - k], [a, y0, z(a) - k], [a, y1, z(a) - k], [b, y1, z(b) - k], o); w(y, top, STEEL); w(y + 1, y + 2.6, { kind: 'glass', color: [0.04, 0.05, 0.058], data: [1.4, 1.7, 0, 0.8] }, 0.06); } }
  // --- The two ends: concrete under the seats, open above them ---
  for (const [x, s] of [[WEST, -1], [EAST, 1]]) {
    const f = UPPER(x), back = Math.min(f + high * 0.86, FOOT(x) - 2), h = up + (back - f) / 0.86 * 0.43, q = [[x, BASE - 1.2, f + 1], [x, BASE - 1.2, back], [x, h, back], [x, up - 0.4, f + 1]], l = LOWER(x), g = [[x, 24, l], [x, 27, l + low * 0.88], [x, FIRST + low * 0.25, l + low * 0.88], [x, FIRST, l]];
    for (const w of [q, g]) m.quad('stone', ...(s < 0 ? w : [w[1], w[0], w[3], w[2]]), CONCRETE);
  }
  // the pale stair tower beside the western end
  m.box(-73, 12.5, 2.9, 4.4, 27, BASE + 9.6, { color: [0.55, 0.55, 0.53], data: [6, 3, 0.02, 0.9] }); m.box(-73, 12.5, 3.1, 4.6, BASE + 9.4, BASE + 9.9, { ...STEEL, bottom: true });
  return m;
}
