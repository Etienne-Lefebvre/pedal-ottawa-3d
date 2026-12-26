// The overhead power lines: transmission towers, wooden poles and the wires between them (next/data/power.z, from next/tools/power.mjs).
// Data: where every support stands, which line hangs on which, how many wires, and the height of most towers. Assumed: what a tower and a pole look like, how far the wires sag, and the two cables of telephone and television below the wires on poles.
import * as THREE from 'three';
import { openPack } from './data.js';
import { land } from './land.js';
import { Tinted } from './road/play.js';

const STEEL = 0x9aa09f, WOOD = 0x6f5c49, DARK = 0x3c3f40, WIRE = 0x23282a, GLASS = 0x8d9a98;
let D = null, spans = null; export const openWires = () => openPack('./data/power.z').then(p => { D = p.head; }).catch(e => console.warn('no power lines', e));
/** Which way the wires run at each support, as a unit vector: the arms stand across it */
const turned = () => { if (spans) return; spans = []; const U = D.at.map(() => [0, 0]); for (const [kind, n, ...S] of D.lines) for (let k = 1; k < S.length; k++) { const a = D.at[S[k - 1]], b = D.at[S[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (const i of [S[k - 1], S[k]]) { const u = U[i], s = u[0] * dx + u[1] * dz < 0 ? -1 : 1; u[0] += dx * s; u[1] += dz * s; } spans.push([kind, n, S[k - 1], S[k]]); } D.dir = U.map(([x, z]) => { const l = Math.hypot(x, z); return l ? [x / l, z / l] : [1, 0]; }); };
/** Where the wires hang: [metres to the side, metres above the ground] */
const hooks = (kind, h, n) => { if (kind === 0) return n === 1 ? [[.12, h - .1]] : Array.from({ length: Math.min(n, 6) }, (_, i) => i < 3 ? [[-1.05, -.35, 1.05][i], h - .55] : [[-1.05, .35, 1.05][i - 3], h - 1.75]); if (kind === 2) return Array.from({ length: Math.min(3, n) }, (_, i) => [(i - 1) * 2.6, h - 1.2]); const o = []; for (const [f, w] of [[.92, 3.1], [.79, 4], [.66, 3.4]]) for (const s of n > 3 ? [-1, 1] : [f > .8 && f < .9 ? 1 : -1]) o.push([s * w, h * f - 1.5]); o.push([0, h]); return o; };
const mat = (() => { let m; return () => m ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15, side: THREE.DoubleSide }); })();

/** Everything of the lines in one block of the city. first: whether what is solid has to be told. */
export function* buildWires(b, group, S, first) {
  const out = []; if (!D) return out; turned(); const [x0, z0, x1, z1] = b.box, here = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1, T = new Tinted(), P = new Tinted(), W = new Tinted(), F = new Tinted();
  const bar = (s, hex, a, b, w) => { // a thin rod in any direction
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = Math.abs(d[1]) / l > .9 ? [1, 0, 0] : [0, 1, 0], p = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], m = Math.hypot(...p) || 1, e = p.map(v => v / m * w / 2), f = [(d[1] * e[2] - d[2] * e[1]) / l, (d[2] * e[0] - d[0] * e[2]) / l, (d[0] * e[1] - d[1] * e[0]) / l], c = (q, i, j) => [0, 1, 2].map(k => q[k] + e[k] * i + f[k] * j); s.tone(hex);
    for (const [i, j, I, J] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const n = [0, 1, 2].map(k => (e[k] * (i + I) + f[k] * (j + J)) / w); s.quad(c(a, i, j), c(b, i, j), c(b, I, J), c(a, I, J), n); } s.fill(); };
  for (let i = 0; i < D.at.length; i++) {
    const [x, z, kind, dm, drum] = D.at[i]; if (!here(x, z)) continue; yield; const h = dm / 10, [dx, dz] = D.dir[i], y = land(x, z, 0), at = (u, v, up) => [x - dz * u + dx * v, y + up, z + dx * u + dz * v]; // u across the line, v along it
    if (kind === 0) { P.tone(WOOD); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, c = a + Math.PI / 3, r = .165, R = .115; P.quad(at(Math.cos(c) * r, Math.sin(c) * r, -.3), at(Math.cos(a) * r, Math.sin(a) * r, -.3), at(Math.cos(a) * R, Math.sin(a) * R, h), at(Math.cos(c) * R, Math.sin(c) * R, h), [-dz * Math.cos(a + .5) + dx * Math.sin(a + .5), 0, dx * Math.cos(a + .5) + dz * Math.sin(a + .5)]); } P.fill();
      const lines = spans.filter(s => s[0] === 0 && (s[2] === i || s[3] === i)), n = Math.max(0, ...lines.map(s => s[1])); if (n > 1) for (const up of n > 3 ? [h - .7, h - 1.9] : [h - .7]) { bar(P, WOOD, at(-1.2, .13, up), at(1.2, .13, up), .1); for (const s of [-1, 1]) bar(P, DARK, at(s * .7, .13, up), at(0, .13, up - .55), .035); for (const u of [-1.05, up < h - 1 ? .35 : -.35, 1.05]) bar(P, GLASS, at(u, .13, up + .04), at(u, .13, up + .17), .07); } if (drum) { bar(P, 0x8b9394, at(0, -.42, h - 3.2), at(0, -.42, h - 2.1), .46); } if (first) S.post(x, z, .17); continue; }
    if (kind === 2) { for (const s of [-1, 1]) for (const v of [-.5, .5]) bar(T, STEEL, at(s * 4.4, v * 1.6, -.2), at(s * 4.2, v * .5, h), .14); for (const up of [h, h - .8]) bar(T, STEEL, at(-4.6, 0, up), at(4.6, 0, up), .13); for (let k = 0; k < 8; k++) bar(T, STEEL, at(-4.4 + k * 1.1, 0, k % 2 ? h : h - .8), at(-3.3 + k * 1.1, 0, k % 2 ? h - .8 : h), .07); continue; }
    // a lattice tower: four legs that lean together up to the waist, braced crosswise, and three pairs of arms
    const foot = Math.max(1.6, h * .1), waist = .62, half = t => t < waist ? foot + (.75 - foot) * t / waist : .75 - .45 * (t - waist) / (1 - waist), N = 9, lv = Array.from({ length: N + 1 }, (_, k) => 1 - (1 - k / N) ** 1.18), c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], q = (k, j) => at(c4[j][0] * half(lv[k]), c4[j][1] * half(lv[k]), k ? lv[k] * h : -.3);
    for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; bar(T, STEEL, q(k, j), q(k + 1, j), k < 5 ? .17 : .13); if (k < N - 1) { bar(T, STEEL, q(k, j), q(k + 1, m), .075); bar(T, STEEL, q(k, m), q(k + 1, j), .075); } bar(T, STEEL, q(k + 1, j), q(k + 1, m), .08); }
    for (const [f, w] of [[.92, 3.1], [.79, 4], [.66, 3.4]]) for (const s of [-1, 1]) { const r = half(f), end = at(s * w, 0, h * f); for (const v of [-1, 1]) { bar(T, STEEL, at(s * r, v * r, h * f), end, .09); bar(T, STEEL, at(s * r, v * r, h * f + 1.1), end, .08); } bar(T, GLASS, end, at(s * w, 0, h * f - 1.45), .12); }
    if (first) for (const [a, c] of c4) { const p = at(a * foot, c * foot, 0); S.post(p[0], p[2], .3); }
  }
  for (const [kind, n, i, j] of spans) {
    const A = D.at[i], B = D.at[j]; if (!here((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)) continue; yield; const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 2 || L > 700) continue; const hang = (p, k) => { const [x, z, kd, dm] = D.at[p], d = D.dir[p], H = hooks(kd, dm / 10, n), o = H[Math.min(k, H.length - 1)], g = land(x, z, 0), side = d[0] * (B[0] - A[0]) + d[1] * (B[1] - A[1]) < 0 ? -1 : 1; return [x - d[1] * o[0] * side, g + o[1], z + d[0] * o[0] * side]; }, m = Math.max(4, Math.min(16, Math.round(L / 9)));
    const wire = (s, a, b, sag, w) => { let was = a; for (let k = 1; k <= m; k++) { const t = k / m, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; bar(s, WIRE, was, p, w); was = p; } };
    const count = kind ? hooks(1, 30, n).length : Math.min(n, 6); for (let k = 0; k < count; k++) wire(kind ? F : W, hang(i, k), hang(j, k), kind ? Math.min(9, L * L / 7800) : Math.min(1.6, L * L / 2600), kind ? .055 : .024);
    if (!kind) for (const [up, w] of [[6.6, .05], [6.15, .035]]) { const on = p => [D.at[p][0], land(D.at[p][0], D.at[p][1], 0) + up, D.at[p][1]]; wire(W, on(i), on(j), Math.min(1, L * L / 3200), w); }
  }
  const put = (s, more) => { const e = s.mesh(mat()); if (!e) return; e.geometry.computeBoundingSphere(); Object.assign(e, more); group.add(e); out.push(e); }; put(T, { reach: 2000 }); put(P, { reach: 420 }); put(W, { reach: 240, castShadow: false }); put(F, { reach: 900, castShadow: false }); return out;
}
