import { LandmarkModel, WINDOW, inset, outward, rect } from './landmark-kit.js';
import { DARK, FACES, PAVED, RUBBLE, gabledBay, gabledTower, gablet, ironTip, nepean, onFace, range, roofDormer, square, steepRoof } from './landmark-gothic.js';
import { PARLIAMENT_FRAME } from './landmark-parliament.js';

// West Block, on the west side of the lawn, in the same axes as Centre Block. Outline: OpenStreetMap. Heights: the federal
// 1 m surface survey, and for the thin tops of the spires the 3D parts in OpenStreetMap. Its roofs have been dark brown
// since the restoration that ended in 2018, when the courtyard got its glass roof. Windows, gables, dormers, chimneys,
// ironwork and the stages of the spires were drawn after photographs on Wikimedia Commons, simplified.

const FOOT = 37, E = 54.8, TOP = 60.6, RUN = 3.8; // (ground: 40 to 44)
const { POINTED, LANCETS, PORTAL, LOUVRE, ROSE, RECT } = WINDOW, OLIVE = [0.085, 0.1, 0.088], BUFF = [0.24, 0.2, 0.14];
const copper = { kind: 'copper', color: DARK };

// The main block's outline from the north-east corner by the south and west to the wing that runs north
const OUTLINE = outward([[-104, 80.4], [-104, 88.5], [-106, 88.6], [-105.9, 104.1], [-105.1, 104.1], [-105, 107.6], [-103.9, 107.6], [-103.9, 116], [-105.2, 116], [-105.2, 119.3], [-105.8, 119.3], [-105.7, 133.6], [-103.5, 133.6], [-103.5, 141.8], [-116, 141.8], [-115.8, 146.4], [-122.3, 146.4], [-122.2, 148.9], [-130.5, 148.9], [-130.3, 147.1], [-147.2, 147.2], [-157.1, 147.2], [-173.9, 147.2], [-173.9, 149.1], [-182.3, 149.1], [-182.2, 147.1], [-188.6, 147.1], [-188.6, 139.9], [-185.4, 139.9], [-185.4, 116.7], [-185.4, 98], [-186.3, 87.6], [-186.4, 72.4], [-186.4, 55.4], [-186.4, 39.7], [-186.4, 37.4], [-168.2, 37.4], [-168.1, 59.1], [-168, 80.9], [-134.2, 80.8], [-126.8, 80.4]]);
const ROOF = [[-168.1, 37.4], [-168.1, 80.7], [-105.8, 80.7], [-105.8, 141.8], [-116, 141.8], [-116, 147.1], [-186.3, 147.1], [-186.3, 37.4]];
const BAYS = [
  { at: rect(-115, 80.4, -104, 88.5), run: 3.6, top: 60.7 }, { at: rect(-116, 133.6, -103.5, 141.8), run: 3.6, top: 60.7 },
  { at: rect(-130.5, 139, -122.2, 148.9), run: 3.6, top: 61.4 }, { at: rect(-182.3, 139, -173.9, 149.1), run: 3.6, top: 61.4 }
];

// The Mackenzie Tower: a rectangular shaft between four round-cornered turrets, a tall belfry arch and a gable on every
// side, and a spire that climbs in five stages
function mackenzieTower(m) {
  const x = -184.5, z = 92.75, hx = 6, hz = 4.95, eave = 88.9, trim = { color: m.style.trim };
  const body = rect(x - hx, z - hz, x + hx, z + hz), at = (f, d = 0, u = 0) => onFace(x, z, f, (f[0] ? hx : hz) + d, u), wide = (f) => (f[0] ? hz : hx);
  m.facades(body, FOOT, eave, { n: 0, strings: [E - 8.1, [E - 10.9, 0.4, 0.3], 61.4, [79.4, 0.5, 0.24], 88.4] });
  for (const f of FACES) {
    m.window(...at(f), ...f, 77, 5.6, 9.8, POINTED, { lights: 2, red: true });
    for (const u of [-1, 1]) { m.window(...at(f, 0, u * (wide(f) - 1.9)), ...f, 86.7, 1.3, 1.3, ROSE); m.window(...at(f, 0, u * 1.5), ...f, 63.4, 1.7, 9.6, POINTED, { lights: 1 }); }
    m.window(...at(f), ...f, E - 6.4, 3.6, 5.6, POINTED, { lights: 3, red: true });
    m.window(...at(f), ...f, E - 13.4, 3.4, 5, f[0] > 0 ? LANCETS : PORTAL);
    m.corbels(at(f, 0, -wide(f)), at(f, 0, wide(f)), eave - 0.9, { h: 1.2, d: 0.35, pitch: 0.6 });
    // the gable, with a rose ringed in red and stone knobs up its edges
    const q = (u, y, d) => { const [a, b] = at(f, d, u); return [a, y, b]; };
    m.quad('stone', q(-2.9, eave, 0), q(2.9, eave, 0), q(2.7, eave + 0.7, 0), q(-2.7, eave + 0.7, 0), trim);
    m.tri('stone', q(-2.7, eave + 0.7, 0), q(2.7, eave + 0.7, 0), q(0, eave + 6, 0));
    for (const s of [-1, 1]) {
      m.beam(q(s * 2.9, eave + 0.5, -0.1), q(0, eave + 6.3, -0.1), 0.5, 0.4, { kind: 'stone', ...trim });
      for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, [a, b] = at(f, -0.05, s * 3.1 * (1 - t)); m.box(a, b, 0.17, 0.17, eave + 0.6 + 5.9 * t, eave + 0.95 + 5.9 * t, { ...trim, bottom: true }); }
      const roof = [q(s * 2.8, eave + 0.4, 0), q(s * 2.8, eave + 0.4, -3), q(0, eave + 6.2, -3), q(0, eave + 6.2, 0)]; m.quad('copper', ...(s > 0 ? roof : [roof[1], roof[0], roof[3], roof[2]]), copper);
    }
    m.window(...at(f), ...f, eave + 1.6, 2, 2, ROSE, { red: true });
    const [a, b] = at(f, -0.1); m.box(a, b, 0.13, 0.13, eave + 6.1, eave + 8.4, trim); m.box(a, b, f[0] ? 0.13 : 0.42, f[0] ? 0.42 : 0.13, eave + 7.4, eave + 7.75, { ...trim, bottom: true });
  }
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([u, w], i) => {
    const c = [x + u * 6.3, z + w * 5.05], o = { phase: Math.PI / 8 };
    m.lathe(...c, [[2, FOOT], [2, 44], [1.75, 44.8], [1.75, eave - 0.4], [2, eave + 0.1], [2, eave + 0.7], [1.15, eave + 3.4], [1.15, eave + 5], [1.3, eave + 5.1], [1.3, eave + 5.4], [0.85, eave + 5.6]], 8, o);
    for (const y of [E - 8.1, 61.4, 79.4]) m.lathe(...c, [[1.75, y], [1.92, y + 0.1], [1.92, y + 0.4], [1.75, y + 0.5]], 8, { ...o, ...trim });
    // (two carry chimneys, two little spires)
    if (i === 1 || i === 2) m.lathe(...c, [[0.85, eave + 5.6], [0.8, eave + 8.6], [1, eave + 8.8], [1, eave + 9.3], [0.6, eave + 9.5]], 8, { ...o, top: {} });
    else { m.lathe(...c, [[0.85, eave + 5.6], [0.8, eave + 7.2], [0.95, eave + 7.3], [0.1, eave + 11]], 8, { ...o, ...trim }); m.box(...c, 0.24, 0.1, eave + 11.2, eave + 11.5, { ...trim, bottom: true }); m.box(...c, 0.08, 0.08, eave + 10.6, eave + 12, trim); }
  });
  const sq = (h, k = 1) => rect(x - h * k, z - h, x + h * k, z + h);
  m.slope(sq(4.3, 1.2), eave + 0.2, sq(2.1), 106, copper);
  for (const f of FACES) m.dormer(...onFace(x, z, f, f[0] ? 3.55 : 3.05), ...f, 99, 1.1, 1.1, 1.3, 1.3, { style: LOUVRE, lights: 1, sides: 'copper', front: DARK, roof: DARK, finial: 1.2 });
  // louvres, a gabled stage, louvres again, and the last steep pyramid
  const stage = (h0, h1, y0, y1, lights) => { m.slope(sq(h0), y0, sq(h1), y1, copper); if (lights) for (const f of FACES) m.window(...onFace(x, z, f, Math.max(h0, h1)), ...f, y0 + 0.15, h1 * 1.75, y1 - y0 - 0.3, LANCETS, { lights, color: DARK, lit: true }); };
  stage(2.1, 2.1, 106, 108, 6); stage(2.35, 2.35, 107.9, 108.25); m.flat(sq(2.35), 108.25, copper);
  stage(2, 1.7, 108.2, 111.3);
  for (const f of FACES) m.dormer(...onFace(x, z, f, 2.12), ...f, 108.4, 1.3, 1.5, 1.1, 0.7, { style: LANCETS, lights: 2, sides: 'copper', front: DARK, roof: DARK });
  stage(1.6, 1.6, 111.3, 112.4, 3); stage(1.9, 1.9, 112.3, 112.5);
  m.slope(sq(1.9), 112.5, sq(0.12), 119.4, copper);
  ironTip(m, x, z, 119, 125.4);
}

// One of the two slim towers at the north end of the wing
function northTurret(m, x, z) {
  const foot = 40, half = 2.4, wall = 60.4, eave = 66.2, trim = { color: m.style.trim };
  m.facades(square(x, z, half), foot, wall, { n: 0, strings: [46.4, 50.6, 54.6, 57] });
  const c = 0.75, h = 2.15, oct = [[x - h + c, z + h], [x + h - c, z + h], [x + h, z + h - c], [x + h, z - h + c], [x + h - c, z - h], [x - h + c, z - h], [x - h, z - h + c], [x - h, z + h - c]];
  m.slope(inset(square(x, z, half), -0.05), wall, square(x, z, h), wall + 0.8, { kind: 'stone', ...trim });
  m.prism(oct, wall + 0.2, eave, { top: false });
  for (const f of FACES) {
    const at = (out, u = 0) => onFace(x, z, f, out, u), q = (u, y, d) => { const [a, b] = at(h + d, u); return [a, y, b]; };
    m.window(...at(half), ...f, 44.6, 1.6, 3.4, POINTED, { lights: 1, red: true });
    for (const u of [-0.85, 0.85]) m.window(...at(half, u), ...f, 51, 1.3, 3.2, POINTED, { lights: 1, red: true });
    m.window(...at(half), ...f, 55, 2.6, 1.5, LANCETS, { lights: 3 });
    m.window(...at(half), ...f, 57.4, 1.7, 4.6, POINTED, { lights: 1, red: true, out: 0.09 });
    m.window(...at(h), ...f, 64.2, 1.1, 1.1, ROSE, { red: true });
    m.tri('stone', q(-1.35, eave - 0.1, 0.08), q(1.35, eave - 0.1, 0.08), q(0, eave + 3.5, 0.08));
    for (const s of [-1, 1]) { const r = [q(s * 1.5, eave - 0.2, 0.25), q(s * 1.5, eave - 0.2, -h), q(0, eave + 3.7, -h), q(0, eave + 3.7, 0.25)]; m.quad('copper', ...(s > 0 ? r : [r[1], r[0], r[3], r[2]]), copper); }
    m.window(...at(h, 0), ...f, eave + 0.6, 0.35, 1.5, RECT, { lights: 1, out: 0.12 });
    { const [a, b] = at(h + 0.1); ironTip(m, a, b, eave + 3.5, eave + 5); }
    m.window(...onFace(x, z, f, 0.95), ...f, eave + 6.7, 1.7, 1.1, LANCETS, { lights: 2, color: [0.36, 0.36, 0.34], lit: true });
  }
  m.slope(square(x, z, h + 0.35), eave - 0.1, square(x, z, 1.7), eave + 1.4, copper);
  m.slope(square(x, z, 1.7), eave + 1.4, square(x, z, 0.95), eave + 6.6, copper);
  m.box(x, z, 0.93, 0.93, eave + 6.5, eave + 8, { kind: 'plain', color: [0.3, 0.3, 0.28], data: [0.6, 0.2, 0, 0] });
  m.slope(square(x, z, 1.25), eave + 7.9, square(x, z, 0.06), eave + 14.4, copper);
  m.flat(square(x, z, 1.25), eave + 7.9, copper);
  ironTip(m, x, z, eave + 14.2, eave + 16);
}

// The entrance in the middle of the front on the lawn
function entrance(m) {
  const eave = 57, x = -103.9, z = 111.8, trim = { color: m.style.trim }, w = (u, y, ...o) => m.window(x, z - u, 1, 0, y, ...o), t = (y, u, d = 0) => [x + d, y, z - u], p = rect(-113.4, 107.6, x, 116);
  m.facade([x, 116], [x, 107.6], FOOT, eave, { n: 0, strings: [E - 10.9, E - 8.1] });
  m.prism(inset(p, 0.05), 52, eave, { top: false });
  m.corbels([x, 116], [x, 107.6], eave - 0.7, { h: 0.7, d: 0.24, pitch: 0.5 });
  w(0, 48, 4.4, 5.8, POINTED, { lights: 3, red: true });
  for (const u of [-2.9, 2.9]) w(u, 54.6, 1.1, 1.1, ROSE);
  steepRoof(m, p, eave, 2.8, 65.2, { color: DARK, crest: 1.1, posts: 1.7 });
  // a steep gable with two lancets, breaking the eaves
  m.quad('stone', t(55.4, -1.7, 0.27), t(55.4, 1.7, 0.27), t(57.2, 1.7, 0.27), t(57.2, -1.7, 0.27));
  m.tri('stone', t(57.2, -1.7, 0.27), t(57.2, 1.7, 0.27), t(62, 0, 0.27));
  for (const s of [-1, 1]) { const r = [t(56.8, s * 1.85, 0.45), t(56.8, s * 1.85, -1), t(62.2, 0, -2.4), t(62.2, 0, 0.45)]; m.quad('stone', ...(s > 0 ? r : [r[1], r[0], r[3], r[2]]), trim); }
  m.window(x, z, 1, 0, 55.5, 1.7, 3, LANCETS, { lights: 2, out: 0.34 });
  ironTip(m, x + 0.2, z, 62.1, 64.4);
  for (const s of [-1, 1]) { m.chimney(-108.5, z + s * 5.2, 0.6, 0.75, 55, 66.4, { color: BUFF, pots: 0 }); m.window(-105.1, z + s * 5.85, 1, 0, E - 5.7, 1.9, 3.7, POINTED, { lights: 1, red: true }); m.window(-105.1, z + s * 5.85, 1, 0, E - 10.6, 1.9, 3.9, POINTED, { lights: 1, red: true }); }
  m.flag = { x: -109, z, y: 72.6, w: 2.4, h: 1.2 };
  m.lathe(-109, z, [[0.07, 65], [0.05, 74]], 6, { kind: 'plain', color: [0.5, 0.48, 0.42] });
  // Its porch, at the top of steps on both sides of a landing
  const floor = 43;
  m.prism(rect(x - 0.5, 109.5, -101.5, 114), FOOT, 49.8, { top: {} });
  m.window(-101.5, z - 0.05, 1, 0, floor, 3, 5.6, PORTAL);
  m.battlements(rect(x - 0.5, 109.4, -101.4, 114.1), 49.6, { h: 0.6, skip: [2] });
  m.tri('stone', [-101.4, 48.9, 113.6], [-101.4, 48.9, 109.9], [-101.4, 53.2, z], trim);
  for (const s of [-1, 1]) { m.beam([-101.4, 49, z + s * 1.95], [-101.4, 53.3, z], 0.35, 0.35, { kind: 'stone', ...trim }); m.box(-101.5, z + s * 2.2, 0.35, 0.35, FOOT, 48.4, { ...trim }); }
  ironTip(m, -101.4, z, 53.2, 55.2);
  m.prism(rect(-101.6, 109.6, -99.4, 113.9), FOOT, floor, { top: { color: PAVED.color, data: PAVED.data } });
  m.balustrade([-99.5, 113.9], [-99.5, 109.6], floor, { h: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) m.box(-100.5, z + s * (2.2 + i * 0.3 + 0.15), 1, 0.15, FOOT, floor - (i + 1) * 0.18, { color: PAVED.color, data: PAVED.data });
  for (const s of [-1, 1]) { m.box(-99.4, z + s * 5.9, 0.3, 0.3, FOOT, 42, trim); m.lamp(-98.6, z + s * 4.2, 40.6, { h: 3.2, r: 0.17 }); }
}

export function buildWestBlock() {
  const m = new LandmarkModel('West Block', PARLIAMENT_FRAME);
  nepean(m, RUBBLE);
  // Walls: gabled bays at the corners, the tower's and the entrance's sides left to them, and the wing in its own style
  const wing = [{ y: 45.4, h: 2.4, w: 1.8, style: POINTED, lights: 2, red: true }, { y: 48.6, h: 4, w: 2.7, style: POINTED, lights: 2, red: true }];
  OUTLINE.forEach((A, i) => {
    const B = OUTLINE[(i + 1) % OUTLINE.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
    if ((mx < -185.7 && mz > 87 && mz < 99) || (A[0] === -103.9 && B[0] === -103.9)) return;
    if (mz < 80 && mx < -160 && L > 5) {
      const bays = m.facade(A, B, FOOT, 56, { rows: wing, strings: [48, [E - 2.2, 0.3, 0.2]], pitch: 4, margin: 0.4 });
      for (const b of bays) m.window(b.x, b.z, b.nx, b.nz, 53.1, b.width * 0.94, 1.9, LANCETS, { lights: 4 }); // (an arcade under the eaves)
      m.corbels(A, B, 55.3, { h: 0.7, d: 0.24, pitch: 0.5 });
      return;
    }
    const corner = L > 7.4 && L < 8.8 && (Math.abs(mx + 104) < 0.8 || mz > 148);
    if (corner) gabledBay(m, A, B, FOOT, E, { gable: 1.5 }); else range(m, A, B, FOOT, E, { pitch: 4.7 });
  });
  m.slope(ROOF, E, inset(ROOF, RUN), TOP, { ...copper, cap: { color: [0.06, 0.05, 0.045] } });
  { const q = inset(ROOF, RUN); q.forEach((A, i) => { const B = q[(i + 1) % q.length]; if (Math.hypot(B[0] - A[0], B[1] - A[1]) > 6) m.cresting([A, B], TOP, 0.7, { closed: false, posts: 0 }); }); }
  for (const { at, run, top } of BAYS) { m.prism(inset(at, 0.05), 52, E, { top: false }); steepRoof(m, at, E, run, top, { color: DARK }); }
  // The glass roof over the courtyard, where the House of Commons has met since 2019
  const court = rect(-174.5, 86, -119.5, 135.5), upper = inset(court, 13);
  m.prism(court, TOP, 62.4, { kind: 'plain', color: [0.2, 0.2, 0.2], data: [0.6, 0.3, 0, 0], top: false });
  m.slope(court, 62.4, upper, 66, { kind: 'glass', color: [0.3, 0.36, 0.4], cap: { kind: 'glass', color: [0.3, 0.36, 0.4] } });

  // Dormers, chimneys and two stone ventilators
  const o = { color: DARK, front: OLIVE, w: 1.5, h: 1.9 }, dormers = (A, B, n) => { for (const b of m.bays(A, B, { n, margin: 0.4 })) roofDormer(m, b.x, b.z, b.nx, b.nz, E, RUN, TOP, o); };
  dormers([-105.8, 103.6], [-105.8, 88.8], 3); dormers([-105.8, 133.4], [-105.8, 119.6], 3); dormers([-172.4, 147.1], [-131.6, 147.1], 9); dormers([-186.3, 117.5], [-186.3, 138.5], 4); dormers([-136, 80.7], [-166, 80.7], 6);
  const stack = (x, z, y = 64.4) => m.chimney(x, z, 0.6, 0.75, 56, y, { color: BUFF, pots: 0 });
  for (const z of [84, 98.8, 125.4, 139]) stack(-110.2, z);
  for (const x of [-137, -147.5, -158, -168]) stack(x, 142.8);
  for (const z of [120, 130]) stack(-181.8, z);
  for (const z of [46, 57, 78]) stack(-182, z, 63.4);
  for (const [x, z] of [[-126.4, 89.5], [-126, 126.8]]) {
    m.box(x, z, 1.7, 1.7, 59, 66.4, { top: false }); m.slope(square(x, z, 1.8), 66.4, square(x, z, 0.95), 68.2, { kind: 'stone', color: m.style.trim });
    for (const f of FACES) { m.window(...onFace(x, z, f, 1.7), ...f, 62, 1.7, 3.2, LOUVRE, { lights: 2 }); gablet(m, ...onFace(x, z, f, 1.7), ...f, 65.6, 1.7, 1.8, 0.1); }
    m.lathe(x, z, [[0.95, 68], [0.95, 69.8], [1.15, 70], [0.2, 71.4]], 8, { color: m.style.trim }); ironTip(m, x, z, 71.2, 72.6);
  }

  entrance(m);
  mackenzieTower(m);
  for (const [x, z] of [[-119.6, 142.4], [-184.7, 143.4], [-130.4, 81.8]]) gabledTower(m, x, z, 3.8, { foot: FOOT, E, belt: 64.2, eave: 69.8, top: 75.8, tip: 84.4, color: DARK });
  m.chimney(-115, 140, 0.6, 0.6, 60, 75, { color: BUFF, pots: 0 });
  northTurret(m, -186.75, 37.3); northTurret(m, -168.35, 37.1);
  // Two bays on the west front under pointed roofs, and a small low pavilion on the north side
  for (const [x, z, r, wall, tip] of [[-184.4, 111, 3.3, 62.6, 70.4], [-186.4, 70.4, 2.3, 61.8, 69.4]]) {
    const o = { phase: Math.PI / 8 };
    m.lathe(x, z, [[r, FOOT], [r, wall]], 8, o);
    for (const y of [E - 10.9, E - 8.1, E - 1, wall - 0.4]) m.lathe(x, z, [[r, y], [r + 0.18, y + 0.1], [r + 0.18, y + 0.35], [r, y + 0.45]], 8, { ...o, color: m.style.trim });
    for (const a of [Math.PI, Math.PI * 0.75, Math.PI * 1.25]) { const c = Math.cos(a), s = Math.sin(a), d = r * Math.cos(Math.PI / 8); for (const [y, h] of [[E - 10, 2.8], [E - 6, 4], [E - 0.2, 4.4]]) m.window(x + c * d, z + s * d, c, s, y, r * 0.5, h, POINTED, { lights: 1, red: y > 48 }); }
    m.lathe(x, z, [[r + 0.35, wall], [r * 0.72, wall + 2.4], [0.1, tip]], 8, { ...o, ...copper }); ironTip(m, x, z, tip - 0.1, tip + 2);
  }
  const low = rect(-164.3, 51.7, -157.1, 59);
  m.facades(low, FOOT, 52.6, { rows: [{ y: 44.8, h: 2.2, w: 1, style: RECT, lights: 1 }, { y: 48.4, h: 2.6, w: 1, style: POINTED, lights: 1 }], strings: [47.6, [51.6, 0.6, 0.25]], n: 3 });
  m.box(-166.2, 55.4, 2.2, 1.8, FOOT, 51, { top: copper });
  steepRoof(m, low, 52.6, 2.6, 55, { color: DARK, crest: 0 });
  m.box(-160.7, 55.35, 1, 1, 54.8, 56, { kind: 'copper', color: DARK }); m.lathe(-160.7, 55.35, [[1.7, 56], [0.05, 57.6]], 4, { ...copper, phase: Math.PI / 4 });
  return m;
}
