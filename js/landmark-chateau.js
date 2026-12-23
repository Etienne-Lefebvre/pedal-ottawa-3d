import { LandmarkModel, WINDOW, inset, ngon, outward, rect } from './landmark-kit.js';

// The Château Laurier: pale limestone walls under steep copper roofs, around a courtyard beside the locks.
//
// Outline: OpenStreetMap. Eaves, ridges, towers and the two canted bays of the entrance front: the federal 1 m surface
// survey, read in the building's own axes (x along the canal wing towards the north-west, z away from the canal). The
// storeys, dormers, turrets, oriels and the porch follow openly licensed photographs of the hotel, simplified; the sides
// towards the courtyard, which none of them shows, are kept plain. Its terraces are js/landmark-terrace.js.

export const CHATEAU_FRAME = { ox: -165, oz: -455, ux: -0.747, uz: -0.665 };
export const LIMESTONE = { color: [0.272, 0.256, 0.219], data: [0.5, 1.15, 0.3, 0.74] }, LIMESTONE_TRIM = [0.35, 0.33, 0.285];
// The roofs: most of the copper is dark brown or grey, one pavilion is green
const BROWN = [0.075, 0.05, 0.04], GREY = [0.066, 0.06, 0.05], MOSS = [0.085, 0.1, 0.078], GREEN = [0.12, 0.215, 0.158], GUTTER = [0.04, 0.095, 0.07];
const SHADE = [0.11, 0.1, 0.085]; // (the wall between the corbels)
const IRON = { kind: 'plain', color: [0.02, 0.022, 0.022], data: [0.5, 0.4, 0, 0] };

const FOOT = 20; // (below the ground on the canal's side)
const LEDGE = 39.3, STOREY = 3.95, WING = 58.3, TALL = WING + STOREY; // the ledge over the ground floor; the eaves of the wings, and of the pavilions, a storey higher
const { RECT, ROUND, SEGMENTAL, SHOPFRONT, LATTICE, CORBELS } = WINDOW;

// The entrance front's own axes: s to the right along it, t outwards
const S = (s, t) => [-0.297 * s - 0.955 * t, 0.955 * s - 0.297 * t];

/** How far a roof has risen `d` metres in from the eaves, and the way back */
const slope = (lean) => ({ up: (d) => d * lean, to: (y) => y / lean });
const bell = (d0, y0, lean) => ({ up: (d) => (d < d0 ? (d * y0) / d0 : y0 + (d - d0) * lean), to: (y) => (y < y0 ? (y * d0) / y0 : d0 + (y - y0) / lean) });

export function buildChateau() {
  const m = new LandmarkModel('Château Laurier', CHATEAU_FRAME);
  m.style.stone = LIMESTONE;
  m.style.trim = LIMESTONE_TRIM;
  m.style.copper = { color: GREY, data: [0.62, 0, 0.06, 0] };

  const sash = (b, u, y, w = 1.25, h = 2.15, out = 0.06, lights = 1) => m.window(b.x + b.nz * u, b.z - b.nx * u, b.nx, b.nz, y, w, h, RECT, { lights, out });
  const pair = (b, y, out, w = 1.2, h = 2.15, gap = 2.05) => { for (const k of [-1, 1]) sash(b, (k * gap) / 2, y, w, h, out); };

  // A stone gable standing on the wall in front of the roof, with a cross on top; the big ones carry tracery and knobs
  const gable = (b, eave, roof, big) => {
    const w = big ? 3.3 : 2, spring = eave + (big ? 1.7 : 1.1), rise = big ? 3.7 : 2.5, out = 0.56, foot = eave - 1.75;
    const at = (u, y, d) => [b.x + b.nz * u + b.nx * d, y, b.z - b.nx * u + b.nz * d], trim = { color: m.style.trim, data: m.style.stone.data };
    m.dormer(b.x + b.nx * out, b.z + b.nz * out, b.nx, b.nz, foot, w, spring - foot, rise, roof.to(spring - eave + rise * 0.8) + out, { style: null, sides: 'stone', roof: GREY, front: m.style.stone.color });
    for (const k of [-1, 1]) {
      m.beam(at(k * (w / 2 + 0.12), spring - 0.12, out), at(0, spring + rise + 0.2, out), 0.34, 0.26, { kind: 'stone', ...trim });
      if (big) for (const f of [0.22, 0.45, 0.68]) { const [x, y, z] = at(k * (w / 2 + 0.2) * (1 - f), spring + rise * f + 0.18, out); m.box(x, z, 0.13, 0.13, y - 0.12, y + 0.2, { ...trim, rot: b.rot }); }
      if (big) { const [x, , z] = at(k * (w / 2 + 0.05), 0, out - 0.05); m.pinnacle(x, z, foot + 0.3, spring + 0.7, spring + 2, 0.17, { rot: b.rot, color: m.style.trim }); }
    }
    const [x, y, z] = at(0, spring + rise + 0.1, out);
    m.lathe(x, z, [[0.12, y], [0.1, y + 0.4], [0.24, y + 0.6], [0.1, y + 0.8], [0.2, y + 0.98], [0, y + 1.35]], 4, trim);
    if (big) {
      pair(b, eave - 1.35, out + 0.06, 1.05, 2.15, 1.3);
      for (const k of [-1, 1]) m.window(b.x + b.nz * k * 0.65, b.z - b.nx * k * 0.65, b.nx, b.nz, eave + 0.86, 1, 0.55, LATTICE, { out: out + 0.05, lit: false });
      m.window(b.x, b.z, b.nx, b.nz, spring + 0.25, 1.5, 1.9, WINDOW.BLIND, { out: out + 0.05, lit: false });
    } else sash(b, 0, eave - 1.35, 1.15, 2.15, out + 0.06);
  };

  // A dormer all of copper standing `d` metres into the roof
  const metal = (b, u, eave, roof, d, w, h, rise, lights, color) => {
    const y = eave + roof.up(d) - 0.08, x = b.x + b.nz * u - b.nx * d, z = b.z - b.nx * u - b.nz * d;
    m.hipDormer(x, z, b.nx, b.nz, y, w, h, rise, roof.to(y + h + rise * 0.7 - eave) - d + 0.1, { lights, color, trim: [0.3, 0.28, 0.24] });
  };

  // A canted bay hanging on the wall, its front with a pair of windows (or one), under a pierced parapet
  const oriel = (b, y0, y1, sills, single) => {
    const plan = [[-2.2, 0], [-1.35, 1.25], [1.35, 1.25], [2.2, 0]], at = ([u, d], k = 1) => [b.x + b.nz * u * k + b.nx * d * k, b.z - b.nx * u * k + b.nz * d * k];
    const p = plan.map((q) => at(q)), small = plan.map((q) => at(q, 0.35));
    m.slope([...p, at([0, -0.4])], y0, [...p, at([0, -0.4])], y1, { kind: 'stone', cap: { color: m.style.trim } });
    m.slope([...small, at([0, -0.4])], y0 - 1.7, [...p, at([0, -0.4])], y0, { kind: 'stone', color: m.style.trim });
    for (let i = 0; i < 3; i++) {
      const A = p[i], B = p[i + 1], [q] = m.bays(A, B, { n: 1 });
      for (const y of [y0 - 0.12, y1 - 0.2]) m.box(q.x, q.z, q.width / 2 + 0.06, 0.12, y, y + 0.26, { rot: q.rot, bottom: true, color: m.style.trim });
      for (const y of sills) if (i === 1 && !single) pair(q, y, 0.06, 0.95, 2.1, 1.25); else sash(q, 0, y, i === 1 ? 1.3 : 0.8, 2.1);
      m.strip(A, B, y1, 0.85, LATTICE, { both: true });
      m.box(q.x, q.z, q.width / 2 + 0.05, 0.14, y1 + 0.8, y1 + 1, { rot: q.rot, bottom: true, color: m.style.trim });
    }
  };

  /**
   * One wall of the hotel from A to B: the ground floor and its ledge, storeys of windows, the parapet carried on
   * corbels, the storey above it, and the gables and dormers along the eaves. One letter per bay: G a pair of windows
   * under a big gable, O the same with an oriel, p a pair and g one window under a small gable, s one window, - a pair,
   * both without a gable, A the arched window with the green grille.
   */
  const front = (A, B, eave, plan, { foot = FOOT, margin = 1.2, roof = slope(1.19), ground = true, color = GREY, upper = [], slits = false, single = false, first = null, trim = true } = {}) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, rot = Math.atan2(B[1] - A[1], B[0] - A[0]), D = 0.42;
    const mid = (d) => [(A[0] + B[0]) / 2 + nx * d, (A[1] + B[1]) / 2 + nz * d], mid2 = (k) => { const [x, z] = mid(0.02); return [x + (k * nz * L) / 2, z - (k * nx * L) / 2]; }, band = (y, h, d, o) => m.box(...mid(d / 2), L / 2 + d * 0.97, d / 2, y, y + h, { rot, bottom: true, ...o });
    const bays = m.bays(A, B, { n: plan.length, margin }), sills = [];
    for (let y = eave - 1.3 - STOREY; y > Math.max(LEDGE + 0.8, foot); y -= STOREY) sills.push(y);
    m.wall(A, B, foot, eave - 1.9);
    m.strip(A, B, eave - 2.95, 0.98, CORBELS, { out: D - 0.02, pitch: 0.92 });
    m.wall(mid2(-1), mid2(1), eave - 2.7, eave - 1.95, { color: SHADE });
    band(eave - 2, 1.98, D);
    band(eave - 2.02, 0.16, D + 0.08, { color: m.style.trim });
    if (foot < LEDGE) { band(LEDGE - 0.35, 0.35, 0.3, { color: m.style.trim }); m.slope([mid(0), mid(0)].map(([x, z], i) => [x + (i ? 1 : -1) * nz * (L / 2 + 0.3) + nx * 0.36, z - (i ? 1 : -1) * nx * (L / 2 + 0.3) + nz * 0.36]).concat([[B[0], B[1]], [A[0], A[1]]]), LEDGE, [A, B, B, A].map(([x, z]) => [x, z]), LEDGE + 0.22, { color: GUTTER }); }
    bays.forEach((b, i) => {
      const k = plan[i], many = 'GOp-'.includes(k);
      sills.forEach((y, j) => {
        if (k === 'A' && j < 2) return;
        if (first && j === sills.length - 1) { pair(b, y, 0.06, 1.35, 2.7, 1.55); return; }
        if (k === 'O' && y > LEDGE && j > 0) return;
        if (many) pair(b, y); else sash(b, 0, y, 1.3);
      });
      if (k === 'O') oriel(b, LEDGE + 0.6, sills[1] + 2.75, sills.slice(1), single);
      if (k === 'A') { m.window(b.x, b.z, b.nx, b.nz, sills[1] + 0.4, 3.4, 5.2, SEGMENTAL, { lights: 3, lit: false }); m.window(b.x, b.z, b.nx, b.nz, sills[1] + 0.7, 2.6, 3.9, LATTICE, { out: 0.09, lit: false, color: [0.05, 0.2, 0.15] }); }
      if (ground && foot < LEDGE) m.window(b.x, b.z, b.nx, b.nz, 32.6, Math.min(2.7, b.width * 0.7), 5.7, SEGMENTAL, { lights: 3 });
      if ('GO'.includes(k)) gable(b, eave, roof, true); else if ('pgA'.includes(k)) gable(b, eave, roof, false);
      else if (many) pair(b, eave - 1.75, D + 0.06, 1.1, 1.5); else sash(b, 0, eave - 1.75, 1.2, 1.5, D + 0.06);
      if (slits && i + 1 < bays.length) for (const y of sills) sash(b, b.width / 2, y + 0.3, 0.5, 1.5);
    });
    // The eaves between the gables: a skirt of green copper, and a broad dark dormer behind it
    if (!trim) return bays;
    const half = (i) => ('GO'.includes(plan[i]) ? 1.8 : 'pgA'.includes(plan[i]) ? 1.12 : 0), at = (t, d) => [A[0] + nz * t + nx * d, A[1] - nx * t + nz * d], along = bays.map((b) => (b.x - A[0]) * nz - (b.z - A[1]) * nx);
    const cuts = [-0.3, ...along.flatMap((t, i) => (half(i) ? [t - half(i), t + half(i)] : [])), L + 0.3];
    for (let i = 0; i < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]], P = (t, d, y) => { const [x, z] = at(t, d); return [x, y, z]; };
      if (b - a < 0.3) continue;
      m.quad('copper', P(a, 0.8, eave - 0.12), P(b, 0.8, eave - 0.12), P(b, -0.35, eave + 0.95), P(a, -0.35, eave + 0.95), { color: GUTTER });
      m.quad('copper', P(a, -0.35, eave + 0.95), P(b, -0.35, eave + 0.95), P(b, -0.9, eave + 1), P(a, -0.9, eave + 1), { color: GUTTER });
      m.quad('copper', P(b, 0.8, eave - 0.12), P(a, 0.8, eave - 0.12), P(a, D, eave - 0.2), P(b, D, eave - 0.2), { color: GUTTER });
      if (i && i + 2 < cuts.length && b - a > 1.7) { const t = (a + b) / 2, [x, z] = at(t, 0); metal({ x, z, nx, nz }, 0, eave, roof, 0.95, Math.min(2.7, b - a - 0.5), 1.75, 1.1, 2, color); }
    }
    for (const [i, u, d, w = 1.15] of upper) metal(bays[i], u, eave, roof, d, w, 1.35, 1.35, 1, color);
    return bays;
  };

  /** A steep roof over an outline: flatter at its foot, up to a ridge or a point given as an outline with as many corners */
  const steep = (poly, eave, top, y1, { color = GREY, foot = [3, 4.2] } = {}) => {
    const p = outward(poly), low = inset(p, foot[0]);
    m.slope(inset(p, -0.3), eave, low, eave + foot[1], { color });
    m.slope(low, eave + foot[1], top, y1, { color, cap: { color } });
  };
  /** A rectangle's roof up to a short ridge from (x0, z0) to (x1, z1) */
  const pavilion = (x0, z0, x1, z1, eave, [a0, b0, a1, b1], y1, o) => steep(rect(x0, z0, x1, z1), eave, rect(a0 - 0.45, b0 - 0.45, a1 + 0.45, b1 + 0.45), y1, o);

  // A little round turret on a corner, on a rounded foot, under a cone
  const turret = (x, z, eave, { r = 1.5, down = 8.2, color = GREY } = {}) => {
    const y0 = eave - down, o = { smooth: true };
    m.lathe(x, z, [[0.2, y0 - 1.5], [r * 0.55, y0 - 1.1], [r * 0.62, y0 - 0.75], [r * 0.95, y0 - 0.35], [r + 0.16, y0 - 0.2], [r + 0.16, y0], [r, y0 + 0.05]], 14, { ...o, color: m.style.trim });
    m.lathe(x, z, [[r, y0], [r, eave + 0.2]], 14, o);
    m.lathe(x, z, [[r + 0.02, eave + 0.1], [r + 0.55, eave + 0.05], [r + 0.5, eave + 0.3], [r * 0.72, eave + 1.5]], 14, { kind: 'copper', color: GUTTER, smooth: true });
    m.lathe(x, z, [[r * 0.74, eave + 1.4], [0.05, eave + 6]], 14, { kind: 'copper', color, smooth: true });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a); for (const y of [y0 + 1.2, eave - 1.9]) m.window(x + c * r, z + s * r, c, s, y, 0.42, 1.35, RECT, { lights: 1 }); }
  };

  // A tall round tower: a corbelled parapet, a narrower stage with four gabled dormers, and a cone
  const tower = (x, z, r, { ring, drum, tip, face, rows = [] }) => {
    const n = 20, o = { smooth: true }, q = r * 0.8;
    m.lathe(x, z, [[r, FOOT], [r, ring - 1.6]], n, o);
    const R = r + 0.5, side = (a, d) => [x + Math.cos(a) * d, z + Math.sin(a) * d];
    for (let i = 0; i < n; i++) { const a = -(i / n) * Math.PI * 2, b = -((i + 1) / n) * Math.PI * 2; m.strip(side(a, r), side(b, r), ring - 3.1, 1.1, CORBELS, { out: 0.48, pitch: 0.85 }); }
    m.lathe(x, z, [[r + 0.02, ring - 2.85], [r + 0.02, ring - 2]], n, { color: SHADE });
    m.lathe(x, z, [[r, ring - 2.05], [R, ring - 2.05], [R, ring], [R - 0.35, ring], [R - 0.35, ring - 0.9], [0, ring - 0.9]], n);
    m.lathe(x, z, [[R + 0.07, ring - 0.18], [R + 0.07, ring + 0.04], [R - 0.4, ring + 0.04]], n, { color: m.style.trim });
    m.lathe(x, z, [[q, ring - 0.9], [q, drum]], n, o);
    m.lathe(x, z, [[q + 0.3, drum - 0.1], [q * 0.62, drum + (tip - drum) * 0.36], [0.05, tip]], n, { kind: 'copper', smooth: true });
    m.lathe(x, z, [[0.1, tip - 0.4], [0.03, tip + 1.2]], 5, IRON);
    for (let i = 0; i < 4; i++) {
      const a = face + 0.55 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), d = q + 0.35, w = 1.9, y0 = ring - 0.9, tx = s, tz = -c;
      m.dormer(x + c * d, z + s * d, c, s, y0, w, drum - y0 + 0.4, 2.7, 2.2, { style: null, roof: GREY, front: m.style.stone.color });
      m.window(x + c * d, z + s * d, c, s, ring + 0.6, 1.1, 1.5, RECT, { lights: 1 });
      m.window(x + c * d, z + s * d, c, s, drum - 0.6, 1, 0.6, LATTICE, { lit: false });
      for (const k of [-1, 1]) { m.beam([x + c * d + tx * k * 1.05, drum + 0.3, z + s * d + tz * k * 1.05], [x + c * d, drum + 3.3, z + s * d], 0.3, 0.24, { kind: 'stone', color: m.style.trim }); m.pinnacle(x + c * d + tx * k * 1.05, z + s * d + tz * k * 1.05, y0, drum + 0.9, drum + 2.7, 0.2, { rot: a, color: m.style.trim }); }
      const y = drum + 3.1; m.lathe(x + c * d, z + s * d, [[0.12, y], [0.1, y + 0.4], [0.24, y + 0.6], [0.1, y + 0.8], [0, y + 1.4]], 4, { color: m.style.trim });
    }
    for (let i = 0; i < 8; i++) { const a = face + (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); m.window(x + c * r, z + s * r, c, s, ring - (i % 2 ? 7.5 : 9), 0.55, 1.8, RECT, { lights: 1 }); }
    for (const y of rows) for (const k of [-0.24, 0.24]) { const a = face + k, c = Math.cos(a), s = Math.sin(a); m.window(x + c * r, z + s * r, c, s, y, 1, 2.1, RECT, { lights: 1 }); }
  };

  const rowsTo = (top) => { const out = []; for (let y = WING - 1.3 + STOREY * 2; y > LEDGE; y -= STOREY) if (y < top) out.push(y); return out; };
  const middle = [[0, 1.7, 4.6], [2, -1.7, 4.6], [1, 0, 6.6]], roofP = bell(3, 4.2, 1.72);

  // The canal wing between its two pavilions
  front([48.3, 2.1], [13.3, 2.1], WING, 'pGGGp', { upper: [0, 1, 2, 3, 4].map((i) => [i, 0, 4.4]), slits: false });
  front([13.3, 22.6], [48.3, 22.6], WING, 'p-----p', { upper: [1, 3, 5].map((i) => [i, 0, 4.4]) });
  m.roof([[8, 2.1], [54, 2.1], [54, 22.6], [8, 22.6]], WING, [8, 12.4], [54, 12.4], 70.6, { color: GREY });
  // (the green one, beside the round tower)
  front([13.3, 2.1], [-7.9, 2.1], TALL, 'pOp', { roof: roofP, color: GREEN.map((v) => v * 0.55), upper: middle });
  m.prism(rect(-7.9, 2.15, 13.3, 22.6), 50, TALL, { top: false });
  pavilion(-7.9, 2.1, 13.3, 22.6, TALL, [2.6, 12.1, 3.2, 12.5], 79.4, { color: GREEN });
  front([69.2, 2.1], [48.3, 2.1], TALL, 'pOp', { roof: roofP, color: GREY, upper: middle });
  front([69.2, 22.6], [69.2, 2.1], TALL, 'gGg', { roof: roofP, color: GREY, upper: middle });
  m.prism(rect(48.3, 2.15, 69.15, 22.6), 50, TALL, { top: false });
  front([48.3, 22.6], [69.2, 22.6], TALL, '---', { roof: roofP, trim: false });
  pavilion(48.3, 2.1, 69.2, 22.6, TALL, [57.4, 12.1, 58.2, 12.5], 80, { color: BROWN });
  for (const [x, z] of [[-6.7, 2.4], [12.2, 2.4], [49.4, 2.4], [68, 3.2], [68, 21.5]]) turret(x, z, TALL, { color: x < 20 ? MOSS : GREY });
  tower(-9, 8.6, 4.25, { ring: 75.4, drum: 78.6, tip: 88.4, face: -Math.PI / 2 - 0.25, rows: rowsTo(68) });
  m.chimney(27.2, 12.8, 1.35, 0.95, 66, 76.4, { pots: 1 });
  m.chimney(40.6, 12.4, 1.15, 0.9, 66, 76, { pots: 1 });

  // The entrance front: two canted bays under pointed roofs, and a wall of three bays set back between them
  const bay = [[7.5, 5], [7.5, 14.3], [11.3, 17.7], [20.4, 17.7], [22.7, 15.5], [22.7, 5]], bay2 = [[37.1, 5], [37.1, 15.5], [39.4, 17.7], [48.6, 17.7], [52.1, 14.3], [52.1, 5]], roofB = bell(3, 4.2, 1.95);
  [bay, bay2].forEach((p, k) => {
    const color = k ? MOSS : BROWN, o = { roof: roofB, color, single: true, margin: 0.5 };
    if (!k) front(S(7.5, 9.8), S(7.5, 14.3), TALL, 'g', { ...o, upper: [[0, 0, 2.2, 1]] }); else m.wall(S(...p[0]), S(...p[1]), FOOT, TALL);
    front(S(...p[1]), S(...p[2]), TALL, 'g', { ...o, upper: k ? [] : [[0, 0, 2.2, 1]] });
    front(S(...p[2]), S(...p[3]), TALL, 'O', { ...o, upper: [[0, 0, 5]] });
    front(S(...p[3]), S(...p[4]), TALL, 'g', { ...o, upper: k ? [[0, 0, 2.2, 1]] : [] });
    if (k) front(S(...p[4]), S(...p[5]), TALL, 'pp', { ...o, upper: [[0, 0, 2.2, 1]] }); else m.wall(S(...p[4]), S(...p[5]), FOOT, TALL);
    m.wall(S(...p[5]), S(...p[0]), 50, TALL);
    const c = k ? 44.4 : 15.4;
    steep(p.map((q) => S(...q)), TALL, outward([[c - 0.4, 6.4], [c - 0.4, 9.2], [c - 0.15, 9.5], [c + 0.15, 9.5], [c + 0.4, 9.2], [c + 0.4, 6.4]].map((q) => S(...q))), 78, { color });
    m.roof([S(c - 7.2, 8), S(c + 7.2, 8), S(c + 7.2, -4), S(c - 7.2, -4)], 60, S(c, 9), S(c, -3), 76.6, { color, gables: '' });
  });
  front(S(22.7, 15.5), S(37.1, 15.5), WING, 'ggg', { margin: 0.7, first: true, ground: false, upper: [0, 1, 2].map((i) => [i, 0, 4.2]), color: GREY });
  front(S(47, -4), S(22.5, -4), WING, '----', { trim: false });
  m.roof([S(14, 15.5), S(45, 15.5), S(45, -4), S(14, -4)], WING, S(14, 5.9), S(45, 5.9), 70.8, { color: GREY });

  // The block at the corner of Rideau Street and the great tower rising out of it
  front([-19, 46.8], [-23.6, 69.6], TALL, 'pAp', { roof: roofP, color: BROWN, ground: false });
  front([-23.6, 69.6], [-7, 74.8], TALL, 'pGp', { roof: roofP, color: BROWN, upper: [[1, 0, 5]] });
  front([-7, 74.8], [-0.5, 52], TALL, '---', { trim: false });
  m.wall([-0.5, 52], [-19, 46.8], FOOT, TALL);
  steep([[-23.6, 69.6], [-7, 74.8], [-0.5, 52], [-19, 46.8]], TALL, [[-14.2, 66.6], [-12.6, 67.1], [-11.2, 62.2], [-12.8, 61.7]], 77, { color: BROWN });
  turret(-22.6, 69, TALL); turret(-7.6, 73.8, TALL);
  {
    const c = [-9.6, 56.2], rot = 0.3, turn = ([u, w]) => [c[0] + Math.cos(rot) * u - Math.sin(rot) * w, c[1] + Math.sin(rot) * u + Math.cos(rot) * w];
    const cut = (h, k) => [[-h + k, h], [h - k, h], [h, h - k], [h, -h + k], [h - k, -h], [-h + k, -h], [-h, -h + k], [-h, h - k]].map(turn), box = (h) => rect(-h, -h, h, h).map(turn);
    m.facades(box(7.9), 60, 75.4, { n: 3, margin: 1.4, rows: [65, 69].map((y) => ({ y, h: 2.1, w: 1.25, style: RECT, lights: 1 })) });
    outward(box(7.9)).forEach((A, i, p) => m.corbels(A, p[(i + 1) % 4], 73.1, { h: 2.4, d: 0.42, pitch: 0.92 }));
    m.flat(box(7.9), 75.3, { kind: 'copper', color: GREY });
    m.parapet(box(8.3), 75.3, 0.9, 0.35);
    m.prism(cut(6, 1.9), 75, 79.5, { top: false });
    m.slope(cut(6.6, 2.1), 79.4, cut(4.6, 1.5), 83, { color: BROWN });
    m.slope(cut(4.6, 1.5), 83, cut(0.95, 0.3), 95, { color: BROWN, cap: { color: BROWN } });
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a), b = { x: c[0] + nx * 5.75, z: c[1] + nz * 5.75, nx, nz, rot: a - Math.PI / 2 };
      gable(b, 79.4, slope(1.8), true);
      m.window(c[0] + nx * 2.4, c[1] + nz * 2.4, nx, nz, 90.4, 0.7, 0.9, RECT, { lights: 1, out: 0.1 });
    }
  }

  // The north-east wing: along Mackenzie Avenue at a slant, then square to the canal wing up to Major's Hill Park
  const roofN = slope(1.45);
  front([-6, 73.3], [32.5, 85.9], WING, 'pGGGGp', { roof: slope(1.07), upper: [0, 1, 2, 3, 4, 5].map((i) => [i, 0, 4.6]) });
  front([33, 60.4], [1.7, 51.6], WING, '-----', { roof: slope(1.07), trim: false });
  m.roof([[-6, 73.3], [32.5, 85.9], [33, 60.4], [1.7, 51.6]], WING, [-2, 62.4], [36, 72.4], 71.2, { color: GREY });
  front([50.3, 83.6], [82.1, 83.6], WING, 'pGGGp', { roof: roofN, upper: [0, 1, 2, 3, 4].map((i) => [i, 0, 4.4]) });
  front([82.1, 59.6], [50.3, 59.6], WING, 'pGGGp', { roof: roofN, upper: [0, 1, 2, 3, 4].map((i) => [i, 0, 4.4]) });
  front([82.1, 83.6], [82.1, 59.6], WING, '---', { roof: roofN });
  m.slope(rect(31, 59.6, 82.1, 83.6), WING, rect(38, 68.2, 73.6, 75), 71, { color: GREY, cap: { color: GREY } });
  // (the stone shaft in the middle of its end, higher than the eaves)
  m.facades(rect(77, 65.4, 82.9, 77.2), FOOT, 69.4, { n: 1, skip: [3], strings: [[LEDGE - 0.35, 0.35, 0.3], [67.6, 0.5, 0.2]] });
  m.parapet(rect(77, 65.4, 82.9, 77.2), 69.4, 0.8, 0.4); m.flat(rect(77, 65.4, 82.9, 77.2), 69.5, { kind: 'copper' });
  { const b = { x: 82.9, z: 71.3, nx: 1, nz: 0, rot: 0 }; for (let y = LEDGE + 1.9; y < 60; y += STOREY) pair(b, y); for (const y of [61, 65]) sash(b, 0, y, 1.4); m.window(82.9, 71.3, 1, 0, 32.6, 2.7, 5.7, SEGMENTAL, { lights: 3 }); const at = (u, y) => [83.05, y, 71.3 - u]; m.tri('stone', at(-1.9, 67.9), at(1.9, 67.9), at(0, 71.6), { color: m.style.trim }); for (const z of [66, 76.6]) m.pinnacle(82.4, z, 68, 71, 72.8, 0.35, { color: m.style.trim }); }
  // The tall pavilion across the wing, and the round tower beside it
  for (const [A, B, plan] of [[[37.2, 88], [50.3, 88], 'gOg'], [[50.3, 58.2], [37.2, 58.2], 'gOg']]) front(A, B, TALL, plan, { roof: bell(3, 4.2, 1.9), margin: 0.8, color: BROWN, upper: [[1, 0, 5]] });
  front([50.3, 88], [50.3, 83.6], TALL, 's', { trim: false, margin: 0.4 }); front([37.2, 83.6], [37.2, 88], TALL, 's', { trim: false, margin: 0.4 });
  m.prism(rect(37.2, 58.2, 50.3, 88), 50, TALL, { top: false });
  pavilion(37.2, 58.2, 50.3, 88, TALL, [43.4, 66, 44.1, 77], 77, { color: BROWN });
  tower(33.9, 83.2, 3.7, { ring: 71, drum: 74, tip: 84, face: 1.9, rows: rowsTo(62) });
  for (const [x, z] of [[81, 60.7], [81, 82.5]]) turret(x, z, WING);
  for (const [x, z] of [[38.2, 87], [49.3, 87]]) turret(x, z, TALL);

  // Lower parts: the ballrooms in the courtyard, their end towards the park a row of tall windows
  const flatTop = { kind: 'plain', color: [0.16, 0.155, 0.145], data: [0.95, 0, 0, 0] };
  const low = (poly, y, o = {}) => { m.facades(poly, FOOT, y, { strings: [[y - 0.8, 0.5, 0.25]], n: 0, ...o }); m.flat(poly, y, flatTop); m.parapet(poly, y, 0.9, 0.4); };
  low([[2, 22], [50, 22], [50, 60.4], [31, 60.4], [2, 52]], 39.2);
  low(rect(50, 22, 68, 60.4), 41.6);
  for (const b of m.bays([68, 58.6], [68, 23.6], { n: 7, margin: 0.6 })) { m.window(b.x, b.z, b.nx, b.nz, 32.2, 2.7, 6.6, SEGMENTAL, { lights: 3 }); m.box(68.12, b.z - b.width / 2, 0.14, 0.35, 28, 40.6, { color: m.style.trim }); }
  low([[-5, 22], [4, 22], [1, 47], [-2, 51], [-8, 46]], 46);
  low(rect(37.2, 87.6, 50.3, 91.9), 37.8);
  m.window(43.7, 91.9, 0, 1, 29.4, 3.6, 5.2, SEGMENTAL, { lights: 3 });
  // The corner of Rideau Street: a glazed front under green awnings
  {
    const p = [[-33, 44.6], [-38.4, 58.8], [-37.1, 60.6], [-30.4, 65], [-23.4, 67.6], [-18, 48.4]];
    low(p, 39.4);
    outward(p).forEach((A, i, q) => {
      const B = q[(i + 1) % q.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
      if (L < 3 || (A[0] > -26 && B[0] > -26) || nx > 0.3 || nz < -0.5) return;
      const at = (t, d, y) => [A[0] + nz * t + nx * d, y, A[1] - nx * t + nz * d], a = 0.7, b = L - 0.7, bend = [[0.1, 37.6], [0.55, 37.45], [0.95, 37], [1.15, 36.3]], glass = { color: [0.05, 0.075, 0.07], data: [1.25, 1.3, 0, 0.8] };
      m.quad('glass', at(a, 0.1, 32.3), at(b, 0.1, 32.3), at(b, 0.1, 36.8), at(a, 0.1, 36.8), glass);
      for (let k = 0; k + 1 < bend.length; k++) { const [d0, y0] = bend[k], [d1, y1] = bend[k + 1]; m.quad('copper', at(a, d1, y1), at(b, d1, y1), at(b, d0, y0), at(a, d0, y0), { color: [0.05, 0.16, 0.1], data: [1.25, 0, 0, 0] }); }
      m.balustrade(at(0.3, 0.9).filter((v) => v !== undefined), [at(L - 0.3, 0.9)[0], at(L - 0.3, 0.9)[2]], 30.9);
    });
  }

  // The porch: three wide arches and a narrow one at each end, a platform inside and the doors at the back
  {
    const s0 = 19.2, s1 = 39.7, t1 = 26.3, L = s1 - s0, top = 37.1, at = (s, t) => S(s, t), G = 30.4, spring = 34.9;
    const holes = [[1.95, 1.75, 0.5], [5.55, 3.65, 0.85], [10.25, 3.65, 0.85], [14.95, 3.65, 0.85], [18.55, 1.75, 0.5]].map(([s, w, rise]) => ({ at: s, w, spring, rise }));
    const wall = { t: 1.1, soffit: [0.24, 0.215, 0.175] };
    m.arcade(at(s0, t1), at(s1, t1), G - 1, top, holes, wall);
    m.arcade(at(s0, 15.6), at(s0, t1), G - 1, top, [{ at: 7.9, w: 3.6, spring, rise: 0.85 }], wall);
    m.arcade(at(s1, t1), at(s1, 15.6), G - 1, top, [{ at: 2.8, w: 3.6, spring, rise: 0.85 }], wall);
    const rot = Math.atan2(0.955, -0.297), piers = [0, ...holes.flatMap((h) => [h.at - h.w / 2, h.at + h.w / 2]), L];
    for (let i = 0; i < piers.length; i += 2) {
      const s = s0 + (piers[i] + piers[i + 1]) / 2, half = (piers[i + 1] - piers[i]) / 2;
      m.box(...at(s, t1 - 0.55), half + 0.1, 0.65, G - 1, 31.9, { rot, color: m.style.trim }); m.box(...at(s, t1 - 0.55), half + 0.12, 0.68, spring - 0.3, spring, { rot, bottom: true, color: m.style.trim });
      if (i && i + 2 < piers.length) { m.box(...at(s, t1 - 0.2), 0.8, 0.5, top - 0.3, top + 0.75, { rot, bottom: true, color: m.style.trim }); m.box(...at(s, t1 - 0.2), 0.06, 0.06, top + 0.7, top + 6.6, { ...IRON, rot, data: [0.4, 0.5, 0, 0] }); }
    }
    for (const [a, b] of [[[s0, t1], [s1, t1]], [[s0, 17.7], [s0, t1]], [[s1, t1], [s1, 17.7]]]) { const A = at(...a), B = at(...b), l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / l, nz = (B[0] - A[0]) / l; m.box((A[0] + B[0]) / 2 + nx * 0.12, (A[1] + B[1]) / 2 + nz * 0.12, l / 2 + 0.35, 0.3, top - 0.05, top + 0.35, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]), bottom: true, color: m.style.trim }); }
    m.flat([at(s0, t1), at(s1, t1), at(s1, 15), at(s0, 15)], top - 0.1, flatTop);
    const ceiling = [at(s0 + 1, t1 - 1), at(s0 + 1, 15.6), at(s1 - 1, 15.6), at(s1 - 1, t1 - 1)].map(([x, z]) => [x, 36.3, z]);
    m.quad('plain', ...ceiling, { color: [0.3, 0.26, 0.2], data: [0.9, 0, 0.5, 0] });
    for (const t of [18.2, 21, 23.8]) m.box(...at((s0 + s1) / 2, t), L / 2 - 1.4, 0.09, 36.2, 36.29, { rot, kind: 'plain', bottom: true, color: [0.8, 0.55, 0.26], data: [0.5, 0, 5, 0] });
    m.box(...at((s0 + s1) / 2, 18.6), L / 2 - 1, 3, G - 1, 31.75, { rot, color: [0.3, 0.27, 0.22] });
    const nx = -0.955, nz = -0.297;
    for (const s of [24.75, 29.45, 34.15]) m.window(...at(s, 15.55), nx, nz, 31.8, 3, 3.9, SHOPFRONT, { lights: 3, color: [0.36, 0.22, 0.07], out: 0.12 });
    for (const s of [18.2, 29.45, 40.7]) m.lamp(...at(s, 28.1), 31.1);
    const [x, z] = at(s0 + 3.2, t1 - 0.2);
    m.flag = { x, z, y: 41.9, w: 2, h: 1 };
  }

  // The upper terrace along the canal wing, over a row of dark openings between piers
  const terrace = [[6.6, 2.1], [6.6, -6.1], [80.4, -6.1], [85.8, -0.6], [85.7, 5.8], [69.2, 5.8]], paving = { color: [0.3, 0.285, 0.25], data: [1.2, 1.2, 0, 0] };
  m.prism(terrace, FOOT, 31.4, { top: paving });
  for (const b of m.bays([6.6, -6.1], [80.4, -6.1], { n: 11, margin: 0.4 })) { b.nx = 0; b.nz = -1; m.window(b.x, b.z, 0, -1, 28.5, b.width - 1.5, 2, SHOPFRONT, { lights: 6, color: [0.1, 0.092, 0.08], lit: false }); m.box(b.x - b.width / 2, -6.2, 0.45, 0.35, 27, 31.4); }
  m.box(43.5, -6.2, 37, 0.3, 30.95, 31.4, { bottom: true, color: m.style.trim });
  const edge = [[6.6, 1.6], [6.6, -6], [80.3, -6], [85.6, -0.6], [85.5, 5.7], [69.8, 5.7]];
  edge.slice(1).forEach((B, i) => m.balustrade(edge[i], B, 31.4, { pitch: i === 1 ? 6.7 : 3 }));
  m.solidWall(...m.world(6.6, 2), ...m.world(6.6, -6), 26, 32.5); m.solidWall(...m.world(6.6, -6), ...m.world(20, -6), 26, 32.5);
  return m;
}
