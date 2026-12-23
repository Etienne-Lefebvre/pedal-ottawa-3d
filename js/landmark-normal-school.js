import { LandmarkModel, WINDOW, inset, rect } from './landmark-kit.js';
import { ironTip } from './landmark-gothic.js';
import { CITY_HALL_FRAME } from './landmark-city-hall.js';

// City Hall's Heritage Building on Elgin Street, built in 1875 as the Ottawa Normal School: grey limestone under slate,
// a middle pavilion with a belfry, gabled ends with small spires, and a long wing behind, joined to City Hall by a
// glass bridge.
//
// The outline is OpenStreetMap's; the walls' and roofs' heights are the federal 1 m surface survey's. The spires are too
// thin for it: theirs, the windows and the ornament follow openly licensed photographs (tools/data/landmark-photos.md).
// The court on the north side is on none of them up close, so its windows are assumed.

const G = 29.1, FOOT = 26;
const LIMESTONE = { color: [0.19, 0.176, 0.155], data: [0.3, 0.62, 0.12, -0.35] }, DRESSED = [0.285, 0.268, 0.235];
const SLATE = { kind: 'stone', color: [0.098, 0.116, 0.111], data: [0.26, 0.34, 0.08, 0.35] }, LEAD = { color: [0.075, 0.1, 0.099], data: [0.5, 0, 0.1, 0] };
const { RECT, ROUND, POINTED, LOUVRE, PORTAL, ROSE } = WINDOW, WHITE = { kind: 'plain', color: [0.55, 0.55, 0.52], data: [0.7, 0, 0, 0] };

/** A stretch of wall from A to B (seen from outside, A on the left): round-headed windows above the string course and
 *  square ones below it, at these distances along the wall (or [distance, width]); `flat`: square ones above too */
function side(m, A, B, eave, upper, lower, { flat = false } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
  m.facade(A, B, FOOT, eave, { n: 0, strings: [[G + 6.45, 0.3, 0.14], [G + 1.1, 0.3, 0.2]] });
  const at = (s) => [A[0] + ux * s, A[1] + uz * s, -uz, ux], each = (list, y, h, style, w0) => { for (const e of list) { const [s, w = w0] = [e].flat(); m.window(...at(s), y, w, h, style, { lights: 2 }); } };
  each(upper, G + 6.95, flat ? 2.9 : 3.1, flat ? RECT : ROUND, 1.55);
  each(lower, G + 1.95, 3.15, RECT, 1.6);
  if (L > 1) m.corbels(A, B, eave - 0.85, { h: 0.85, d: 0.3, pitch: 0.6 });
}
const evenly = (L, n, from = 0) => Array.from({ length: n }, (_, i) => from + (L * (i + 0.5)) / n);

/** A gabled bay standing `d` out of a wall, its roof running back into the one behind; the door or a pair of windows
 *  below, a window with tracery above, a roundel in the gable */
function gable(m, x, z, nx, nz, { w = 4.6, d = 0.75, shoulder, apex, back, door = false }) {
  const tx = nz, tz = -nx, a = w / 2, at = (u, y, k) => [x + tx * u + nx * k, y, z + tz * u + nz * k], trim = { color: m.style.trim }, f = [x + nx * d, z + nz * d];
  m.quad('stone', at(-a, FOOT, d), at(a, FOOT, d), at(a, shoulder, d), at(-a, shoulder, d)); m.tri('stone', at(-a, shoulder, d), at(a, shoulder, d), at(0, apex, d));
  m.quad('stone', at(a, FOOT, d), at(a, FOOT, -0.5), at(a, shoulder, -0.5), at(a, shoulder, d)); m.quad('stone', at(-a, FOOT, -0.5), at(-a, FOOT, d), at(-a, shoulder, d), at(-a, shoulder, -0.5));
  m.quad('stone', at(a + 0.1, shoulder - 0.1, d - 0.1), at(a + 0.1, shoulder - 0.1, -back), at(0, apex, -back), at(0, apex, d - 0.1), SLATE);
  m.quad('stone', at(-a - 0.1, shoulder - 0.1, -back), at(-a - 0.1, shoulder - 0.1, d - 0.1), at(0, apex, d - 0.1), at(0, apex, -back), SLATE);
  for (const s of [-1, 1]) { m.beam(at(s * (a + 0.12), shoulder - 0.25, d), at(0, apex + 0.1, d), 0.42, 0.34, { kind: 'stone', ...trim }); m.box(...[at(s * a, 0, d - 0.15)].map((p) => [p[0], p[2]])[0], 0.42, 0.42, shoulder - 1.6, shoulder + 0.35, { bottom: true, ...trim }); }
  for (const y of [G + 6.45, G + 1.1]) if (!door || y > G + 2) m.box(f[0], f[1], nx ? 0.14 : a + 0.1, nx ? a + 0.1 : 0.14, y, y + 0.3, { bottom: true, ...trim });
  const on = (u, y, ...o) => { const [px, , pz] = at(u, 0, d); m.window(px, pz, nx, nz, y, ...o); };
  if (door) { on(0, G + 0.1, 3.7, 5.7, PORTAL); on(0, G + 7.1, 2, 4, ROUND, { lights: 2 }); } else { for (const u of [-0.95, 0.95]) on(u, G + 1.95, 1.5, 3.15, RECT, { lights: 2 }); on(0, G + 6.9, 2.3, 3.6, POINTED, { lights: 2 }); }
  on(0, shoulder + 0.2, 1.4, 1.4, door ? ROSE : LOUVRE);
  const tip = at(0, 0, d - 0.1); ironTip(m, tip[0], tip[2], apex, apex + 2.4);
}

/** A stone spike on the corner of a pavilion */
const spike = (m, x, z, eave) => { m.box(x, z, 0.45, 0.45, eave - 0.9, eave + 0.4, { color: m.style.trim, bottom: true }); m.lathe(x, z, [[0.66, eave + 0.4], [0.06, eave + 2.6]], 4, { phase: Math.PI / 4, color: m.style.trim }); };

/** An eight-sided belfry of lead with an open stage, and a spire flaring out over it */
function belfry(m, x, z, r, y0, sill, spring, tip, iron) {
  const phase = Math.PI / 8, lead = { kind: 'copper', phase, ...LEAD }, k = Math.cos(phase);
  m.lathe(x, z, [[r * 1.12, y0], [r * 1.12, sill], [r, sill + 0.15], [r, spring], [r * 1.32, spring + r * 0.12], [r * 0.95, spring + r * 0.75], [0.06, tip]], 8, lead);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
    m.window(x + nx * r * k, z + nz * r * k, nx, nz, sill + 0.2, r * 0.66, spring - sill - 0.25, LOUVRE, { color: LEAD.color, lit: false });
    if (r > 1.2) { // (little gables round the foot of the spire)
      const p = (u, y, d) => [x + nx * d - nz * u, y, z + nz * d + nx * u], g = r * 0.34, o = r * 1.24, y = spring + r * 0.1;
      m.tri('copper', p(g, y, o), p(-g, y, o), p(0, y + g * 2.4, o), LEAD);
      m.tri('copper', p(-g, y, o), p(-g, y, o - r * 0.5), p(0, y + g * 2.4, o), LEAD); m.tri('copper', p(g, y, o - r * 0.5), p(g, y, o), p(0, y + g * 2.4, o), LEAD);
    }
  }
  ironTip(m, x, z, tip - 0.3, iron);
}

/** Small three-cornered vents on a slope: x, z a point on it at height y, facing (nx, nz) */
function vent(m, x, z, nx, nz, y, s = 0.75) {
  const p = (u, h, d) => [x + nz * u + nx * d, y + h, z - nx * u + nz * d];
  m.tri('stone', p(-s, 0, 0.35), p(s, 0, 0.35), p(0, s * 1.7, 0.35), { color: [0.06, 0.062, 0.06], data: [0.2, 3, 0, 1] });
  m.tri('stone', p(s + 0.12, -0.1, 0.42), p(s * 0.5, s * 0.9, -1.6), p(0, s * 1.95, 0.42), SLATE); m.tri('stone', p(-s * 0.5, s * 0.9, -1.6), p(-s - 0.12, -0.1, 0.42), p(0, s * 1.95, 0.42), SLATE);
}

export function buildNormalSchool() {
  const m = new LandmarkModel('City Hall Heritage Building', CITY_HALL_FRAME), W = -161.5, E = -145.7, N = 45.2, S = 87.9, eave = G + 11.7;
  m.style.stone = { ...LIMESTONE }; m.style.trim = DRESSED; m.style.copper = { ...LEAD };
  const hip = (x0, z0, x1, z1, y0, R, T, y1) => m.roof(rect(x0 - 0.35, z0 - 0.35, x1 + 0.35, z1 + 0.35), y0, R, T, y1, SLATE), crest = (A, B, y) => m.cresting([A, B], y, 0.6, { closed: false, posts: 1.6 });
  const chimney = (x, z, y1 = G + 16.6) => m.chimney(x, z, 0.55, 0.95, G + 11, y1, { pots: 0, color: DRESSED });

  // --- The front on Elgin Street (it looks west) ---
  side(m, [W, N], [W, 58.4], eave, [1.9, 3.7, 5.5, 8.3, 10.3, 12.2], [2.6, 4.8, 8.3, 11.6]);
  side(m, [W, 73.8], [W, S], eave, [1.6, 3.6, 5.6, 8.6, 10.4, 12.2], [1.8, 5.2, 9.3, 11.5]);
  // its two ends, each with a gable, a porch and a small spire
  for (const [z, n, dir] of [[N, -1, 1], [S, 1, -1]]) {
    const A = n < 0 ? [E, z] : [W, z], B = n < 0 ? [W, z] : [E, z], x = -153.6, back = z + dir * 9.4, ridge = z + dir * 4.2;
    side(m, A, B, eave, [2.2, 13.5], [2.2, 13.5]);
    hip(W, Math.min(z, back), E, Math.max(z, back), eave, [-156.9, ridge], [-150.3, ridge], G + 17);
    gable(m, x, z, 0, n, { shoulder: eave + 0.6, apex: G + 16.3, back: 3.6 });
    crest([-156.8, ridge], [-150.4, ridge], G + 17);
    belfry(m, x, ridge - dir * 0.6, 0.85, G + 14.6, G + 17.1, G + 18.6, G + 22, G + 23.6);
    for (const c of [W, E]) spike(m, c + (c === W ? 0.1 : -0.1), z + dir * 0.1, eave);
    for (const u of [-1, 1]) vent(m, W + 1.75, ridge + u * 1.9 + dir * 0.4, -1, 0, eave + 1.9);
    // the porch, a lean-to over a round door
    const px = -157.3, out = z + n * 2.3, p = rect(px - 1.7, Math.min(z, out), px + 1.7, Math.max(z, out)), q = [[px - 1.7, out], [px + 1.7, out]];
    m.prism(p, FOOT, G + 3.7, { top: false });
    m.window(px, out, 0, n, G + 0.05, 1.9, 3.1, PORTAL);
    m.quad('stone', ...(n > 0 ? [[q[0][0] - 0.25, G + 3.55, out + 0.3], [q[1][0] + 0.25, G + 3.55, out + 0.3], [q[1][0] + 0.25, G + 5.9, z], [q[0][0] - 0.25, G + 5.9, z]] : [[q[1][0] + 0.25, G + 3.55, out - 0.3], [q[0][0] - 0.25, G + 3.55, out - 0.3], [q[0][0] - 0.25, G + 5.9, z], [q[1][0] + 0.25, G + 5.9, z]]), SLATE);
    for (const u of [-1.7, 1.7]) { const t = [[px + u, G + 3.7, z], [px + u, G + 3.7, out], [px + u, G + 5.8, z]]; m.tri('stone', ...((u > 0) === (n > 0) ? [t[1], t[0], t[2]] : t)); }
  }
  // the range between them
  m.roof(rect(W - 0.35, 50, E + 0.35, 83), eave, [-153.6, 50.1], [-153.6, 82.9], G + 15.2, SLATE);
  crest([-153.6, 53], [-153.6, 80], G + 15.2);
  for (const z of [56.8, 76]) chimney(-155.6, z);

  // the middle pavilion under its steep roof, the door in its gable, and the great belfry
  const X = -163.5, top = eave + 0.8;
  side(m, [X, 58.4], [X, 73.8], top, [1.7, 3.4, 12, 13.7], [[1.8, 1.15], [3.3, 1.15], [12.1, 1.15], [13.6, 1.15]]);
  side(m, [W + 6, 58.4], [X, 58.4], top, [], []); side(m, [X, 73.8], [W + 6, 73.8], top, [], []);
  m.prism(rect(X + 0.1, 58.5, -149.6, 73.7), eave - 0.5, top, { top: false });
  const crown = rect(X + 3.9, 61.9, -152.9, 70.2);
  m.slope(rect(X - 0.35, 58.05, -149.3, 74.05), top, crown, G + 17.3, { ...SLATE, cap: { color: LEAD.color } });
  m.cresting(crown, G + 17.3, 0.8, { posts: 1.7 });
  gable(m, X, 66.1, -1, 0, { w: 5, shoulder: top + 0.5, apex: G + 18, back: 5, door: true });
  for (const z of [58.5, 73.7]) spike(m, X + 0.1, z, top);
  for (const z of [61.4, 70.8]) vent(m, X + 1.5, z, -1, 0, top + 1.5, 0.65);
  belfry(m, -156.3, 66.05, 1.85, G + 16.9, G + 18.3, G + 23.2, G + 31, G + 33);

  // --- The wing behind ---
  const link = (x0, x1, z0, z1, e, ridge, n) => {
    const L = x1 - x0, w = [2.6];
    side(m, [x1, z0], [x0, z0], e, evenly(L, n).map((s) => [s, ...w]), evenly(L, n).map((s) => [s, 2.2]), { flat: true });
    side(m, [x0, z1], [x1, z1], e, evenly(L, n).map((s) => [s, ...w]), evenly(L, n).map((s) => [s, 2.2]), { flat: true });
    const z = (z0 + z1) / 2;
    m.roof(rect(x0 - 2, z0 - 0.35, x1 + 2, z1 + 0.35), e, [x0 - 1.9, z], [x1 + 1.9, z], ridge, SLATE);
    crest([x0, z], [x1, z], ridge);
  };
  side(m, [-132.6, 59.4], [E, 59.4], eave, evenly(13, 4), evenly(13, 4));
  side(m, [E, 76.4], [-133.5, 76.4], eave, evenly(12, 4), evenly(12, 4));
  side(m, [E, 59.4], [E, N], eave, evenly(13, 4, 0.6), evenly(13, 4, 0.6)); side(m, [E, S], [E, 76.4], eave, evenly(11.5, 3), evenly(11.5, 3));
  m.slope(rect(-150, 59.05, -132.2, 76.75), eave, rect(-150, 64, -137.2, 71.8), G + 16.8, { ...SLATE, cap: { color: LEAD.color } });
  side(m, [-132.6, 56.4], [-132.6, 59.4], G + 11, [1.5], [1.5]);
  m.prism(rect(-134, 57, -132.7, 76.4), G + 10, eave, { top: false });
  link(-132.6, -124.4, 56.4, 76.5, G + 11, G + 14.6, 2);
  link(-104.6, -90, 55.6, 76.4, G + 11, G + 15.3, 4);
  for (const [x0, x1, z0, z1, e, y1, tip, gabled] of [[-124.4, -104.4, 52.3, 80, eave + 0.3, G + 16.8, G + 24, false], [-90, -72.8, 52.5, 79.9, eave, G + 18.4, G + 23.6, true]]) {
    const L = x1 - x0, x = (x0 + x1) / 2, rows = gabled ? [2, 4.6, L - 4.6, L - 2] : evenly(L, 6);
    side(m, [x1, z0], [x0, z0], e, rows, rows); side(m, [x0, z1], [x1, z1], e, rows, rows);
    side(m, [x0, z0], [x0, z1], e, [], []); side(m, [x1, z1], [x1, z0], e, gabled ? evenly(z1 - z0, 7) : [], gabled ? evenly(z1 - z0, 7) : []);
    hip(x0, z0, x1, z1, e, [x, z0 + 7.5], [x, z1 - 7.5], y1);
    crest([x, z0 + 7.5], [x, z1 - 7.5], y1);
    if (gabled) { gable(m, x, z0, 0, -1, { shoulder: e + 0.6, apex: G + 16, back: 6 }); gable(m, x, z1, 0, 1, { shoulder: e + 0.6, apex: G + 16, back: 6 }); }
    belfry(m, x, 66, 0.95, y1 - 1.2, y1 + 0.5, y1 + 2, tip, tip + 1.7);
    for (const cx of [x0 + 0.1, x1 - 0.1]) for (const cz of [z0 + 0.1, z1 - 0.1]) spike(m, cx, cz, e);
    for (const z of [60, 72.4]) { chimney(x0 + 1.2, z, y1 - 0.3); chimney(x1 - 1.2, z, y1 - 0.3); }
    for (const z of [62, 70]) for (const n of [-1, 1]) vent(m, x + n * (L / 2 - 2.6), z, n, 0, e + (y1 - e) * 0.27, 0.65);
  }
  // the timber porch in the corner of the last pavilion
  { const x = -92.2, z0 = 76.4, z1 = 79.6, wood = { kind: 'plain', color: [0.035, 0.03, 0.026], data: [0.8, 0, 0, 0] };
    for (const s of [-1, 1]) { for (const z of [z0 + 0.3, z1]) m.box(x + s * 1.55, z, 0.13, 0.13, FOOT, G + 3, wood); m.beam([x + s * 1.9, G + 2.8, z1 + 0.2], [x, G + 5, z1 + 0.2], 0.16, 0.3, wood); }
    m.quad('stone', [x + 2, G + 2.7, z1 + 0.35], [x + 2, G + 2.7, z0], [x, G + 5.05, z0], [x, G + 5.05, z1 + 0.35], SLATE); m.quad('stone', [x - 2, G + 2.7, z0], [x - 2, G + 2.7, z1 + 0.35], [x, G + 5.05, z1 + 0.35], [x, G + 5.05, z0], SLATE);
    m.window(x, z0, 0, 1, G + 0.05, 1.9, 2.9, WINDOW.DOOR); }
  // the low terrace by the garage ramp
  m.prism(rect(-145.7, 76.4, -135.3, 87.8), FOOT, G + 1.2, { top: { color: [0.36, 0.34, 0.3], data: [1.2, 1.2, 0, 0.4] } });
  return m;
}

/** The glass bridge between it and City Hall */
export function buildCityHallBridge() {
  const m = new LandmarkModel('City Hall bridge', CITY_HALL_FRAME);
  const x0 = -72.9, x1 = -54.6, z0 = 72.9, z1 = 78.3, floor = G + 4, sill = G + 4.9, head = G + 6.9, glass = { kind: 'glass', color: [0.07, 0.085, 0.08], data: [1.5, 1.1, 0, 0.4] };
  m.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, floor, sill, { ...WHITE, bottom: true });
  m.wall([x0, z1], [x1, z1], sill, head, glass); m.wall([x1, z0], [x0, z0], sill, head, glass);
  const mid = (z0 + z1) / 2, r = (z1 - z0) / 2, n = 6, arc = (i) => { const a = (Math.PI * i) / n; return [mid + r * Math.cos(a), head + 1.1 * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const [za, ya] = arc(i), [zb, yb] = arc(i + 1); m.quad('glass', [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], glass); }
  for (const x of [-69.6, -63.6, -57.6]) {
    m.box(x, mid, 0.35, 1.5, FOOT, floor, WHITE);
    m.solidWall(...m.world(x, mid - 1.5), ...m.world(x, mid + 1.5), G - 1, floor, 0.35);
  }
  return m;
}
