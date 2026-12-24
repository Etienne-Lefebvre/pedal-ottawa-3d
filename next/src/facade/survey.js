// Looks at the map from above: which walls face a street, which a yard, and which stand against the house next door, and how high that is.
// Written anew for Ottawa after the survey of Boris Bikes: buildings here have several parts, and a tower looks over its neighbours. Used once, while loading.
const S = 1; // metres per cell
export class Survey {
  constructor(pack, sp) {
    const ring = pack.lines('ring'), rings = pack.get('rings'), mh = pack.get('mh'), N = rings.length - 1, xy = pack.get('ring.xy'); this.h = pack.get('h'); this.base = pack.get('base'); this.main = pack.get('main'); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < xy.length; i += 2) { const x = xy[i], z = xy[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    this.x = x0 -= 30; this.z = z0 -= 30; const w = this.w = Math.ceil((x1 - x0 + 30) / S), d = this.d = Math.ceil((z1 - z0 + 30) / S), b = this.b = new Uint16Array(w * d), r = this.r = new Uint16Array(w * d);
    for (let i = 0; i < N; i++) { // each footprint, line by line, courtyards left open; of two parts the higher one stays
      if (mh[i] > 2.4) continue; let lo = 1e9, hi = -1e9; const P0 = ring.of(rings[i]); for (let j = 1; j < P0.length; j += 2) { if (P0[j] < lo) lo = P0[j]; if (P0[j] > hi) hi = P0[j]; }
      for (let q = Math.ceil((lo - z0) / S - .5), e = Math.floor((hi - z0) / S - .5); q <= e; q++) { const z = z0 + (q + .5) * S, X = []; for (let g = rings[i]; g < rings[i + 1]; g++) { const P = ring.of(g), n = P.length; for (let a = 0, p = n - 2; a < n; p = a, a += 2) { const za = P[a + 1], zp = P[p + 1]; if ((za > z) !== (zp > z)) X.push((P[p] - P[a]) * (z - za) / (zp - za) + P[a]); } }
        X.sort((p, v) => p - v); for (let a = 0; a + 1 < X.length; a += 2) for (let u = q * w + Math.max(0, Math.ceil((X[a] - x0) / S - .5)), t = q * w + Math.floor((X[a + 1] - x0) / S - .5) + 1; u < t; u++) { const v = b[u]; if (!v || this.h[v - 1] + this.base[v - 1] < this.h[i] + this.base[i]) b[u] = i + 1; } } }
    const E = this.E = sp.get('edges'), L = sp.lines('edge'); this.names = sp.head.names;
    for (let e = 0; e < L.n; e++) { if (E[e * 8 + 3] > 8) continue; const p = L.of(e), hw = Math.max(1.4, E[e * 8 + 5] / 20); for (let k = 0; k + 3 < p.length; k += 2) { const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, l = Math.hypot(dx, dz), n = Math.ceil(l * 1.2), m = Math.ceil(hw * 1.2); if (l < .01) continue; const nx = -dz / l * hw / m, nz = dx / l * hw / m; for (let i = 0; i <= n; i++) for (let j = -m; j <= m; j++) { const u = Math.floor((ax + dx * i / n + nx * j - x0) / S), v = Math.floor((az + dz * i / n + nz * j - z0) / S); if (u >= 0 && v >= 0 && u < w && v < d) r[v * w + u] = e + 1; } } }
    this.o = { k: 0, e: -1, pave: 99, over: 0 };
  }
  /** The wall from (x1,z1) to (x2,z2) of building m, outside on the right of the way, from y upwards (heights above the zero of the map).
   *  k: 0 against the house next door (over: the height of that), 1 yard or alley, 2 street or open ground. e: the street, pave: metres to its carriageway. */
  wall(m, x1, z1, x2, z2, y) {
    const o = this.o, dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1e-6, nx = dz / L, nz = -dx / L, n = L > 14 ? 5 : L > 4 ? 3 : 1, { w, d: H, b, r, main, h, base } = this, up = y > base[m] + 2.4; let party = 0, best = 99, e = -1, open = 0, over = 0, shy = 0;
    for (let q = 0; q < n; q++) { const t = (q + .5) / n, px = x1 + dx * t - this.x, pz = z1 + dz * t - this.z; let d = .9, hit = 0; for (; d < 26; d += d < 6 ? .8 : 1.1) { const u = Math.floor((px + nx * d) / S), v = Math.floor((pz + nz * d) / S); if (u < 0 || v < 0 || u >= w || v >= H) break; const a = v * w + u, c = b[a]; if (c) { if (main[c - 1] === m) { if (d > 2.6 && !up) { hit = 3; break; } continue; } const top = h[c - 1] + base[c - 1]; if (top > y + .6) { hit = 1; if (d < 1.75) over = Math.max(over, top); break; } continue; } if (r[a]) { hit = 2; if (d < best) { best = d; e = r[a] - 1; } break; } } if (hit === 1 && d < 1.75) party++; else if (hit === 3) shy++; else if (hit !== 2 && d > 13) open++; }
    o.e = e; o.pave = best; o.over = over; o.k = party * 2 > n ? 0 : e >= 0 ? 2 : open * 2 > n ? 2 : 1; return o;
  }
  street(e) { return e >= 0 && this.E[e * 8 + 2] ? this.names[this.E[e * 8 + 2] - 1] : ''; }
  rank(e) { return e >= 0 ? this.E[e * 8 + 3] : 9; }
}
