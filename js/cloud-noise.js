// js/cloud-noise.js
// The block of noise that clouds are carved from (js/clouds.js): `size` cells each way, repeating without a seam in all
// three directions. Two values per cell, 0 to 255: big billowing lumps, and the small ones that fray their edges.
// Only numbers, no three.js. Made once while the ride opens, in about a tenth of a second.

/** A number from 0 to 1 that is always the same for the same place and `seed` */
function random(x, y, z, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Lumps: 1 in the middle of each of `cells`³ randomly placed points, 0 far from all of them */
function lumps(size, cells, seed) {
  const out = new Float32Array(size ** 3), points = new Float32Array(cells ** 3 * 3), one = size / cells;
  for (let z = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) for (let c = 0; c < 3; c++) points[((z * cells + y) * cells + x) * 3 + c] = random(x, y, z, seed + c);
  for (let cz = 0; cz < cells; cz++) for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    // (the 27 points around this cell, once for all the places in it)
    const near = [];
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const at = ((((cz + k + cells) % cells) * cells + ((cy + j + cells) % cells)) * cells + ((cx + i + cells) % cells)) * 3;
      near.push(i + points[at], j + points[at + 1], k + points[at + 2]);
    }
    for (let z = 0; z < one; z++) for (let y = 0; y < one; y++) for (let x = 0; x < one; x++) {
      const px = (x + 0.5) / one, py = (y + 0.5) / one, pz = (z + 0.5) / one;
      let best = 1;
      for (let n = 0; n < 81; n += 3) { const dx = near[n] - px, dy = near[n + 1] - py, dz = near[n + 2] - pz, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
      out[((cz * one + z) * size + cy * one + y) * size + cx * one + x] = 1 - Math.sqrt(best);
    }
  }
  return out;
}

/** Soft waves around 0, about -1 to 1, `cells` of them across */
function waves(size, cells, seed) {
  const out = new Float32Array(size ** 3), slopes = new Float32Array(cells ** 3 * 3), one = size / cells;
  for (let z = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const up = random(x, y, z, seed) * 2 - 1, turn = random(x, y, z, seed + 1) * 2 * Math.PI, wide = Math.sqrt(1 - up * up), at = ((z * cells + y) * cells + x) * 3;
    slopes[at] = wide * Math.cos(turn); slopes[at + 1] = up; slopes[at + 2] = wide * Math.sin(turn);
  }
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  const c = new Float64Array(8);
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = (x + 0.5) / one, py = (y + 0.5) / one, pz = (z + 0.5) / one, ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz), fx = px - ix, fy = py - iy, fz = pz - iz;
    for (let n = 0; n < 8; n++) {
      const i = n & 1, j = (n >> 1) & 1, k = n >> 2, at = ((((iz + k) % cells) * cells + ((iy + j) % cells)) * cells + ((ix + i) % cells)) * 3;
      c[n] = slopes[at] * (fx - i) + slopes[at + 1] * (fy - j) + slopes[at + 2] * (fz - k);
    }
    const u = ease(fx), v = ease(fy);
    out[(z * size + y) * size + x] = 1.5 * mix(mix(mix(c[0], c[1], u), mix(c[2], c[3], u), v), mix(mix(c[4], c[5], u), mix(c[6], c[7], u), v), ease(fz));
  }
  return out;
}

/** The block: Uint8Array of size³ x 2, x first, then y, then z. `size`: a multiple of 16 */
export function cloudNoise(size = 64) {
  const all = size ** 3, big = lumps(size, 4, 11), middle = lumps(size, 8, 23), small = lumps(size, 16, 37), wide = waves(size, 4, 51), narrow = waves(size, 8, 67);
  const shape = new Float32Array(all), frays = new Float32Array(all);
  for (let i = 0; i < all; i++) {
    shape[i] = 0.55 * big[i] + 0.27 * middle[i] + 0.1 * small[i] + 0.3 * wide[i] + 0.12 * narrow[i];
    frays[i] = 0.6 * middle[i] + 0.4 * small[i];
  }
  const out = new Uint8Array(all * 2);
  // (each spread evenly over 0..1, so that a threshold of 0.7 leaves 30 % of the sky, whatever the noise looks like)
  for (const [c, values] of [[0, shape], [1, frays]]) {
    let low = Infinity, high = -Infinity;
    for (const v of values) { if (v < low) low = v; if (v > high) high = v; }
    const bins = new Uint32Array(4096), bin = (v) => Math.min(4095, Math.floor((v - low) / (high - low) * 4096));
    for (const v of values) bins[bin(v)]++;
    const ranks = new Uint8Array(4096);
    for (let n = 0, below = 0; n < 4096; n++) { ranks[n] = Math.round(255 * (below + bins[n] / 2) / all); below += bins[n]; }
    for (let i = 0; i < all; i++) out[i * 2 + c] = ranks[bin(values[i])];
  }
  return out;
}
