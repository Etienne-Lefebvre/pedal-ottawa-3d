import { LandmarkModel, WINDOW } from './landmark-kit.js';
import { ledge } from './landmark-classic.js';

// The Aberdeen Pavilion at Lansdowne Park, the "Cattle Castle" (Moses Chamberlain Edey, 1898): one long hall under a silver
// roof with a row of windows below its ridge, a dome over the middle, and in each long side an entrance like a small palace.
//
// Outline: OpenStreetMap. The section of the roof, the dome and the towers: the federal 1 m surface survey. Colours, windows
// and mouldings follow openly licensed photographs (tools/data/landmark-photos.md). They show the long sides: the two short
// ones are assumed to be made like them.
//
// Own axes: x along the hall, z out of the side towards the canal, y in world heights.

export const ABERDEEN_FRAME = { ox: 784.2, oz: 2337.4, ux: 0.8695, uz: -0.4942 };
const G = 23.9, FOOT = 22, L = 47.3, W = 21.2, E = 25.2, H = 9.75, { RECT, ROUND } = WINDOW;
const BOARDS = { color: [0.6, 0.5, 0.25], data: [0.62, 0.3, 0.02, 0.85] }, SAGE = [0.29, 0.345, 0.27], SILVER = { kind: 'copper', color: [0.36, 0.39, 0.43], data: [0.42, 0, 0, 0] }, DOOR = [0.17, 0.062, 0.05], BROWN = [0.075, 0.045, 0.038];
const TRIM = { color: SAGE, data: [3, 3, 0, 0.9] };
// a quarter turn at a time: the same front on each side of the hall
const turn = (k) => ([x, z]) => [[x, z], [z, -x], [-x, -z], [-z, x]][k];

/** A little open belvedere with a bell of silver sheets and a long point, on a square shaft */
function belvedere(m, x, z, y, r, { point = 3.4 } = {}) {
  m.box(x, z, r * 1.12, r * 1.12, y, y + 0.25, { ...TRIM, bottom: true }); m.lathe(x, z, [[r * 0.52, y + 0.25], [r * 0.52, y + 1.5]], 8, { kind: 'plain', color: [0.03, 0.03, 0.03], data: [0.8, 0, 0, 0] });
  for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; m.box(x + Math.cos(a) * r * 0.88, z + Math.sin(a) * r * 0.88, 0.09, 0.09, y + 0.2, y + 1.5, { rot: a, ...TRIM }); }
  m.lathe(x, z, [[r * 0.9, y + 1.45], [r * 1.25, y + 1.55], [r * 1.25, y + 1.75]], 8, { ...TRIM, phase: Math.PI / 8 }); m.lathe(x, z, [[r * 1.25, y + 1.75], [r * 1.16, y + 2.3], [r * 0.95, y + 2.85], [r * 0.6, y + 3.3], [r * 0.25, y + 3.6], [r * 0.2, y + 3.95], [r * 0.32, y + 4.1], [0.05, y + 4.4]], 8, { ...SILVER, phase: Math.PI / 8 });
  m.lathe(x, z, [[0.05, y + 4.35], [0.02, y + 4.4 + point]], 5, { kind: 'plain', color: [0.3, 0.32, 0.33], data: [0.5, 0.5, 0, 0] });
}

/** The entrance: five round-headed openings between flat pillars, an attic with a gable, a belvedere at either corner.
 *  `z` its front, `back` the wall it stands before */
function entrance(m, k, z, back, { scale = 1, attic = true } = {}) {
  const T = turn(k), [nx, nz] = T([0, 1]), h = H * scale, X = (v) => v * scale, wall = (a, b, y0, y1, d = 0, o = {}) => m.wall(T([a, z + d]), T([b, z + d]), y0, y1, o), win = (x, y, w, hh, style, o = {}) => { const [a, b] = T([X(x), z]); m.window(a, b, nx, nz, G + y, X(w), hh, style, o); };
  const ring = [[-h, z], [h, z], [h, back], [-h, back]].map(T), strip = (x, w, y0, y1, d = 0.22) => { const [a, b] = T([X(x), z + d / 2]), odd = k % 2; m.box(a, b, odd ? d / 2 : w / 2, odd ? w / 2 : d / 2, y0, y1, TRIM); };
  for (let i = 0; i < 4; i++) if (i !== 2) m.wall(ring[i], ring[(i + 1) % 4], FOOT, G + 10, {});
  // the pillars, the band they carry and its cornice
  for (const x of [-9.45, -8.05, -4.35, -2.3, 2.3, 4.35, 8.05, 9.45]) { strip(x, 0.62, FOOT, G + 0.9, 0.36); strip(x, 0.46, G + 0.9, G + 8.6); strip(x, 0.66, G + 8.4, G + 8.7, 0.34); }
  const sides = [[ring[0], ring[1]], [ring[1], ring[2]], [ring[3], ring[0]]]; for (const [A, B] of sides) { ledge(m, A, B, G + 8.7, 1.1, 0.14, TRIM); ledge(m, A, B, G + 9.7, 0.3, 0.55, TRIM); ledge(m, A, B, G + 3.75, 0.2, 0.12, TRIM); }
  // wall round the arches is all mouldings
  for (const [a, b] of [[-9.2, -8.3], [-7.8, -4.6], [-4.1, -2.55], [-2.05, 2.05], [2.55, 4.1], [4.6, 7.8], [8.3, 9.2]]) wall(X(a), X(b), G + 3.95, G + 8.7, 0.03, TRIM);
  for (const s of [-1, 1]) { win(s * 6.15, 4.05, 2.8, 4.1, ROUND, { lights: 3, color: BROWN, out: 0.05 }); for (const x of [3.32, 8.75]) win(s * x, 4.1, 0.85, 3.2, ROUND, { lights: 1, color: SAGE, out: 0.05 }); }
  win(0, 6.2, 3.6, 1.9, ROUND, { lights: 4, color: BROWN, out: 0.05 }); { const [a, b] = T([0, z + 0.1]), odd = k % 2; m.box(a, b, odd ? 0.08 : X(1.8), odd ? X(1.8) : 0.08, FOOT, G + 6.25, { color: DOOR, data: [0.9, 0.78, 0.1, 0.35] }); }
  // the doors of the lower wall between the pillars
  for (const s of [-1, 1]) { const door = (w, h, d, o) => { const [a, b] = T([X(s * 6.15), z + d / 2]), odd = k % 2; m.box(a, b, odd ? d / 2 : X(w / 2), odd ? X(w / 2) : d / 2, FOOT, G + h, o); }; door(2.4, 2.75, 0.06, TRIM); door(2.1, 2.6, 0.09, BOARDS); }
  // --- Roofs: a steep one over the middle, low ones either side ---
  const P = (x, y, d) => { const [a, b] = T([X(x), d]); return [a, y, b]; }, f = z - 0.1;
  for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[9.75, 10.9, 4.3, 12.2], [4.3, 12.9, 0, 16.6]]) { const q = [P(s * x0, G + y0, f), P(s * x0, G + y0, back), P(s * x1, G + y1, back), P(s * x1, G + y1, f)]; m.quad('copper', ...(s > 0 ? q : q.reverse()), SILVER); }
  wall(-h, h, G + 10, G + 10.9, -0.12, BOARDS); for (const A of [[ring[1], ring[2]], [ring[3], ring[0]]]) m.wall(...A, G + 10, G + 10.9, BOARDS);
  if (attic) {
    const block = (a, b, y0, y1, d, o = BOARDS) => { const p = [[X(a), z + d], [X(b), z + d], [X(b), z - 1.1], [X(a), z - 1.1]].map(T); m.prism(p, y0, y1, o); return p; };
    let p = block(-3.9, 3.9, G + 10, G + 13.6, 0.02); ledge(m, p[0], p[1], G + 13.4, 0.35, 0.3, TRIM); ledge(m, p[0], p[1], G + 10.9, 0.2, 0.14, TRIM); p = block(-2.3, 2.3, G + 13.6, G + 15, 0.02); ledge(m, p[0], p[1], G + 14.8, 0.3, 0.35, TRIM);
    for (const x of [-3.6, -2.1, 2.1, 3.6]) strip(x, 0.42, G + 10.9, G + 13.4, 0.26); for (const x of [-2, 2]) strip(x, 0.36, G + 13.7, G + 14.8, 0.24);
    { const a = P(-2.6, G + 15.1, z + 0.35), b = P(2.6, G + 15.1, z + 0.35), c = P(0, G + 16.7, z + 0.35), a2 = P(-2.6, G + 15.1, z - 1.1), b2 = P(2.6, G + 15.1, z - 1.1), c2 = P(0, G + 16.7, z - 1.1); m.tri('stone', a, b, c, TRIM); m.tri('stone', b2, a2, c2, TRIM); m.quad('stone', b, b2, c2, c, TRIM); m.quad('stone', a2, a, c, c2, TRIM); }
    const [a, b] = T([0, z - 0.3]); m.lathe(a, b, [[0.06, G + 16.6], [0.02, G + 20]], 5, { kind: 'plain', color: [0.3, 0.32, 0.33], data: [0.5, 0.5, 0, 0] });
    for (const s of [-1, 1]) win(s * 2.85, 11.6, 0.9, 0.9, WINDOW.ROSE, { lights: 6, color: SAGE });
  }
  for (const s of [-1, 1]) {
    const [x, y] = T([s * (h - 1.35), z - 1.3]), r = 1.15; m.box(x, y, r, r, G + 10, G + 12.9, BOARDS); m.box(x, y, r + 0.08, r + 0.08, G + 10.2, G + 10.45, { ...TRIM, bottom: true }); belvedere(m, x, y, G + 12.9, 0.95);
    // a small gable on the front of each
    const c = s * (h - 1.35), q = (u, yy, d) => { const [a, b] = T([c + u, z + d]); return [a, yy, b]; }; m.tri('stone', q(-1.5, G + 10.3, 0.25), q(1.5, G + 10.3, 0.25), q(0, G + 11.7, 0.25), TRIM); m.quad('stone', q(1.5, G + 10.3, 0.25), q(1.5, G + 10.3, -0.3), q(0, G + 11.7, -0.3), q(0, G + 11.7, 0.25), TRIM); m.quad('stone', q(-1.5, G + 10.3, -0.3), q(-1.5, G + 10.3, 0.25), q(0, G + 11.7, 0.25), q(0, G + 11.7, -0.3), TRIM);
  }
}

export function buildAberdeen() {
  const m = new LandmarkModel('Aberdeen Pavilion', ABERDEEN_FRAME); m.style.stone = { ...BOARDS }; m.style.trim = SAGE;
  for (const k of [0, 2]) {
    const T = turn(k), [nx, nz] = T([0, 1]), P = (x, y, z) => { const [a, b] = T([x, z]); return [a, G + y, b]; };
    // --- The long wall: boards, a band of windows between posts, and the roof rising to the row of windows on top ---
    for (const [a, b] of [[-L, -H], [H, L]]) {
      const A = T([a, W]), B = T([b, W]); m.wall(A, B, FOOT, G + 6.4, {}); ledge(m, A, B, G + 3.45, 0.25, 0.15, TRIM); ledge(m, A, B, G + 6.05, 0.4, 0.42, TRIM);
      for (const v of m.bays(A, B, { n: 12, margin: 0.4 })) { m.window(v.x, v.z, v.nx, v.nz, G + 3.72, v.width - 0.42, 2.3, RECT, { lights: 2, color: BROWN }); const s = 0.5 * v.width; m.box(v.x - v.nz * s + v.nx * 0.08, v.z + v.nx * s + v.nz * 0.08, 0.17, 0.12, G + 3.6, G + 6.1, TRIM); }
    }
    m.quad('copper', P(-L, 6.3, W + 0.45), P(L, 6.3, W + 0.45), P(L, 16.5, 8.1), P(-L, 16.5, 8.1), SILVER);
    const A = T([-L, 7.6]), B = T([L, 7.6]); m.wall(A, B, G + 16.2, G + 19.5, TRIM); for (const v of m.bays(A, B, { n: 38, margin: 0.3 })) m.window(v.x, v.z, v.nx, v.nz, G + 17, v.width - 0.35, 1.75, RECT, { lights: 2, color: BROWN });
    m.quad('copper', P(-L, 19.35, 8.15), P(L, 19.35, 8.15), P(L, 22.4, 0), P(-L, 22.4, 0), SILVER); ledge(m, A, B, G + 19, 0.32, 0.4, TRIM);
    entrance(m, k, E, 8);
    for (const x of [-34, -19.5, 19.5, 34]) if (k === 0) m.lathe(x, 0, [[0.45, G + 22], [0.45, G + 22.9], [0.7, G + 23], [0.1, G + 23.5]], 8, SILVER);
  }
  // --- The short ends: a wall that follows the roof, with the middle standing forward (assumed) ---
  for (const k of [1, 3]) {
    const T = turn(k), P = (u, y, d = L) => { const [a, b] = T([u, d]); return [a, G + y, b]; };
    for (const s of [-1, 1]) for (const [u0, y0, u1, y1] of [[W, 6.6, 7.9, 16.8], [7.9, 19.6, 0, 22.7]]) { const q = [P(s * u1, FOOT - G), P(s * u0, FOOT - G), P(s * u0, y0), P(s * u1, y1)]; m.quad('stone', ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), BOARDS); m.beam(P(s * u0, y0, L + 0.05), P(s * u1, y1, L + 0.05), 0.5, 0.45, { kind: 'stone', ...TRIM }); }
    for (const [a, b] of [[-W, -5.6], [5.6, W]]) { const A = T([a, L]), B = T([b, L]); ledge(m, A, B, G + 3.45, 0.25, 0.15, TRIM); ledge(m, A, B, G + 6.05, 0.4, 0.3, TRIM); for (const v of m.bays(A, B, { n: 5, margin: 0.6 })) m.window(v.x, v.z, v.nx, v.nz, G + 3.72, v.width - 0.45, 2.3, RECT, { lights: 2, color: BROWN }); }
    { const A = T([-7.6, L]), B = T([7.6, L]); for (const v of m.bays(A, B, { n: 6, margin: 0.2 })) m.window(v.x, v.z, v.nx, v.nz, G + 17, v.width - 0.35, 1.75, RECT, { lights: 2, color: BROWN }); }
    entrance(m, k, L + 1.5, L - 0.5, { scale: 0.57, attic: true });
    for (const s of [-1, 1]) { const [x, z] = T([s * (W - 1.2), L - 1.2]); m.box(x, z, 1.6, 1.6, FOOT, G + 9.9, BOARDS); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(x + a * 1.45, z + b * 1.45, 0.3, 0.3, FOOT, G + 9.4, TRIM); m.box(x, z, 1.85, 1.85, G + 9.3, G + 9.6, { ...TRIM, bottom: true }); m.box(x, z, 1.15, 1.15, G + 9.9, G + 11.3, BOARDS); belvedere(m, x, z, G + 11.3, 1); }
  }
  // --- The dome over the middle ---
  const oct = Math.PI / 8; m.lathe(0, 0, [[7.6, G + 17], [7.6, G + 23]], 8, { ...BOARDS, phase: oct }); m.lathe(0, 0, [[7.6, G + 22.7], [8, G + 23], [8, G + 23.4], [7.5, G + 23.6]], 8, { ...TRIM, phase: oct });
  m.lathe(0, 0, [[7.55, G + 23.6], [7.35, G + 25.2], [6.9, G + 26.8], [6.1, G + 28.4], [5, G + 29.8], [3.6, G + 30.9], [1.9, G + 31.7]], 16, { ...SILVER, phase: Math.PI / 16 });
  m.lathe(0, 0, [[1.9, G + 31.6], [2.1, G + 31.8], [2.1, G + 32.05]], 8, { ...TRIM, phase: oct }); m.lathe(0, 0, [[0.9, G + 32], [0.9, G + 34]], 8, { kind: 'plain', color: [0.03, 0.03, 0.03], data: [0.8, 0, 0, 0] }); for (let i = 0; i < 8; i++) { const a = oct + i * Math.PI / 4; m.box(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.13, 0.13, G + 32, G + 34, { rot: a, ...TRIM }); }
  m.lathe(0, 0, [[1.6, G + 33.9], [2, G + 34.1], [2, G + 34.35]], 8, { ...TRIM, phase: oct }); m.lathe(0, 0, [[2, G + 34.35], [1.8, G + 35.1], [1.3, G + 35.8], [0.5, G + 36.3], [0.3, G + 36.7], [0.45, G + 36.9], [0.05, G + 37.3]], 8, { ...SILVER, phase: oct }); m.lathe(0, 0, [[0.07, G + 37.2], [0.02, G + 41]], 5, { kind: 'plain', color: [0.3, 0.32, 0.33], data: [0.5, 0.5, 0, 0] });
  return m;
}
