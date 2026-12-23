import { WINDOW, inset, outward, rect } from './landmark-kit.js';

// What the buildings on Parliament Hill have in common: Nepean sandstone, copper roofs (green where it is old, dark
// brown where it was renewed), and towers under steep roofs with ironwork.

export const COPPER = [0.13, 0.225, 0.16], DARK = [0.068, 0.055, 0.048];
export const NEPEAN = { color: [0.21, 0.172, 0.118], data: [0.36, 0.8, 0.5, -0.4] }, DRESSED = [0.33, 0.28, 0.2];
export const RUBBLE = { color: [0.185, 0.153, 0.106], data: [0.28, 0.6, 0.35, -0.95] }; // (the older blocks)
export const PAVED = { color: [0.3, 0.27, 0.22], data: [1.2, 1.2, 0, 0] };
export const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export const square = (x, z, half) => rect(x - half, z - half, x + half, z + half);
/** A point on the side facing (nx, nz) of something around (x, z): `out` from its middle, `across` to the right */
export const onFace = (x, z, [nx, nz], out, across = 0) => [x + nx * out + nz * across, z + nz * out - nx * across];

export function nepean(m, stone = NEPEAN) {
  m.style.stone = { ...stone };
  m.style.trim = DRESSED;
  m.style.copper = { color: COPPER, data: [0.62, 0, 0.25, 0] };
}

/** An eight-sided stone turret with rings around it, under a low cap */
export function cornerTurret(m, x, z, r, y0, y1, { rings = [], cap = 1.1 } = {}) {
  const phase = Math.PI / 8;
  m.lathe(x, z, [[r, y0], [r, y1]], 8, { phase });
  for (const y of [...rings, y1 - 0.35]) m.lathe(x, z, [[r, y], [r + 0.13, y + 0.08], [r + 0.13, y + 0.32], [r, y + 0.4]], 8, { phase, color: m.style.trim });
  m.lathe(x, z, [[r + 0.13, y1], [0.05, y1 + cap]], 8, { phase, color: m.style.trim });
}

/** A steep four-sided roof cut off flat, with small dormers at its foot and ironwork on top */
export function crownRoof(m, x, z, half, y0, topHalf, y1, { color = DARK, dormers = 2, crest = 0.9, posts = 2.2, size = 0.9 } = {}) {
  m.slope(square(x, z, half + 0.12), y0, square(x, z, topHalf), y1, { color, cap: { color } });
  const lean = (half - topHalf) / (y1 - y0);
  for (const f of FACES) for (let i = 0; i < dormers; i++) {
    const [dx, dz] = onFace(x, z, f, half - lean * 1.1, dormers > 1 ? (i / (dormers - 1) - 0.5) * half * 0.8 : 0);
    m.hipDormer(dx, dz, ...f, y0 + 0.9, size, size * 1.3, size * 0.8, 1.6, { color });
  }
  if (crest) m.cresting(square(x, z, topHalf - 0.08), y1, crest, { posts });
}

/** A pointed gable standing against a pier or wall, as the buttresses carry them */
export function gablet(m, x, z, nx, nz, y, w, h, d = 0.3) {
  const tx = nz, tz = -nx, a = w / 2, at = (u, v, k) => [x + tx * u + nx * k, v, z + tz * u + nz * k], o = { color: m.style.trim, data: m.style.stone.data };
  m.quad('stone', at(-a, y, d), at(a, y, d), at(a, y + h * 0.45, d), at(-a, y + h * 0.45, d), o);
  m.tri('stone', at(-a, y + h * 0.45, d), at(a, y + h * 0.45, d), at(0, y + h, d), o);
  for (const s of [1, -1]) {
    const [p, q, r, t] = [at(s * a, y, d), at(s * a, y, -0.4), at(s * a, y + h * 0.45, -0.4), at(s * a, y + h * 0.45, d)], [u, v] = [at(0, y + h, d), at(0, y + h, -0.4)];
    if (s > 0) { m.quad('stone', p, q, r, t, o); m.quad('stone', t, r, v, u, o); } else { m.quad('stone', q, p, t, r, o); m.quad('stone', r, t, u, v, o); }
  }
}

/** A spire with crockets: little stone knobs up its edges */
export function crockets(m, x, z, r, y0, y1, n = 4, rows = 4, size = 0.12, color = m.style.trim) {
  for (let i = 0; i < n; i++) { const a = Math.PI / n + (i / n) * Math.PI * 2; for (let k = 0; k < rows; k++) { const t = (k + 0.5) / rows, q = r * (1 - t) + size * 0.4; m.box(x + Math.cos(a) * q, z + Math.sin(a) * q, size, size, y0 + (y1 - y0) * t - size, y0 + (y1 - y0) * t + size, { rot: a, color, bottom: true }); } }
}

/** The way up to a door: steps as wide as `half` each side, falling from y0 at z0 in the direction (nx, nz) */
export function steps(m, x, z, nx, nz, half, y0, y1, { run = 0.34, rise = 0.17, color = [0.36, 0.33, 0.28], cheeks = true } = {}) {
  const n = Math.max(1, Math.round((y0 - y1) / rise)), rot = Math.atan2(-nx, nz);
  for (let i = 0; i < n; i++) { const d = (i + 1) * run; m.box(x + nx * d / 2, z + nz * d / 2, half, d / 2, y1 - 2, y0 - rise * i, { rot, color, data: [0.17, 1.6, 0.1, 0.4] }); }
  if (cheeks) for (const s of [-1, 1]) { const u = s * (half + 0.4), d = n * run; m.box(x + nz * u + nx * d * 0.55, z - nx * u + nz * d * 0.55, 0.4, d * 0.55, y1 - 2, y0 + 0.25, { rot, color: m.style.trim }); }
}

// ---- East Block and West Block, built as a pair: pointed windows under arches of red stone in rough grey-brown walls,
// steep roofs with dormers and tall chimneys, corner towers with four gables, and ironwork on everything ----

const { POINTED, LANCETS, ROSE } = WINDOW, IRON = { kind: 'plain', color: [0.03, 0.031, 0.034], data: [0.5, 0.5, 0, 0] };

/** An iron rod with crosses on it, up from y to tip; stays: lean-to rods from a crown `r` wide */
export function ironTip(m, x, z, y, tip, r = 0) {
  const h = tip - y;
  m.box(x, z, 0.06, 0.06, y, tip, IRON);
  for (const t of [0.62, 0.82]) { const s = 0.09 * h * (1.35 - t); m.box(x, z, s, 0.045, y + h * t, y + h * t + 0.1, { ...IRON, bottom: true }); m.box(x, z, 0.045, s, y + h * t, y + h * t + 0.1, { ...IRON, bottom: true }); m.box(x, z, 0.13, 0.13, y + h * t - 0.06, y + h * t + 0.2, { ...IRON, rot: Math.PI / 4, bottom: true }); }
  if (r) for (const [u, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.beam([x + u * r, y, z + w * r], [x, y + h * 0.55, z], 0.07, 0.07, IRON);
}

/** A stretch of wall between two corners: paired lancets below, a pointed window with a red arch above, in every bay */
export function range(m, A, B, foot, E, { eave = E, pitch = 4.5, n, plinth = true } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const small = L < 3.4, rows = [{ y: E - 10.2, h: 2.9, w: 1.7, style: LANCETS, lights: small ? 1 : 2 }, { y: E - 5.9, h: 4.3, w: 2.7, style: POINTED, lights: small ? 1 : 2, red: true }];
  const strings = [E - 8.1, ...(plinth ? [[E - 10.9, 0.4, 0.3]] : []), ...(eave > E + 0.8 ? [E - 0.6] : [])];
  if (small) { rows[0].w = 0.8; rows[1].w = 1.6; rows[1].h = 3.6; }
  const bays = m.facade(A, B, foot, eave, { rows: L < 1.7 ? [] : rows, strings, pitch, n, margin: small ? 0.1 : 0.7 });
  if (L > 1.7) {
    // (the string course at the spring of the arches stops at the windows)
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, w = small ? 0.8 : 1.38, cuts = [0, ...bays.flatMap((b) => { const t = (b.x - A[0]) * ux + (b.z - A[1]) * uz; return [t - w, t + w]; }), L];
    for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], b = cuts[i + 1]; if (b - a > 0.15) m.box(A[0] + ux * (a + b) / 2 - uz * 0.07, A[1] + uz * (a + b) / 2 + ux * 0.07, (b - a) / 2, 0.14, E - 3.6, E - 3.36, { rot: Math.atan2(uz, ux), bottom: true, color: m.style.trim }); }
  }
  if (L > 0.9) m.corbels(A, B, eave - 0.8, { h: 0.8, d: 0.24, pitch: 0.5 });
  return bays;
}

/** The front of a corner bay: one great window of three lights, two below it, and a gable against the roof */
export function gabledBay(m, A, B, foot, E, { eave = E, gable = 2.6, top = false } = {}) {
  const [b] = m.facade(A, B, foot, eave, { n: 1, strings: [E - 8.1, [E - 10.9, 0.4, 0.3], ...(eave > E + 1 ? [[E - 0.7, 0.24, 0.14]] : [])] }), at = (u) => [b.x + b.nz * u, b.z - b.nx * u], w = Math.min(4, b.width * 0.75);
  m.window(...at(0), b.nx, b.nz, E - 6.4, w, 5.3, POINTED, { lights: 3, red: true });
  for (const u of [-1, 1]) m.window(...at(u * w * 0.27), b.nx, b.nz, E - 10.3, 1.35, 3.1, POINTED, { lights: 1 });
  if (top) for (const u of [-1.5, 0, 1.5]) m.window(...at(u), b.nx, b.nz, eave - 2.3, 0.7, 1.2, POINTED, { lights: 1 });
  m.corbels(A, B, eave - 0.8, { h: 0.8, d: 0.24, pitch: 0.5 });
  if (gable) {
    const g = Math.min(2.6, b.width * 0.36), p = (u, y, d) => { const [x, z] = at(u); return [x + b.nx * d, y, z + b.nz * d]; }, y = eave - 0.9;
    m.tri('stone', p(-g, y, 0.27), p(g, y, 0.27), p(0, eave + gable, 0.27));
    m.quad('stone', p(g + 0.2, y, 0.42), p(g + 0.2, y, -1), p(0, eave + gable + 0.3, -2.4), p(0, eave + gable + 0.3, 0.42), { color: m.style.trim });
    m.quad('stone', p(-g - 0.2, y, -1), p(-g - 0.2, y, 0.42), p(0, eave + gable + 0.3, 0.42), p(0, eave + gable + 0.3, -2.4), { color: m.style.trim });
    if (gable > 3) m.window(...at(0), b.nx, b.nz, eave - 0.4, 1.7, gable * 0.6, LANCETS, { lights: 2, out: 0.33 });
    ironTip(m, ...[p(0, 0, 0.2)[0], p(0, 0, 0.2)[2]], eave + gable + 0.2, eave + gable + 1.7);
  }
}

/** A steep roof on a rectangle, flat on top with ironwork round it; its colour, and that of the flat part */
export function steepRoof(m, poly, eave, run, top, { color = COPPER, crest = 0.7, posts = 1.8 } = {}) {
  const q = inset(poly, run);
  m.slope(inset(poly, -0.25), eave, q, top, { color, cap: { color: color.map((c) => c * 0.8) } });
  if (crest) m.cresting(q, top, crest, { posts });
}
/** A gabled dormer standing on such a roof: x, z on the wall below it */
export function roofDormer(m, x, z, nx, nz, eave, run, top, { color = COPPER, front = [0.52, 0.5, 0.44], w = 1.6, h = 1.9, up = 0.9 } = {}) {
  const back = (up * run) / (top - eave) - 0.12;
  m.dormer(x - nx * back, z - nz * back, nx, nz, eave + up, w, h, 1.35, 2.6, { style: POINTED, lights: 2, sides: 'copper', roof: color, front, finial: 0.7 });
}

/** A square corner tower: a plain shaft, a smaller stage with a window in each side, four steep gables, and between them a
 *  roof cut off flat under a crown of ironwork */
export function gabledTower(m, x, z, half, { foot, E, belt, eave, top, tip, color = COPPER }) {
  const p = square(x, z, half), h = half - 0.5, c = 0.6, trim = { color: m.style.trim };
  m.facades(p, foot, belt, { n: 0, strings: [E - 8.1, [E - 10.9, 0.4, 0.3], [E - 0.6, 0.24, 0.14]] });
  m.slope(inset(p, -0.12), belt, square(x, z, h), belt + 1, { kind: 'stone', ...trim });
  m.prism([[x - h + c, z + h], [x + h - c, z + h], [x + h, z + h - c], [x + h, z - h + c], [x + h - c, z - h], [x - h + c, z - h], [x - h, z - h + c], [x - h, z + h - c]], belt + 0.4, eave, { top: false });
  const g = h * 0.66, apex = eave + (top - eave) * 0.8;
  // (the roof flares out over the corners)
  m.slope(square(x, z, h + 0.5), eave - 0.1, square(x, z, h * 0.84), eave + 1.1, { color });
  m.slope(square(x, z, h * 0.84), eave + 1.1, square(x, z, h * 0.34), top, { color, cap: { color } });
  m.cresting(square(x, z, h * 0.34), top, 1, { posts: 1.9 });
  ironTip(m, x, z, top, tip, h * 0.3);
  for (const f of FACES) {
    const at = (out, u) => onFace(x, z, f, out, u), q = (u, y, d) => { const [a, b] = at(h + d, u); return [a, y, b]; };
    m.window(...at(half, 0), ...f, E - 5.9, 2.2, 4, POINTED, { lights: 1, red: true });
    m.window(...at(half, 0), ...f, E - 10.2, 1.5, 2.7, LANCETS, { lights: 2 });
    m.window(...at(half, 0), ...f, E, 2.4, Math.min(4.6, belt - E - 1.2), POINTED, { lights: 2, red: true });
    for (const u of [-1, 1]) m.window(...at(half, u * half * 0.62), ...f, belt - 1.5, 0.8, 0.8, ROSE);
    m.quad('stone', q(-g, eave - 0.6, 0.06), q(g, eave - 0.6, 0.06), q(g, eave, 0.06), q(-g, eave, 0.06));
    m.tri('stone', q(-g, eave, 0.06), q(g, eave, 0.06), q(0, apex, 0.06));
    m.quad('copper', q(g + 0.15, eave - 0.2, 0.25), q(g + 0.15, eave - 0.2, -h), q(0, apex + 0.15, -h), q(0, apex + 0.15, 0.25), { color });
    m.quad('copper', q(-g - 0.15, eave - 0.2, -h), q(-g - 0.15, eave - 0.2, 0.25), q(0, apex + 0.15, 0.25), q(0, apex + 0.15, -h), { color });
    m.window(...at(h, 0), ...f, belt + 1.4, g * 1.45, eave - belt + (apex - eave) * 0.3 - 1.4, POINTED, { lights: 2, out: 0.1 });
    { const [a, b] = at(h + 0.1, 0); ironTip(m, a, b, apex, apex + 2.2); }
  }
}

/** The roofs and inner walls around a courtyard, and the flat top between them and the outer slopes */
export function courtyard(m, outer, hole, foot, eave, run, top, { color = COPPER, rows = [] } = {}) {
  const o = outward(outer), rim = inset(o, run), p = outward(hole).reverse(), q = inset(hole, -run).reverse();
  p.forEach((A, i) => {
    const j = (i + 1) % p.length, B = p[j];
    m.facade(A, B, foot, eave, { rows, pitch: 4.4 });
    m.quad('copper', [A[0], eave, A[1]], [B[0], eave, B[1]], [q[j][0], top, q[j][1]], [q[i][0], top, q[i][1]], { color });
  });
  // One outline with the hole cut out of it, along the line between the two nearest corners
  let best = [Infinity, 0, 0];
  rim.forEach((a, i) => q.forEach((b, j) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < best[0]) best = [d, i, j]; }));
  const [, i, j] = best, slit = 0.02;
  m.flat([...rim.slice(0, i + 1), ...q.slice(j), ...q.slice(0, j + 1).map(([a, b], k, l) => (k === l.length - 1 ? [a + slit, b + slit] : [a, b])), ...rim.slice(i).map(([a, b], k) => (k ? [a, b] : [a + slit, b + slit]))], top, { kind: 'copper', color: color.map((c) => c * 0.8) });
}
