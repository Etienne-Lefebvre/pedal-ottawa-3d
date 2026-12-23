import { LandmarkModel, WINDOW, inset, mirrorX, rect } from './landmark-kit.js';
import { COPPER, DARK, FACES, PAVED, cornerTurret, crockets, crownRoof, gablet, nepean, onFace, square, steps } from './landmark-gothic.js';
import { buildLibrary } from './landmark-library.js';

// Centre Block and the Peace Tower. (The Library of Parliament behind them: js/landmark-library.js)
//
// Outlines: OpenStreetMap. Heights and roof shapes: the federal 1 m surface survey, read in the building's own axes
// (x along the front, z out from it, y above FRAME.H0; the ground in front is at about 45). What the survey can't see
// (windows, dormers, chimneys, turrets, carved stone, which roofs are green and which dark) was drawn after photographs
// on Wikimedia Commons from before the restoration that began in 2019. It is simplified, and symmetrical about the tower.

export const PARLIAMENT_FRAME = { ox: -508.9, oz: -422.2, ux: 0.863, uz: -0.505 };
const FOOT = 42; // (walls start below the ground, which rises towards the back)
const { RECT, POINTED, LOUVRE, CLOCK, ROSE, BLIND, LATTICE, LANCETS, BALUSTERS, CORBELS, PORTAL } = WINDOW;
const FLAT = [0.13, 0.15, 0.14], LEAD = [0.17, 0.18, 0.19];

// A half-basement and three storeys under the eaves of the front (63.2)
const ROWS = [
  { y: 46.8, h: 1.8, w: 1.5, style: LANCETS, lights: 2 },
  { y: 50, h: 3.9, w: 2.15, style: POINTED, lights: 2 },
  { y: 55.3, h: 2.9, w: 2.1, style: LANCETS, lights: 2 },
  { y: 59.6, h: 2.4, w: 2.8, style: LANCETS, lights: 3 }
];
const STRINGS = [49.3, 54.8, [59.1, 0.25, 0.14]], EAVE = 63.2;
const eaves = (m, A, B, y = EAVE) => m.corbels(A, B, y - 1, { h: 1, d: 0.32, pitch: 0.62 });

// A tower on the front: corner turrets, a corbelled parapet and a steep dark roof with ironwork
function frontTower(m, x, z, half, wall, top, { roof = DARK, plain = [] } = {}) {
  const p = square(x, z, half);
  m.facades(p, FOOT, wall, { n: 0, strings: [49.3, 54.8, 59.1, 64] });
  for (const f of FACES) {
    if (plain.includes(f)) continue;
    const window = (across, ...o) => m.window(...onFace(x, z, f, half, across), ...f, ...o);
    for (const u of [-1.6, 1.6]) { window(u, 50, 1.9, 4, POINTED, { lights: 2 }); window(u, 59.8, 1.9, 2.8, LANCETS, { lights: 2 }); window(u, 46.8, 1.1, 1.8, POINTED, { lights: 1 }); }
    window(0, 55.2, 3.5, 3.2, LANCETS, { lights: 3 });
    window(0, 64.9, 4.2, 2.9, LANCETS, { lights: 3 });
  }
  p.forEach((A, i) => { const B = p[(i + 1) % 4]; m.corbels(A, B, wall - 1.9, { h: 1.3, d: 0.3, pitch: 0.7 }); m.strip(A, B, wall - 0.6, 0.9, BALUSTERS, { out: 0.3, both: true, pitch: 0.42 }); });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cornerTurret(m, x + u * (half - 0.1), z + w * (half - 0.1), 0.95, FOOT, wall + 0.9, { rings: [54.8, 59.1, 64, wall - 1.9] });
  crownRoof(m, x, z, half - 0.6, wall - 0.2, half * 0.48, top, { color: roof });
}

// The four tall towers at the back: a plain shaft, an open top storey and a pointed roof
function rearTower(m, x, z, half, color, tip) {
  const p = square(x, z, half);
  m.facades(p, FOOT, 78.4, { n: 0, strings: [55, 66, 72.6] });
  for (const f of FACES) { for (const u of [-1, 1]) { m.window(...onFace(x, z, f, half, u * half * 0.42), ...f, 73.4, 1.3, 3.6, LOUVRE, { lights: 1 }); } m.window(...onFace(x, z, f, half), ...f, 67.2, 1.4, 3.4, POINTED, { lights: 1 }); m.window(...onFace(x, z, f, half), ...f, 58, 1, 2.8, POINTED, { lights: 1 }); }
  p.forEach((A, i) => m.corbels(A, p[(i + 1) % 4], 77.4, { h: 1.6, d: 0.35, pitch: 0.7 }));
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cornerTurret(m, x + u * half, z + w * half, 0.62, FOOT, 80, { rings: [66, 72.6], cap: 1.6 });
  m.slope(square(x, z, half - 0.1), 78.8, square(x, z, half * 0.66), 83.4, { color }); // (a roof with a bend in it)
  m.slope(square(x, z, half * 0.66), 83.4, square(x, z, 0.5), tip, { color, cap: { color } });
  m.lathe(x, z, [[0.1, tip], [0.03, tip + 1.6]], 5, { kind: 'copper', color });
}

function centreBlock(m) {
  // Which way a roof faces decides its colour: the slopes seen from the lawn are dark, the others green
  const paint = (nx, nz) => (nz > 0.5 ? DARK : COPPER);
  const front = rect(-37.5, -29, 37.5, -11.9);
  for (const s of [-1, 1]) {
    const A = s < 0 ? [-37.5, -11.9] : [4.4, -11.9], B = s < 0 ? [-4.4, -11.9] : [37.5, -11.9];
    const bays = m.facade(A, B, FOOT, EAVE, { strings: STRINGS, n: 8, margin: 0.7 });
    bays.forEach((b, i) => {
      // (the staircase has two tall lights of its own)
      const stairs = i === (s < 0 ? 5 : 2);
      for (const r of ROWS) if (!stairs || r.y > 59 || r.y < 47) m.window(b.x, b.z, b.nx, b.nz, r.y, r.w, r.h, r.style, r);
      if (stairs) m.window(b.x, b.z, b.nx, b.nz, 50.4, 1.9, 7.6, LANCETS, { lights: 2 });
    });
    eaves(m, A, B);
    for (const x of [10.3, 12.9, 17.6, 22.3, 24.8, 29.4, 34]) m.hipDormer(s * x, -12.1, 0, 1, 63.9, 1.35, 1.7, 1, 2.4, { color: DARK });
    for (const x of [9.2, 13, 16.9, 20.7, 24.6, 28.4, 32.2]) m.hipDormer(s * x, -14.1, 0, 1, 67.9, 0.95, 1.05, 0.7, 1.6, { color: DARK });
    for (const x of [14.7, 18.9]) m.chimney(s * x, -17.6, 0.62, 0.95, 70, 76.6);
    m.chimney(s * 33.9, -17.6, 0.8, 1, 70, 77.2);
  }
  m.wall([-4.4, -11.9], [4.4, -11.9], FOOT, EAVE);
  m.wall([37.5, -29], [-37.5, -29], FOOT, EAVE);
  m.slope(front, EAVE, inset(front, 4.6), 72.4, { paint, cap: { color: FLAT } });
  m.cresting([[-32.9, -16.5], [32.9, -16.5]], 72.4, 0.45, { closed: false, posts: 0 });

  for (const s of [-1, 1]) {
    const M = (p) => (s < 0 ? mirrorX(p) : p), side = (x0, z0, x1, z1) => M(rect(x0, z0, x1, z1)), N = (x) => s * x;
    const flip = (A, B) => (s < 0 ? [[-B[0], B[1]], [-A[0], A[1]]] : [A, B]);
    // The end pavilion: five bays between two towers, and a third tower behind them
    const pavilion = side(36.6, -23, 71.4, 1.6), p = inset(pavilion, 0);
    p.forEach((A, i) => { const B = p[(i + 1) % 4]; m.facade(A, B, FOOT, EAVE, { rows: ROWS, strings: STRINGS, pitch: 4 }); eaves(m, A, B); });
    m.slope(pavilion, EAVE, inset(pavilion, 5), 70.8, { paint, cap: { color: FLAT } });
    for (let i = 0; i < 5; i++) m.hipDormer(N(47.6 + i * 3.6), 0.3, 0, 1, 64.4, 1.4, 1.7, 1, 2.6, { color: DARK });
    for (const z of [-9, -13.5, -18]) m.hipDormer(N(70.1), z, s, 0, 64.4, 1.4, 1.7, 1, 2.6, { color: COPPER });
    m.box(N(55), -8, 3.4, 1.6, 70.6, 72.8, { kind: 'copper', top: {} });
    frontTower(m, N(41), -2.5, 4.1, 70.4, 77.2);
    frontTower(m, N(68.9), -2.5, 4.1, 70.4, 77.2);
    frontTower(m, N(69.2), -27.4, 4.2, 69.6, 76.4, { roof: COPPER });
    m.chimney(N(46.2), -4.6, 1.1, 0.7, 69, 76.4);
    m.chimney(N(63.8), -4.6, 1.1, 0.7, 69, 76.4);
    m.chimney(N(64.2), -19, 0.7, 1.2, 69, 75.6);
    // its porch, with a wide pointed arch
    const porch = side(51.2, 1.4, 56.8, 5.6);
    m.prism(porch, FOOT, 50.2);
    m.window(N(54), 5.6, 0, 1, 44.7, 3.6, 4.7, PORTAL);
    for (const x of [51.4, 56.6]) cornerTurret(m, N(x), 5.4, 0.42, FOOT, 50.8, { cap: 1.4 });
    m.battlements(porch, 50.2, { h: 0.8 });

    // The two chambers (the Commons to the west, the Senate to the east): a high hall with tall windows above a low
    // aisle. Its roof has a strip of louvres all along between the lower slope and the upper one.
    const hall = side(44, -68, 66, -20);
    m.prism(hall, FOOT, 65.2, { top: false });
    for (const b of m.bays(...flip([66, -23.6], [66, -59]), { n: 7 })) m.window(b.x, b.z, s, 0, 56.8, 3.2, 6.6, POINTED, { lights: 3 });
    eaves(m, ...flip([66, -23.6], [66, -61]), 65.2);
    for (const k of [1, -1]) { // (outer and inner side)
      const X = (d) => N(55 + k * d), q = (x0, y0, x1, y1, kind = 'copper', o = {}) => { const c = [[X(x0), y0, -20], [X(x0), y0, -68], [X(x1), y1, -68], [X(x1), y1, -20]]; m.quad(kind, ...(s * k > 0 ? c : [c[1], c[0], c[3], c[2]]), o); };
      q(11.3, 65.1, 9, 67.1); q(9, 67.1, 9, 68.5, 'plain', { color: [0.05, 0.05, 0.045], data: [0.8, 0, 0, 0] }); q(9.4, 68.4, 1.4, 74.6);
      for (let z = -21; z > -68; z -= 1.5) m.box(X(9), z, 0.08, 0.1, 67.1, 68.5, { kind: 'copper' });
    }
    m.quad('copper', ...(([a, b, c, d]) => [a, b, c, d])([[N(55) - 1.4, 74.6, -20], [N(55) + 1.4, 74.6, -20], [N(55) + 1.4, 74.6, -68], [N(55) - 1.4, 74.6, -68]]), {});
    m.cresting([[N(55), -20], [N(55), -68]], 74.6, 0.6, { closed: false, posts: 0 });
    for (const [z, nz] of [[-68, -1], [-20, 1]]) { const c = [[N(55) - 11, 65.2, z], [N(55) + 11, 65.2, z], [N(55) + 1.4, 74.6, z], [N(55) - 1.4, 74.6, z]]; m.quad('stone', ...(nz > 0 ? c : [c[1], c[0], c[3], c[2]])); }
    // The aisle: a lean-to roof between buttresses with gables
    const aisle = flip([71.4, -30], [71.4, -58]);
    m.facade(...aisle, FOOT, 52, { rows: [{ y: 47.2, h: 3.2, w: 2.2, style: LANCETS, lights: 2 }], strings: [[51.4, 0.5, 0.25]], n: 7 });
    for (const z of [-30, -58]) m.wall(...(z === -30 ? flip([65, z], [71.4, z]) : flip([71.4, z], [65, z])), FOOT, 56.6);
    m.quad('copper', ...(([a, b, c, d]) => (s > 0 ? [a, b, c, d] : [b, a, d, c]))([[N(71.7), 51.9, -30], [N(71.7), 51.9, -58], [N(65.8), 56.6, -58], [N(65.8), 56.6, -30]]));
    for (let i = 0; i <= 7; i++) { const z = -30 - i * 4; m.box(N(71.9), z, 0.7, 0.5, FOOT, 52.4); gablet(m, N(71.9), z, s, 0, 52.4, 1.2, 2.6, 0.6); }
    const inner = side(37.6, -58, 45, -24);
    m.facades(inner, FOOT, 57.6, { rows: ROWS.slice(0, 3), pitch: 4.6 });
    m.flat(inner, 57.6, { color: FLAT });

    // Offices around the courts
    const wing = side(12, -59, 25.4, -28);
    m.facades(wing, FOOT, 66.4, { rows: [...ROWS, { y: 63.2, h: 2.2, w: 1.9, style: LANCETS, lights: 2 }], strings: STRINGS.slice(0, 2), pitch: 4.2 });
    m.slope(wing, 66.4, inset(wing, 2.2), 71.6, { cap: { color: FLAT } });
    // The back corners, between two tall towers
    const corner = side(46, -74.2, 71.5, -57);
    m.facades(corner, FOOT, 55.6, { rows: ROWS.slice(0, 3).map((r) => (r.y > 55 ? { ...r, y: 51 } : r)).filter((r, i) => i !== 2), strings: [49.3, [55, 0.5, 0.25]], pitch: 4.4, buttress: { w: 0.8, d: 0.6, y: 53.6 } });
    m.flat(corner, 55.6, { color: FLAT });
    m.battlements(corner, 55.6);
    rearTower(m, N(45.1), -66.4, 3.6, s < 0 ? COPPER : DARK, 88.4);
    rearTower(m, N(63), -66.4, 3.6, s < 0 ? DARK : COPPER, 88.4);
    // A slender dark turret in two stages behind the inner tower
    const [tx, tz] = [N(41.6), -18.8];
    m.box(tx, tz, 1.7, 1.7, 69, 73, { kind: 'copper', color: DARK });
    m.slope(square(tx, tz, 1.9), 73, square(tx, tz, 1.25), 75.4, { color: DARK });
    m.box(tx, tz, 1.15, 1.15, 75.3, 77.4, { kind: 'copper', color: DARK });
    for (const f of FACES) m.window(...onFace(tx, tz, f, 1.15), ...f, 75.5, 1.5, 1.7, LOUVRE, { lights: 1, color: DARK });
    m.slope(square(tx, tz, 1.45), 77.4, square(tx, tz, 0.95), 79.8, { color: DARK, cap: { color: DARK } });
    m.cresting(square(tx, tz, 0.9), 79.8, 0.6, { posts: 2 });
    // Green vents, pyramids cut off flat
    for (const [x, z, half, y, top] of [[10.4, -25.4, 2, 70, 77.4], [14.8, -55.4, 2.1, 70, 79.4], [29, -23, 1.3, 71, 77]]) {
      m.box(N(x), z, half, half, y, y + 2, {});
      m.slope(square(N(x), z, half + 0.15), y + 2, square(N(x), z, half * 0.5), top - 0.5, {});
      m.slope(square(N(x), z, half * 0.62), top - 0.5, square(N(x), z, half * 0.55), top, { cap: {} });
    }
  }

  // The back range towards the library, its roof ridge at 72, and the Hall of Honour behind the tower
  const rear = rect(-47.8, -72.2, 47.8, -57.6);
  m.facades(rear, FOOT, 59, { rows: ROWS.slice(0, 3), strings: [49.3, 54.8], pitch: 4.4, buttress: { w: 0.8, d: 0.6, y: 57 } });
  inset(rear, 0).forEach((A, i, p) => eaves(m, A, p[(i + 1) % 4], 59));
  m.roof(rear, 59, [-41, -63.4], [41, -63.4], 72.2);
  for (const b of m.bays([42, -72.2], [-42, -72.2], { pitch: 7 })) m.hipDormer(b.x, -70.9, 0, -1, 60.6, 1.5, 1.8, 1.1, 3, { color: COPPER });
  for (const x of [-26, -21, 21, 26]) m.chimney(x, -64.4, 1, 0.65, 69, 76);
  const honour = rect(-6, -59, 6, -28);
  m.facades(honour, FOOT, 56.6, { rows: [{ y: 50.6, h: 5, w: 2.6, style: POINTED, lights: 2 }], pitch: 5 });
  m.roof([[-6, -28], [-6, -59], [6, -59], [6, -28]], 56.6, [0, -28], [0, -59], 60.4);
  // The way through to the library
  const link = rect(-4.2, -78, 4.2, -71);
  m.facades(link, FOOT, 54.6, { rows: [{ y: 47, h: 6, w: 2.6, style: POINTED, lights: 2 }], n: 1 });
  m.roof([[-4.2, -71], [-4.2, -78], [4.2, -78], [4.2, -71]], 54.6, [0, -71], [0, -78], 58.4);
  // and from the tower to the front range
  const neck = rect(-4.4, -12.4, 4.4, -5);
  m.facades(neck, FOOT, 61.5, { rows: ROWS, strings: STRINGS.slice(0, 2), n: 1, skip: [0, 2] });
  m.roof([[-4.4, -5], [-4.4, -12.4], [4.4, -12.4], [4.4, -5]], 61.5, [0, -5], [0, -14], 65.5, { color: DARK });
}

function peaceTower(m) {
  const z0 = -0.25, half = 5.15, trim = { color: m.style.trim };
  const sq = (h) => square(0, z0, h), on = (f, out, across = 0) => onFace(0, z0, f, out, across);
  // The shaft: solid up to the Memorial Chamber, then two tall sunk panels on every side, the belfry and the clock
  m.prism(sq(half), FOOT, 73.1, { top: trim });
  m.prism(sq(half - 0.5), 73, 98, { top: false });
  m.prism(sq(half), 97.4, 110, { top: trim });
  for (const f of FACES) {
    const [nx, nz] = f, back = nz < 0, side = nx ? 'z' : 'x';
    const block = (u, w, d, y0, y1, o = {}) => { const [x, z] = on(f, half - 0.5 + d / 2, u); m.box(x, z, side === 'x' ? w : d / 2, side === 'x' ? d / 2 : w, y0, y1, o); };
    const window = (u, out, ...o) => m.window(...on(f, out, u), nx, nz, ...o), t = (u, y, o) => { const [x, z] = on(f, o, u); return [x, y, z]; };
    const edge = (out) => [on(f, out, -half), on(f, out, half)];
    if (!back) {
      // The entrance: a deep pointed arch under a steep gable
      const g = half + 1.3;
      { const [x, z] = on(f, half + 0.6); m.box(x, z, nx ? 0.7 : 4.1, nx ? 4.1 : 0.7, FOOT, 53.2, { top: false }); }
      m.tri('stone', t(-4.1, 53.2, g), t(4.1, 53.2, g), t(0, 59, g), trim);
      m.quad('stone', t(4.3, 53, g + 0.15), t(4.3, 53, half - 0.1), t(0, 59.3, half - 0.1), t(0, 59.3, g + 0.15), trim);
      m.quad('stone', t(-4.3, 53, half - 0.1), t(-4.3, 53, g + 0.15), t(0, 59.3, g + 0.15), t(0, 59.3, half - 0.1), trim);
      window(0, g, 46.4, 7, 8.7, PORTAL);
      window(0, g, 55.4, 1.3, 1.3, ROSE);
      for (const u of [-4.5, 4.5]) { const [x, z] = on(f, half + 0.7, u); cornerTurret(m, x, z, 0.5, FOOT, 52.6, { cap: 2.6 }); }
    }
    // The Memorial Chamber's great window in its arch
    window(0, half, back ? 63 : 60.7, 7, back ? 9 : 10.4, BLIND);
    window(0, half + 0.08, back ? 63.4 : 61.4, 4.9, back ? 8 : 9, POINTED, { lights: 4, lit: true });
    // Below the panels, two little gabled houses; in them pierced stone, then the openings of the bells
    block(0, 0.62, 0.5, 73, 97.5);
    for (const u of [-4.05, 4.05]) block(u, 1.1, 0.5, 73, 97.5);
    for (const u of [-1.78, 1.78]) {
      { const [x, z] = on(f, half + 0.1, u); m.dormer(x, z, nx, nz, 73.3, 1.7, 1.9, 1.7, 1, { style: RECT, lights: 1, roof: LEAD, finial: 0.6 }); }
      window(u, half - 0.5, 76.6, 2.3, 11.2, LATTICE, { lit: false });
      window(u, half - 0.5, 87.9, 2.3, 2.7, LOUVRE, { lights: 2 });
      window(u, half - 0.5, 91, 2.3, 5.9, LOUVRE, { lights: 2 });
    }
    { const [x, z] = on(f, half + 0.15); m.box(x, z, 0.32, 0.32, 91.6, 94.6, trim); m.lathe(x, z, [[0.5, 94.6], [0.05, 96.6]], 4, { phase: Math.PI / 4, ...trim }); }
    // The upper openings, four narrow arches between slender piers
    for (const u of [-2.85, -0.95, 0.95, 2.85]) window(u, half, 99.8, 1.35, 6.5, LOUVRE, { lights: 1 });
    for (const u of [-3.8, -1.9, 0, 1.9, 3.8]) { const [x, z] = on(f, half + 0.12, u); m.box(x, z, 0.16, 0.16, 99.4, 105.6, { rot: 0, ...trim }); m.lathe(x, z, [[0.24, 105.6], [0.02, 106.8]], 4, { phase: Math.PI / 4, ...trim }); }
    for (const [y, h] of [[60.2, 0.4], [73, 0.5], [98.9, 0.4]]) { const [x, z] = on(f, half + 0.08); m.box(x, z, nx ? 0.2 : half, nx ? half : 0.2, y, y + h, { ...trim, bottom: true }); }
    m.corbels(...edge(half), 107, { h: 1.3, d: 0.3, pitch: 0.9 });
    m.strip(...edge(half + 0.32), 108.5, 1, CORBELS, { pitch: 0.75 });
    m.corbels(...edge(half), 109.2, { h: 0.9, d: 0.5, pitch: 0.5 });
    m.strip(...edge(half + 0.35), 110.1, 1.25, BALUSTERS, { both: true, pitch: 0.55 });
    // The clock in a square frame
    window(0, 4.35, 111.65, 4.9, 4.9, CLOCK, { color: m.style.trim, out: 0.2 });
    const frame = (u, w, y0, y1) => { const [x, z] = on(f, 4.45, u); m.box(x, z, nx ? 0.25 : w, nx ? w : 0.25, y0, y1, { ...trim, bottom: true }); };
    frame(-2.95, 0.4, 111, 117.2); frame(2.95, 0.4, 111, 117.2); frame(0, 3.35, 116.8, 117.2); frame(0, 3.35, 111, 111.5);
    m.corbels(on(f, 4.35, -4.35), on(f, 4.35, 4.35), 117.5, { h: 1.4, d: 0.3, pitch: 0.7 });
  }
  m.prism(sq(4.35), 110, 119, { top: false });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const at = (r) => [u * r, z0 + w * r], oct = { phase: Math.PI / 8 };
    // Eight-sided buttresses, a little slimmer at every stage, with gables where they step back
    const stages = [[2.25, FOOT], [2.25, 62.3], [2.05, 63.1], [2.05, 75.2], [1.8, 76.4], [1.8, 93.6], [1.6, 94.8], [1.6, 103.6], [1.42, 104.6], [1.42, 109.9]];
    m.lathe(...at(5.25), stages, 8, oct);
    for (const y of [49.4, 56, 62, 69, 82.6, 89, 99, 109.4]) { const r = stages.filter(([, h]) => h <= y).pop()[0]; m.lathe(...at(5.25), [[r, y], [r + 0.14, y + 0.08], [r + 0.14, y + 0.36], [r, y + 0.44]], 8, { ...oct, ...trim }); }
    for (const [y, r, h] of [[73, 2, 3.6], [91.4, 1.75, 3.4], [101.6, 1.55, 3.2]]) for (const [nx, nz] of [[u, 0], [0, w]]) gablet(m, at(5.25)[0] + nx * r * 0.93, at(5.25)[1] + nz * r * 0.93, nx, nz, y, 1.3, h, 0.12);
    // A gargoyle leaning out, and an open pinnacle on columns
    const g = 5.25 + 0.95; m.tube([[u * g, 109.4, z0 + w * g], [u * (g + 0.55), 109.75, z0 + w * (g + 0.55)], [u * (g + 1), 110.1, z0 + w * (g + 1)], [u * (g + 1.3), 110, z0 + w * (g + 1.3)]], [0.46, 0.4, 0.3, 0.16], 6, { kind: 'stone', ...trim });
    const c = at(5.45);
    m.lathe(...c, [[1.35, 109.8], [1.35, 112.2], [1.1, 112.5], [0, 112.5]], 8, oct);
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i / 8) * Math.PI * 2; m.beam([c[0] + Math.cos(a) * 0.86, 112.4, c[1] + Math.sin(a) * 0.86], [c[0] + Math.cos(a) * 0.86, 115.4, c[1] + Math.sin(a) * 0.86], 0.2, 0.2, { kind: 'stone', ...trim }); }
    m.lathe(...c, [[0, 115.3], [1.12, 115.3], [1.12, 116], [0.86, 116.1], [0.1, 119.4], [0.24, 119.6], [0, 120]], 8, oct);
    crockets(m, ...c, 0.86, 116.1, 119.4, 4, 4, 0.13);
    // The stub of a turret at each corner of the roof
    m.lathe(...at(4.2), [[0.85, 110], [0.85, 120.8], [0.72, 121.2], [0, 121.4]], 8, oct);
  }
  // The steep green roof, its crown of ironwork and the flag above it
  m.slope(sq(4.62), 118.9, sq(4.15), 119.5);
  m.slope(sq(4.15), 119.5, sq(1), 134.2, { cap: {} });
  for (const f of FACES) { for (const u of [-1.35, 1.35]) m.dormer(...on(f, 3.95, u), ...f, 120, 0.9, 1.45, 0.9, 1.2, { lights: 1, style: RECT, sides: 'copper', front: COPPER, roof: COPPER }); m.dormer(...on(f, 2.75), ...f, 125.8, 0.62, 1, 0.9, 0.9, { lights: 1, style: RECT, sides: 'copper', front: COPPER, roof: COPPER }); }
  m.box(0, z0, 1.2, 1.2, 134.1, 134.6, { kind: 'copper', bottom: true });
  m.cresting(sq(1.1), 134.6, 0.8, { posts: 0, pitch: 0.4 });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { m.box(u * 1.1, z0 + w * 1.1, 0.13, 0.13, 134.6, 136.9, { kind: 'copper' }); m.box(u * 1.1, z0 + w * 1.1, 0.22, 0.22, 136.7, 137, { kind: 'copper', bottom: true }); }
  m.lathe(0, z0, [[0.13, 134.6], [0.06, 143.4], [0.14, 143.45], [0, 143.6]], 8, { kind: 'plain', color: [0.7, 0.68, 0.6], smooth: true });
  m.flag = { x: 0, z: z0, y: 141, w: 4.6, h: 2.3 };
  // The terrace around the foot, 1.3 m above the lawn, and the broad steps up to the door
  const paved = { color: PAVED.color, data: PAVED.data };
  m.prism(rect(-11.8, -4, 11.8, 8.8), FOOT, 46.6, { top: paved });
  for (const s of [-1, 1]) {
    m.prism([[s * 11.8, -4], [s * 18.6, -3.6], [s * 18.5, 4.8], [s * 11.8, 4.8]], FOOT, 46.5, { top: paved });
    m.lamp(s * 11.4, 8.3, 46.6);
    m.balustrade(s < 0 ? [-18.4, 4.6] : [12.2, 4.6], s < 0 ? [-12.2, 4.6] : [18.4, 4.6], 46.5, { h: 0.9 });
  }
  steps(m, 0, 8.8, 0, 1, 10.6, 46.6, 45);
}

export function buildParliament() {
  const m = new LandmarkModel('Parliament', PARLIAMENT_FRAME);
  nepean(m);
  centreBlock(m);
  peaceTower(m);
  buildLibrary(m, FOOT);
  return m;
}
