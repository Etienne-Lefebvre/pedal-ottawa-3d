import { LandmarkModel } from './landmark-kit.js';

// The north stand of TD Place at Lansdowne Park with the arena under it, once the Civic Centre (Gerald Hamilton, 1967): one long slope of seats under a flat roof that nothing
// holds up in front, carried by eight great frames whose backs come down to the street on the other side.
//
// Outline: OpenStreetMap. The place, slope and height of the frames, the roof, the halls and the ramps at both ends: the federal 1 m survey. The slope of the seats under the roof, their
// colours, the fins at the ends and the storeys of the ramps follow openly licensed photographs (tools/data/landmark-photos.md). They show the eastern end: the western is assumed to be like it.
//
// Own axes: x along the stand to the east, z towards the field, y in world heights.

export const NORTH_STAND_FRAME = { ox: 701, oz: 2453, ux: Math.cos(-0.523094), uz: Math.sin(-0.523094) };
const G = 24.6, WEST = -86, EAST = 56, FRAMES = [-82.6, -64.4, -46, -27.6, -9.1, 9.4, 27.9, 46.1], FRONT = 45, ROOF = 53, HALL = 38.4;
const CONCRETE = { kind: 'stone', color: [0.41, 0.405, 0.39], data: [6, 3, 0.02, 0.9] }, FRAME = { kind: 'plain', color: [0.2, 0.215, 0.225], data: [0.75, 0.1, 0, 0] }, SHEET = { kind: 'plain', color: [0.36, 0.375, 0.385], data: [0.6, 0.3, 0, 0] }, DARK = { kind: 'plain', color: [0.035, 0.037, 0.04], data: [0.85, 0, 0, 0] }, GREY = { kind: 'plain', color: [0.3, 0.3, 0.295], data: [0.9, 0, 0, 0] };
const RED = [0.4, 0.028, 0.034], BLACK = [0.07, 0.074, 0.08];

export function buildNorthStand() {
  const m = new LandmarkModel('TD Place north stand', NORTH_STAND_FRAME); let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** a wall across the stand at z, seen from the field (south) or from the street */
  const face = (a, b, z, y0, y1, south, o) => m.wall(south ? [a, z] : [b, z], south ? [b, z] : [a, z], y0, y1, o);
  // --- The seats, from the wall along the field up to the back under the roof: the lower ones black, the upper ones red ---
  const n = 28, step = (EAST - WEST) / n, rows = [], end = [FRONT, G + 4]; for (let k = 0; k < 50; k++) rows.push([FRONT - k * 0.86, G + 4 + Math.min(k, 14) * 0.29 + Math.max(0, k - 14) * 0.4]); const [backZ, backY] = rows.at(-1);
  rows.forEach(([z, y], k) => {
    const rise = k ? y - rows[k - 1][1] : 0, red = Math.max(0.04, Math.min(0.94, (k / rows.length - 0.22) * 2.4)); m.quad('plain', [WEST, y, z], [EAST, y, z], [EAST, y, z - 0.86], [WEST, y, z - 0.86], GREY); if (rise) face(WEST, EAST, z, y - rise, y, true, GREY);
    for (let i = 0; i < n; i++) { const a = WEST + i * step + (i % 2 ? 0 : 1.1), b = WEST + (i + 1) * step, v = 0.85 + rand() * 0.3, c = (rand() < red ? RED : BLACK).map((q) => q * v); m.quad('plain', [a, y + 0.12, z - 0.42], [b, y + 0.12, z - 0.42], [b, y + 0.84, z - 0.56], [a, y + 0.84, z - 0.56], { color: c, data: [0.55, 0, 0, 0] }); }
  });
  face(WEST, EAST, FRONT, 23.6, end[1], true, CONCRETE); face(WEST, EAST, FRONT + 0.05, end[1], end[1] + 0.95, true, { ...FRAME }); for (let i = 0; i < 9; i++) { const x = WEST + 9 + i * 15.4; face(x, x + 4.4, FRONT + 0.06, 24.2, 27, true, { kind: 'glass', color: [0.03, 0.034, 0.037], data: [1.1, 2.8, 0, 0.8] }); }
  face(WEST, EAST, backZ - 0.86, backY, ROOF - 1.4, true, DARK);
  // --- The roof, its ribs over the seats, and the wall behind it above the halls ---
  m.prism([[WEST - 0.5, 32.4], [EAST + 0.5, 32.4], [EAST + 0.5, -8.6], [WEST - 0.5, -8.6]], ROOF - 0.9, ROOF, { ...SHEET, top: { kind: 'plain', color: [0.5, 0.51, 0.515], data: [0.8, 0, 0, 0] } }); m.quad('plain', [WEST - 0.5, ROOF - 0.9, 32.4], [WEST - 0.5, ROOF - 0.9, -8.6], [EAST + 0.5, ROOF - 0.9, -8.6], [EAST + 0.5, ROOF - 0.9, 32.4], DARK);
  for (const x of FRAMES) { m.beam([x, ROOF - 1.4, 31], [x, ROOF - 2.6, 2], 1.1, 1.4, FRAME); m.beam([x, ROOF - 2, 6], [x, ROOF - 2.8, -9], 2.6, 2.8, FRAME); }
  for (let i = 0; i < 6; i++) { const x = -70 + i * 22; m.box(x, 32.7, 6, 0.25, ROOF - 0.7, ROOF + 0.1, { ...SHEET, color: [0.62, 0.63, 0.63], bottom: true }); }
  face(WEST, EAST, -8, HALL - 1, ROOF - 0.9, false, SHEET); face(WEST + 1, EAST - 8, -8.08, HALL + 5, HALL + 9, false, { kind: 'glass', color: [0.035, 0.04, 0.045], data: [2.3, 4, 0, 0.9] });
  // --- The halls on the side of the street, low under a flat roof with a bevelled edge, and the frames that come down over them ---
  { const a = WEST, b = 49.5; m.quad('plain', [b, HALL, -29], [a, HALL, -29], [a, HALL, -8], [b, HALL, -8], { ...SHEET, color: [0.42, 0.42, 0.41] }); m.quad('plain', [b, 33.6, -34.4], [a, 33.6, -34.4], [a, HALL, -29], [b, HALL, -29], SHEET); face(a, b, -34.4, 22, 33.6, false, { kind: 'glass', color: [0.04, 0.046, 0.05], data: [1.8, 3.6, 0, 0.9] }); face(a, b, -34.5, 31.6, 33.7, false, SHEET); }
  for (const x of FRAMES) { m.beam([x, G + 1.6, -43], [x, ROOF - 1.6, -8.4], 2.9, 2.7, FRAME); m.beam([x, G + 3.4, -42.4], [x, ROOF + 0.35, -8.4], 0.5, 0.4, SHEET); }
  // --- The two ends: concrete under the seats, and upright fins under the last frame ---
  for (const [x, s] of [[WEST, -1], [EAST, 1]]) {
    const put = (a, b, c, d) => m.quad('stone', ...(s < 0 ? [a, b, c, d] : [b, a, d, c]), CONCRETE), at = (z, y) => [x, y, z], [z1, y1] = rows[14]; put(at(z1, 22), at(FRONT, 22), at(FRONT, end[1]), at(z1, y1)); put(at(backZ - 0.8, 22), at(z1, 22), at(z1, y1), at(backZ - 0.8, backY)); put(at(-8, 22), at(backZ - 0.8, 22), at(backZ - 0.8, ROOF - 1), at(-8, ROOF - 1));
    const e = s < 0 ? WEST : 49.5, w = (z) => Math.min(ROOF - 3, G + 1 + (z + 43) * 0.7); const side = (a, b, c, d, o) => m.quad(o.kind, ...(s < 0 ? [a, b, c, d] : [b, a, d, c]), o); side([e, 22, -34.4], [e, 22, -8], [e, w(-8), -8], [e, w(-34.4), -34.4], { kind: 'glass', color: [0.03, 0.034, 0.038], data: [1.5, 3.4, 0, 0.9] });
    for (let z = -33.4; z < -8; z += 2.3) m.box(e + s * 0.45, z, 0.5, 0.28, 22, w(z), CONCRETE);
    // the ramps outside: a deck on every storey, each with a wall round it, on round posts
    const [a, b] = s < 0 ? [-103.6, WEST - 1.2] : [51, 69.8], c = -26, d = s < 0 ? 4.5 : 6.4; for (const y of s < 0 ? [30.4, 34.6, 38.6] : [28.6, 32.8, 37, 40]) { m.box((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, y - 0.45, y, { ...CONCRETE, bottom: true }); for (const [p, q] of [[[a, d], [b, d]], [[b, c], [a, c]], [[a, c], [a, d]], [[b, d], [b, c]]]) { m.wall(p, q, y - 0.05, y + 1.05, CONCRETE); m.wall(q, p, y, y + 1.05, CONCRETE); } }
    for (const px of [a + 1.6, (a + b) / 2, b - 1.6]) for (const pz of [c + 2, (c + d) / 2, d - 2]) m.lathe(px, pz, [[0.5, 21.6], [0.5, s < 0 ? 38.2 : 39.6]], 8, CONCRETE);
  }
  return m;
}
