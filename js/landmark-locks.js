import { LandmarkModel } from './landmark-kit.js';
import { GATE_WALK, LOCKS, copingAt, gateDeck } from './ottawa-locks.js';

// The gates of the Ottawa Locks, with the walkways on top of them, the stairs down the banks and the winches.
//
// Where the gates and stairs are, and how high the walls and the water stand: js/ottawa-locks.js (OpenStreetMap and the
// federal surface survey). The timber, ironwork, winches and mooring posts are modelled from general knowledge.
// Here x is the distance along the flight (towards the river) and z the distance across it.

const OAK = { kind: 'plain', color: [0.085, 0.062, 0.042], data: [0.85, 0, 0, 0] };
const PLANK = { kind: 'plain', color: [0.17, 0.14, 0.105], data: [0.9, 0, 0, 0] };
const IRON = { kind: 'plain', color: [0.022, 0.024, 0.024], data: [0.5, 0.5, 0, 0] };
const WALK = GATE_WALK / 2;

export function buildLocks() {
  const m = new LandmarkModel('Ottawa Locks', LOCKS.frame);
  m.style.stone = { color: [0.3, 0.285, 0.25], data: [0.5, 1.2, 0, 0.2] };
  m.style.trim = [0.36, 0.345, 0.305];

  LOCKS.gates.forEach(([tip, hinge], k) => {
    const top = copingAt(tip) + 0.05, deck = gateDeck(k), above = LOCKS.water[k], below = LOCKS.water[k + 1], half = LOCKS.half + 0.2;
    const sill = above - below > 1 ? above - 2 : below - 1.5;
    // The stone sill the gate closes on, down to the bed of the lock below
    if (above - below > 1) m.prism([[tip - 0.3, 0], [hinge - 0.2, half], [hinge + 0.5, half], [hinge + 0.5, -half], [hinge - 0.2, -half]], below - 1.6, sill, { top: {} });
    for (const side of [1, -1]) {
      const a = [tip, 0], b = [hinge, side * half], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length, rot = Math.atan2(uz, ux);
      // (nx, nz): out from the leaf on the downstream side
      const nx = Math.abs(uz), nz = -ux * Math.sign(uz), at = (t, out = 0) => [a[0] + ux * t + nx * out, a[1] + uz * t + nz * out];
      m.box(...at(length / 2), length / 2, 0.17, sill, top, { rot, ...OAK });
      // posts at both ends, and the heavy timbers across, on the downstream side
      for (const t of [0.2, length * 0.5, length - 0.2]) m.box(...at(t, 0.12), 0.2, 0.24, sill, top + 0.05, { rot, ...OAK });
      for (let y = sill + 0.25; y < top - 0.2; y += 0.95) m.box(...at(length / 2, 0.24), length / 2, 0.12, y, y + 0.3, { rot, bottom: true, ...OAK });
      // the walkway, carried on brackets, with a rail on both sides
      const reach = length + 0.95, mid = at(reach / 2);
      m.box(...mid, reach / 2, WALK, deck - 0.09, deck, { rot, bottom: true, ...PLANK });
      for (let t = 1; t < length; t += 1.5) m.box(...at(t), 0.07, WALK - 0.05, deck - 0.28, deck - 0.08, { rot, bottom: true, ...OAK });
      for (const out of [WALK - 0.04, -WALK + 0.04]) {
        // (at the middle the two halves' rails meet in a point: shorter on the inside of the bend)
        const from = (out > 0 ? 1 : -1) * WALK * Math.abs(ux) / Math.abs(uz), n = Math.max(2, Math.round((length - from) / 1.4));
        for (let i = 0; i <= n; i++) { const [x, z] = at(from + ((length - from) * i) / n, out); m.box(x, z, 0.03, 0.03, deck, deck + 1.05, { rot, ...IRON }); }
        const p = at(from, out), q = at(length, out);
        for (const h of [0.55, 1.05]) m.beam([p[0], deck + h, p[1]], [q[0], deck + h, q[1]], 0.05, 0.05, IRON);
        // (solid from the rail outwards, thick enough that nobody ends up on the wrong side of it)
        const edge = out + Math.sign(out) * 0.21, start = Math.sign(out) * Math.abs(edge) * Math.abs(ux) / Math.abs(uz);
        m.solidWall(...m.world(...at(start, edge)), ...m.world(...at(length, edge)), deck - 0.2, deck + 1.05, 0.2);
      }
      // the winch that opens the leaf, on the wall just above the gate
      const wx = tip - 1.4, wz = side * (LOCKS.half + 0.75), y = copingAt(wx); // (on the coping, off the path behind it)
      m.box(wx, wz, 0.42, 0.28, y, y + 0.18, { ...PLANK });
      for (const d of [-0.32, 0.32]) m.box(wx + d, wz, 0.05, 0.22, y + 0.15, y + 0.95, { ...IRON });
      m.beam([wx - 0.36, y + 0.72, wz], [wx + 0.36, y + 0.72, wz], 0.24, 0.24, IRON);
      m.beam([wx + 0.4, y + 0.72, wz], [wx + 0.4, y + 1.1, wz + side * 0.2], 0.05, 0.05, IRON);
      m.solidWall(...m.world(wx - 0.4, wz), ...m.world(wx + 0.4, wz), y - 0.2, y + 0.95, 0.2);
    }
  });

  // The stairs beside the locks, where the walls step down
  for (const [from, to] of LOCKS.stairs) {
    const n = Math.max(3, Math.round((copingAt(from) - copingAt(to)) / 0.18)), run = (to - from) / n;
    for (const [q, half] of [[7.2, 1.15], [-8.6, 1.15]]) for (let i = 0; i < n; i++) {
      const s = from + run * i, y = copingAt(s) + 0.05;
      m.box(s + run / 2, q, run / 2, half, y - 0.35, y, { color: m.style.trim });
    }
  }
  // Mooring posts along the walls
  for (let k = 0; k + 1 < LOCKS.gates.length; k++) {
    const from = LOCKS.gates[k][1], to = LOCKS.gates[k + 1][0];
    for (const t of [0.36, 0.64]) for (const side of [1, -1]) {
      const s = from + (to - from) * t, y = copingAt(s);
      m.lathe(s, side * (LOCKS.half + 0.8), [[0.17, y], [0.14, y + 0.42], [0.21, y + 0.46], [0.21, y + 0.56], [0, y + 0.62]], 8, IRON);
    }
  }
  return m;
}
