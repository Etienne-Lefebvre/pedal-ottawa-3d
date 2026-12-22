// tools/street-signs.mjs — where the street name signs stand (tools/build-ottawa-geodata.mjs): one at each junction of
// two named streets, on a traffic light's pole if there is one, otherwise on a post of its own at a corner.
// OpenStreetMap has the junctions and the names, not the signs, so their places are the usual ones, not surveyed ones.

const SAME = 45; // m: the same two streets meeting again this close is one junction (a street with a median)
const POLE = 24; // m: how far from the middle of the junction a pole still belongs to it

/**
 * ways: [{ nodes: [ids], pts: [[x, z], ...], name, width }], the streets for cars; poles: [[x, z], ...] of the traffic
 * lights; onRoad(x, z): is a post there in the way of the traffic? Returns [{ x, z, pole, blades: [{ name, yaw }] }],
 * yaw turning a blade (along +x) along its street.
 */
export function placeStreetSigns({ ways, poles = [], onRoad }) {
  const at = new Map(), total = new Map(); // (metres of each street in the city)
  for (const w of ways) if (w.name) w.nodes.forEach((id, i) => {
    if (!at.has(id)) at.set(id, { x: w.pts[i][0], z: w.pts[i][1], streets: new Map() });
    if (i) total.set(w.name, (total.get(w.name) || 0) + Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]));
    const [ax, az] = w.pts[Math.max(0, i - 1)], [bx, bz] = w.pts[Math.min(w.pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az);
    const { streets } = at.get(id);
    if (l > 0.1 && (streets.get(w.name)?.width ?? 0) < w.width) streets.set(w.name, { dx: (bx - ax) / l, dz: (bz - az) / l, width: w.width });
  });
  const signs = [], done = new Map(), taken = new Set();
  for (const { x, z, streets } of at.values()) {
    if (streets.size < 2) continue;
    // The two longest streets, crossing (two names of one street going straight on are no corner)
    const list = [...streets].map(([name, s]) => ({ name, ...s })).sort((a, b) => total.get(b.name) - total.get(a.name) || (a.name < b.name ? -1 : 1));
    const a = list[0], b = list.find((s) => Math.abs(a.dx * s.dz - a.dz * s.dx) > 0.35);
    if (!b) continue;
    const key = [a.name, b.name].sort().join('|');
    if ((done.get(key) || []).some(([px, pz]) => Math.hypot(px - x, pz - z) < SAME)) continue;
    const blades = [a, b].map(({ name, dx, dz }) => ({ name, yaw: Math.atan2(-dz, dx) }));
    const near = poles.map(([px, pz], i) => ({ i, x: px, z: pz, d: Math.hypot(px - x, pz - z) })).filter((p) => p.d < POLE && !taken.has(p.i)).sort((p, q) => p.d - q.d)[0];
    let spot = near;
    if (near) taken.add(near.i);
    else {
      // The four corners: past the edge of both streets
      const sin = a.dx * b.dz - a.dz * b.dx;
      const corners = [];
      for (const s of [1, -1]) for (const t of [1, -1]) {
        const p = (t * (a.width / 2 + 1)) / sin, q = (s * (b.width / 2 + 1)) / sin; // (metres along b, and along a)
        corners.push({ x: x + b.dx * p + a.dx * q, z: z + b.dz * p + a.dz * q });
      }
      spot = corners.filter((c) => !onRoad(c.x, c.z)).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
    }
    if (!spot) continue;
    done.set(key, [...(done.get(key) || []), [x, z]]);
    signs.push({ x: spot.x, z: spot.z, pole: !!near, blades });
  }
  return signs;
}
