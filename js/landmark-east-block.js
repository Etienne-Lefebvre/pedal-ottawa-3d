import { LandmarkModel, WINDOW, inset, outward, rect } from './landmark-kit.js';
import { COPPER, DARK, FACES, PAVED, RUBBLE, courtyard, gabledBay, gabledTower, ironTip, nepean, onFace, range, roofDormer, square, steepRoof } from './landmark-gothic.js';
import { PARLIAMENT_FRAME } from './landmark-parliament.js';

// East Block, the office building of 1866 on the east side of the lawn, in the same axes as Centre Block (x east along its
// front, z south from it). Outline: OpenStreetMap. Heights: the federal 1 m surface survey (it caught the big tower and the
// west front in scaffolding, so those were checked against photographs). Windows, gables, dormers, chimneys, porch,
// ironwork and colours were drawn after photographs on Wikimedia Commons, simplified.

const FOOT = 36, E = 53.3, TOP = 59.7, RUN = 4.2; // (ground: 38 to 41; the eaves, the flat of the roofs)
const { POINTED, LANCETS, PORTAL, ROSE, BLIND } = WINDOW, SOOT = [0.075, 0.064, 0.052];

// The outline, from the corner under the big tower along the south, east, north and west fronts
const OUTLINE = [[112, 142], [122, 142], [122, 146.5], [132.3, 146.6], [132.3, 144.7], [172.7, 144.6], [172.7, 146.2], [182.2, 146.1], [182.2, 135.3], [182.2, 127.7], [182.2, 121.1], [184.4, 121.1], [184.3, 110.2], [176.5, 110.1], [176.4, 90.5], [171, 90.4], [171, 86], [171, 74.1], [165.3, 74], [165.3, 64.5], [158.7, 64.5], [158.6, 59], [151, 59.1], [144.4, 59.1], [144.3, 48.9], [110.7, 48.8], [110.8, 61.5], [109, 61.5], [109, 68], [107.3, 68], [107.3, 77.4], [108.8, 77.4], [108.8, 91.5], [107.4, 91.5], [107.5, 109.3], [109.1, 109.3], [109.1, 122.5], [107.2, 122.5], [107.3, 132.3], [112, 132.3]];
// The same without the bays, for the roofs, and the courtyard inside
const ROOF = [[109, 61.5], [109, 132], [122, 132], [122, 144.7], [182.2, 144.7], [182.2, 110.2], [176.5, 110.2], [176.5, 90.5], [171, 90.5], [171, 74.1], [165.3, 74.1], [165.3, 64.5], [158.6, 64.5], [158.6, 59], [144.4, 59], [144.4, 48.8], [110.7, 48.8], [110.7, 61.5]];
const COURT = [[127, 61.2], [132.4, 61.2], [132.5, 71], [145.3, 71], [145.3, 75.3], [152.6, 75.3], [152.6, 84.8], [147.2, 84.8], [147.2, 104.8], [153.2, 104.8], [153.2, 111.4], [161.4, 111.4], [161.4, 126.2], [155.4, 126.2], [155.4, 122.7], [148.5, 122.7], [148.5, 112.3], [127, 112.3]];

// Higher parts with roofs of their own: outline, eaves, how far the roof runs in, its top
const BAYS = [
  { at: rect(107.3, 68, 119, 77.4), eave: 55, run: 3.4, top: 61 },
  { at: rect(107.2, 122.5, 121, 132.3), eave: 55, run: 4.4, top: 62.4 },
  { at: rect(122, 127, 132.3, 146.55), eave: 55, run: 4.2, top: 62.3 },
  { at: rect(172.7, 122, 182.2, 146.15), eave: 55, run: 4.1, top: 61.6 },
  { at: rect(161.4, 110.2, 184.35, 121.1), eave: 56.9, run: 4.4, top: 63.4 },
  { at: rect(152.7, 74.1, 171, 86), eave: 56.9, run: 4.6, top: 63.3 }
];

// The great tower at the south-west corner
function bigTower(m) {
  const x = 117.2, z = 136.8, half = 5.25, up = 4.95, eave = 75.4, trim = { color: m.style.trim };
  m.facades(square(x, z, half), FOOT, 57.2, { n: 0, strings: [E - 8.1, [E - 10.9, 0.4, 0.3], [56.8, 0.4, 0.2]] });
  m.slope(square(x, z, half + 0.1), 57.2, square(x, z, up), 59.8, { kind: 'stone', color: SOOT });
  m.prism(square(x, z, up), 59.6, eave - 1, { top: false });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // (buttresses clasping the corners)
    m.box(x + u * half, z + w * half, 0.85, 0.85, FOOT, 45.4, { top: trim }); m.slope(square(x + u * half, z + w * half, 0.85), 45.4, square(x + u * (half - 0.3), z + w * (half - 0.3), 0.4), 51.5, { kind: 'stone' });
  }
  for (const f of FACES) {
    const at = (out, u = 0) => onFace(x, z, f, out, u), q = (u, y, d) => { const [a, b] = at(up + d, u); return [a, y, b]; };
    m.window(...at(half), ...f, 42.8, 6.2, 11.6, BLIND, { red: true });
    m.window(...at(half + 0.05), ...f, 43.4, 3.7, 6.8, LANCETS, { lights: 3 });
    m.window(...at(half + 0.05), ...f, 50.6, 1.5, 1.5, ROSE);
    for (const u of [-3.2, 3.2]) { m.window(...at(half, u), ...f, 55, 1.2, 1.2, ROSE); m.window(...at(up, u * 0.95), ...f, 69.2, 1.5, 1.5, ROSE); }
    m.window(...at(up), ...f, 60.6, 5, 7.2, POINTED, { lights: 4, lit: true });
    // a steep gable drawn on the wall over the belfry window
    for (const s of [-1, 1]) m.beam(q(s * 3.1, 63.2, 0.12), q(0, 71.4, 0.12), 0.4, 0.45, { kind: 'stone', ...trim });
    m.window(...at(up), ...f, 68, 1, 1, ROSE);
    m.corbels(at(up, -up), at(up, up), eave - 2.4, { h: 2.4, d: 0.55, pitch: 1.05 });
    // little pointed openings in the roof, three below and two above
    for (const [y, list] of [[77.4, [-2, 0, 2]], [80.4, [-1, 1]]]) for (const u of list) {
      const out = 5.6 - ((y - eave) * 2.7) / 8.1, [a, b] = at(out + 0.05, u);
      const v = (s, h, d) => { const [c, e] = at(out + d, u + s); return [c, y + h, e]; };
      m.tri('copper', v(-0.45, 0, 0.12), v(0.45, 0, 0.12), v(0, 1.8, 0.12), { color: [0.09, 0.04, 0.03] });
      m.tri('copper', v(0.5, -0.1, 0.18), v(0.4, 0.2, -1.2), v(0, 1.95, 0.18)); m.tri('copper', v(-0.4, 0.2, -1.2), v(-0.5, -0.1, 0.18), v(0, 1.95, 0.18));
      ironTip(m, a, b, y + 1.6, y + 3);
    }
  }
  m.slope(square(x, z, up + 0.75), eave, square(x, z, up - 0.1), eave + 1.5, {});
  m.slope(square(x, z, up - 0.1), eave + 1.5, square(x, z, 2.85), 83.5, { cap: {} });
  // The iron crown: four stays to a mast
  m.cresting(square(x, z, 2.7), 83.5, 1.3, { posts: 2.4 });
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.beam([x + u * 2.6, 83.5, z + w * 2.6], [x + u * 0.1, 92.2, z + w * 0.1], 0.14, 0.14, { color: [0.03, 0.031, 0.034], data: [0.5, 0.5, 0, 0] });
  for (const [y, r] of [[86.2, 1.8], [89, 1]]) m.cresting(square(x, z, r), y, 0.3, { posts: 0 });
  ironTip(m, x, z, 83.5, 97.2);
}

// The pavilion in the middle of the west front, with the porch the Governor General used
function entrance(m) {
  const eave = 57.5, x = 107.4, trim = { color: m.style.trim }, w = (z, y, ...o) => m.window(x, z, -1, 0, y, ...o), c = (z, y, ...o) => m.window(x - 0.9, z, -1, 0, y, ...o);
  m.facade([x, 91.5], [x, 109.3], FOOT, eave, { n: 0, strings: [E - 10.7, E - 8, 53.7] });
  m.box(x - 0.15, 100.4, 0.75, 3.9, FOOT, 58.7, { top: trim });
  for (const [y, h] of [[E - 8, 0.3], [53.7, 0.3]]) m.box(x - 0.15, 100.4, 0.9, 4, y, y + h, { ...trim, bottom: true });
  for (const s of [-1, 1]) {
    const z = 100.4 + s * 6.4;
    w(z, 43, 2.5, 4.4, POINTED, { lights: 1, red: true }); w(z, 47.9, 3, 5, POINTED, { lights: 2, red: true }); w(z, 54.1, 1.8, 2.8, POINTED, { lights: 1, red: true });
    m.lathe(x - 0.1, 100.4 + s * 8.7, [[0.2, 51.4], [0.62, 52.6], [0.62, eave + 0.6], [0.75, eave + 0.9], [0.5, eave + 1.4], [0.42, eave + 3.4], [0.05, eave + 6]], 8, trim);
    m.chimney(x + 4.8, 100.4 + s * 8, 0.75, 0.75, 56, 67.6, { color: SOOT, pots: 0 });
    m.chimney(x + 12, 100.4 + s * 8, 0.75, 0.75, 56, 67, { color: SOOT, pots: 0 });
  }
  c(100.4, 48.9, 4.6, 4, LANCETS, { lights: 3 }); c(100.4, 54, 3.2, 5, POINTED, { lights: 3, red: true });
  const p = outward(rect(x, 91.5, 126.6, 109.3));
  m.prism(inset(p, 0.05), 53, eave, { top: false });
  p.forEach((A, i) => m.corbels(A, p[(i + 1) % 4], eave - 1, { h: 1.2, d: 0.35, pitch: 0.6 }));
  steepRoof(m, p, eave + 0.1, 6, 67.2, { crest: 1, posts: 2 });
  // the bay's own roof, and a small gable over its window
  m.slope([[x - 1, 104.4], [x + 6, 104.4], [x + 6, 96.4], [x - 1, 96.4]], 58.6, [[x + 3, 101.6], [x + 6, 101.6], [x + 6, 99.2], [x + 3, 99.2]], 64.9, { cap: {} });
  m.cresting([[x + 3.1, 101.5], [x + 5.8, 101.5], [x + 5.8, 99.3], [x + 3.1, 99.3]], 64.9, 0.7, { posts: 1.7 });
  { const X = x - 1.02, t = (y, z, d = 0) => [X - d, y, z]; m.tri('stone', t(58.4, 98.2), t(58.4, 102.6), t(60.3, 100.4), trim); for (const s of [-1, 1]) m.beam(t(58.5, 100.4 + s * 2.4, 0.05), t(60.4, 100.4, 0.05), 0.35, 0.35, { kind: 'stone', ...trim }); ironTip(m, X, 100.4, 60.3, 63.4); }
  m.flag = { x: x + 9, z: 100.4, y: 74.4, w: 2.4, h: 1.2 };
  m.lathe(x + 9, 100.4, [[0.07, 67], [0.05, 75.8]], 6, { kind: 'plain', color: [0.5, 0.48, 0.42] });
  // The porch: three arches in front, one at each side, under a gable
  const y1 = 48.6;
  m.prism(rect(101.9, 96.2, 107.5, 103.4), FOOT, y1, { top: { kind: 'copper' } });
  m.battlements(rect(101.7, 96, 107.4, 103.6), y1 - 0.2, { h: 0.7 });
  m.window(101.9, 99.8, -1, 0, 40.7, 3.3, 6.4, PORTAL);
  for (const z of [97.3, 102.3]) m.window(101.9, z, -1, 0, 42.4, 1.4, 3.7, POINTED, { lights: 1, lit: true });
  for (const s of [-1, 1]) m.window(104.6, s < 0 ? 96.2 : 103.4, 0, s, 42, 3, 4.6, POINTED, { lights: 2, lit: true });
  { const t = (y, z, d = 0) => [101.8 - d, y, z]; m.tri('stone', t(47.6, 97.6), t(47.6, 102), t(51.8, 99.8), trim); for (const s of [-1, 1]) m.beam(t(47.7, 99.8 + s * 2.3, 0.05), t(51.9, 99.8, 0.05), 0.4, 0.4, { kind: 'stone', ...trim }); ironTip(m, 101.8, 99.8, 51.8, 53.6); }
  for (let i = 0; i < 4; i++) m.box(101.9 - 0.2 - i * 0.18, 99.8, 0.2 + i * 0.18, 2 + i * 0.3, FOOT, 40.75 - i * 0.16, { color: PAVED.color, data: PAVED.data });
  for (const z of [94.4, 105.4]) m.lamp(101.4, z, 40.2, { h: 3.2, r: 0.17 });
}

export function buildEastBlock() {
  const m = new LandmarkModel('East Block', PARLIAMENT_FRAME);
  nepean(m, RUBBLE);
  const has = (A, B) => { const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; return BAYS.find(({ at }) => { const [[x0, z1], [x1], [, z0]] = at; return mx > x0 - 0.4 && mx < x1 + 0.4 && mz > z0 - 0.4 && mz < z1 + 0.4 && (Math.min(Math.abs(mx - x0), Math.abs(mx - x1), Math.abs(mz - z0), Math.abs(mz - z1)) < 0.4); }); };
  OUTLINE.forEach((A, i) => {
    const B = OUTLINE[(i + 1) % OUTLINE.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), bay = has(A, B), eave = bay?.eave || E;
    if (A[0] === 107.4 || (A[0] >= 112 && A[1] > 142 - 0.1 && A[0] < 122 && B[1] === 142)) return; // (the entrance; the tower's own side)
    if (L > 7 && L < 11.5 && bay) gabledBay(m, A, B, FOOT, E, { eave, gable: eave > 56 ? 3.4 : 3, top: A[1] === 68 }); else range(m, A, B, FOOT, E, { eave });
  });
  m.slope(ROOF, E, inset(ROOF, RUN), TOP, {});
  courtyard(m, ROOF, COURT, FOOT, E, RUN, TOP, { rows: [{ y: E - 13, h: 2.4, w: 1.6, style: LANCETS, lights: 2 }, { y: E - 9.4, h: 2.6, w: 1.6, style: LANCETS, lights: 2 }, { y: E - 5.2, h: 3, w: 1.8, style: POINTED, lights: 2 }] });
  m.prism(rect(133, 86, 146.8, 104), FOOT, 50.4, { top: { kind: 'copper' } });
  { const q = inset(ROOF, RUN); q.forEach((A, i) => { const B = q[(i + 1) % q.length]; if (Math.hypot(B[0] - A[0], B[1] - A[1]) > 6) m.cresting([A, B], TOP, 0.6, { closed: false, posts: 0 }); }); }
  for (const { at, eave, run, top } of BAYS) { m.prism(inset(at, 0.05), 52, eave, { top: false }); steepRoof(m, at, eave, run, top); }

  // Dormers and chimneys along the fronts
  const dormers = (A, B, n) => { for (const b of m.bays(A, B, { n, margin: 0.4 })) roofDormer(m, b.x, b.z, b.nx, b.nz, E, RUN, TOP); };
  dormers([109, 77.4], [109, 91.5], 3); dormers([109, 109.3], [109, 122.5], 3); dormers([110.7, 49.6], [110.7, 61], 2);
  dormers([133.5, 144.7], [171.5, 144.7], 8); dormers([176.5, 109], [176.5, 91.5], 4); dormers([143.6, 48.8], [111.5, 48.8], 7);
  roofDormer(m, 107.3, 72.7, -1, 0, 55, 3.4, 61, { w: 2.4, h: 2 });
  const stack = (x, z, y = 63.2) => m.chimney(x, z, 0.55, 0.7, 55, y, { color: SOOT, pots: 0 });
  for (const z of [79.2, 84.6, 89.6, 111.3, 115.6, 120]) stack(112.8, z);
  for (const x of [138, 146, 156, 165]) stack(x, 140.9);
  for (const z of [94, 100.5, 107]) stack(172.7, z);
  for (const x of [117, 125, 133, 141]) stack(x, 52.6);
  stack(112.4, 51); stack(123.6, 73); stack(149.6, 68); stack(158.6, 88);

  entrance(m);
  bigTower(m);
  gabledTower(m, 112.75, 65.3, 3.8, { foot: FOOT, E, belt: 59.7, eave: 65.7, top: 71.9, tip: 79.4, color: DARK });
  gabledTower(m, 154.8, 62.7, 3.8, { foot: FOOT, E, belt: 59.7, eave: 65.7, top: 71.9, tip: 79.4, color: COPPER });
  gabledTower(m, 180.7, 131.5, 3.8, { foot: FOOT, E, belt: 59.7, eave: 65.7, top: 71.9, tip: 79.4, color: COPPER });
  return m;
}
