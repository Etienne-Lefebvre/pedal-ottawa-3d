import { rect } from './landmark-kit.js';

// What the buildings on Parliament Hill have in common: Nepean sandstone, copper roofs (green where it is old, dark
// brown where it was renewed), and towers under steep roofs with ironwork.

export const COPPER = [0.13, 0.225, 0.16], DARK = [0.068, 0.055, 0.048];
export const NEPEAN = { color: [0.232, 0.188, 0.128], data: [0.36, 0.8, 0.5, 0] }, DRESSED = [0.33, 0.28, 0.2];
export const PAVED = { color: [0.3, 0.27, 0.22], data: [1.2, 1.2, 0, 0] };
export const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export const square = (x, z, half) => rect(x - half, z - half, x + half, z + half);
/** A point on the side facing (nx, nz) of something around (x, z): `out` from its middle, `across` to the right */
export const onFace = (x, z, [nx, nz], out, across = 0) => [x + nx * out + nz * across, z + nz * out - nx * across];

export function nepean(m) {
  m.style.stone = { ...NEPEAN };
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
