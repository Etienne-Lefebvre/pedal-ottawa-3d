// What lies beyond the map: nothing we know, so a plain meadow that goes on at the height of the map's edge, and the river where the river goes on.
// Nobody can ride there (keepIn in ground.js); it only keeps the edge from looking like a cliff.
import * as THREE from 'three';
import { land } from './land.js';
const STEP = 8, OUT = [0, 30, 120, 400, 1500, 9000]; // metres along the edge; how far out each ring lies

export function beyond(pack, bounds, meadow, water) {
  const [x0, z0, x1, z1] = bounds, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, E = [], group = new THREE.Group();
  const side = (ax, az, bx, bz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / STEP); for (let i = 0; i < n; i++) E.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]); }; side(x0, z0, x1, z0); side(x1, z0, x1, z1); side(x1, z1, x0, z1); side(x0, z1, x0, z0);
  // where the edge crosses water, and how high that stands
  const V = pack.get('river.v'), J = pack.get('river.i'), Y = pack.get('river.y'), n = E.length, I = []; for (let i = 0; i < J.length; i += 3) { const x = [0, 1, 2].map(k => V[J[i + k] * 2]), z = [0, 1, 2].map(k => V[J[i + k] * 2 + 1]); if (Math.min(...x) < x0 + 3 || Math.max(...x) > x1 - 3 || Math.min(...z) < z0 + 3 || Math.max(...z) > z1 - 3) I.push(J[i], J[i + 1], J[i + 2]); }
  const wet = E.map(([x, z]) => { x += Math.sign(cx - x) * (Math.abs(x - cx) > hx - 1 ? 1.5 : 0); z += Math.sign(cz - z) * (Math.abs(z - cz) > hz - 1 ? 1.5 : 0);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], s = (p, q) => (V[q * 2] - V[p * 2]) * (z - V[p * 2 + 1]) - (V[q * 2 + 1] - V[p * 2 + 1]) * (x - V[p * 2]), u = s(a, b), v = s(b, c), w = s(c, a); if (u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0) return Y[a]; } return null; });
  const high = E.map(([x, z]) => land(x, z) + .1), at = (i, k) => { const [x, z] = E[i % n], d = OUT[k]; return [cx + (x - cx) * (hx + d) / hx, cz + (z - cz) * (hz + d) / hz]; };
  const flat = OUT.map((_, k) => { const w = [0, 2, 6, 16, 40, 80][k]; return high.map((h, i) => { let t = 0, m = 0; for (let j = -w; j <= w; j++) { const q = (i + j + n) % n; if (wet[q] === null) { t += high[q]; m++; } } return m ? t / m : h; }); }); // the further out, the smoother
  const meadows = [[], []], waters = [[], []], quad = ([P, X], a, b, c, d) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); X.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, river = wet[i] !== null && wet[j] !== null; for (let k = 0; k + 1 < OUT.length; k++) { const p = [at(i, k), at(j, k), at(j, k + 1), at(i, k + 1)], y = river ? [wet[i], wet[j], wet[j], wet[i]] : [flat[k][i], flat[k][j], flat[k + 1][j], flat[k + 1][i]], [a, b, c, d] = p.map(([x, z], q) => [x, y[q], z]); quad(river ? waters : meadows, a, b, c, d);
      if (!river) for (const [q, near] of [[i, (i + n - 1) % n], [j, (j + 1) % n]]) { if (wet[q] === null && wet[near] === null) continue; const [f, g] = [at(q, k), at(q, k + 1)], low = (wet[q] ?? wet[near]) - 1.5, u = [f[0], flat[k][q], f[1]], v = [g[0], flat[k + 1][q], g[1]]; quad(meadows, u, v, [g[0], low, g[1]], [f[0], low, f[1]]); } } }
  for (const [[P, X], mat] of [[meadows, meadow], [waters, water]]) { if (!X.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(X); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = 'beyond'; group.add(m); }
  return group;
}
