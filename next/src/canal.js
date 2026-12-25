// The line down the middle of the Rideau Canal's ice, and round each outdoor rink, from OpenStreetMap (next/tools/ice.mjs). Plain numbers without any other part of the ride: the bridges ask it which way the water runs, ice.js and the skaters where the ice is.
import W from '../data/ice.js';
export const points = r => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
export { W };
export const inside = (R, x, z) => { let c = false; for (let i = 0, k = R.length - 1; i < R.length; k = i++) { const [a, b] = R[k], [p, q] = R[i]; if (b > z !== q > z && x < a + (p - a) * (z - b) / (q - b)) c = !c; } return c; };
export const SKATEWAY = points(W.skateway);
// ---------- tracks: the middle of the canal's swept ice every 4 m with its half width, and once round each rink
export const track = (pts, closed) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, len: at.at(-1), closed }; };
export const round = r => { const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length, out = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2; let d = 1; while (d < 60 && inside(r, cx + Math.cos(a) * d, cz + Math.sin(a) * d)) d += .25; return d; }), soft = out.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += out[(i + k + 48) % 48]; return s / 7; });
  return track(Array.from({ length: 49 }, (_, i) => { const a = i % 48 / 48 * Math.PI * 2, d = soft[i % 48]; return [cx + Math.cos(a) * d * .6, cz + Math.sin(a) * d * .6, d * .3]; }), true); };
/** The middle of the canal, south from the locks. */
const line = L => track(Array.from({ length: L.length / 3 }, (_, i) => L.slice(i * 3, i * 3 + 3)), false); export const MIDDLE = line(W.middle);
/** Its long branches, each from its end to the canal: the one across Dow's Lake. */
export const ARMS = W.arms.map(line);
/** The point s metres along a track into o: x, z, the direction (dx, dz) and the half width there. */
export function along(t, s, o) {
  if (t.closed) s = (s % t.len + t.len) % t.len; let a = 0, b = t.at.length - 1; while (b - a > 1) { const m = a + b >> 1; if (t.at[m] <= s) a = m; else b = m; } const p = t.pts[a], q = t.pts[b], L = t.at[b] - t.at[a] || 1, k = (s - t.at[a]) / L;
  o.x = p[0] + (q[0] - p[0]) * k; o.z = p[1] + (q[1] - p[1]) * k; o.dx = (q[0] - p[0]) / L; o.dz = (q[1] - p[1]) / L; o.half = p[2] + (q[2] - p[2]) * k; return o;
}
/** How far along a track the nearest point to x, z is, and how far away: [metres along, metres off]. */
export function nearest(t, x, z) { let b = 1e9, s = 0; for (let i = 1; i < t.pts.length; i++) { const [a, c] = t.pts[i - 1], dx = t.pts[i][0] - a, dz = t.pts[i][1] - c, k = Math.max(0, Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a + dx * k - x, c + dz * k - z); if (d < b) { b = d; s = t.at[i - 1] + (t.at[i] - t.at[i - 1]) * k; } } return [s, b]; }
