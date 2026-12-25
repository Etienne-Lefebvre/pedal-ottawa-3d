import { LandmarkModel } from './landmark-kit.js';

// The Rogers Centre Ottawa on Colonel By Drive, until 2025 the Shaw Centre (Brisbin Brook Beynon, 2011): a convention centre
// behind a leaning, bulging skin of triangles of glass that follows the bend of the drive along the canal.
//
// Outline: OpenStreetMap. Heights: the federal 1 m surface survey. How far the glass leans out and back, its triangles and the
// plain walls behind follow openly licensed photographs (tools/data/landmark-photos.md): the skin's profile isn't measured.
//
// Axes: metres east and south of the point below, y in world heights.

export const ROGERS_FRAME = { ox: 130, oz: -350, ux: 1, uz: 0 };
const at = ([x, z]) => [x - 130, z + 350], FOOT = 21.5, STREET = 23.2;
const PANEL = { kind: 'stone', color: [0.47, 0.455, 0.41], data: [5.4, 2.7, 0.05, 0.86] }, ROOF = { kind: 'stone', color: [0.3, 0.3, 0.29], data: [4, 4, 0, 0.95] }, WHITE = { kind: 'plain', color: [0.62, 0.63, 0.63], data: [0.5, 0, 0, 0] }, BAR = { kind: 'plain', color: [0.035, 0.042, 0.05], data: [0.45, 0.6, 0, 0] };
// the foot of the skin from north to south, as mapped
const CURVE = [[95.1, -379.1], [92.6, -373.2], [92.1, -366.9], [92.4, -362.6], [93.2, -355.5], [94.6, -348.9], [96.7, -340.7], [99, -335.6], [101, -331.6], [104.9, -326.6], [109.9, -322.2], [113.8, -319.8], [120, -316.8], [129.3, -312.4], [137.7, -309.2], [150, -304.9]].map(at);
// from the lip above the street to the roof: height, and how far the glass stands out from (or behind) the mapped line
const RINGS = [[29.9, -2], [33.4, -0.8], [37.1, -0.1], [40.9, 0], [44.6, -0.8], [48, -2.7], [50.8, -6]];

export function buildRogersCentre() {
  const m = new LandmarkModel('Rogers Centre', ROGERS_FRAME); m.style.stone = { ...PANEL }; m.style.trim = [0.5, 0.49, 0.45];
  // points at even steps along the curve, with the way out of the building at each
  const len = [0]; for (let i = 1; i < CURVE.length; i++) len.push(len[i - 1] + Math.hypot(CURVE[i][0] - CURVE[i - 1][0], CURVE[i][1] - CURVE[i - 1][1])); const L = len.at(-1), n = Math.round(L / 4.1), step = L / n;
  const on = (s) => { s = Math.min(L, Math.max(0, s)); let i = 1; while (i < len.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1]); return [0, 1].map((k) => CURVE[i - 1][k] + (CURVE[i][k] - CURVE[i - 1][k]) * t); };
  const out = (s, off) => { const [x, z] = on(s), a = on(s - 5), b = on(s + 5), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * off, z + (b[0] - a[0]) / l * off]; }, P = (s, [y, off]) => { const [x, z] = out(s, off); return [x, y, z]; };
  // --- The skin: each second row of triangles is moved by half a step ---
  const row = (k) => { const h = k % 2 ? 0.5 : 0, r = []; if (h) r.push(P(0, RINGS[k])); for (let i = 0; i + h <= n; i++) r.push(P((i + h) * step, RINGS[k])); if (h) r.push(P(L, RINGS[k])); return r; };
  let seed = 7; const pane = (a, b, c) => { seed = (seed * 16807) % 2147483647; const v = 0.8 + 0.45 * (seed / 2147483647); m.tri('glass', a, b, c, { color: [0.05 * v, 0.075 * v, 0.092 * v], data: [100, 100, 0, 0.75], uvs: [[50, 50], [50, 50], [50, 50]] }); }, bar = (a, b) => m.beam(a, b, 0.1, 0.1, BAR);
  for (let k = 0; k + 1 < RINGS.length; k++) {
    const lo = row(k), hi = row(k + 1), even = k % 2 === 0;
    if (even) { for (let i = 0; i + 1 < lo.length; i++) pane(lo[i], lo[i + 1], hi[i + 1]); for (let i = 0; i + 1 < hi.length; i++) pane(lo[Math.min(i, lo.length - 1)], hi[i + 1], hi[i]); }
    else { for (let i = 0; i + 1 < hi.length; i++) pane(lo[i + 1], hi[i + 1], hi[i]); for (let i = 0; i + 1 < lo.length; i++) pane(lo[i], lo[i + 1], hi[Math.min(i, hi.length - 1)]); }
    const [flat, half, up] = even ? [lo, hi, 1] : [hi, lo, -1]; for (let i = 0; i < flat.length; i++) for (const j of [i, i + 1]) if (up > 0) bar(flat[i], half[j]); else bar(half[j], flat[i]); for (let i = 0; i + 1 < lo.length; i++) if (k) bar(lo[i], lo[i + 1]);
  }
  // --- Below it: the white lip, and a wall of upright panes set back over the sidewalk ---
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * step, (i + 1) * step], q = (s, off, y) => { const [x, z] = out(s, off); return [x, y, z]; };
    m.quad('glass', q(a, -4.2, FOOT), q(b, -4.2, FOOT), q(b, -4.2, 29.5), q(a, -4.2, 29.5), { color: [0.05, 0.06, 0.06], data: [1.37, 3.2, 0, 1.4] });
    m.quad('plain', q(a, -1.9, 29.4), q(b, -1.9, 29.4), q(b, -1.9, 29.95), q(a, -1.9, 29.95), WHITE); m.quad('plain', q(b, -1.9, 29.4), q(a, -1.9, 29.4), q(a, -4.3, 29.4), q(b, -4.3, 29.4), WHITE);
  }
  // --- The halls behind: the great one under a flat roof, and the plain south end by the Mackenzie King Bridge ---
  const hall = [[104, -382.6], [109.8, -386.4], [124.9, -396.5], [160.5, -416], [168.8, -412.9], [173.8, -404.4], [209.2, -343.7], [205.2, -334.2], [181, -323.5], [165, -311], [151.2, -305.8], [131.1, -339], [119, -347], [111.5, -364]].map(at); m.prism(hall, FOOT, 53.6, { ...PANEL, top: ROOF });
  const south = [[205.2, -334.2], [197.4, -329.2], [193.1, -315.1], [166.8, -296.4], [161.5, -302.5], [151, -305], [165, -311], [181, -323.5]].map(at); m.prism(south, FOOT, 49.8, { ...PANEL, top: ROOF });
  // the roof terrace between the skin and the halls, and the skin's two ends
  const top = row(RINGS.length - 1).map(([x, , z]) => [x, z]), inner = [[150.5, -306], [131.1, -339], [119, -347], [111.5, -364], [104, -382.6]].map(at); m.flat([...top, ...inner], RINGS.at(-1)[0], { ...ROOF, kind: 'stone' });
  for (const [s, [ix, iz], turn] of [[0, at([104, -382.6]), 1], [L, at([151, -305.6]), 0]]) for (let k = 0; k + 1 < RINGS.length; k++) { const a = P(s, RINGS[k]), b = P(s, RINGS[k + 1]), c = [ix, b[1], iz], d = [ix, a[1], iz]; m.quad('stone', ...(turn ? [d, a, b, c] : [a, d, c, b]), PANEL); }
  // glass doors to the bridge, and the machinery on the roof
  const [A, B] = [at([193.1, -315.1]), at([166.8, -296.4])].map((p) => p); for (const b of m.bays(B, A, { n: 6, margin: 3 })) m.window(b.x, b.z, b.nx, b.nz, 32.2, 3.4, 5.2, 0, { lights: 3, color: [0.05, 0.055, 0.06] });
  m.prism([[132, -385], [158, -400], [166, -386], [140, -371]].map(at), 53.6, 56, { ...ROOF, color: [0.36, 0.36, 0.35], top: ROOF });
  return m;
}
