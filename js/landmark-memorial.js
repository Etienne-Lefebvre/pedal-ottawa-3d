import { LandmarkModel, WINDOW, rect } from './landmark-kit.js';

// The National War Memorial on Elgin Street: a granite arch, 22 people in bronze marching south through it with two horses
// and a field gun, and Peace and Freedom on top. In front, the Tomb of the Unknown Soldier and its two sentry boxes.
//
// The arch's outline and heights: the 3D parts in OpenStreetMap, checked against the federal surface survey, which also
// places the tomb. The profile of the stone, the group, the winged figures, the dates and the ropes were drawn after
// photographs on Wikimedia Commons. The bronze people stand about where they do, but they are simple stand-ins: they
// don't try to be the portraits that Vernon March and his family modelled.

export const MEMORIAL_FRAME = { ox: -185, oz: -345, ux: 0.863, uz: -0.505 };
const CX = -6.65, CZ = 5.25, G = 35.1; // the middle of the arch; the ground (heights below are above it)
export const MEMORIAL_ARCH = { x: CX, z: CZ, ground: G };
const GRANITE = { color: [0.265, 0.243, 0.222], data: [0.98, 2.1, 0.2, 0.35] }, PALE = [0.3, 0.277, 0.255], CARVED = [0.13, 0.118, 0.105];
const BRONZE = { kind: 'bronze', color: [0.098, 0.088, 0.07] }, BLACK = { kind: 'plain', color: [0.02, 0.02, 0.022], data: [0.45, 0.3, 0, 0] };
const at = (hx, hz) => rect(CX - hx, CZ - hz, CX + hx, CZ + hz);

const STROKES = {
  0: [[[0.45, 0], [0.1, 0.45], [0.1, 1.15], [0.45, 1.6], [0.8, 1.15], [0.8, 0.45], [0.45, 0]]], 1: [[[0.12, 1.3], [0.42, 1.6], [0.42, 0]]], 2: [[[0.12, 1.25], [0.45, 1.6], [0.8, 1.25], [0.1, 0], [0.85, 0]]],
  3: [[[0.1, 1.5], [0.6, 1.6], [0.8, 1.25], [0.4, 0.9], [0.85, 0.5], [0.6, 0], [0.1, 0.1]]], 4: [[[0.68, 0], [0.68, 1.6], [0.05, 0.5], [0.9, 0.5]]], 5: [[[0.8, 1.6], [0.2, 1.6], [0.15, 0.9], [0.6, 1], [0.85, 0.55], [0.6, 0], [0.1, 0.1]]],
  8: [[[0.45, 0.85], [0.15, 1.22], [0.45, 1.6], [0.75, 1.22], [0.45, 0.85], [0.1, 0.42], [0.45, 0], [0.8, 0.42], [0.45, 0.85]]], 9: [[[0.8, 1.15], [0.45, 0.75], [0.12, 1.15], [0.45, 1.6], [0.8, 1.15], [0.72, 0.5], [0.3, 0]]], '-': [[[0.1, 0.8], [0.8, 0.8]]]
};
/** A date on a wall facing (nx, nz), its middle at x, z and its foot at y */
function date(m, text, x, z, nx, nz, y, h, color) {
  const k = h / 1.6, w = k * 0.09, step = k * 1.05, from = (-text.length * step) / 2, p = (u, v) => [x + nz * u, y + v, z - nx * u];
  [...text].forEach((c, i) => {
    for (const line of STROKES[c]) for (let j = 0; j + 1 < line.length; j++) {
      const [a, b] = [line[j], line[j + 1]].map(([u, v]) => [from + i * step + u * k, v * k]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = ((b[0] - a[0]) / L) * w, uy = ((b[1] - a[1]) / L) * w;
      m.quad('plain', p(a[0] - ux + uy, a[1] - uy - ux), p(b[0] + ux + uy, b[1] + uy - ux), p(b[0] + ux - uy, b[1] + uy + ux), p(a[0] - ux - uy, a[1] - uy + ux), { color, data: [0.7, 0, 0, 0] });
    }
  });
}

function arch(m) {
  const trim = { color: PALE };
  // The podium and its steps
  for (let i = 0; i < 4; i++) m.prism(rect(-10.75 - i * 0.38, -2.3 - i * 0.38, -2.6 + i * 0.38, 13.6 + i * 0.38), G - 1.5, G + 0.85 - i * 0.19, { data: [0.19, 1.8, 0.06, 0.6], top: { color: PALE } });
  // Levels of the piers: [height, half their width together, half their depth]; offsets catch the light where they step in
  const levels = [[0.8, 4.42, 2.45], [2.6, 4.25, 2.3], [2.75, 4.2, 2.26], [4, 4.12, 2.2], [4.25, 3.95, 2.06], [9.9, 3.68, 1.82], [10.1, 3.7, 1.84], [10.6, 3.66, 1.8], [10.75, 3.57, 1.72], [12.1, 3.48, 1.64]];
  const gap = 1.42, spring = 10.05;
  for (const s of [-1, 1]) for (let i = 0; i + 1 < levels.length; i++) {
    const side = ([, w, d]) => rect(s < 0 ? CX - w : CX + gap, CZ - d, s < 0 ? CX - gap : CX + w, CZ + d);
    m.slope(side(levels[i]), G + levels[i][0], side(levels[i + 1]), G + levels[i + 1][0], { kind: 'stone', ...(levels[i + 1][0] - levels[i][0] < 0.3 ? trim : {}) });
  }
  // The arch itself, set back a little from the piers
  const n = 14, d = 1.62, arc = (i) => { const a = (i / n) * Math.PI; return [CX - gap * Math.cos(a), G + spring + gap * Math.sin(a)]; }, top = G + 12.15;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = arc(i), [x1, y1] = arc(i + 1), f = CZ + d, b = CZ - d;
    m.quad('stone', [x0, y0, f], [x1, y1, f], [x1, top, f], [x0, top, f], {}); m.quad('stone', [x1, y1, b], [x0, y0, b], [x0, top, b], [x1, top, b], {});
    m.quad('stone', [x0, y0, b], [x1, y1, b], [x1, y1, f], [x0, y0, f], trim);
    // (its moulding)
    const o = (k) => { const a = (k / n) * Math.PI; return [CX - (gap + 0.42) * Math.cos(a), G + spring + (gap + 0.42) * Math.sin(a)]; }, [u0, v0] = o(i), [u1, v1] = o(i + 1);
    if (Math.abs(u0 - CX) < gap - 0.01 && Math.abs(u1 - CX) < gap - 0.01) { const c = (u) => u; m.quad('stone', [x0, y0, f + 0.09], [x1, y1, f + 0.09], [c(u1), v1, f + 0.09], [c(u0), v0, f + 0.09], trim); m.quad('stone', [x1, y1, b - 0.09], [x0, y0, b - 0.09], [c(u0), v0, b - 0.09], [c(u1), v1, b - 0.09], trim); }
  }
  // Mouldings, the attic, rounded shoulders and the plinth of the winged figures
  const tier = (list) => { for (let i = 0; i + 1 < list.length; i++) m.slope(at(list[i][1], list[i][2]), G + list[i][0], at(list[i + 1][1], list[i + 1][2]), G + list[i + 1][0], { kind: 'stone', ...(list[i + 1][3] ? trim : {}), cap: i + 2 === list.length ? { ...trim } : null }); };
  tier([[12.1, 3.42, 1.6], [12.75, 3.4, 1.58], [12.8, 3.5, 1.68, 1], [13.05, 3.5, 1.68, 1], [13.15, 3.18, 1.42, 1], [14.45, 3.12, 1.38], [14.5, 3.05, 1.32, 1], [14.75, 2.98, 1.28, 1], [14.85, 2.78, 1.2, 1], ...Array.from({ length: 6 }, (_, i) => { const a = ((i + 1) / 6) * (Math.PI / 2); return [14.85 + 0.95 * Math.sin(a), 2.05 + 0.73 * Math.cos(a), 1.1 + 0.1 * Math.cos(a)]; }), [15.85, 1.95, 1.08, 1], [16.2, 1.95, 1.08, 1]]);
  m.quad('stone', [CX - gap, top, CZ - 1.6], [CX + gap, top, CZ - 1.6], [CX + gap, top, CZ + 1.6], [CX - gap, top, CZ + 1.6], trim);
  // The pedestal the group stands on, spreading at its foot, and the seats beside it
  const px = -6.65, box = (h, z0, z1) => rect(px - h, z0, px + h, z1);
  for (const [[y0, h0, e0], [y1, h1, e1]] of [[[0.8, 2.6, 0.7], [1.15, 2.5, 0.6]], [[1.15, 2.4, 0.5], [1.7, 2.12, 0.2]], [[1.7, 2.12, 0.2], [2.4, 1.98, 0.06]], [[2.4, 1.98, 0.06], [3.35, 1.92, 0]], [[3.35, 1.92, 0], [3.5, 1.8, -0.12]]]) m.slope(box(h0, -0.1 - e0, 12 + e0), G + y0, box(h1, -0.1 - e1, 12 + e1), G + y1, { kind: 'stone', ...(y1 === 3.5 ? { ...trim, cap: trim } : {}) });
  for (const [z0, z1] of [[1, 3], [7.5, 10.4]]) m.prism(box(2.75, z0, z1), G + 0.6, G + 1.75, { top: trim });
  const n1 = '1914-1918', n2 = '1939-1945';
  date(m, n1, px, 12.12, 0, 1, G + 2.62, 0.42, CARVED); date(m, n1, px, -0.22, 0, -1, G + 2.62, 0.42, CARVED);
  date(m, n2, px + 2.02, 9.6, 1, 0, G + 2.62, 0.42, BLACK.color); date(m, n2, px - 2.02, 1.5, -1, 0, G + 2.62, 0.42, BLACK.color);
  date(m, '1950-1953', px + 2.02, 1.5, 1, 0, G + 2.62, 0.42, BLACK.color);
  date(m, '1899-1902', CX + 4.36, 5.25, 1, 0, G + 1.85, 0.42, BLACK.color);
}

/** Places a figure: (right, up, forward) for a grown person of 1.8, facing `turn` (0 is south) and `s` times that size */
const placer = (x, y, z, turn, s) => { const c = Math.cos(turn), q = Math.sin(turn); return ([r, u, f]) => [x - (r * c - f * q) * s, y + u * s, z + (r * q + f * c) * s]; };

const HELMET = [[0.13, 0], [0.18, -0.015], [0.178, 0.01], [0.135, 0.035], [0.118, 0.09], [0.07, 0.13], [0.005, 0.142]];

// A marching soldier. legs: how far through a step, -1 to 1; coat: skirts of a greatcoat or kilt; load: what they carry
function soldier(m, x, z, { y, turn = 0, s = 1.36, legs = 1, coat = 0, cape = 0, hat = 'helmet', lean = 0.1, load = '', arms } = {}) {
  const p = placer(x, y, z, turn, s), limb = (path, radii, n = 6) => m.tube(path.map(p), radii.map((r) => (Array.isArray(r) ? r.map((v) => v * s) : r * s)), n, BRONZE);
  for (const side of [-1, 1]) {
    const k = side * legs, f = k > 0 ? [[side * 0.1, 0.92, 0], [side * 0.12, 0.52, 0.24], [side * 0.12, 0.09, 0.3], [side * 0.13, 0.04, 0.52]] : [[side * 0.1, 0.92, 0], [side * 0.11, 0.5, 0.02], [side * 0.11, 0.13, -0.3], [side * 0.12, 0.03, -0.12]];
    limb(f, [0.1, 0.082, 0.062, 0.045]);
  }
  if (coat) limb([[0, 1.02, lean * 0.4], [0, 0.78, 0.02], [0, 0.95 - coat, -0.02]], [[0.2, 0.16], [0.28, 0.23], [0.37, 0.33]], 8);
  if (cape) limb([[0, 1.46, lean], [0.02, 1.2, -0.2], [0.05, 0.98, -0.42], [0.08, 0.86, -0.62]], [[0.2, 0.12], [0.33, 0.1], [0.38, 0.09], [0.3, 0.05]], 8);
  limb([[0, 0.86, 0], [0, 1.08, lean * 0.5], [0, 1.32, lean], [0, 1.49, lean * 1.2]], [[0.195, 0.15], [0.195, 0.15], [0.25, 0.175], [0.11, 0.09]], 8);
  const f = lean * 1.2, head = [0, 1.63, f + 0.05];
  limb([[0, 1.46, f], [0, 1.555, f + 0.06], [0, 1.66, f + 0.06], [0, 1.74, f + 0.04]], [0.072, 0.1, 0.112, 0.06]);
  const [hx, hy, hz] = p([0, 1.67, head[2]]), top = (list) => m.lathe(hx, hz, list.map(([r, u]) => [r * s, hy + u * s]), 9, { ...BRONZE, smooth: true });
  if (hat === 'helmet') top(HELMET);
  else if (hat === 'cap') top([[0.1, 0], [0.105, 0.05], [0.15, 0.08], [0.15, 0.115], [0.005, 0.13]]);
  else top([[0.1, -0.02], [0.125, 0.03], [0.12, 0.12], [0.005, 0.16]]);
  const swing = arms || [[[-0.23, 1.42, f], [-0.31, 1.14, f - 0.08 * legs], [-0.27, 0.9, f + 0.2 * -legs]], [[0.23, 1.42, f], [0.31, 1.14, f + 0.06 * legs], [0.27, 0.92, f + 0.2 * legs]]];
  for (const arm of swing) limb(arm, [0.092, 0.078, 0.052]);
  const bar = (a, b, w, h) => m.beam(p(a), p(b), w * s, h * s, BRONZE);
  if (load === 'rifle') { bar([0.16, 0.8, f + 0.16], [0.24, 1.72, f - 0.12], 0.035, 0.06); bar([0.15, 0.72, f + 0.17], [0.17, 0.92, f + 0.13], 0.05, 0.12); }
  if (load === 'gun') { bar([-0.3, 1.36, f + 0.42], [0.28, 1.62, f - 0.65], 0.075, 0.075); const [a, b, c] = p([-0.16, 1.53, f + 0.12]); m.lathe(a, c, [[0.001, b], [0.15 * s, b], [0.15 * s, b + 0.05 * s], [0.001, b + 0.06 * s]], 9, BRONZE); }
  if (load === 'pack' || load === 'rifle') { const [a, b, c] = p([0, 1.14, f - 0.26]); m.box(a, c, 0.17 * s, 0.1 * s, b, b + 0.34 * s, { ...BRONZE, rot: turn, bottom: true }); }
}

function horse(m, x, z, y, { turn = 0, s = 1.5, cape = 1, bow = 0 } = {}) {
  const p = placer(x, y, z, turn, s), limb = (path, radii, n = 7) => m.tube(path.map(p), radii.map((r) => (Array.isArray(r) ? r.map((v) => v * s) : r * s)), n, BRONZE);
  limb([[0, 1.12, -0.98], [0, 1.24, -0.72], [0, 1.18, -0.1], [0, 1.2, 0.4], [0, 1.08, 0.68]], [0.13, 0.29, 0.29, 0.3, 0.16], 9);
  limb([[0, 1.2, 0.45], [0, 1.56, 0.78], [0, 1.82 - bow, 0.98]], [[0.17, 0.25], [0.12, 0.19], [0.1, 0.13]]);
  limb([[0, 1.86 - bow, 0.92], [0, 1.76 - bow, 1.14], [0, 1.52 - bow, 1.34], [0, 1.44 - bow, 1.38]], [[0.1, 0.12], [0.1, 0.13], [0.07, 0.085], [0.05, 0.06]]);
  for (const e of [-1, 1]) limb([[e * 0.07, 1.9 - bow, 0.9], [e * 0.1, 2.04 - bow, 0.88]], [0.035, 0.008], 5);
  for (const [r, f, step] of [[-0.14, 0.45, 0.2], [0.14, 0.45, -0.15], [-0.15, -0.75, -0.18], [0.15, -0.75, 0.16]]) limb([[r, 1.02, f], [r, 0.55, f + step * 0.6], [r, 0.1, f + step], [r, 0, f + step + 0.06]], [0.12, 0.062, 0.045, 0.07], 6);
  limb([[0, 1.24, -0.98], [0, 0.95, -1.12], [0, 0.55, -1.08]], [0.06, 0.08, 0.03], 5);
  // the rider, in a cape spread over the horse's back
  for (const e of [-1, 1]) { limb([[e * 0.14, 1.42, 0], [e * 0.36, 1.2, 0.26], [e * 0.36, 0.78, 0.12], [e * 0.36, 0.72, 0.32]], [0.11, 0.09, 0.06, 0.04]); limb([[e * 0.22, 1.98, 0.02], [e * 0.3, 1.72, 0.16], [e * 0.1, 1.62, 0.36]], [0.085, 0.07, 0.045]); }
  limb([[0, 1.36, -0.02], [0, 1.68, 0.02], [0, 1.94, 0.04], [0, 2.06, 0.05]], [[0.19, 0.15], [0.18, 0.13], [0.23, 0.15], [0.09, 0.08]], 8);
  if (cape) limb([[0, 2.04, 0], [0, 1.74, -0.2], [0, 1.46, -0.5], [0, 1.3, -0.72]], [[0.16, 0.1], [0.32, 0.14], [0.44, 0.16], [0.46, 0.08]], 9);
  limb([[0, 2.04, 0.05], [0, 2.14, 0.1], [0, 2.26, 0.09], [0, 2.32, 0.07]], [0.055, 0.085, 0.092, 0.05]);
  const [hx, hy, hz] = p([0, 2.25, 0.09]); m.lathe(hx, hz, HELMET.map(([r, u]) => [r * s, hy + u * s]), 9, { ...BRONZE, smooth: true });
}

// The 18-pounder at the back of the group, its barrel to the north
function fieldGun(m, x, z, y) {
  const r = 0.86, cy = y + r;
  for (const s of [-1, 1]) {
    const wx = x + s * 1.02, ring = (k, q) => { const a = (k / 16) * Math.PI * 2; return [wx, cy + Math.sin(a) * q, z + Math.cos(a) * q]; };
    for (let k = 0; k < 16; k++) m.beam(ring(k, r - 0.05), ring(k + 1, r - 0.05), 0.11, 0.12, BRONZE);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 16; m.beam(ring(a, 0.12), ring(a, r - 0.09), 0.05, 0.055, BRONZE); }
    m.beam([wx - 0.14, cy, z], [wx + 0.14, cy, z], 0.26, 0.26, BRONZE);
  }
  m.beam([x - 1, cy, z], [x + 1, cy, z], 0.13, 0.13, BRONZE);
  m.beam([x - 0.86, cy + 0.2, z - 0.24], [x + 0.86, cy + 0.2, z - 0.24], 0.05, 1.15, BRONZE); // (its shield)
  m.beam([x - 0.8, cy + 0.84, z - 0.12], [x + 0.8, cy + 0.84, z - 0.12], 0.3, 0.05, BRONZE);
  m.tube([[x, cy + 0.36, z + 0.7], [x, cy + 0.16, z], [x, cy - 0.32, z - 1.55]], [0.14, 0.13, 0.09], 9, BRONZE);
  m.tube([[x, cy + 0.38, z + 0.1], [x, cy + 0.1, z - 0.9]], [0.1, 0.1], 8, BRONZE);
  m.tube([[x, cy + 0.05, z], [x, y + 0.35, z + 1.5], [x, y + 0.2, z + 2.3]], [0.14, 0.1, 0.07], 6, BRONZE);
}

function group(m) {
  const X = (u) => CX + u, Z = (v) => CZ + v;
  // Rough ground cast with them, rising from the gun to the arch
  const rough = [[-5.2, 3.5], [-4.9, 3.62], [-3.2, 3.76], [-1.7, 4.02], [0.8, 4.3], [4.2, 4.3], [5.2, 4.02], [6.35, 3.86], [6.6, 3.5]];
  const ground = (v) => { const i = Math.max(1, rough.findIndex(([z]) => z >= v)), [a, b] = [rough[i - 1], rough[i]]; return G + a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]); };
  for (let i = 0; i + 1 < rough.length; i++) { const [[a, y0], [b, y1]] = [rough[i], rough[i + 1]], q = (u, y, z) => [X(u), G + y, Z(z)]; m.quad('bronze', q(-1.7, y1, b), q(1.7, y1, b), q(1.7, y0, a), q(-1.7, y0, a), BRONZE); m.quad('bronze', q(1.7, y1, b), q(1.85, 3.49, b), q(1.85, 3.49, a), q(1.7, y0, a), BRONZE); m.quad('bronze', q(-1.85, 3.49, b), q(-1.7, y1, b), q(-1.7, y0, a), q(-1.85, 3.49, a), BRONZE); }
  const f = 0.12, reach = [[[-0.23, 1.42, f], [-0.36, 1.2, f + 0.2], [-0.34, 1.26, f + 0.46]], [[0.23, 1.42, f], [0.3, 1.18, f + 0.2], [0.05, 1.46, f + 0.2]]];
  const pull = [[[-0.23, 1.42, 0.25], [-0.3, 1.14, 0.4], [-0.2, 1.02, 0.62]], [[0.23, 1.42, 0.25], [0.3, 1.14, 0.4], [0.2, 1.02, 0.62]]];
  const men = [
    // the front rank (placed as seen from the south: west is on the left)
    [-1.16, 5.75, { legs: 1, load: 'pack', turn: -0.12 }], [-0.42, 5.95, { legs: -1, coat: 0.42, load: 'rifle' }], [0.42, 5.9, { legs: 1, coat: 0.45, turn: 0.05 }], [1.2, 5.65, { legs: -1, coat: 0.34, load: 'rifle', turn: 0.12 }],
    // behind them a machine gunner, a man in a fur cap, a sailor
    [-1.6, 4.85, { legs: -1, coat: 0.4, load: 'gun', arms: reach, turn: -0.1 }], [-0.8, 4.95, { legs: 1, coat: 0.4 }], [0.02, 4.95, { legs: -1, hat: 'fur' }], [0.84, 4.85, { legs: 1, load: 'gun', arms: reach }], [1.66, 4.6, { legs: -1, hat: 'cap', turn: 0.1 }],
    // under the arch, behind the horses
    [-0.95, 0.75, { legs: 1, coat: 0.4, load: 'pack' }], [0, 0.6, { legs: -1, load: 'rifle' }], [0.92, 0.8, { legs: 1, coat: 0.38 }], [-0.9, -0.55, { legs: -1, load: 'rifle' }], [0.1, -0.7, { legs: 1, coat: 0.4, hat: 'cap' }], [0.95, -0.5, { legs: -1, load: 'gun', arms: reach }],
    // and those who bring the gun, leaning into it, with a nurse in a cape
    [-1.38, -1.85, { legs: 1, lean: 0.25, coat: 0.42, arms: pull }], [-0.5, -1.7, { legs: -1, lean: 0.28, load: 'pack', arms: pull }], [0.5, -1.75, { legs: 1, lean: 0.28, arms: pull }], [1.4, -2.75, { legs: -1, coat: 0.55, cape: 1, hat: 'cap' }], [-1.5, -3.05, { legs: 1, lean: 0.2, coat: 0.45 }]
  ];
  for (const [u, v, o] of men) soldier(m, X(u), Z(v), { y: ground(v), ...o });
  horse(m, X(-0.8), Z(3), ground(3), { s: 1.6, turn: -0.08, cape: 0, bow: 0.02 });
  horse(m, X(0.55), Z(2.8), ground(2.8), { s: 1.6, turn: 0.06, bow: 0.12 });
  fieldGun(m, X(0), Z(-4), ground(-4));
}

// Peace and Freedom, five metres tall, side by side with their wings raised
function winged(m) {
  const y = G + 16.18, tube = (path, radii, n = 8) => m.tube(path.map(([r, u, f]) => [CX + r, y + u, CZ + f]), radii, n, BRONZE);
  m.slope(at(1.2, 0.85), y - 0.05, at(0.95, 0.65), y + 0.35, { ...BRONZE, cap: BRONZE });
  for (const [r, f, k] of [[-0.5, 0.12, 1], [0.52, 0, -1]]) {
    // robes to the ground, with folds
    tube([[r + 0.05 * k, 0.1, f], [r, 1, f + 0.05], [r, 2, f + 0.1], [r, 2.55, f + 0.1], [r, 3.15, f + 0.12], [r, 3.42, f + 0.1]], [[0.62, 0.58], [0.47, 0.44], [0.36, 0.32], [0.29, 0.25], [0.36, 0.25], [0.14, 0.12]], 10);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); tube([[r + c * 0.72, 0.12, f + s * 0.68], [r + c * 0.5, 1, f + 0.05 + s * 0.47], [r + c * 0.33, 2.2, f + 0.1 + s * 0.3]], [0.1, 0.075, 0.03], 5); }
    tube([[r, 3.36, f + 0.1], [r, 3.55, f + 0.16], [r, 3.75, f + 0.16], [r, 3.92, f + 0.1]], [0.1, 0.155, 0.175, 0.09], 8);
    tube([[r - k * 0.3, 3.18, f + 0.1], [r - k * 0.5, 2.7, f + 0.28], [r - k * 0.2, 2.45, f + 0.5]], [0.13, 0.11, 0.07], 6);
  }
  // One holds up the torch, the other the wreath of laurel
  tube([[-0.8, 3.2, 0.2], [-0.92, 3.75, 0.35], [-0.72, 4.35, 0.42]], [0.13, 0.11, 0.07], 6);
  tube([[-0.72, 4.2, 0.42], [-0.7, 4.72, 0.42]], [0.045, 0.09], 6); tube([[-0.7, 4.72, 0.42], [-0.72, 4.92, 0.42], [-0.66, 5.13, 0.42]], [0.11, 0.12, 0.01], 6);
  tube([[0.24, 3.2, 0.2], [-0.02, 3.65, 0.4], [-0.3, 4.12, 0.48]], [0.13, 0.11, 0.07], 6);
  tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return [-0.32 + Math.cos(a) * 0.25, 4.42 + Math.sin(a) * 0.27, 0.48]; }), Array(13).fill(0.065), 6);
  // Wings: an arm along the front edge, and broad feathers hanging from it one over the other
  const along = (line, t) => { const q = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(q)); return [0, 1, 2].map((k) => line[i][k] + (line[i + 1][k] - line[i][k]) * (q - i)); };
  const wing = (front, back, n = 9) => {
    tube(front, front.map((_, i) => 0.15 - (0.09 * i) / (front.length - 1)), 6);
    for (let i = 0; i < n; i++) {
      const a = along(front, i / n), b = along(front, Math.min(1, (i + 1.35) / n)), c = along(back, Math.min(1, (i + 1.25) / n)), d = along(back, i / n), lift = (p, k) => [CX + p[0], y + p[1], CZ + p[2] - 0.03 * (i % 2) - k];
      const tip = [0, 1, 2].map((k) => (c[k] + d[k]) / 2 + ((c[k] + d[k]) / 2 - (a[k] + b[k]) / 2) * 0.22);
      for (const k of [0, 0.05]) for (const q of [[a, b, c, d], [d, c, tip]]) { const p = q.map((v) => lift(v, k)); if (p.length === 4) m.quad('bronze', ...p, BRONZE); else m.tri('bronze', ...p, BRONZE); }
    }
  };
  wing([[-0.62, 3.2, -0.15], [-1.2, 3.85, -0.45], [-2, 3.6, -0.8]], [[-0.6, 2.2, -0.3], [-1.05, 2.2, -0.5], [-1.55, 2.4, -0.75], [-2.05, 2.95, -0.9]]);
  wing([[-0.35, 3.3, -0.2], [-0.8, 4.3, -0.7], [-0.45, 5, -1.1]], [[0.15, 3, -0.4], [0.35, 3.7, -0.75], [0.3, 4.3, -1], [0, 4.8, -1.15]]);
  // and a cloak blown up between them, over Peace's head
  tube([[0.05, 3.2, -0.25], [0.2, 3.95, -0.3], [0.7, 4.25, -0.28], [1.2, 3.95, -0.18], [1.32, 3.3, -0.05], [1.18, 2.6, 0], [1.42, 2.1, 0]], [[0.34, 0.12], [0.5, 0.15], [0.55, 0.17], [0.5, 0.17], [0.4, 0.15], [0.26, 0.12], [0.08, 0.06]], 9);
}

/** A solid block for the player: hx, hz from its middle */
const solid = (m, x, z, hx, hz, y0, y1) => m.solidWall(...m.world(x - hx, z), ...m.world(x + hx, z), y0, y1, hz);

function tomb(m) {
  // The Tomb of the Unknown Soldier: a low sarcophagus in three steps, with a helmet, a sword and branches in bronze
  const x = -6.85, z = 18.25, y = G - 0.1, grey = { color: [0.33, 0.31, 0.29], data: [1, 3, 0.05, 0.6] };
  const level = (hx, hz, y0, y1, dx = 0) => m.slope(rect(x - hx, z - hz, x + hx, z + hz), y0, rect(x - hx + dx, z - hz + dx, x + hx - dx, z + hz - dx), y1, { kind: 'stone', ...grey, cap: grey });
  level(2.35, 1.6, y - 0.4, y + 0.24); level(1.95, 1.25, y + 0.24, y + 0.5, 0.1); level(1.72, 1.05, y + 0.5, y + 0.74, 0.16); level(1.5, 0.84, y + 0.74, y + 0.82, 0.05);
  for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.tube([[x + u * 2.35, y + 0.14, z + w * 1.1], [x + u * 2.35, y + 0.14, z + w * 1.66]], [0.17, 0.17], 8, { kind: 'stone', ...grey });
  m.lathe(x - 0.85, z, [[0.24, y + 0.82], [0.23, y + 0.86], [0.15, y + 0.9], [0.12, y + 0.98], [0.005, y + 1.02]], 10, { ...BRONZE, smooth: true });
  m.beam([x - 0.6, y + 0.86, z + 0.12], [x + 1.3, y + 0.86, z + 0.12], 0.07, 0.04, BRONZE); m.beam([x - 0.3, y + 0.87, z - 0.05], [x - 0.3, y + 0.87, z + 0.3], 0.05, 0.05, BRONZE);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.beam([x + 1.15, y + 0.88, z], [x + 1.15 + Math.cos(a) * 0.32, y + 0.85, z + Math.sin(a) * 0.3], 0.16, 0.03, BRONZE); }
  // The sentry boxes
  const wood = { color: [0.19, 0.172, 0.148], data: [0.22, 3, 0, 0.85] };
  for (const s of [-1, 1]) {
    const bx = CX + s * 4.5, bz = 15.4, w = 0.52, d = 0.5, h = G + 2.05, top = G + 2.72;
    m.prism(rect(bx - w, bz - d, bx + w, bz + d), G - 0.4, h, { ...wood, top: false });
    m.tri('stone', [bx - w, h, bz + d], [bx + w, h, bz + d], [bx, top, bz + d], wood); m.tri('stone', [bx + w, h, bz - d], [bx - w, h, bz - d], [bx, top, bz - d], wood);
    for (const k of [-1, 1]) { const q = [[bx + k * (w + 0.13), h - 0.14, bz + d + 0.12], [bx + k * (w + 0.13), h - 0.14, bz - d - 0.12], [bx, top + 0.07, bz - d - 0.12], [bx, top + 0.07, bz + d + 0.12]]; m.quad('stone', ...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), { color: [0.13, 0.115, 0.1], data: [0.16, 0.3, 0, 0.3] }); }
    m.window(bx, bz + d, 0, 1, G - 0.05, 0.86, 2.2, WINDOW.BLIND, { color: [0.075, 0.066, 0.056], lights: 1, out: 0.02 });
    solid(m, bx, bz, w, d, G - 1, h);
  }
  solid(m, x, z, 2.35, 1.6, G - 1, G + 0.9);
  // Ropes on black posts around the tomb and its sentries
  const post = (px, pz) => m.lathe(px, pz, [[0.17, G - 0.06], [0.15, G], [0.035, G + 0.04], [0.03, G + 0.98], [0.055, G + 1], [0.005, G + 1.06]], 8, BLACK);
  const rope = (A, B, n) => { for (let i = 0; i <= n; i++) { const p = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], [a, b] = p(i / n); post(a, b); if (i < n) for (let k = 0; k < 6; k++) { const q = (t) => { const [u, w] = p((i + t) / n); return [u, G + 0.92 - 0.3 * 4 * t * (1 - t), w]; }; m.beam(q(k / 6), q((k + 1) / 6), 0.045, 0.045, BLACK); } } };
  const [x0, x1, z0, z1] = [CX - 6.4, CX + 6.4, 14.4, 21.6];
  rope([x0, z1], [x1, z1], 6); rope([x0, z0], [x0, z1], 3); rope([x1, z0], [x1, z1], 3);
  solid(m, CX, z1, 6.4, 0.08, G - 1, G + 1); for (const px of [x0, x1]) solid(m, px, (z0 + z1) / 2, 0.08, (z1 - z0) / 2, G - 1, G + 1);
}

export function buildMemorial() {
  const m = new LandmarkModel('National War Memorial', MEMORIAL_FRAME);
  m.style.stone = { ...GRANITE };
  m.style.trim = PALE;
  arch(m); group(m); winged(m);
  return m;
}
/** The tomb and the sentry boxes: beside the memorial, and not on the map */
export function buildTomb() {
  const m = new LandmarkModel('Tomb of the Unknown Soldier', MEMORIAL_FRAME);
  m.style.stone = { ...GRANITE };
  m.style.trim = PALE;
  tomb(m);
  return m;
}
