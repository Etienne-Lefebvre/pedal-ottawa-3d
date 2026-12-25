// Crosswalks and the curbs on their two sides. Numbers only: next/tools/split.mjs works them out for the whole city, the ride reads them.
export const DROP = { half: 1.3, flare: .75, from: .15, to: 1.15, low: .016 }; // metres: half the level part, the sloping sides, where the ramp starts and ends behind the kerb, height at the road

/** Finds the kerb on both sides of every crossing: {x, z} on the kerb line, (tx, tz) along it, (nx, nz) towards the paving, and whether there is room for a ramp. */
export function findKerbs(gp) {
  const X = gp.get('cross'), K = gp.lines('kerb'), T = gp.head.tile, tiles = new Map(gp.head.tiles.map(t => [t[0] + ',' + t[1], t])), out = [];
  for (let i = 0; i < X.length; i += 5) {
    const [x, z, a, w, kind] = X.subarray(i, i + 5), c = Math.cos(a), s = Math.sin(a), r = w / 2 + 7, near = []; const G = [];
    for (let p = Math.floor((x - r) / T); p <= Math.floor((x + r) / T); p++) for (let q = Math.floor((z - r) / T); q <= Math.floor((z + r) / T); q++) { const t = tiles.get(p + ',' + q); if (!t) continue; for (let l = t[18]; l < t[18] + t[19]; l++) { const g = K.of(l); for (let k = 2; k < g.length; k += 2) if (Math.max(g[k - 2], g[k]) > x - r && Math.min(g[k - 2], g[k]) < x + r && Math.max(g[k - 1], g[k + 1]) > z - r && Math.min(g[k - 1], g[k + 1]) < z + r) near.push([g[k - 2], g[k - 1], g[k], g[k + 1]]); } }
    const hits = (ox, oz, dx, dz) => { const L = []; for (const g of near) { const ex = g[2] - g[0], ez = g[3] - g[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((g[0] - ox) * ez - (g[1] - oz) * ex) / D, u = ((g[0] - ox) * dz - (g[1] - oz) * dx) / D; if (t > .6 && u >= 0 && u <= 1) L.push([t, g]); } return L.sort((p, q) => p[0] - q[0]); };
    for (const sd of [-1, 1]) { const dx = -s * sd, dz = c * sd, H = hits(x, z, dx, dz)[0]; if (!H || H[0] > w / 2 + 4) { G.push(null); continue; } const g = H[1], L = Math.hypot(g[2] - g[0], g[3] - g[1]) || 1, tx = (g[2] - g[0]) / L, tz = (g[3] - g[1]) / L, nx = -tz, nz = tx; if (nx * dx + nz * dz < .9) { G.push(null); continue; } // paving is always on the left-hand normal of a kerb line
      const kx = x + dx * H[0], kz = z + dz * H[0], b = DROP.half + DROP.flare; let ok = true; for (const e of [-b, b]) { const q = hits(kx + tx * e - nx * 1, kz + tz * e - nz * 1, nx, nz)[0]; if (!q || Math.abs(q[0] - 1) > .07) ok = false; } const back = hits(kx + nx * .1, kz + nz * .1, nx, nz)[0]; const thin = back ? back[0] : 9; G.push({ x: kx, z: kz, tx, tz, nx, nz, t: H[0], room: thin, ramp: ok && thin > 2.2 }); }
    out.push({ x, z, a, w, kind, c, s, side: G });
  } return out;
}

/** The same list as it comes with the map (next/tools/split.mjs): 29 numbers each. */
export function readCrossings(gp) {
  const X = gp.get('crossing'), look = gp.get('cstyle'), out = []; for (let i = 0; i < X.length; i += 29) { const [x, z, a, w, kind] = X.subarray(i, i + 5), side = [5, 17].map(o => { const [on, x, z, tx, tz, nx, nz, t, room, ramp] = X.subarray(i + o, i + o + 10); return on ? { x, z, tx, tz, nx, nz, t, room, ramp: !!ramp } : null; }), n = i / 29; out.push({ x, z, a, w, kind, c: Math.cos(a), s: Math.sin(a), side, look: look[n * 2], way: look[n * 2 + 1] }); } return out;
}
