// Where the pavement of Highway 417 lies, for the ground. A file of its own, because the ground is there before everything that stands on it (highway.js).
let D = null;
export const setLanes = d => { D = d; };
/** Whether an edge from a to b runs across the lanes, and not along beside them. */
export function across(a, b) {
  if (!D) return false; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let best = 40, much = 0;
  for (const p of [...Object.values(D.main), ...D.ramps].map(r => r.p)) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], m = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (m * m))), d = Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z); if (d < best) { best = d; much = Math.abs((dx * (b[0] - a[0]) + dz * (b[1] - a[1])) / m / l); } }
  return much < .6 && best < 40;
}
/** Which spots of a square lie on the pavement of the highway or a ramp: a test, or null where it doesn't come by. */
export function pavement(x0, z0, x1, z1) {
  if (!D) return null; const L = [], add = (p, from, to, span, up, step) => { for (let i = from * 2; i + 3 < to * 2; i += 2) { const m = (i / 2 + .5) * step; if (up.some(([a, b]) => m > a + step && m < b - step)) continue; /* on a bridge or a wall, not on the ground */ const [ax, az, bx, bz] = [p[i], p[i + 1], p[i + 2], p[i + 3]]; if (Math.max(ax, bx) < x0 - 30 || Math.min(ax, bx) > x1 + 30 || Math.max(az, bz) < z0 - 30 || Math.min(az, bz) > z1 + 30) continue; const l = Math.hypot(bx - ax, bz - az) || 1; L.push([ax, az, (bx - ax) / l, (bz - az) / l, l, ...span(i / 2)]); } };
  for (const M of Object.values(D.main)) add(M.p, 0, M.p.length / 2, i => [-2.4, M.n[i] * 3.65 + 3.6], M.up, 5); for (const r of D.ramps) add(r.p, 2, r.p.length / 2 - 2, i => [-r.w[i] / 2 - 2, r.w[i] / 2 + 2], r.up, 4);
  return L.length ? (x, z) => L.some(([ax, az, ux, uz, l, lo, hi]) => { const dx = x - ax, dz = z - az, s = dx * ux + dz * uz, o = dz * ux - dx * uz; return s > -1.5 && s < l + 1.5 && o > lo && o < hi; }) : null;
}
