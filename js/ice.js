// Where one can skate: the Rideau Canal Skateway, its stairs and the outdoor rinks, as OpenStreetMap maps them
// (ottawa-geodata.js `winter`), and the ground they make for the player and the skaters. Drawn by js/skateway.js.
import { CITY_DATA } from './ottawa-geodata.js';
import { WORLD_BOUNDS } from './ottawa-frame.js';
import { winter } from './seasons.js';
import { deckHeight, groundHeight, inWater, waterSurfaceHeight } from './terrain.js';

export const ICE_LIFT = 0.09; // m of the swept ice above the water's level (the frozen water is drawn at 0.04)
export const RINK_LIFT = 0.13; // m of an outdoor rink's ice above its square or lawn
const points = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]]);
export const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [ax, az] = ring[k], [bx, bz] = ring[i];
    if ((az > z) !== (bz > z) && x < ax + ((bx - ax) * (z - az)) / (bz - az)) hit = !hit;
  }
  return hit;
};

export const SKATEWAY = points(CITY_DATA.winter.skateway[0]);
export const HUTS = CITY_DATA.winter.huts.map(points);
export const RINKS = CITY_DATA.winter.rinks.map(points);
const westEnd = Math.min(...SKATEWAY.map((p) => p[0]));
/** On the canal above the locks, between its walls */
export const onCanal = (x, z) => x > westEnd - 6 && inWater(x, z) && waterSurfaceHeight(x, z) > 15;
export const iceHeight = (x, z) => waterSurfaceHeight(x, z) + ICE_LIFT;

// --- The stairs down to the ice: a landing over the canal's wall, then a flight as long as its height asks for ----------------
const STAIR = { half: 1.15, landing: 0.9, run: 1.7 }; // m to each side, m of the landing past the wall, m along per metre down
export const STAIRS = CITY_DATA.winter.stairs.map(({ name, pts }) => {
  const [a, b] = inWater(pts[0], pts[1]) ? [[pts[2], pts[3]], [pts[0], pts[1]]] : [[pts[0], pts[1]], [pts[2], pts[3]]];
  const mapped = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / mapped, uz = (b[1] - a[1]) / mapped;
  let wall = 0;
  while (wall < mapped && !inWater(a[0] + ux * wall, a[1] + uz * wall)) wall += 0.05;
  // (the walls' coping stands 8 cm proud of the bank)
  const top = Math.max(groundHeight(a[0], a[1]), groundHeight(a[0] + ux * (wall - 0.2), a[1] + uz * (wall - 0.2))) + 0.14;
  const from = wall + STAIR.landing;
  let foot = iceHeight(a[0] + ux * (from + 3), a[1] + uz * (from + 3));
  const to = from + (top - foot) * STAIR.run;
  foot = iceHeight(a[0] + ux * to, a[1] + uz * to);
  return { name, x: a[0], z: a[1], ux, uz, wall, from, to, top, foot, half: STAIR.half };
});
/** Height of the stairs at (x, z), NaN beside them */
export function stairHeight(x, z, margin = 0) {
  for (const s of STAIRS) {
    const dx = x - s.x, dz = z - s.z, along = dx * s.ux + dz * s.uz, across = dz * s.ux - dx * s.uz;
    if (Math.abs(across) > s.half + margin || along < -0.5 || along > s.to + 0.3) continue;
    return along < s.from ? s.top : s.top + (s.foot - s.top) * Math.min(1, (along - s.from) / (s.to - s.from));
  }
  return NaN;
}

/** The winter ground at (x, z) for someone at about height `nearY`: the stairs, the canal's ice or a rink; NaN elsewhere */
export function winterGround(x, z, nearY) {
  if (!winter.skating) return NaN;
  const stairs = stairHeight(x, z);
  // (one passes under a flight, or steps onto its lowest steps from the side)
  if (stairs === stairs && (nearY === undefined || nearY > stairs - 0.6)) return stairs;
  if (onCanal(x, z)) {
    const deck = deckHeight(x, z, nearY);
    return deck === deck && (nearY === undefined || nearY > deck - 1.2) ? NaN : iceHeight(x, z);
  }
  for (const r of RINKS) if (Math.abs(x - r[0][0]) < 60 && Math.abs(z - r[0][1]) < 60 && inside(r, x, z)) return groundHeight(x, z) + RINK_LIFT;
  return NaN;
}
/** Whether (x, z) is ice to skate on, for someone at about height `y` */
export function onIce(x, z, y) {
  const h = winterGround(x, z, y);
  return h === h && Math.abs(y - h) < 0.4 && !(stairHeight(x, z) === h);
}

// --- Tracks for the skaters ----------------------------------------------------------------------------------------------
// The canal's: the middle of the swept ice every 4 m, with the ice's half width; each rink's: once around
function middleOfTheIce() {
  const n = SKATEWAY.length, [, minZ, , maxZ] = WORLD_BOUNDS;
  const west = SKATEWAY.reduce((b, p, i) => (p[0] < SKATEWAY[b][0] ? i : b), 0), south = SKATEWAY.reduce((b, p, i) => (p[1] > SKATEWAY[b][1] ? i : b), 0);
  const bank = (from, to) => { const out = []; for (let i = from; ; i = (i + 1) % n) { out.push(SKATEWAY[i]); if (i === to) return out; } };
  const one = bank(west, south), other = bank(south, west);
  const nearest = (x, z) => {
    let best = Infinity, at = null;
    for (let i = 1; i < other.length; i++) {
      const [ax, az] = other[i - 1], [bx, bz] = other[i], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < best) { best = d; at = [px, pz]; }
    }
    return { at, d: best };
  };
  let row = [];
  for (let i = 1; i < one.length; i++) {
    const [ax, az] = one[i - 1], [bx, bz] = one[i], L = Math.hypot(bx - ax, bz - az), pieces = Math.max(1, Math.round(L / 4));
    for (let k = 0; k < pieces; k++) {
      const x = ax + ((bx - ax) * k) / pieces, z = az + ((bz - az) * k) / pieces, { at, d } = nearest(x, z);
      row.push([(x + at[0]) / 2, (z + at[1]) / 2, d / 2]);
    }
  }
  // smoothed; the ends (the stairs' side of the first bridge, the edge of the map) left free
  for (let pass = 0; pass < 3; pass++) row = row.map((p, i) => [0, 1, 2].map((c) => { let s = 0, m = 0; for (let k = Math.max(0, i - 4); k <= Math.min(row.length - 1, i + 4); k++) { s += row[k][c]; m++; } return s / m; }));
  return row.filter((p) => p[2] > 4 && p[1] > minZ + 30 && p[1] < maxZ - 30);
}
function track(pts, closed) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, len: at[at.length - 1], closed };
}
export const CANAL_TRACK = track(middleOfTheIce(), false);
export const RINK_TRACKS = RINKS.map((r) => {
  const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length;
  // halfway out from the middle, rounded
  const out = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let d = 1;
    while (d < 60 && inside(r, cx + dx * d, cz + dz * d)) d += 0.25;
    return d;
  });
  const round = out.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += out[(i + k + 48) % 48]; return s / 7; });
  const pts = Array.from({ length: 49 }, (_, i) => { const a = ((i % 48) / 48) * Math.PI * 2, d = round[i % 48]; return [cx + Math.cos(a) * d * 0.6, cz + Math.sin(a) * d * 0.6, d * 0.3]; });
  return track(pts, true);
});
/** The point `s` metres along a track into `out`: x, z, the direction (dx, dz) and the half width there */
export function along(t, s, out) {
  if (t.closed) s = ((s % t.len) + t.len) % t.len;
  let lo = 0, hi = t.at.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.at[m] <= s) lo = m; else hi = m; }
  const a = t.pts[lo], b = t.pts[hi], L = t.at[hi] - t.at[lo] || 1, k = (s - t.at[lo]) / L;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k;
  out.dx = (b[0] - a[0]) / L; out.dz = (b[1] - a[1]) / L;
  out.half = a[2] + (b[2] - a[2]) * k;
  return out;
}
