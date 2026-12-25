// The trees of the whole city as the ride loads them at its start: 160,000 of them, in six bytes each. They lie in squares of 25.6 m, a count for every square, and each tree's place in its square to 10 cm.
const CELL = 25.6, STEP = .1, TALL = .15, CROWN = .1; // metres
const byte = v => Math.max(0, Math.min(255, Math.round(v)));
/** trees: [{ x, z, tall, crown, shape, year }], bounds: [x0, z0, x1, z1] of the map. For next/tools/split.mjs. */
export function packTrees(trees, [X0, Z0, X1]) {
  const W = Math.ceil((X1 - X0) / CELL), cell = t => Math.floor((t.z - Z0) / CELL) * W + Math.floor((t.x - X0) / CELL), L = trees.map(t => [cell(t), t]).sort((a, b) => a[0] - b[0] || a[1].z - b[1].z || a[1].x - b[1].x), n = new Uint16Array((L.at(-1)?.[0] ?? -1) + 1), N = L.length, o = { 'tree.x': new Uint8Array(N), 'tree.z': new Uint8Array(N), 'tree.tall': new Uint8Array(N), 'tree.crown': new Uint8Array(N), 'tree.shape': new Uint8Array(N), 'tree.year': new Uint8Array(N) };
  L.forEach(([c, t], i) => { n[c]++; o['tree.x'][i] = byte((t.x - X0 - c % W * CELL) / STEP - .5); o['tree.z'][i] = byte((t.z - Z0 - Math.floor(c / W) * CELL) / STEP - .5); o['tree.tall'][i] = byte(t.tall / TALL); o['tree.crown'][i] = byte(t.crown / CROWN); o['tree.shape'][i] = byte(t.shape); o['tree.year'][i] = byte(t.year); }); return { 'tree.n': n, ...o };
}
/** The same trees again, from the pack of the streets. */
export function unpackTrees(pack) {
  const [X0, Z0, X1] = pack.head.bounds, W = Math.ceil((X1 - X0) / CELL), [n, x, z, tall, crown, shape, year] = ['n', 'x', 'z', 'tall', 'crown', 'shape', 'year'].map(k => pack.get('tree.' + k)), out = []; let i = 0;
  for (let c = 0; c < n.length; c++) for (let k = n[c]; k; k--, i++) out.push({ x: X0 + c % W * CELL + (x[i] + .5) * STEP, z: Z0 + Math.floor(c / W) * CELL + (z[i] + .5) * STEP, tall: tall[i] * TALL, crown: crown[i] * CROWN, shape: shape[i], year: year[i] }); return out;
}
