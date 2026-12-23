import { WINDOW } from './landmark-kit.js';
import { DARK, gablet } from './landmark-gothic.js';

// The Library of Parliament: sixteen sides, a ring of reading bays below, the drum above it held by flying buttresses,
// and a lantern under a spire.
//
// Its place, its heights and the stair turret on its river side come from the federal 1 m surface survey. The dark
// roofs with their ribs of stone, the arches of red stone, gables, pinnacles and the weathervane were drawn after
// photographs on Wikimedia Commons, simplified.

const { POINTED, LANCETS, DOOR, RECT } = WINDOW;
const RED = { red: true }, BLUE = [0.02, 0.035, 0.09], GILT = [0.42, 0.27, 0.06];

export function buildLibrary(m, FOOT) {
  const cx = -0.4, cz = -94.1, n = 16, phase = (8.4 * Math.PI) / 180, step = (Math.PI * 2) / n, flat = Math.cos(step / 2), trim = { color: m.style.trim };
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)], roof = { kind: 'copper', color: DARK, phase };
  const ring = (r, i) => at(r, phase + i * step), edge = (r, i) => [ring(r, i + 1), ring(r, i)]; // (left to right from outside)
  m.lathe(cx, cz, [[20.4, FOOT], [20.4, 53.8]], n, { phase });
  m.lathe(cx, cz, [[20.95, 53.7], [15.8, 60.6]], n, roof);
  m.lathe(cx, cz, [[16, 58], [16, 69.3]], n, { phase });
  m.lathe(cx, cz, [[16.75, 69.2], [12, 74.6], [7.6, 82]], n, roof);
  m.lathe(cx, cz, [[7.7, 81.6], [7.7, 82.3], [6.3, 82.3], [6.1, 88]], n, { phase, ...trim });
  m.lathe(cx, cz, [[6.4, 87.6], [4.1, 92.4], [1.7, 99], [0.35, 103.4]], n, roof);
  for (let i = 0; i < n; i++) {
    const a = phase + i * step, mid = a + step / 2, cos = Math.cos(mid), sin = Math.sin(mid), side = (r, u = 0) => { const [x, z] = at(r * flat, mid); return [x - sin * u, z + cos * u]; };
    const joined = Math.abs(mid % (Math.PI * 2) - Math.PI / 2) <= step * 0.7; // (the side towards Centre Block)
    const door = Math.abs(mid - Math.PI) < step * 0.6 && Math.cos(mid) < -0.97;
    if (!joined) {
      if (door) {
        // The west door at the top of its steps
        m.window(...side(20.4), cos, sin, 48.4, 3, 4.6, DOOR, RED);
        for (const u of [-2.6, 2.6]) m.window(...side(20.4, u), cos, sin, 49.4, 1.3, 3.4, POINTED, { lights: 1, ...RED });
        for (let k = 0; k < 14; k++) { const d = 5.4 - k * 0.32, [x, z] = side(20.4 + d / 2); m.box(x, z, d / 2, 1.9, FOOT, 45.9 + k * 0.18, { rot: mid, color: [0.36, 0.33, 0.28] }); }
        for (const u of [-2.3, 2.3]) { const [x, z] = side(23.2, u); m.box(x, z, 2.7, 0.35, FOOT, 47.4, { rot: mid, ...trim }); m.lamp(...side(25.6, u), 47.4, { h: 2.6, globes: 5, r: 0.16 }); }
      } else {
        m.window(...side(20.4), cos, sin, 49.4, 5, 3.9, LANCETS, { lights: 3, ...RED });
        m.window(...side(20.4), cos, sin, 46.2, 1.1, 1.9, POINTED, { lights: 1 });
      }
    }
    m.corbels(...edge(20.4, i), 52.9, { h: 0.9, d: 0.35, pitch: 0.6 });
    { const [A, B] = edge(20.42, i), rot = Math.atan2(B[1] - A[1], B[0] - A[0]); m.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.hypot(B[0] - A[0], B[1] - A[1]) / 2, 0.14, 48.9, 49.2, { rot, bottom: true, ...trim }); }
    // The drum: a pointed window in every side under red arches
    m.window(...side(16), cos, sin, 61, 3.6, 7, POINTED, { lights: 2, lit: true, ...RED });
    m.corbels(...edge(16, i), 68.3, { h: 1, d: 0.4, pitch: 0.6 });
    // The lantern: a window in every side under a steep gable with a gilded finial
    m.window(...side(6.25), cos, sin, 82.6, 1.5, 4.7, POINTED, { lights: 1, lit: true });
    { const [x, z] = side(6.55), y = 86.2, w = 1.15, tx = -sin, tz = cos, p = (u, v, d) => [x + tx * u + cos * d, v, z + tz * u + sin * d];
      m.tri('stone', p(w, y, 0), p(-w, y, 0), p(0, y + 3.6, 0), { color: [0.5, 0.48, 0.43] });
      m.quad('copper', p(-w - 0.1, y - 0.2, 0.12), p(-w - 0.1, y - 0.2, -1.8), p(0, y + 3.7, -2.4), p(0, y + 3.7, 0.12), { color: DARK });
      m.quad('copper', p(w + 0.1, y - 0.2, -1.8), p(w + 0.1, y - 0.2, 0.12), p(0, y + 3.7, 0.12), p(0, y + 3.7, -2.4), { color: DARK });
      m.box(x, z, 0.05, 0.05, y + 3.6, y + 5, { kind: 'plain', color: BLUE, data: [0.5, 0.3, 0, 0] }); m.lathe(x, z, [[0, y + 4.9], [0.14, y + 5.2], [0, y + 5.8]], 5, { kind: 'plain', color: GILT, data: [0.35, 0.7, 0.4, 0] }); }
    m.pinnacle(...at(7.5, a), 81.9, 84.6, 87.2, 0.26, { rot: a, ...trim });
    m.strip(ring(7.6, i + 1), ring(7.6, i), 82.3, 0.75, WINDOW.CRESTING, { both: true, color: BLUE, pitch: 0.4 });
    // Ribs of stone up the roof, from a gabled block on the drum's corner to the lantern
    m.beam([...at(16.4, a).slice(0, 1), 70, at(16.4, a)[1]], [at(12, a)[0], 74.9, at(12, a)[1]], 0.75, 0.5, { kind: 'stone', ...trim });
    m.beam([at(12, a)[0], 74.9, at(12, a)[1]], [at(7.6, a)[0], 82.3, at(7.6, a)[1]], 0.7, 0.5, { kind: 'stone', ...trim });
    m.box(...at(16.5, a), 0.62, 0.55, 58, 71, { rot: a, ...trim });
    gablet(m, ...at(16.9, a), Math.cos(a), Math.sin(a), 71, 1.25, 2.3, 0.25);
    // Buttresses: a pier outside in three steps, a pinnacle with a gable on it, and a flying arch to the drum
    const c = m.style.stone.color;
    m.box(...at(22.1, a), 2, 0.85, FOOT, 48.6, { rot: a, color: c, top: trim });
    m.box(...at(21.8, a), 1.6, 0.7, 48.6, 54.4, { rot: a, color: c, top: trim });
    m.box(...at(21.8, a), 1.2, 0.62, 54.4, 59.4, { rot: a, ...trim });
    m.pinnacle(...at(22.2, a), 59.4, 61.2, 67, 0.58, { rot: a, ...trim });
    gablet(m, ...at(22.75, a), Math.cos(a), Math.sin(a), 60, 1, 2.4, 0.12);
    const q = (r, y) => { const [x, z] = at(r, a); return [x, y, z]; };
    for (const [r0, y0, r1, y1] of [[21.2, 56.6, 19.4, 61], [19.4, 61, 16.4, 64.6]]) m.beam(q(r0, y0), q(r1, y1), 0.62, 1.2, { kind: 'stone', ...trim });
  }
  // The stair turret on the river side: round, under a tall cone of stone
  const [tx, tz] = [13, -107.2];
  m.lathe(tx, tz, [[1.95, FOOT], [1.95, 62], [1.7, 62.4], [1.7, 76.6], [2.05, 77.4], [2.05, 78.3]], 16, { smooth: true });
  m.lathe(tx, tz, [[2.15, 78.3], [0.12, 84.6]], 16, { smooth: true, ...trim });
  m.lathe(tx, tz, [[0.1, 84.4], [0.4, 84.8], [0.1, 85.4]], 6, trim);
  for (const y of [54, 62, 70]) m.lathe(tx, tz, [[1.95, y], [2.12, y + 0.1], [2.12, y + 0.35], [1.95, y + 0.45]], 16, trim);
  { const d = Math.hypot(tx - cx, tz - cz), ux = (tx - cx) / d, uz = (tz - cz) / d; for (const y of [50, 57, 65, 72]) m.window(tx + ux * 1.7, tz + uz * 1.7, ux, uz, y, 0.6, 1.7, RECT, { lights: 1, out: y < 62 ? 0.3 : 0.06 }); m.beam([tx - ux * 1.4, 72.6, tz - uz * 1.4], [tx - ux * 5, 72.6, tz - uz * 5], 1.6, 3.4, { kind: 'stone' }); }
  // Two chimneys at the edge of the roof
  for (const i of [6, 13]) { const [x, z] = ring(15.4, i + 0.5); m.chimney(x, z, 0.6, 0.6, 68, 75.6, { rot: phase + (i + 0.5) * step, pots: 0 }); }
  // The weathervane
  const iron = { kind: 'plain', color: BLUE, data: [0.5, 0.3, 0, 0] }, gilt = { kind: 'plain', color: GILT, data: [0.35, 0.7, 0.4, 0] };
  m.lathe(cx, cz, [[0.35, 103.3], [0.62, 104.2], [0.16, 105], [0.07, 111.6]], 8, iron);
  m.lathe(cx, cz, [[0, 111.5], [0.2, 111.75], [0, 112]], 8, gilt);
  for (let i = 0; i < 12; i++) { const p = (k) => { const a = (k / 12) * Math.PI * 2; return [cx + Math.cos(a) * 0.8, 107 + Math.sin(a) * 0.8, cz]; }; m.beam(p(i), p(i + 1), 0.09, 0.09, iron); }
  for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.beam([cx, 107, cz], [cx + u * 1.25, 107, cz + w * 1.25], 0.07, 0.07, iron);
  m.beam([cx - 0.7, 110.2, cz], [cx + 1, 110.2, cz], 0.05, 0.55, gilt);
}
