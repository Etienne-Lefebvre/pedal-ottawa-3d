// What the dip of dip.js looks like: a hole in the old street, the lowered road with its paint, the walls, and the bridge above.
import * as THREE from 'three';
import { BRIDGE, X, Z, DX, DZ, HALF, DECK, LEN, SLAB, depth, spot } from './dip.js';
import { land, onTop } from './land.js';
import { U } from './data.js';

/** Cuts the open parts of the dip out of a shape, with everything attached to its corners. ox, oz: where the shape's own zero lies. */
export function punch(g, ox = 0, oz = 0) {
  if (!BRIDGE || !g) return g; const P = g.attributes.position.array, A = Object.entries(g.attributes), I = g.index.array, st = (x, z) => [(x + ox - X) * DX + (z + oz - Z) * DZ, (z + oz - Z) * DX - (x + ox - X) * DZ]; let hit = false;
  const keep = [], more = A.map(() => []), m = P.length / 3; let n = m; const holes = [[DECK, LEN], [-LEN, -DECK]];
  for (let i = 0; i < I.length; i += 3) {
    const T = [I[i], I[i + 1], I[i + 2]], Q = T.map(k => st(P[k * 3], P[k * 3 + 2])); if (Q.every(q => q[1] >= HALF) || Q.every(q => q[1] <= -HALF) || Q.every(q => q[0] >= LEN) || Q.every(q => q[0] <= -LEN) || Q.every(q => Math.abs(q[0]) <= DECK)) { keep.push(...T); continue; }
    let left = [Q.map((q, k) => [q[0], q[1], +(k === 0), +(k === 1), +(k === 2)])]; hit = true; // each piece: corners [s, t, share of the three old corners]
    for (const [a, b] of holes) { const next = []; for (let R of left) for (const [c, v, w] of [[0, a, -1], [0, b, 1], [1, -HALF, -1], [1, HALF, 1]]) { const inn = [], out = []; for (let k = 0; k < R.length; k++) { const p = R[k], q = R[(k + 1) % R.length], e = (p[c] - v) * w, d = (q[c] - v) * w; (e > 0 ? out : inn).push(p); if (e > 0 !== d > 0) { const u = e / (e - d), x = p.map((r, j) => r + (q[j] - r) * u); inn.push(x); out.push(x); } } if (out.length > 2) next.push(out); R = inn; if (R.length < 3) break; } left = next; }
    for (const R of left) { const id = R.map(r => { const k = [2, 3, 4].findIndex(c => r[c] > .999999); if (k >= 0) return T[k]; A.forEach(([, a], j) => { for (let c = 0; c < a.itemSize; c++) { const v = [0, 1, 2].reduce((t, q) => t + a.array[T[q] * a.itemSize + c] * r[q + 2], 0); more[j].push(a.array instanceof Float32Array ? v : Math.round(v)); } }); return n++; }); for (let k = 1; k + 1 < id.length; k++) keep.push(id[0], id[k], id[k + 1]); }
  }
  if (!hit) return g; const o = new THREE.BufferGeometry(); A.forEach(([k, a], j) => { const d = new a.array.constructor(n * a.itemSize); d.set(a.array); d.set(more[j], m * a.itemSize); o.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized)); }); o.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1)); return o;
}

const at = (s, t) => [X + DX * s - DZ * t, Z + DZ * s + DX * t], LOW = (s, t) => { const [x, z] = at(Math.max(-LEN, Math.min(LEN, s)) * .9999, t * .998); return land(x, z, 1); }, TOP = (s, t) => { const [x, z] = at(s, t * 1.02); return land(x, z); };
class Shape { constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  /** A sheet between two lines of points, each (k) => [s, y, t]; n: which way it faces. */
  sheet(N, a, b, n) { const o = this.p.length / 3; for (let k = 0; k <= N; k++) for (const [s, y, t] of [a(k), b(k)]) { const [x, z] = at(s, t); this.p.push(x, y, z); this.n.push(DX * n[0] - DZ * n[2], n[1], DZ * n[0] + DX * n[2]); this.u.push(n[0] ? t : s, y); if (k && this.p.length / 3 - o & 1) { const q = o + k * 2; this.i.push(q - 2, q, q - 1, q - 1, q, q + 1); } } }
  mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; return o; } }

/** Poured concrete: panels of three metres, rain streaks, a darker foot. */
function concrete(noise) {
  const m = new THREE.MeshStandardMaterial({ color: 0x9b968b, roughness: .9, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.tNoise = { value: noise }; s.uniforms.uWet = U.uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tNoise; uniform float uWet;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat jw = fwidth(vC.x) + .012, jo = smoothstep(jw, 0., abs(fract(vC.x / 3. + .5) - .5) * 3.); vec4 c1 = texture2D(tNoise, vC / vec2(9., 6.)), c2 = texture2D(tNoise, vec2(vC.x / 1.7, vC.y / 24.)); diffuseColor.rgb *= (.66 + .5 * c1.r) * (1. - .35 * smoothstep(.5, .75, c2.r)) * (1. - .45 * jo) * mix(1., .62, uWet);'); }; m.customProgramCacheKey = () => 'dipwall'; return m;
}
export function buildDip(group, road, noise) {
  if (!BRIDGE) return; const F = new Shape(), W = new Shape(), N = LEN * 2, M = 8, s = k => k - LEN, add = o => { group.add(o); return o; };
  for (let j = 0; j < M; j++) { const a = -HALF + HALF * 2 * j / M, b = -HALF + HALF * 2 * (j + 1) / M; F.sheet(N, k => [s(k), LOW(s(k), a), a], k => [s(k), LOW(s(k), b), b], [0, 1, 0]); }
  const floor = add(F.mesh(road)); floor.geometry.computeVertexNormals(); { const n = floor.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const I = floor.geometry.index.array, P = floor.geometry.attributes.position; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; if ((P.getX(b) - P.getX(a)) * (P.getZ(c) - P.getZ(a)) - (P.getX(c) - P.getX(a)) * (P.getZ(b) - P.getZ(a)) > 0) { I[i + 1] = c; I[i + 2] = b; } } }
  const up = (q, t) => TOP(q, t) + 1.05, rail = .28; for (const k of [-1, 1]) { const t = k * HALF, o = k * (HALF + rail); W.sheet(N, i => [s(i), LOW(s(i), t * .999) - .1, t], i => [s(i), Math.abs(s(i)) <= DECK - .5 ? TOP(s(i), t) - SLAB : up(s(i), t), t], [0, 0, -k]);
    for (const q of [-1, 1]) { const n = LEN - DECK | 0, c = i => q * (DECK + (LEN - DECK) * i / n); W.sheet(n, i => [c(i), up(c(i), t), t], i => [c(i), up(c(i), t), o], [0, 1, 0]); W.sheet(n, i => [c(i), up(c(i), t), o], i => [c(i), up(c(i), t) - 1.3, o], [0, 0, k]); } }
  for (const q of [-1, 1]) { const c = i => -HALF + HALF * 2 * i / M, a = q * DECK, b = q * (DECK - rail), y = i => land(...at(b, c(i) * .999)); W.sheet(M, i => [a, y(i) - SLAB, c(i)], i => [a, y(i) + 1.05, c(i)], [q, 0, 0]); W.sheet(M, i => [a, y(i) + 1.05, c(i)], i => [b, y(i) + 1.05, c(i)], [0, 1, 0]); W.sheet(M, i => [b, y(i) + 1.05, c(i)], i => [b, y(i) - .1, c(i)], [-q, 0, 0]); }
  for (let j = 0; j < M; j++) { const a = -HALF + HALF * 2 * j / M, b = -HALF + HALF * 2 * (j + 1) / M, n = 22, c = i => -DECK + DECK * 2 * i / n, y = (i, t) => land(...at(c(i) * .999, t * .999)) - SLAB; W.sheet(n, i => [c(i), y(i, a), a * 1.03], i => [c(i), y(i, b), b * 1.03], [0, -1, 0]); }
  add(W.mesh(concrete(noise))).castShadow = true;
  const P = new Shape(), line = (t, w, a, b) => { const n = Math.ceil(b - a); P.sheet(n, k => [a + (b - a) * k / n, LOW(a + (b - a) * k / n, t) + .012, t - w / 2], k => [a + (b - a) * k / n, LOW(a + (b - a) * k / n, t) + .012, t + w / 2], [0, 1, 0]); }; for (let q = -LEN + 2; q < LEN - 4; q += 6) line(0, .1, q, q + 4); for (const t of [-HALF + .3, HALF - .3]) line(t, .1, -LEN, LEN);
  const paint = add(P.mesh(onTop(new THREE.MeshStandardMaterial({ color: 0xc9c7bd, roughness: .7, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })))); paint.renderOrder = 1;
}
