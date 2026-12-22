// tools/bridge-decks.mjs — one level deck for a bridge OpenStreetMap maps as several ways side by side, for
// tools/build-ottawa-geodata.mjs: the sidewalks and bike paths beside a carriageway lie at its height, and the
// carriageway's deck reaches out to them. A path's own survey is not used for this: it reads trees, trusses and buses, and
// at its ends the ground, which the 4 m terrain smears down the wall beside the bridge.
const GAP = 5.5; // m between a carriageway's edge and the path beside it, at most
const PAST = 15; // m a sidewalk's bridge may go on beyond the end of the carriageway's
const STEP = 6; // m between a joined path's points
const PATH = /^(footway|path|cycleway|pedestrian)$/;
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

/** The carriageway (of `roads`: { pts: flat, ys, width }) a path `width` wide runs beside at (x, z), heading (ux, uz):
 *  { road, i, t, y: its deck's height there, offset: to its right }, or null */
export function roadBeside(x, z, ux, uz, width, roads) {
  let best = null, least = Infinity;
  for (const road of roads) for (let i = 0; i + 1 < road.ys.length; i++) {
    const [ax, az, bx, bz] = road.pts.slice(i * 2, i * 2 + 4), dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1 || Math.abs(ux * dx + uz * dz) < 0.96 * L) continue;
    const s = ((x - ax) * dx + (z - az) * dz) / L, offset = ((z - az) * dx - (x - ax) * dz) / L, past = Math.max(0, -s, s - L);
    if (past > PAST || Math.abs(offset) - (width + road.width) / 2 > GAP) continue;
    const score = Math.abs(offset) + past * 2;
    if (score >= least) continue;
    const t = Math.max(0, Math.min(1, s / L));
    least = score;
    best = { road, i, t, past, offset, y: road.ys[i] + (road.ys[i + 1] - road.ys[i]) * t };
  }
  return best;
}

/** Lays `path` ({ kind, pts, ys, width }) on the decks of the `roads` it runs beside: gives it points every few metres,
 *  at the carriageway's height or on the ground where that is higher. Returns the joined points ([{ x, z, road, i, offset }]) */
export function joinPath(path, roads, ground) {
  if (!PATH.test(path.kind)) return [];
  const points = []; // { x, z, y, fixed }
  const joined = [];
  for (let i = 0; i + 1 < path.ys.length; i++) {
    const [ax, az, bx, bz] = path.pts.slice(i * 2, i * 2 + 4), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const beside = L > 0.1 && roadBeside(x, z, (bx - ax) / L, (bz - az) / L, path.width, roads);
      if (beside) joined.push({ x, z, ...beside });
      points.push({ x, z, y: beside ? Math.max(beside.y, ground(x, z)) : path.ys[i] + (path.ys[i + 1] - path.ys[i]) * t, fixed: !!beside || k === 0 || k === n });
    }
  }
  if (!joined.length) return joined;
  // from where it leaves the carriageway to its next own height, in a straight line
  for (let a = 0; a < points.length;) {
    let b = a + 1;
    while (b < points.length && !points[b].fixed) b++;
    if (b < points.length) for (let k = a + 1; k < b; k++) points[k].y = points[a].y + (points[b].y - points[a].y) * (k - a) / (b - a);
    a = b;
  }
  path.pts = points.flatMap((p) => [r1(p.x), r1(p.z)]);
  path.ys = points.map((p) => r2(p.y));
  path.beside = 1;
  return joined;
}

/** How far a carriageway's deck reaches to its left and right at each of its points, [[left, right], …]: to the middle of
 *  the path joined to it there (whose own deck goes on from there to the railing), else `own` m past its edge */
export function deckReach(road, joined, own = 3.2) {
  const mine = joined.filter((j) => j.road === road);
  if (!mine.length) return null;
  return road.ys.map((_, i) => {
    const x = road.pts[i * 2], z = road.pts[i * 2 + 1], k = Math.min(i, road.ys.length - 2);
    const dx = road.pts[k * 2 + 2] - road.pts[k * 2], dz = road.pts[k * 2 + 3] - road.pts[k * 2 + 1], L = Math.hypot(dx, dz) || 1;
    return [-1, 1].map((side) => {
      let reach = road.width / 2 + own, near = PAST;
      for (const j of mine) {
        const along = Math.abs((j.x - x) * dx + (j.z - z) * dz) / L;
        if (Math.sign(j.offset) !== side || along >= near) continue;
        near = along; reach = Math.max(road.width / 2, Math.abs(j.offset));
      }
      return r1(reach);
    });
  });
}
