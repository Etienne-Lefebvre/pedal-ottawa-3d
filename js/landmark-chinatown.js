import { LandmarkModel } from './landmark-kit.js';

// The Chinatown Royal Arch across Somerset Street West (2010): two red columns on grey stone, a painted beam over the whole
// street, and seven roofs of golden tiles above it, with the name of the quarter on both sides.
//
// Place, direction, width and height: OpenStreetMap and the federal 1 m surface survey (15.4 m wide, 11.8 m to the ridge). The
// rest follows openly licensed photographs (tools/data/landmark-photos.md).
//
// Own axes: x across the street, z along it, y in world heights.

export const CHINATOWN_FRAME = { ox: -1050.8, oz: 1085.8, ux: 0.5, uz: 0.866 };
const G = 35.71, FOOT = G - 0.8;
const paint = (r, g, b, rough = 0.5) => ({ kind: 'plain', color: [r, g, b], data: [rough, 0, 0, 0], bottom: true });
const RED = paint(0.36, 0.012, 0.014, 0.4), BLUE = paint(0.014, 0.1, 0.19), TEAL = paint(0.01, 0.13, 0.12), DEEP = paint(0.01, 0.035, 0.075), GOLD = paint(0.55, 0.33, 0.075, 0.34), PLAQUE = paint(0.016, 0.035, 0.42, 0.4), WHITE = paint(0.8, 0.8, 0.78);
const TILE = { kind: 'copper', color: [0.3, 0.085, 0.02], data: [0.2, 0, 0, 0] }, RIDGE = paint(0.25, 0.06, 0.016, 0.4), GRANITE = { color: [0.34, 0.34, 0.33], data: [0.8, 1.3, 0, 0.8] }, LION = paint(0.55, 0.55, 0.52, 0.8);

// The name in brush strokes, each character in a square from 0 to 1 (y upwards): 渥太华, and 唐人街 larger below it
const NAME = [
  [[[.08, .9], [.2, .8]], [[.03, .62], [.15, .53]], [[.04, .1], [.2, .38]], [[.32, .9], [.92, .9], [.92, .74], [.33, .74]], [[.34, .9], [.33, .45], [.24, .08]], [[.42, .6], [.94, .6]], [[.66, .6], [.5, .44], [.86, .46]], [[.78, .54], [.9, .4]], [[.44, .28], [.92, .28]], [[.67, .42], [.67, .08]], [[.36, .07], [.98, .07]]],
  [[[.08, .64], [.92, .64]], [[.5, .92], [.46, .52], [.1, .08]], [[.5, .56], [.66, .28], [.94, .08]], [[.42, .26], [.54, .12]]],
  [[[.32, .94], [.08, .62]], [[.22, .76], [.22, .44]], [[.84, .86], [.5, .66]], [[.54, .94], [.54, .54], [.9, .52], [.92, .64]], [[.04, .3], [.96, .3]], [[.5, .46], [.5, .02]]],
  [[[.52, .98], [.56, .88]], [[.14, .86], [.94, .86]], [[.18, .86], [.16, .4], [.04, .04]], [[.34, .72], [.82, .72], [.82, .46], [.34, .46]], [[.24, .59], [.94, .59]], [[.57, .8], [.57, .36]], [[.36, .3], [.36, .04], [.8, .04], [.8, .3], [.36, .3]]],
  [[[.5, .94], [.44, .5], [.06, .06]], [[.47, .56], [.66, .26], [.96, .06]]],
  [[[.24, .94], [.06, .74]], [[.26, .7], [.04, .44]], [[.17, .54], [.17, .04]], [[.36, .78], [.64, .78]], [[.5, .94], [.5, .58]], [[.32, .57], [.68, .57]], [[.36, .32], [.64, .32]], [[.5, .48], [.5, .1]], [[.31, .08], [.68, .08]], [[.72, .84], [.94, .84]], [[.7, .58], [.98, .58]], [[.86, .58], [.86, .06], [.76, .12]]]
];

/** A roof of tiles with its eaves turned up at the corners: hw and hd are half its length and depth at the eaves, y0 the eaves
 *  in the middle, y1 the ridge */
function tiled(m, cx, hw, hd, y0, y1, { beasts = 1, steps = 4 } = {}) {
  const rise = y1 - y0, lift = rise * 0.42, end = hd * 0.75, long = Math.max(6, Math.round(hw * 5)), short = 4;
  const at = (v) => { // the ring at height v (0 eaves … 1 ridge): the front from left to right, the right end, the back, the left end
    const a = hw - end * v, b = hd * (1 - v) + 0.07 * v, y = (t) => y0 + rise * v ** 1.35 + lift * (1 - v) ** 2 * Math.abs(t) ** 5, out = [];
    for (let i = 0; i < long; i++) { const t = -1 + (2 * i) / long; out.push([cx + a * t, y(t), b]); } for (let i = 0; i < short; i++) { const t = 1 - (2 * i) / short; out.push([cx + a, y(t), b * t]); }
    for (let i = 0; i < long; i++) { const t = 1 - (2 * i) / long; out.push([cx + a * t, y(t), -b]); } for (let i = 0; i < short; i++) { const t = -1 + (2 * i) / short; out.push([cx - a, y(t), b * t]); }
    return out;
  };
  for (let k = 0; k < steps; k++) { const p = at(k / steps), q = at((k + 1) / steps); p.forEach((A, i) => { const j = (i + 1) % p.length; m.quad('copper', A, p[j], q[j], q[i], TILE); }); }
  // the edge of the tiles, the red board under it and the painted ceiling
  const e = at(0), low = (p, d, s = 1) => [cx + (p[0] - cx) * s, p[1] - d, p[2] * s];
  e.forEach((A, i) => { const B = e[(i + 1) % e.length]; m.quad('plain', low(A, 0.1), low(B, 0.1), B, A, RIDGE); m.quad('plain', low(A, 0.2, 0.93), low(B, 0.2, 0.93), low(B, 0.1), low(A, 0.1), RED); m.quad('plain', [cx + (A[0] - cx) * 0.4, y0 - 0.22, A[2] * 0.3], [cx + (B[0] - cx) * 0.4, y0 - 0.22, B[2] * 0.3], low(B, 0.2, 0.93), low(A, 0.2, 0.93), DEEP); });
  // the ridge with a dragon's head at each end, the ribs down to the corners and the small beasts on them
  const r = hw - end; m.beam([cx - r, y1 + 0.08, 0], [cx + r, y1 + 0.08, 0], 0.16, 0.26, RIDGE);
  for (const s of [-1, 1]) {
    m.tube([[cx + s * (r - 0.18), y1 + 0.1, 0], [cx + s * (r + 0.06), y1 + 0.3, 0], [cx + s * (r + 0.02), y1 + 0.5, 0], [cx + s * (r - 0.16), y1 + 0.6, 0]], [0.13, 0.14, 0.1, 0.04], 6, RIDGE);
    for (const t of [-1, 1]) {
      const P = (v) => [cx + s * (hw - end * v), y0 + rise * v ** 1.35 + lift * (1 - v) ** 2 + 0.05, t * (hd * (1 - v) + 0.07 * v)];
      for (const [a, b] of [[0, 0.3], [0.3, 0.65], [0.65, 1]]) m.beam(P(a), P(b), 0.12, 0.13, RIDGE);
      for (let i = 0; i < 1 + beasts; i++) { const [x, y, z] = P(0.02 + i * 0.17); m.box(x, z, 0.045, 0.07, y, y + (i ? 0.2 : 0.26), RIDGE); }
    }
  }
}

/** The brackets under the eaves: rows of small blocks that step outwards on both sides */
function brackets(m, cx, hw, y0, y1, depth) {
  const rows = 3, h = (y1 - y0) / rows, n = Math.max(3, Math.round(hw / 0.21));
  m.box(cx, 0, hw * 0.9, 0.24, y0, y1, DEEP);
  for (let k = 0; k < rows; k++) for (let i = 0; i <= n; i++) { const x = cx - hw * 0.96 + (1.92 * hw * i) / n, d = 0.3 + ((depth - 0.3) * (k + 0.6)) / rows; m.box(x, 0, (i + k) % 2 ? 0.085 : 0.05, d, y0 + k * h, y0 + (k + 0.62) * h, (i + k) % 2 ? TEAL : BLUE); }
}

/** A panel on both faces of the beam: its frame and what fills it */
function panel(m, cx, hw, y0, y1, z, frame, fill, edge = 0.06) { for (const s of [-1, 1]) { m.box(cx, s * z, hw, 0.04, y0, y1, frame); m.box(cx, s * (z + 0.03), hw - edge, 0.03, y0 + edge, y1 - edge, fill); } }

/** A seated guardian lion of stone, looking along `s` */
function lion(m, x, z, y, s) {
  const p = (path) => path.map(([a, b, c]) => [x + a, y + b, z + s * c]);
  m.box(x, z, 0.36, 0.56, y, y + 0.16, { ...LION, color: [0.42, 0.42, 0.4] });
  m.tube(p([[0, 0.2, -0.42], [0, 0.42, -0.34], [0, 0.66, -0.08], [0, 0.86, 0.1]]), [0.17, 0.27, 0.25, 0.17], 9, LION);
  m.tube(p([[0, 0.82, -0.06], [0, 0.98, 0.06], [0, 1.02, 0.24], [0, 0.95, 0.42]]), [0.2, 0.28, 0.24, 0.13], 9, LION);
  for (const k of [-1, 1]) { m.tube(p([[k * 0.17, 0.7, 0.14], [k * 0.18, 0.42, 0.26], [k * 0.18, 0.2, 0.34], [k * 0.18, 0.18, 0.46]]), [0.1, 0.08, 0.08, 0.07], 6, LION); m.tube(p([[k * 0.24, 0.2, -0.3], [k * 0.27, 0.32, -0.1], [k * 0.25, 0.2, 0.14]]), [0.12, 0.15, 0.09], 6, LION); m.box(x + k * 0.17, z + s * 0.12, 0.05, 0.05, y + 1.18, y + 1.32, LION); }
}

export function buildChinatownArch() {
  const m = new LandmarkModel('Chinatown Royal Arch', CHINATOWN_FRAME), X = 6.45;
  // --- The columns on their stone, with a lion at each end ---
  for (const s of [-1, 1]) {
    const x = s * X;
    m.box(x, 0, 0.62, 1.75, FOOT, G + 0.35, GRANITE); m.box(x, 0, 0.52, 1.6, G + 0.35, G + 1.35, GRANITE); m.box(x, 0, 0.62, 1.72, G + 1.35, G + 1.6, GRANITE);
    m.lathe(x, 0, [[0.52, G + 1.6], [0.5, G + 1.8], [0.4, G + 1.95]], 14, { ...GRANITE, smooth: true }); m.lathe(x, 0, [[0.35, G + 1.9], [0.35, G + 6.05]], 16, { ...RED, smooth: true });
    m.lathe(x, 0, [[0.38, G + 6.05], [0.38, G + 7.75], [0.46, G + 7.85], [0, G + 7.9]], 16, { ...BLUE, smooth: true }); for (const y of [6.05, 6.5, 7.05, 7.6]) m.lathe(x, 0, [[0.38, G + y], [0.41, G + y + 0.02], [0.41, G + y + 0.08], [0.38, G + y + 0.1]], 16, { ...GOLD, smooth: true });
    m.box(x - s * 0.62, 0, 0.35, 0.06, G + 5.55, G + 6.1, TEAL); m.box(x - s * 1.05, 0, 0.3, 0.05, G + 5.85, G + 6.1, BLUE); // (the pierced bracket under the beam)
    for (const t of [-1, 1]) lion(m, x, t * 1.12, G + 1.6, t);
    const A = m.world(x, -1.75), B = m.world(x, 1.75); m.solidWall(A[0], A[1], B[0], B[1], FOOT, G + 6, 0.62);
  }
  // --- The beam: a painted timber, a row of golden panels between red posts, and another timber ---
  m.box(0, 0, X, 0.24, G + 6.1, G + 6.46, BLUE); m.box(0, 0, X, 0.13, G + 6.46, G + 7.1, DEEP); m.box(0, 0, X, 0.24, G + 7.1, G + 7.6, BLUE); m.box(0, 0, 2.5, 0.22, G + 7.6, G + 8.25, BLUE);
  for (const [y, h] of [[6.1, 0.05], [6.41, 0.05], [7.1, 0.05], [7.55, 0.05]]) m.box(0, 0, X, 0.255, G + y, G + y + h, TEAL);
  for (let i = 0; i <= 26; i++) m.box(-6 + (12 * i) / 26, 0, 0.055, 0.2, G + 6.46, G + 7.1, RED);
  for (let i = 0; i < 26; i++) panel(m, -6 + (12 * (i + 0.5)) / 26, 0.155, G + 6.56, G + 7, 0.13, TEAL, GOLD, 0.05);
  for (const [cx, hw] of [[0, 1.05], [-1.75, 0.45], [1.75, 0.45], [-4.4, 1.05], [4.4, 1.05]]) for (const y of [6.18, 7.24]) panel(m, cx, hw, G + y, G + y + 0.2, 0.235, TEAL, GOLD, 0.045);
  panel(m, 0, 1.15, G + 7.72, G + 8.08, 0.215, TEAL, GOLD, 0.06); for (const s of [-1, 1]) for (const t of [-1, 1]) m.tube([[s * 1.75, G + 7.9, t * 0.2], [s * 1.75, G + 7.9, t * 0.28]], [0.17, 0.15], 12, GOLD);
  // --- The posts that end in a hanging flower bud ---
  for (const s of [-1, 1]) {
    m.box(s * 2.45, 0, 0.21, 0.3, G + 6.05, G + 8.3, BLUE); m.lathe(s * 2.45, 0, [[0, G + 5.25], [0.14, G + 5.3], [0.27, G + 5.5], [0.27, G + 5.72], [0.17, G + 5.88], [0.24, G + 5.95], [0.24, G + 6.05]], 12, { ...TEAL, smooth: true });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.box(s * 2.45 + Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.03, 0.045, G + 5.45, G + 5.76, { ...(i % 2 ? GOLD : WHITE), rot: a }); }
  }
  // --- The three towers over it, with the name in the middle and a golden dragon at each side ---
  m.box(0, 0, 1.45, 0.22, G + 8.25, G + 10.3, BLUE); panel(m, 0, 1.2, G + 8.15, G + 9.85, 0.24, GOLD, PLAQUE, 0.09); panel(m, 0, 0.75, G + 9.98, G + 10.2, 0.215, TEAL, GOLD, 0.05);
  for (const s of [-1, 1]) {
    m.box(s * 4.5, 0, 1.15, 0.2, G + 7.6, G + 9.65, BLUE); for (const x of [3.42, 5.58]) m.box(s * x, 0, 0.12, 0.26, G + 7.6, G + 9.7, TEAL);
    panel(m, s * 4.5, 0.78, G + 7.72, G + 9.14, 0.215, GOLD, DEEP, 0.08); panel(m, s * 4.5, 0.6, G + 9.28, G + 9.5, 0.195, TEAL, GOLD, 0.05);
    for (const t of [-1, 1]) { // (the dragon: a coiled body among clouds)
      const coil = Array.from({ length: 15 }, (_, i) => { const a = i * 0.72, r = 0.12 + i * 0.03; return [s * 4.5 + t * Math.cos(a) * r, G + 8.42 + Math.sin(a) * r * 0.95, t * 0.29]; });
      m.tube(coil, coil.map((_, i) => 0.085 - i * 0.003), 5, { ...GOLD, up: [0, 0, 1] }); for (const [x, y] of [[-0.5, 0.45], [0.48, 0.48], [-0.52, -0.42], [0.5, -0.45], [0, -0.52], [0.02, 0.56]]) m.box(s * 4.5 + x, t * 0.28, 0.12, 0.04, G + 8.39 + y, G + 8.47 + y, GOLD);
    }
    m.box(s * 2.45, 0, 0.62, 0.16, G + 8.25, G + 8.6, BLUE); m.box(s * 6.45, 0, 0.62, 0.16, G + 7.75, G + 8.05, BLUE);
  }
  for (const t of [-1, 1]) NAME.forEach((strokes, k) => {
    const big = k > 2, size = big ? 0.66 : 0.46, x0 = ((k % 3) - 1) * (big ? 0.7 : 0.5) - size / 2, y0 = G + (big ? 8.36 : 9.18), z = 0.31;
    for (const s of strokes) for (let i = 0; i + 1 < s.length; i++) m.beam([t * (x0 + s[i][0] * size), y0 + s[i][1] * size, t * z], [t * (x0 + s[i + 1][0] * size), y0 + s[i + 1][1] * size, t * z], big ? 0.055 : 0.04, big ? 0.055 : 0.04, WHITE);
  });
  // --- The seven roofs ---
  brackets(m, 0, 1.75, G + 10.3, G + 10.85, 1); tiled(m, 0, 2.45, 1.45, G + 10.95, G + 11.7, { beasts: 3 });
  for (const s of [-1, 1]) {
    brackets(m, s * 4.5, 1.4, G + 9.65, G + 10.2, 0.95); tiled(m, s * 4.5, 2, 1.35, G + 10.3, G + 11, { beasts: 2 });
    brackets(m, s * 2.45, 0.72, G + 8.5, G + 8.98, 0.75); tiled(m, s * 2.45, 1.05, 1.05, G + 9.05, G + 9.6);
    brackets(m, s * 6.5, 0.72, G + 7.95, G + 8.42, 0.75); tiled(m, s * 6.6, 1.1, 1.05, G + 8.5, G + 9.1);
  }
  return m;
}
