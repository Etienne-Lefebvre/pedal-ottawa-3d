// The Ottawa Locks: the eight locks that take the Rideau Canal down to the Ottawa River.
//
// The terrain model's 4 m grid cannot hold 10 m wide chambers with 3 m steps between them, so the flight is described
// here once, for the map build (tools/build-ottawa-geodata.mjs), the ground (terrain.js), the water (city-grid.js), the
// walls (quays.js) and the gates (landmark-locks.js). Water levels, wall heights and stairs: the federal 1 m surface
// survey. Gates and stairs along the way: OpenStreetMap (the footways across the gates). No three.js here.
//
// Positions are given along the flight: s metres down towards the river, q metres across it (positive towards Major's
// Hill Park). Heights are above FRAME.H0.

const FRAME = { ox: -203.93, oz: -454.05, ux: -0.78562, uz: -0.61871 };
export const LOCKS = {
  frame: FRAME,
  // The canal's last stretch lies under the Plaza Bridge, where the ground model is a guess: from here on the canal and
  // Canal Lane beside it (OpenStreetMap: a covered canal, a tunnel) run on between the banks surveyed at both ends
  cover: -121,
  from: -46, to: 298, // the banks along the flight, from the Plaza Bridge to the walls that open out at the river
  // Each pair of gate leaves: where they meet in the middle, pointing up the canal, and where they hang on the walls
  gates: [[-40.1, -37.4], [1.1, 3.5], [41.9, 44.5], [82.5, 85], [123.5, 126.2], [164.5, 167.5], [206.4, 209.2], [246.9, 249.7], [287.2, 290.2]],
  // The water above the first gate, between each two, and below the last. (At the survey the river stood as high as the
  // two lowest locks.)
  water: [21.3, 17.1, 14.2, 11.15, 8.15, 5.1, 2, 0.1, 0.1, 0.1],
  // Stairs down the banks: [from, to], the walls' top steps down with them; and across: [middle, half width] of the
  // western and the eastern flight, as the steps are mapped
  stairs: [
    { from: 3.7, to: 10.1, across: [[-8.55, 0.75], [7.6, 1.45]] },
    { from: 44.8, to: 48.2, across: [[-8.65, 1], [7.55, 1.45]] },
    { from: 85.8, to: 89, across: [[-8.15, 1], [7.6, 1.45]] },
    { from: 126.6, to: 130, across: [[-7.5, 1], [7.9, 1.5]] },
    { from: 211, to: 222, across: [[-10.45, 1], [11.9, 1]] }
  ],
  // The top of the walls: [s, height], level or sloping evenly in between
  coping: [[-121, 23.9], [-74, 23.9], [-60, 22.9], [3.7, 22.9], [10.1, 19.4], [44.8, 19.4], [48.2, 16.4], [85.8, 16.4], [89, 13.4], [126.6, 13.4], [130, 10.35], [211, 10.15], [222, 5.3], [310, 5.3]],
  half: 5.6, // half the width of a chamber at the gates
  bank: 12.6, // the level strip along the walls reaches this far from the middle
  lane: [[-121, 25.2], [-60, 24], [-46, 23.3]] // Canal Lane under the bridge, on the west side
};
const TAIL = 293; // (just below the last gate)
const L = Math.hypot(FRAME.ux, FRAME.uz), UX = FRAME.ux / L, UZ = FRAME.uz / L;

export const toLocks = (x, z) => { const dx = x - FRAME.ox, dz = z - FRAME.oz; return [dx * UX + dz * UZ, -dx * UZ + dz * UX]; };
export const fromLocks = (s, q) => [FRAME.ox + UX * s - UZ * q, FRAME.oz + UZ * s + UX * q];

function along(c, s) {
  let i = 1;
  while (i < c.length - 1 && s > c[i][0]) i++;
  const [s0, y0] = c[i - 1], [s1, y1] = c[i], t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
  return y0 + (y1 - y0) * t;
}
/** The height of the walls and of the level bank along them */
export const copingAt = (s) => along(LOCKS.coping, s);

/** The height of the ground along the locks and the covered canal above them, or -Infinity away from them */
export function bankAt(s, q) {
  const a = Math.abs(q);
  if (a > 22.5 || s < LOCKS.cover || s > LOCKS.to + 8) return -Infinity; // (first: this is asked of the whole city)
  const y = copingAt(s);
  if (s < LOCKS.from) {
    if (q < -22.5 || q > (s < -74 ? 17.5 : LOCKS.bank)) return -Infinity;
    return q < 0 ? y + (along(LOCKS.lane, s) - y) * Math.max(0, Math.min(1, (a - 9) / 5)) : y;
  }
  // (beyond the level strip, down to lower ground)
  const beyond = Math.max(a - LOCKS.bank, s - LOCKS.to, 0);
  return beyond < 8 ? y - 0.6 * beyond : -Infinity;
}

/** How many gates lie above (s, q): 0 on the canal, 9 on the river */
const poolAt = (s, q) => LOCKS.gates.filter(([tip, hinge]) => s > tip + ((hinge - tip) * Math.abs(q)) / LOCKS.half).length;
/** Whether (s, q) is in the water of the flight or of the covered canal above it, or on the banks */
export const alongLocks = (s, q, half = LOCKS.bank, past = 0) => s > LOCKS.cover && s < LOCKS.to + past && Math.abs(q) < half;

/** The water level in the locks at a world position, or NaN away from them */
export function lockWater(x, z) {
  const [s, q] = toLocks(x, z);
  return s > LOCKS.cover - 0.5 && s < TAIL && Math.abs(q) < 9 ? LOCKS.water[poolAt(s, q)] : NaN;
}
/** The lowest water within 5 m along the flight (beds and walls start below it) */
export const lockWaterBelow = (s) => LOCKS.water[poolAt(s + 5, 0)];

// Cuts an outline [[s, q], …] along the line through A and B, keeping its left side (Sutherland-Hodgman)
function cut(poly, [as, aq], [bs, bq]) {
  const side = ([s, q]) => (bs - as) * (q - aq) - (bq - aq) * (s - as), out = [];
  poly.forEach((p, i) => {
    const n = poly[(i + 1) % poly.length], d0 = side(p), d1 = side(n);
    if (d0 >= 0) out.push(p);
    if (d0 >= 0 !== d1 >= 0) { const t = d0 / (d0 - d1); out.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); }
  });
  return out;
}

/** The water's outline (world, flat [x, z, …]) cut at the gates into level pieces: [{ y, ring: flat [x, z, …] }] */
export function lockPools(ring) {
  const outline = [], { gates, water, half } = LOCKS, pools = [];
  for (let i = 0; i < ring.length; i += 2) outline.push(toLocks(ring[i], ring[i + 1]));
  for (const side of [1, -1]) {
    const bank = cut(outline, side > 0 ? [0, 0] : [1, 0], side > 0 ? [1, 0] : [0, 0]);
    for (let k = 0; k < water.length; k++) {
      let p = bank;
      // the leaf above keeps what lies further down; the leaf below what lies further up
      const leaf = (g) => [[gates[g][0], 0], [gates[g][1], side * half]];
      if (k > 0) { const [a, b] = leaf(k - 1); p = side > 0 ? cut(p, b, a) : cut(p, a, b); }
      if (k < gates.length) { const [a, b] = leaf(k); p = side > 0 ? cut(p, a, b) : cut(p, b, a); }
      if (p.length > 2 && Math.abs(p.reduce((s, [x, z], i) => { const [u, w] = p[(i + 1) % p.length]; return s + x * w - u * z; }, 0)) > 1) pools.push({ y: water[k], ring: p.flatMap(([s, q]) => fromLocks(s, q)) });
    }
  }
  return pools;
}

/** Which gate a narrow footbridge (flat [x, z, …]) crosses the locks on, or -1 */
export function gateOf(pts) {
  const p = [];
  for (let i = 0; i < pts.length; i += 2) p.push(toLocks(pts[i], pts[i + 1]));
  if (p.some(([, q]) => Math.abs(q) > 9) || Math.min(...p.map((a) => a[1])) > -4 || Math.max(...p.map((a) => a[1])) < 4) return -1;
  return LOCKS.gates.findIndex(([tip, hinge]) => p.every(([s]) => s > tip - 1.5 && s < hinge + 1.5));
}
/** The width of the walkways on the gates, metres */
export const GATE_WALK = 1.6;
/** The height of the planks on top of a gate */
export const gateDeck = (k) => copingAt(LOCKS.gates[k][0]) + 0.3;
