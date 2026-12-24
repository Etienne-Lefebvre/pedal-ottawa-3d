// js/grass-plots.js
// The plots that the blades of grass stand in (js/grass.js), in plain numbers: which of them have any lawn, and one plot full
// of blades. No three.js here (tests/grass.test.mjs).

export const PLOT = 2; // m

/**
 * Which plots have any lawn: polygons as flat lists of x, z with holes. Numbers i and j count plots from (0, 0).
 * → has(i, j)
 */
export function lawnPlots(lawns, size = PLOT) {
  const found = new Set(), key = (i, j) => i * 65536 + j;
  for (const { ring, holes = [] } of lawns) {
    const edges = [];
    for (const points of [ring, ...holes]) for (let k = 0; k < points.length; k += 2) {
      const n = (k + 2) % points.length;
      edges.push([points[k] / size, points[k + 1] / size, points[n] / size, points[n + 1] / size]);
    }
    // the plots its outline runs through
    for (const [ax, az, bx, bz] of edges) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4) || 1;
      for (let k = 0; k <= n; k++) found.add(key(Math.floor(ax + ((bx - ax) * k) / n), Math.floor(az + ((bz - az) * k) / n)));
    }
    // and those whose middle lies inside, row by row
    const zs = edges.map((e) => e[1]);
    for (let j = Math.floor(Math.min(...zs)); j <= Math.max(...zs); j++) {
      const z = j + 0.5, cuts = [];
      for (const [ax, az, bx, bz] of edges) if ((az <= z) !== (bz <= z)) cuts.push(ax + ((z - az) / (bz - az)) * (bx - ax));
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = Math.ceil(cuts[c] - 0.5); i + 0.5 <= cuts[c + 1]; i++) found.add(key(i, j));
    }
  }
  return { has: (i, j) => found.has(key(i, j)), size: found.size };
}

/** One plot of `count` blades: aBlade is the place (-1..1 m), the side (-1, 0, 1) and the height along the blade (0..1), aKind its turn, height (m), lean and a random number. The
 *  first blades are the same whatever the count; those after `steady` have their height as a negative number: extra ones, for close by */
export function plotOfBlades(count, joints, { steady = count, seed = 7 } = {}) {
  let s = seed;
  const random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const corners = joints ? [[-1, 0], [1, 0], [-0.8, 0.5], [0.8, 0.5], [0, 1]] : [[-1, 0], [1, 0], [0, 1]], faces = joints ? [0, 1, 2, 2, 1, 3, 2, 3, 4] : [0, 1, 2];
  const blade = new Float32Array(count * corners.length * 4), kind = new Float32Array(count * corners.length * 4), index = new Uint16Array(count * faces.length);
  for (let b = 0; b < count; b++) {
    // (the R2 sequence: spread evenly at any count, and shaken a little so that no rows show)
    const spread = (step) => { const v = (b * step + 0.5 + (random() - 0.5) * 0.03) % 1; return v * 2 - 1; }, x = spread(0.7548776662), z = spread(0.5698402910);
    const of = [random() * Math.PI * 2, (0.035 + 0.045 * random() ** 1.6) * (b < steady ? 1 : -1), 0.25 + 0.75 * random(), random()];
    corners.forEach(([side, up], c) => { const v = (b * corners.length + c) * 4; blade.set([x, z, side, up], v); kind.set(of, v); });
    faces.forEach((f, k) => { index[b * faces.length + k] = b * corners.length + f; });
  }
  return { blade, kind, index };
}
