// tools/find-trees.mjs — the trees no list has: single crowns in the federal 1 m laser survey (tools/fetch-wide-heights.py), for tools/build-ottawa-geodata.mjs.
//
// The City's list has the trees along its streets and in its parks. The land along the canal and the rivers is the National Capital Commission's, and Gatineau
// is another city: no list has their trees, and OpenStreetMap has only some. The survey shows the height of everything above the ground, so a crown is a hill in
// it: a spot higher than all others around it, as far as a crown of that height reaches. What is measured is where a tree stands and how high and wide it is.
// Its kind is an assumption (tools/place-trees.mjs), and in a dense wood two crowns that have grown together count as one.
export const LEAST = 3.5, MOST = 34; // m: lower things are shrubs, cars and signs, and no tree here is taller
/** How far around its top a tree of height h has to be the highest, in metres */
export const apart = (h) => (h < 7 ? 1.5 : h < 11 ? 2.3 : h < 16 ? 3 : h < 22 ? 3.7 : 4.4);

/**
 * The tops of the crowns, as [x, z, height]. `at(k)`: the survey's height in cell k, NaN where there is none; `W`, `H`: its size; `X0`, `Z0`: its north-west corner.
 * `wanted(x, z)`: whether a tree is wanted there at all (not in a building, on a street or in water).
 */
export function findTrees({ at, W, H, X0, Z0, wanted }) {
  const R = 6, rows = 2 * R + 3, soft = Array.from({ length: rows }, () => new Float32Array(W)), have = new Int32Array(rows).fill(-1), v = (k) => { const h = at(k); return h > 0 && h < 45 ? h : 0; }, out = [];
  // a gentle blur: a leaf that sticks out isn't a tree. Row by row, because the whole survey twice over wouldn't fit into the memory
  const row = (j) => { const s = ((j % rows) + rows) % rows, o = soft[s]; if (have[s] === j) return o; have[s] = j; if (j < 1 || j >= H - 1) { o.fill(0); return o; } const c = j * W;
    for (let i = 1; i < W - 1; i++) { const m = v(c + i); o[i] = m <= 0 ? 0 : m * 0.28 + (v(c + i - 1) + v(c + i + 1) + v(c + i - W) + v(c + i + W)) * 0.12 + (v(c + i - W - 1) + v(c + i - W + 1) + v(c + i + W - 1) + v(c + i + W + 1)) * 0.06; } return o; };
  const RINGS = new Map(), ring = (r) => { let l = RINGS.get(r); if (!l) { l = []; const n = Math.floor(r); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if ((a || b) && a * a + b * b <= r * r) l.push([a, b]); l.sort((p, q) => p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2); RINGS.set(r, l); } return l; };
  for (let j = R; j < H - R; j++) { const o = row(j), near = Array.from({ length: 2 * R + 1 }, (_, b) => row(j + b - R));
    for (let i = R; i < W - R; i++) { const h = o[i]; if (h < LEAST * 0.8 || o[i - 1] > h || o[i + 1] >= h) continue; let top = true; for (const [a, b] of ring(apart(h))) { const q = near[b + R][i + a]; if (q > h || (q === h && (b > 0 || (b === 0 && a > 0)))) { top = false; break; } } if (!top) continue;
      // a pole, a wire or a sign is one or two cells wide: a crown fills most of the square around its top
      let full = 0, lo = 99, hi = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = v((j + b) * W + i + a); if (q > h * 0.45) full++; lo = Math.min(lo, q); hi = Math.max(hi, q); } if (full < 7) continue;
      if (hi - lo < 0.12 || hi > MOST) continue; // a roof, a truck, a tank: flat on top. Or a crane
      const x = X0 + i + 0.5, z = Z0 + j + 0.5; if (wanted(x, z)) out.push([x, z, Math.max(h, v(j * W + i))]); } }
  return out;
}

/**
 * Where a tree can stand: a function of x and z that is false in a building or within 1.5 m of one, on a street, a track or a bridge, and in water.
 * All of them as in the data: buildings { ring, holes }, roads { pts, width, kind, bridge, tunnel }, railways { pts }, water { ring, holes } with flat rings
 */
export function treeGround({ buildings, roads, railways, water, X0, Z0, W, H }) {
  const M = new Uint8Array(W * H);
  const fill = (rings, v) => { let b = Infinity, d = -Infinity; for (let i = 1; i < rings[0].length; i += 2) { b = Math.min(b, rings[0][i]); d = Math.max(d, rings[0][i]); } for (let j = Math.max(0, Math.floor(b - Z0)); j <= Math.min(H - 1, d - Z0); j++) { const z = Z0 + j + 0.5, xs = []; for (const r of rings) for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) if (r[k + 1] > z !== r[i + 1] > z) xs.push(r[k] + (r[i] - r[k]) * (z - r[k + 1]) / (r[i + 1] - r[k + 1])); xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.round(xs[k] - X0)); i < Math.min(W, Math.round(xs[k + 1] - X0)); i++) M[j * W + i] = v; } };
  const along = (p, r, v) => { for (let q = 2; q < p.length; q += 2) { const L = Math.hypot(p[q] - p[q - 2], p[q + 1] - p[q - 1]), n = Math.max(1, Math.ceil(L / Math.max(0.8, r * 0.4))); for (let s = 0; s <= n; s++) { const x = p[q - 2] + (p[q] - p[q - 2]) * s / n, z = p[q - 1] + (p[q + 1] - p[q - 1]) * s / n; for (let j = Math.max(0, Math.floor(z - r - Z0)); j <= Math.min(H - 1, z + r - Z0); j++) for (let i = Math.max(0, Math.floor(x - r - X0)); i <= Math.min(W - 1, x + r - X0); i++) if ((X0 + i + 0.5 - x) ** 2 + (Z0 + j + 0.5 - z) ** 2 <= r * r) M[j * W + i] = v; } } };
  for (const w of water) fill([w.ring, ...(w.holes || [])], 1);
  for (const r of roads) if (!r.tunnel) { if (r.bridge) along(r.pts, r.width / 2 + 3, 1); else if (!/^(footway|path|steps|cycleway|track|pedestrian)$/.test(r.kind)) along(r.pts, r.width / 2, 1); }
  for (const r of railways) if (!r.tunnel) along(r.pts, 3, 1);
  for (const b of buildings) { fill([b.ring, ...(b.holes || [])], 1); along([...b.ring, b.ring[0], b.ring[1]], 1.6, 1); }
  return (x, z) => { const i = Math.floor(x - X0), j = Math.floor(z - Z0); return i >= 0 && j >= 0 && i < W && j < H && !M[j * W + i]; };
}
