// tools/traffic-signals.mjs — where the poles of the traffic lights stand (tools/build-ottawa-geodata.mjs).
// OpenStreetMap marks a junction's lights with a node in the middle of it, not where the poles are. The usual Ontario
// layout puts them on: for every approach, a pole on the corner beyond the crossing street, on the right, with its head
// on an arm over the approach's lanes. The pedestrians walking the same way see the walk signal on that pole.

const JOIN = 32; // m: lights this close along the streets belong to one junction (a street with a median crosses twice)
const LOOK = 12; // m: an approach's direction, seen from this far back

/**
 * signals: [{ id, x, z }]; ways: [{ nodes: [ids], pts: [[x, z], ...], width, oneway: 1 | -1 | 0 }], the streets for cars;
 * onRoad(x, z): is a pole there in the way of the traffic? Returns [{ x, z, arm: [x, z], yaw }], yaw the way a head's
 * face (+z) turns, and `left`: the approaches without a free spot for their pole.
 */
export function placeSignals({ signals, ways, onRoad }) {
  const graph = new Map(), at = new Map();
  const link = (a, b, way, flow) => { if (!graph.has(a)) graph.set(a, []); graph.get(a).push({ to: b, way, flow, length: Math.hypot(at.get(b)[0] - at.get(a)[0], at.get(b)[1] - at.get(a)[1]) }); };
  for (const way of ways) way.nodes.forEach((id, i) => at.set(id, way.pts[i]));
  for (const way of ways) for (let i = 1; i < way.nodes.length; i++) {
    link(way.nodes[i - 1], way.nodes[i], way, way.oneway >= 0); // (flow: may the traffic go that way?)
    link(way.nodes[i], way.nodes[i - 1], way, way.oneway <= 0);
  }
  const lights = signals.filter((s) => graph.has(s.id)), isLight = new Set(lights.map((s) => s.id));
  // The lights within reach of a node, along the streets
  const reach = (from, without) => {
    const seen = new Map([[from, 0]]), queue = [from], found = [];
    while (queue.length) {
      const id = queue.shift(), d = seen.get(id);
      if (id !== from && isLight.has(id)) { found.push(id); continue; }
      for (const { to, length } of graph.get(id) || []) {
        if (to === without || d + length > JOIN || (seen.get(to) ?? Infinity) <= d + length) continue;
        seen.set(to, d + length); queue.push(to);
      }
    }
    return found;
  };
  const group = new Map(lights.map((s) => [s.id, s.id]));
  const root = (id) => { while (group.get(id) !== id) id = group.get(id); return id; };
  for (const { id } of lights) for (const other of reach(id)) group.set(root(other), root(id));
  const junctions = new Map();
  for (const { id } of lights) { const r = root(id); if (!junctions.has(r)) junctions.set(r, []); junctions.get(r).push(id); }

  const poles = [];
  let left = 0;
  for (const members of junctions.values()) {
    const here = [];
    for (const n of members) for (const leg of graph.get(n)) {
      const [x, z] = at.get(n);
      // back along the leg, as straight as it goes
      let prev = n, id = leg.to, back = leg.length, inside = members.includes(id);
      while (back < LOOK) {
        const [px, pz] = at.get(prev), [qx, qz] = at.get(id);
        const next = (graph.get(id) || []).filter((e) => e.to !== prev).map((e) => { const [ex, ez] = at.get(e.to); return { ...e, turn: ((ex - qx) * (qx - px) + (ez - qz) * (qz - pz)) / ((e.length || 1) * (Math.hypot(qx - px, qz - pz) || 1)) }; }).sort((a, b) => b.turn - a.turn)[0];
        if (!next || next.turn < 0.5) break;
        prev = id; id = next.to; back += next.length;
        if (members.includes(id)) inside = true;
      }
      const [bx, bz] = at.get(id), l = Math.hypot(x - bx, z - bz);
      if (l < 0.5) continue;
      if (!inside) inside = reach(leg.to, n).some((m) => { const [mx, mz] = at.get(m); return members.includes(m) && ((mx - x) * (bx - x) + (mz - z) * (bz - z)) / (Math.hypot(mx - x, mz - z) * l || 1) > 0.9; });
      const come = (graph.get(leg.to) || []).some((e) => e.to === n && e.way === leg.way && e.flow);
      here.push({ n, x, z, dx: (x - bx) / l, dz: (z - bz) / l, way: leg.way, inside, come });
    }
    for (const a of here) {
      if (a.inside || !a.come) continue;
      // The far side of the streets it crosses
      let far = 2;
      for (const c of here) {
        const sin = Math.abs(a.dx * c.dz - a.dz * c.dx), along = (c.x - a.x) * a.dx + (c.z - a.z) * a.dz;
        if (sin > 0.5 && along > -3) far = Math.max(far, along + c.way.width / 2 / sin);
      }
      const { width } = a.way, rx = -a.dz, rz = a.dx; // (to the right)
      const x = a.x + a.dx * (far + 1.2) + rx * (width / 2 + 0.9), z = a.z + a.dz * (far + 1.2) + rz * (width / 2 + 0.9);
      let spot = onRoad(x, z) ? null : [x, z];
      for (let r = 0.5; r <= 9 && !spot; r += 0.25) for (let k = 0; k < 32 && !spot; k++) {
        const p = [x + Math.cos((k / 16) * Math.PI) * r, z + Math.sin((k / 16) * Math.PI) * r];
        if (!onRoad(...p)) spot = p;
      }
      const yaw = Math.atan2(-a.dx, -a.dz);
      if (!spot) { left++; continue; }
      if (poles.some((p) => Math.hypot(p.x - spot[0], p.z - spot[1]) < 8 && Math.cos(p.yaw - yaw) > 0.9)) continue; // (that approach has its light)
      const side = (spot[0] - a.x) * rx + (spot[1] - a.z) * rz; // the arm: to the middle of the approach's lanes
      const arm = Math.max(-9, Math.min(9, side - (a.way.oneway ? 0 : width / 4)));
      const span = Math.abs(arm) < 2 ? 2 * (Math.sign(arm) || 1) : arm;
      poles.push({ x: spot[0], z: spot[1], arm: [-rx * span, -rz * span], yaw });
    }
  }
  return { poles, left, junctions: junctions.size };
}
