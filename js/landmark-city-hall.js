import { LandmarkModel, inset, ngon, outward, rect } from './landmark-kit.js';

// Ottawa City Hall, 110 Laurier Avenue West: the offices along Laurier, the great gate of blue glass, the green steel
// bell tower between them, and the low wings behind, with the round council chamber.
//
// The outline is OpenStreetMap's, the heights are the federal 1 m surface survey's, in the building's own axes (x along
// Laurier towards the canal, z towards Lisgar Street). Windows, colours and details follow openly licensed photographs.
// None shows the side on Lisgar Street or the loading area at the east end up close: their windows are assumed.

export const CITY_HALL_FRAME = { ox: 240, oz: 0, ux: 0.855, uz: -0.518 };
const G = 29.6, FOOT = 27.4; // (the ground around it, and safely below it)
const LIMESTONE = { color: [0.46, 0.405, 0.315], data: [0.6, 1.15, 0, 0.1] }, COPING = [0.36, 0.33, 0.27];
const STEEL = { color: [0.13, 0.28, 0.195], data: [0.55, 0.15, 0, 0] }, PANEL = { color: [0.08, 0.205, 0.145], data: [0.6, 0.1, 0, 0] };
const BROWN = { kind: 'copper', color: [0.07, 0.04, 0.028], data: [0.9, 0, 0, 0] }, GRAVEL = { kind: 'stone', color: [0.16, 0.155, 0.145], data: [3, 3, 0, 0.95] };
const ORANGE = { kind: 'plain', color: [0.62, 0.24, 0.05], data: [0.6, 0, 0.5, 0] }, RED = { kind: 'plain', color: [0.42, 0.025, 0.018], data: [0.45, 0, 0.5, 0] };
const WHITE = { kind: 'plain', color: [0.62, 0.62, 0.6], data: [0.5, 0, 0, 0] }, NAVY = { kind: 'plain', color: [0.03, 0.05, 0.24], data: [0.4, 0.1, 6, 0] }, TEAL = { kind: 'plain', color: [0.03, 0.36, 0.33], data: [0.4, 0.1, 3, 0] };
const PANES = [0.045, 0.068, 0.068], SCREEN = { kind: 'plain', color: [0.33, 0.37, 0.345], data: [0.45, 0.1, 0, 0] };

/** Points on a wall from A to B, seen from outside with A on the left: s metres along it, at height y, k metres into it */
function onWall(A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
  return { L, P: (s, y, k = 0) => [A[0] + ux * s + uz * k, y, A[1] + uz * s - ux * k] };
}

/** A stone wall with rectangular openings: bands [{ y, h, n, w, d, fill }] from the bottom up, `n` openings `w` wide and
 *  `d` deep, evenly spaced. fill(P, a, b, y0, y1, d, i) closes each one; without it, panes of glass do. */
function pierced(m, A, B, y0, y1, bands, { margin = 0 } = {}) {
  const { L, P } = onWall(A, B), face = (s0, s1, a, b) => { if (s1 - s0 > 0.01 && b - a > 0.01) m.quad('stone', P(s0, a), P(s1, a), P(s1, b), P(s0, b)); };
  let from = y0;
  for (const { y, h, n, w, d = 0.35, fill = panes } of bands) {
    const c = y + h, pitch = (L - 2 * margin) / n, jamb = { color: m.style.stone.color.map((v) => v * 0.9) };
    let left = 0;
    face(0, L, from, y);
    for (let i = 0; i < n; i++) {
      const a = margin + pitch * (i + 0.5) - w / 2, b = a + w;
      face(left, a, y, c);
      m.quad('stone', P(a, y, 0), P(a, y, d), P(a, c, d), P(a, c, 0), jamb);
      m.quad('stone', P(b, y, d), P(b, y, 0), P(b, c, 0), P(b, c, d), jamb);
      m.quad('stone', P(a, c, 0), P(a, c, d), P(b, c, d), P(b, c, 0), jamb);
      m.quad('stone', P(a, y, 0), P(b, y, 0), P(b, y, d), P(a, y, d), { color: m.style.trim });
      fill(m, P, a, b, y, c, d, i);
      left = b;
    }
    face(left, L, y, c);
    from = c;
  }
  face(0, L, from, y1);
}

const sheet = (m, kind, P, a, b, y0, y1, k, o) => m.quad(kind, P(a, y0, k), P(b, y0, k), P(b, y1, k), P(a, y1, k), o);
const light = (m) => { const r = Math.sin(++m.rooms * 78.233) * 43758.5453, f = r - Math.floor(r); return f < 0.35 ? 0.04 : 0.25 + f * 0.6; }; // (some rooms are dark at night)
const pane = (m, P, a, b, y0, y1, k, { n = 2, up = y1 - y0, color = PANES, lit = light(m) } = {}) => {
  const w = b - a, h = y1 - y0;
  sheet(m, 'glass', P, a, b, y0, y1, k, { color, data: [w / n, up, 0, lit], uvs: [[0, 0], [w, 0], [w, h], [0, h]] });
};
function panes(m, P, a, b, y0, y1, d) {
  pane(m, P, a, b, y0, y1, d);
  sheet(m, 'plain', P, a, b, y0, y0 + 0.14, d - 0.06, STEEL);
}
/** Two storeys of windows in one opening, green panels between, above and below them */
function tall(m, P, a, b, y0, y1, d) {
  const h = y1 - y0;
  for (const [f, t] of [[0, 0.08], [0.38, 0.63], [0.94, 1]]) sheet(m, 'plain', P, a, b, y0 + h * f, y0 + h * t, d - 0.05, PANEL);
  pane(m, P, a, b, y0 + h * 0.08, y0 + h * 0.38, d, { n: 6 });
  pane(m, P, a, b, y0 + h * 0.63, y0 + h * 0.94, d, { n: 6 });
}
const shaded = (m, P, a, b, y0, y1, d) => pane(m, P, a, b, y0, y1, d, { n: 2, up: 2.7, lit: 0.5 }); // (behind the arcade)

// Floors: the arcade, two storeys in one opening, and the square windows on top
const ARCADE = (n) => ({ y: G - 0.3, h: 3.9, n, w: 2.65, d: 2.2, fill: shaded }), TOP = (n) => ({ y: G + 13, h: 2.1, n, w: 2.9 });
const FLOORS = [5.4, 9.2, 13].map((y) => G + y);

/** A screen of pale glass on a grid of steel, open at the top, around the machinery on a roof */
function screen(m, poly, y0, y1) {
  const p = outward(poly), rows = Math.round((y1 - y0) / 1.5), frame = { color: STEEL.color.map((v) => v * 0.9 + 0.05), data: STEEL.data };
  m.prism(p, y0, y1, { ...SCREEN, top: false }); m.flat(inset(p, 0.1), y1 - 0.8, GRAVEL);
  p.forEach((A, i) => {
    const B = p[(i + 1) % p.length], { L, P } = onWall(A, B), n = Math.max(1, Math.round(L / 2.3));
    for (let k = 1; k <= rows; k++) { const y = y0 + ((y1 - y0) * k) / rows; m.beam(P(0, y, -0.05), P(L, y, -0.05), 0.12, 0.12, frame); }
    for (let k = 0; k < n; k++) m.beam(P((L * k) / n, y0, -0.05), P((L * k) / n, y1, -0.05), 0.12, 0.12, frame);
  });
}

function offices(m) {
  const west = -25.5, east = 47.4, north = -20.7, south = 22.6, eave = G + 16.9;
  const row = (y, n, w = 2.9) => ({ y, h: 1.9, n, w });
  pierced(m, [east, north], [west, north], FOOT, eave, [ARCADE(16), { y: G + 5, h: 6.4, n: 8, w: 7.3, d: 0.4, fill: tall }, TOP(16)], { margin: 1.3 });
  pierced(m, [-7.3, south], [east, south], FOOT, eave, [ARCADE(13), ...FLOORS.map((y) => row(y, 13))], { margin: 0.6 });
  pierced(m, [west, south], [-7.3, south], G + 8, eave, [row(FLOORS[1] + 0.6, 4), row(FLOORS[2], 4)]);
  pierced(m, [west, north], [west, -14.2], FOOT, eave, [row(FLOORS[2], 1, 1.6)]);
  pierced(m, [east, south], [east, north], FOOT, eave, FLOORS.map((y) => row(y, 10)), { margin: 0.6 });
  const roof = [[west, south], [east, south], [east, north], [west, north]];
  m.parapet(roof, eave, 0.35, 0.5); m.flat(roof, eave + 0.05, GRAVEL);
  // The storey set back behind the parapet: a strip of glass under a broad band of brown copper, round at its east end
  const round = (x0, z0, x1, z1, r) => [[x0, z1], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI / 2 * (1 - i / 5); return [x1 - r + r * Math.cos(a), z1 - r + r * Math.sin(a)]; }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = -Math.PI / 2 * (i / 5); return [x1 - r + r * Math.cos(a), z0 + r + r * Math.sin(a)]; }), [x0, z0]];
  m.prism(round(-28, -13.6, 44.6, 15.2, 6), eave, G + 19.5, { kind: 'glass', color: PANES, data: [1.45, 2.6, 0, 0.35], top: false });
  const band = round(-28, -14.6, 45.6, 16.2, 6.6);
  m.prism(band, G + 19.3, G + 21.3, { ...BROWN, top: GRAVEL });
  m.flat(band, G + 19.3, { color: [0.08, 0.08, 0.075], data: [0.9, 0, 0, 0] }); // (seen from below)
  // Screens of glass and steel around the machinery on the roof
  screen(m, ngon(30, 1.5, 10.4, 28), G + 21.2, G + 25.7); screen(m, rect(-25, -7, -5, 11), G + 21.2, G + 25.7); screen(m, rect(0.5, -3, 12, 7), G + 21.2, G + 25.7);
  m.quad('glass', [-22, G + 21.4, 13.9], [-8, G + 21.4, 13.9], [-8, G + 25.7, 11.1], [-22, G + 25.7, 11.1], { color: [0.018, 0.024, 0.04], data: [1.4, 1.5, 0, 0] });
  // The east end: two glazed stairs in red steel, and the low part between them
  for (const [z0, z1, h] of [[13.7, 17.9, 17.2], [-15.3, -11.4, 16.4]]) {
    const p = rect(east, z0, 52.7, z1), t = 0.3;
    m.prism(inset(p, 0.12), FOOT, G + h - 1.6, { kind: 'glass', color: [0.1, 0.11, 0.105], data: [1.3, 1.9, 0, 0.45], top: GRAVEL });
    for (const [x, z] of [[52.7 - t, z0 + t], [52.7 - t, z1 - t], [east + t, z0 + t], [east + t, z1 - t]]) m.box(x, z, t / 2, t / 2, FOOT, G + h, RED);
    for (let y = G + 3.7; y < G + h + 0.2; y += (h - 3.7) / 4) for (const [a, b] of [[[east, z0], [52.7, z0]], [[52.7, z0], [52.7, z1]], [[east, z1], [52.7, z1]]]) m.beam([a[0], y - 0.12, a[1]], [b[0], y - 0.12, b[1]], 0.2, 0.24, RED);
  }
  pierced(m, [52.8, 11.8], [52.8, -9.7], FOOT, G + 7.5, [{ y: G + 3.9, h: 1.9, n: 5, w: 2.6 }]);
  for (const s of [[[east, 11.8], [52.8, 11.8]], [[52.8, -9.7], [east, -9.7]]]) m.wall(...s, FOOT, G + 7.5);
  m.flat(rect(east, -9.7, 52.8, 11.8), G + 7.4, GRAVEL);
}

/** The bell tower: a slender frame of green steel, 45 m high, with four rows of bells at the top. One end of it
 *  stands on the offices' corner, the other on the ground beside it. */
function bellTower(m) {
  const at = (u, y, w) => [-24.1 + u, y, -20.05 + w];
  const bar = (a, b, t = 0.16) => m.beam(at(...a), at(...b), t, t, STEEL), X = 1.95, W = 0.85, foot = G + 17.2, neck = G + 36.4, top = G + 45.2, tier = (neck - foot) / 5;
  for (const u of [-X, X]) for (const w of [-W, W]) bar([u, u > 0 ? foot : FOOT, w], [u, neck, w], 0.32);
  for (let i = 0; i <= 5; i++) {
    const y = foot + tier * i;
    for (const w of [-W, W]) { bar([-X, y, w], [X, y, w], 0.24); if (i < 5) bar([X, y, w], [-X, y + tier, w]); }
    for (const u of [-X, X]) { bar([u, y, -W], [u, y, W], 0.2); if (i < 5) bar([u, y, W], [u, y + tier, -W], 0.12); }
  }
  // the ladder up its west side
  for (const w of [-0.22, 0.22]) bar([-X + 0.35, G + 3, w], [-X + 0.35, neck, w], 0.06);
  for (let y = G + 3.2; y < neck; y += 0.7) bar([-X + 0.35, y, -0.22], [-X + 0.35, y, 0.22], 0.05);
  const a = -X, b = X * 0.62, row = (top - neck) / 4;
  for (const u of [a, b]) for (const w of [-W, W]) bar([u, neck, w], [u, top, w], 0.42);
  for (let i = 0; i <= 4; i++) { const y = neck + row * i; for (const w of [-W, W]) bar([a, y, w], [b, y, w], 0.26); for (const u of [a, b]) bar([u, y, -W], [u, y, W], 0.26); }
  for (let i = 0; i < 4; i++) {
    const y = neck + row * (i + 1) - 0.14, n = i < 2 ? 2 : 3, r = [0.62, 0.55, 0.42, 0.34][i], h = r * 2.1; // (the largest at the bottom)
    for (let j = 0; j < n; j++) {
      const [x, , z] = at(a + (b - a) * (j + 0.5) / n, 0, 0);
      m.lathe(x, z, [[r, y - h - 0.2], [r * 0.78, y - h * 0.8 - 0.2], [r * 0.56, y - h * 0.4 - 0.2], [r * 0.46, y - 0.24], [0.05, y - 0.1]], 10, { kind: 'plain', color: [0.045, 0.047, 0.04], data: [0.45, 0.5, 0, 0], smooth: true });
    }
  }
  // Little lamps on arms around the foot of the belfry
  for (const [u, w] of [[-X, -W], [X, -W], [-X, W], [X, W]]) {
    const o = 1.55, p = [u * o, neck + 1.1, w * 1.9];
    m.beam(at(u, neck + 0.2, w), at(...p), 0.07, 0.07, STEEL);
    const [x, y, z] = at(...p);
    m.lathe(x, z, [[0, y - 0.1], [0.26, y + 0.1], [0.3, y + 0.35], [0, y + 0.5]], 8, { kind: 'plain', color: [0.6, 0.62, 0.55], data: [0.4, 0, 4, 0], smooth: true });
  }
}

/** The city's name and its mark, three strokes of a leaping O, on a wall: the capital is `size` high */
function wordmark(m, P, s0, y0, size) {
  const at = (x, y, k = -0.14) => P(s0 + (x + y * 0.16) * size, y0 + y * size, k), t = 0.14 * size;
  const stroke = (list, o = NAVY, w = t) => { for (let i = 0; i + 1 < list.length; i++) m.beam(at(...list[i]), at(...list[i + 1]), w, w, o); };
  const oval = (x, y, rx, ry, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + rx * Math.cos((i / n) * Math.PI * 2), y + ry * Math.sin((i / n) * Math.PI * 2)]);
  stroke(oval(0.62, 0.5, 0.5, 0.5, 20));
  for (const x of [1.45, 1.95]) { stroke([[x, 1], [x, 0.12], [x + 0.14, 0.02], [x + 0.26, 0.06]]); stroke([[x - 0.17, 0.66], [x + 0.27, 0.66]], NAVY, t * 0.8); }
  for (const x of [2.68, 4.32]) { stroke(oval(x, 0.32, 0.24, 0.32)); stroke([[x + 0.27, 0.66], [x + 0.27, 0]]); }
  stroke([[3.08, 0.66], [3.22, 0], [3.48, 0.6], [3.7, 0], [3.94, 0.66]]);
  for (const [a, b] of [[0, 1.35], [0.16, 1.5], [0.34, 1.62]]) stroke([[a - 0.26, 0.5 + a], [a - 0.2, 0.86 + a * 0.7], [a + 0.04, 1.16 + a * 0.5], [a + 0.34, b]], TEAL, t * 0.95);
}

/** An end of the gate: stone piers and lintel, blue glass bent outwards between them; at the front, the way in below it */
function gateEnd(m, A, B, { from, open }) {
  const top = G + 22.4, head = G + 19.1, sill = open ? G + 7.6 : from, W = 14.6, n = 10, deep = open ? 6 : 2.6;
  pierced(m, A, B, from, top, [{ y: open ? G - 0.3 : sill, h: head - (open ? G - 0.3 : sill), n: 1, w: W, d: deep, fill: () => {} }]);
  const { L, P } = onWall(A, B), a = (L - W) / 2, b = a + W, bend = (s) => { const t = (s - L / 2) / (W / 2); return 0.5 + 1.75 * t * t; };
  for (let i = 0; i < n; i++) {
    const s = a + (W * i) / n, e = a + (W * (i + 1)) / n, u = [(s - a), (e - a)], h = head - sill, o = { color: [0.12, 0.215, 0.33], data: [W / n, h / 6, 0, 0.3], uvs: [[u[0], 0], [u[1], 0], [u[1], h], [u[0], h]] };
    m.quad('glass', P(s, sill, bend(s)), P(e, sill, bend(e)), P(e, head, bend(e)), P(s, head, bend(s)), o);
    m.quad('plain', P(s, sill, deep), P(e, sill, deep), P(e, sill, bend(e)), P(s, sill, bend(s)), { color: [0.13, 0.045, 0.025], data: [0.8, 0, 0.8, 0] });
  }
  for (const [s, f] of [[a / 2, 1], [L - a / 2, 1]]) for (const y of [10.25, 14.05, 17.8]) { const w = 0.42 * f; if (G + y - 1 > from) { pane(m, P, s - w, s + w, G + y - w, G + y + w, -0.03, { n: 1, lit: 0.6 }); sheet(m, 'plain', P, s - w - 0.09, s + w + 0.09, G + y - w - 0.09, G + y + w + 0.09, -0.02, PANEL); } }
  if (!open) return;
  // The recess: glass doors at the back, an orange beam across, two red columns
  pane(m, P, a, b, G - 0.3, G + 3.6, deep - 0.05, { n: 10, up: 2.6, lit: 0.8 });
  sheet(m, 'plain', P, a, b, G + 3.6, G + 5.2, deep - 0.06, ORANGE);
  pane(m, P, a, b, G + 5.2, sill, deep - 0.05, { n: 8, lit: 0.7 });
  const [x0, , z0] = P(a, 0, 3.4), [x1, , z1] = P(b, 0, 3.4);
  m.beam([x0, G + 4.55, z0], [x1, G + 4.55, z1], 0.7, 1.3, ORANGE);
  for (const s of [a + 1.95, b - 2.05]) { const [x, , z] = P(s, 0, 1.15); m.lathe(x, z, [[0.48, FOOT], [0.48, sill]], 14, { ...RED, smooth: true }); }
  // a small bay window, tilted out of the pier
  { const s = a / 2, q = (u, y, k) => P(s + u, G + y, k), f = [q(-0.95, 4, -0.15), q(0.95, 4, -0.15), q(0.95, 5.9, -0.85), q(-0.95, 5.9, -0.85)], r = [q(-0.95, 4, 0), q(0.95, 4, 0), q(0.95, 5.9, 0), q(-0.95, 5.9, 0)];
    m.quad('glass', ...f, { color: PANES, data: [0.95, 1.9, 0, 0.6], uvs: [[0, 0], [1.9, 0], [1.9, 2], [0, 2]] }); m.quad('plain', f[3], f[2], r[2], r[3], STEEL); m.quad('plain', r[0], f[0], f[3], r[3], STEEL); m.quad('plain', f[1], r[1], r[2], f[2], STEEL); m.quad('plain', r[0], r[1], f[1], f[0], STEEL); }
  wordmark(m, P, 0.75, G + 19.75, 1.42);
}

function gate(m) {
  const west = -57.6, east = -33.4, north = -29.6, south = 22.1, top = G + 22.4;
  const row = (n) => [9.2, 13, 16.8].map((y) => ({ y: G + y, h: 1.9, n, w: 1.6 }));
  gateEnd(m, [east, north], [west, north], { from: FOOT, open: true });
  gateEnd(m, [west, south], [east, south], { from: G + 9, open: false });
  pierced(m, [west, north], [west, south], FOOT, top, [{ y: G + 0.9, h: 2, n: 12, w: 1.6 }, { y: G + 5.4, h: 1.9, n: 12, w: 1.6 }, ...row(12)], { margin: 0.8 });
  pierced(m, [east, -14.3], [east, north], FOOT, top, [{ y: G - 0.3, h: 3.6, n: 3, w: 2.6, d: 1.6, fill: shaded }, { y: G + 5.4, h: 1.9, n: 3, w: 1.6 }, ...row(3)], { margin: 2 });
  m.wall([east, south], [east, -14.3], G + 20, top);
  const roof = rect(west, north, east, south);
  m.parapet(roof, top, 0.4, 0.5); m.flat(roof, top + 0.05, GRAVEL);
  screen(m, rect(-52.4, -13.4, -38.8, 20.4), top, G + 27.1);
  m.wall([west, south], [-52.9, south], FOOT, G + 9.1);
  // The canopy over the front: a shallow arch of copper on trusses of green steel
  const mid = -45.35, half = 8.25, z0 = -31.3, z1 = -25.9, n = 14, arc = (u) => G + 26.4 - 3 * (u / half) ** 2, t = 0.42;
  for (let i = 0; i < n; i++) {
    const u = -half + (2 * half * i) / n, v = -half + (2 * half * (i + 1)) / n, [a, b] = [mid + u, mid + v], [p, q] = [arc(u), arc(v)];
    m.quad('copper', [a, p, z1], [b, q, z1], [b, q, z0], [a, p, z0], { color: [0.045, 0.058, 0.048], data: [0.6, 0, 0, 0] });
    m.quad('plain', [a, p - t, z0], [b, q - t, z0], [b, q - t, z1], [a, p - t, z1], { ...STEEL, color: [0.09, 0.13, 0.105] });
    m.quad('plain', [b, q - t, z0], [a, p - t, z0], [a, p, z0], [b, q, z0], PANEL);
    m.quad('plain', [a, p - t, z1], [b, q - t, z1], [b, q, z1], [a, p, z1], PANEL);
  }
  for (const s of [-1, 1]) m.quad('plain', [mid + s * half, arc(half) - t, s > 0 ? z1 : z0], [mid + s * half, arc(half) - t, s > 0 ? z0 : z1], [mid + s * half, arc(half), s > 0 ? z0 : z1], [mid + s * half, arc(half), s > 0 ? z1 : z0], STEEL);
  for (const z of [z0 + 0.7, z1 - 0.8]) {
    const bar = (a, b, w = 0.3) => m.beam([mid + a[0], a[1], z], [mid + b[0], b[1], z], w, w, STEEL), low = G + 22.7, high = G + 24.4;
    for (const s of [-1, 1]) { bar([s * 5.6, z < -30 ? G + 21.2 : low], [s * 5.6, arc(5.6) - t], 0.36); bar([s * 5.6, high], [0, low], 0.24); bar([s * 5.6, high], [s * (half - 0.4), arc(half - 0.4) - t], 0.24); }
    bar([-5.6, low], [5.6, low]); bar([-5.6, high], [5.6, high], 0.22);
    m.lathe(mid, z, [[0, low - 0.35], [0.4, low - 0.1], [0.4, low + 0.25], [0, low + 0.5]], 8, { kind: 'plain', ...PANEL });
  }
  for (const u of [-5.6, 0, 5.6]) m.beam([mid + u, G + 22.7, z0 + 0.5], [mid + u, G + 22.7, z1], 0.24, 0.24, STEEL);
  // The glass hall between the gate and the offices
  for (const [A, B, y0] of [[[-25.5, -14.3], [east, -14.3], FOOT], [[east, south], [-25.5, south], G + 9]]) {
    const { L, P } = onWall(A, B), bands = [[G + 15.4, G + 16.3], [G + 19.4, G + 21]];
    pane(m, P, 0, L, y0, G + 15.4, 0, { n: 6, up: 1.27, color: [0.045, 0.06, 0.075], lit: 0.45 });
    pane(m, P, 0, L, G + 16.3, G + 19.4, 0, { n: 5, up: 1.55, color: [0.045, 0.06, 0.075], lit: 0.45 });
    for (const [a, b] of bands) sheet(m, 'plain', P, 0, L, a, b, -0.08, WHITE);
  }
  m.flat(rect(east, -14.3, -25.5, south), G + 21, GRAVEL);
}

/** Half a barrel lying along z, with its ends closed */
function vault(m, x0, x1, z0, z1, y0, rise, n = 16) {
  const cx = (x0 + x1) / 2, r = (x1 - x0) / 2, at = (i) => { const a = Math.PI * (1 - i / n); return { x: cx + r * Math.cos(a), y: y0 + rise * Math.sin(a), nx: Math.cos(a) / r, ny: Math.sin(a) / rise }; }, skin = { color: [0.115, 0.15, 0.135], data: [0.75, 0, 0, 0] };
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), k = (p) => { const l = Math.hypot(p.nx, p.ny); return [p.nx / l, p.ny / l, 0]; }, s = [(i * rise) / n * 2, ((i + 1) * rise) / n * 2];
    m.quad('copper', [a.x, a.y, z1], [b.x, b.y, z1], [b.x, b.y, z0], [a.x, a.y, z0], { ...skin, normals: [k(a), k(b), k(b), k(a)], uvs: [[z1, s[0]], [z1, s[1]], [z0, s[1]], [z0, s[0]]] });
    m.tri('plain', [cx, y0, z1 - 0.25], [b.x, b.y, z1 - 0.25], [a.x, a.y, z1 - 0.25], { color: [0.05, 0.055, 0.052], data: [0.8, 0, 0, 0] });
    m.tri('plain', [cx, y0, z0 + 0.25], [a.x, a.y, z0 + 0.25], [b.x, b.y, z0 + 0.25], { color: [0.05, 0.055, 0.052], data: [0.8, 0, 0, 0] });
  }
}

function wings(m) {
  // Behind the gate: the wing with the west entrance, bowed and glazed towards the lawn on the east
  const top = G + 9.2, bow = [[-7.4, 55.4], [-7.5, 53.2], [-5.9, 50], [-4.8, 46.5], [-3.9, 43], [-3.7, 39.3], [-3.8, 35.1], [-4.7, 30.9], [-5.6, 27.6], [-7.3, 24.7], [-7.3, 22.6]];
  for (let i = 0; i + 1 < bow.length; i++) {
    const L = Math.hypot(bow[i + 1][0] - bow[i][0], bow[i + 1][1] - bow[i][1]);
    pierced(m, bow[i], bow[i + 1], FOOT, top, L > 2.6 ? [{ y: G + 0.7, h: 6.3, n: 1, w: L - 0.7, fill: (...a) => pane(...a.slice(0, 7), { n: 2, up: 2.1, lit: 0.5 }) }] : []);
  }
  m.flat([[-53, 22.1], [-53, 55.1], ...bow], top, GRAVEL);
  for (const [z0, z1] of [[22.1, 29.6], [47.7, 55.1]]) {
    pierced(m, [-53, z0], [-53, z1], FOOT, G + 8.3, [{ y: G + 0.7, h: 1.5, n: 1, w: 3 }, { y: G + 5.6, h: 2.6, n: 1, w: z1 - z0 - 0.7, fill: (...a) => pane(...a.slice(0, 7), { n: 5, up: 1.3, color: [0.05, 0.095, 0.075], lit: 0.5 }) }]);
    m.box(-52.3, (z0 + z1) / 2, 0.85, (z1 - z0) / 2, G + 8.3, G + 10, { ...BROWN, bottom: true });
  }
  // The entrance: two stone pylons, glass between them, and an orange canopy on two columns
  for (const [z0, z1] of [[29.5, 34.8], [43, 47.7]]) {
    pierced(m, [-54.6, z0], [-54.6, z1], FOOT, G + 11, [{ y: G + 5.7, h: 3.2, n: 1, w: 1.5, d: 0.25, fill: (...a) => pane(...a.slice(0, 7), { n: 1, up: 0.8, color: [0.06, 0.12, 0.09], lit: 0.5 }) }]);
    m.wall([-54.6, z1], [-49.5, z1], FOOT, G + 11); m.wall([-49.5, z0], [-54.6, z0], FOOT, G + 11); m.wall([-49.5, z1], [-49.5, z0], top, G + 11);
    m.flat(rect(-54.6, z0, -49.5, z1), G + 11, { color: COPING, data: [0.9, 0, 0, 0] });
  }
  const { L, P } = onWall([-53.3, 34.8], [-53.3, 43]);
  pane(m, P, 0, L, FOOT, G + 4.6, 0, { n: 8, up: 2.2, lit: 0.85 }); pane(m, P, 0, L, G + 5.3, G + 8.7, 0, { n: 8, up: 1.7, color: [0.05, 0.1, 0.08], lit: 0.8 });
  for (const s of [2.4, L / 2, L - 2.4]) sheet(m, 'plain', P, s - 0.09, s + 0.09, FOOT, G + 3.5, -0.05, WHITE);
  sheet(m, 'plain', P, 2.4, L - 2.4, G + 3.4, G + 3.55, -0.05, WHITE);
  m.wall([-53.3, 34.8], [-53.3, 43], G + 8.7, G + 11.05, BROWN);
  const brow = [[-53.4, 34.8], [-53.4, 43], [-54.75, 43], [-55.7, 41.1], [-56.05, 39], [-55.7, 36.8], [-54.75, 34.8]];
  m.prism(brow, G + 4.6, G + 5.35, ORANGE); m.flat(brow, G + 4.6, { ...ORANGE, color: [0.4, 0.16, 0.04] });
  for (const z of [36.3, 41.5]) m.lathe(-55, z, [[0.3, FOOT], [0.3, G + 4.6]], 12, { ...ORANGE, smooth: true });
  for (let i = 2; i + 1 < brow.length; i++) for (const y of [5.6, 5.85, 6.1, 6.4]) m.beam([brow[i][0] + 0.15, G + y, brow[i][1]], [brow[i + 1][0] + 0.15, G + y, brow[i + 1][1]], 0.05, 0.05, STEEL);
  const base = rect(-53.3, 31, -41.6, 46.4);
  m.prism(base, G + 9, G + 11, { ...BROWN, top: false });
  m.slope(base, G + 11, rect(-49.6, 36.8, -45, 40.9), G + 15.1, { ...BROWN, cap: {} });
  { const q = onWall([-54.6, 43], [-54.6, 47.7]).P; wordmark(m, q, 0.35, G + 9.35, 0.85); }
  // The council chamber
  m.lathe(-30, 41, [[10.6, top], [10.6, G + 16], [10.2, G + 16.3], [0.05, G + 16.8]], 36, { ...BROWN, smooth: false });

  // The wing on Lisgar Street, a barrel vault on its west side, and white ducts bending into it
  const low = G + 10.4, side = { y: G + 5.6, h: 1.9, w: 2.4 }, foot = { y: G + 1.2, h: 2.2, w: 2.4 }, r = (n) => [{ ...foot, n }, { ...side, n }];
  const south = [[-54.9, 80.1], [-36.4, 80.1], [-36.3, 75.1], [-26.2, 75.2], [-26.2, 87.4], [-17.7, 87.5]], bay = [[-17.7, 87.5], [-13.7, 90.2], [-9.3, 91], [-5.9, 90.4], [-1.6, 87.7]];
  pierced(m, [-54.9, 55.1], [-54.9, 80.1], FOOT, low, [{ ...foot, n: 5, w: 1.5 }, { y: G + 7.8, h: 1, n: 5, w: 1 }]);
  for (let i = 0; i + 1 < south.length; i++) pierced(m, south[i], south[i + 1], FOOT, low, r(Math.max(1, Math.round(Math.hypot(south[i + 1][0] - south[i][0], south[i + 1][1] - south[i][1]) / 4.6))));
  for (let i = 0; i + 1 < bay.length; i++) { const w = Math.hypot(bay[i + 1][0] - bay[i][0], bay[i + 1][1] - bay[i][1]) - 0.6; pierced(m, bay[i], bay[i + 1], FOOT, low, [{ y: G + 0.7, h: 7.2, n: 1, w, fill: (...a) => pane(...a.slice(0, 7), { n: 3, up: 1.8, lit: 0.5 }) }]); }
  pierced(m, [-1.6, 87.7], [1.8, 87.7], FOOT, low, []);
  pierced(m, [1.8, 87.7], [2, 55.4], FOOT, low, r(7));
  m.wall([-52.9, 55.1], [-54.9, 55.1], FOOT, low); m.wall([2, 55.4], [-7.4, 55.4], FOOT, low); m.wall([-7.4, 55.4], [-54.9, 55.1], top - 0.2, low);
  const roof = [[-54.9, 55.1], ...south.slice(0, 5), ...bay, [1.8, 87.7], [2, 55.4]];
  m.flat(roof, low, GRAVEL);
  vault(m, -53.8, -37.2, 55.3, 79.8, low, 5.9);
  m.roof(rect(-17.5, 67.6, -3.5, 82.4), low, [-10.5, 74.9], [-10.5, 75.1], G + 16.4, BROWN);
  for (const x of [-52, -50.4, -48.8, -47.2]) m.tube([[x, top, 52.6], [x, G + 11.8, 52.6], [x, G + 12.6, 52.9], [x, G + 13, 53.6], [x, G + 13.05, 55.8]], Array(5).fill(0.62), 10, { ...WHITE, up: [1, 0, 0] });
}

export function buildCityHall() {
  const m = new LandmarkModel('Ottawa City Hall', CITY_HALL_FRAME);
  m.style.stone = { ...LIMESTONE };
  m.style.trim = COPING;
  m.rooms = 0;
  offices(m); gate(m); bellTower(m); wings(m);
  return m;
}
