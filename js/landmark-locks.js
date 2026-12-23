import { LandmarkModel } from './landmark-kit.js';
import { GATE_WALK, LOCKS, copingAt, gateDeck } from './ottawa-locks.js';

// The gates of the Ottawa Locks, with the walkways on top of them, the stairs down the banks and the winches.
//
// Where the gates and stairs are, and how high the walls and the water stand: js/ottawa-locks.js (OpenStreetMap and the
// federal surface survey). The timber, the white beams, the sluice wheels, winches, lamps and mooring posts follow openly
// licensed photographs, simplified.
// Here x is the distance along the flight (towards the river) and z the distance across it.

const OAK = { kind: 'plain', color: [0.115, 0.104, 0.088], data: [0.9, 0, 0, 0] }; // (weathered grey)
const WHITE = { kind: 'plain', color: [0.5, 0.49, 0.455], data: [0.7, 0, 0, 0] }, BLACK = { kind: 'plain', color: [0.018, 0.016, 0.015], data: [0.6, 0, 0, 0] }, RUST = { kind: 'plain', color: [0.12, 0.05, 0.026], data: [0.85, 0.2, 0, 0] };
const PLANK = { kind: 'plain', color: [0.17, 0.14, 0.105], data: [0.9, 0, 0, 0] };
const IRON = { kind: 'plain', color: [0.022, 0.024, 0.024], data: [0.5, 0.5, 0, 0] };
const WALK = GATE_WALK / 2;

/** A spoked wheel standing in the plane of (dx, dz) and the vertical: its middle, its radius, and how many teeth */
function wheel(m, [x, y, z], [dx, dz], r, { teeth = 0, spokes = 6, rim = 0.06, o = IRON } = {}) {
  const at = (a, d) => [x + dx * Math.cos(a) * d, y + Math.sin(a) * d, z + dz * Math.cos(a) * d], n = 16;
  m.tube(Array.from({ length: n + 1 }, (_, i) => at((i / n) * Math.PI * 2, r)), Array(n + 1).fill([rim * 1.3, rim]), 5, { ...o, up: [-dz, 0, dx] });
  for (let i = 0; i < spokes; i++) m.beam(at((i / spokes) * Math.PI * 2, 0.06), at((i / spokes) * Math.PI * 2, r - rim * 0.5), 0.05, 0.07, o);
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; m.beam(at(a, r), at(a, r + rim * 1.9), 0.11, 0.075, o); }
}

/** A winch ("crab") on the wall: two iron A-frames, a drum of chain, the big geared wheel and a crank. It stands on
 *  (x, y, z), its drum lying along (ux, uz) */
function crab(m, x, y, z, ux, uz) {
  const at = (u, v, w) => [x + ux * u - uz * w, y + v, z + uz * u + ux * w], cyl = (a, b, r, o) => m.tube([a, b], [r, r], 9, o);
  for (const u of [-0.42, 0.42]) {
    for (const w of [-0.42, 0.42]) m.beam(at(u, 0, w), at(u, 1.12, w * 0.12), 0.09, 0.1, IRON);
    m.beam(at(u, 0.34, -0.3), at(u, 0.34, 0.3), 0.06, 0.08, IRON); m.beam(at(u, 0.05, -0.5), at(u, 0.05, 0.5), 0.14, 0.1, IRON);
  }
  cyl(at(-0.36, 0.42, 0), at(0.36, 0.42, 0), 0.17, RUST);
  for (const u of [-0.3, 0.3]) cyl(at(u - 0.03, 0.42, 0), at(u + 0.03, 0.42, 0), 0.24, IRON);
  cyl(at(-0.55, 1.06, 0), at(0.55, 1.06, 0), 0.045, IRON);
  cyl(at(-0.5, 0.86, 0), at(0.5, 0.86, 0), 0.035, IRON);
  wheel(m, at(0.52, 0.42, 0), [-uz, ux], 0.4, { teeth: 20, rim: 0.045 });
  m.beam(at(-0.56, 1.06, 0), at(-0.6, 1.42, 0.2), 0.045, 0.045, IRON); cyl(at(-0.6, 1.42, 0.2), at(-0.86, 1.42, 0.2), 0.03, IRON);
}

/** A black lamp post with a glazed lantern */
function lantern(m, x, z, y) {
  m.lathe(x, z, [[0.2, y], [0.2, y + 0.18], [0.12, y + 0.3], [0.11, y + 0.75], [0.06, y + 0.95], [0.045, y + 2.75], [0.09, y + 2.82], [0.05, y + 2.95]], 8, { ...IRON, smooth: true });
  m.box(x, z, 0.32, 0.025, y + 2.45, y + 2.49, { ...IRON, bottom: true });
  m.lathe(x, z, [[0.11, y + 2.95], [0.19, y + 3.35]], 4, { kind: 'plain', color: [0.62, 0.58, 0.48], data: [0.3, 0, 4, 0], phase: Math.PI / 4 });
  for (const a of [0, 1, 2, 3].map((i) => Math.PI / 4 + (i * Math.PI) / 2)) m.beam([x + Math.cos(a) * 0.11, y + 2.93, z + Math.sin(a) * 0.11], [x + Math.cos(a) * 0.19, y + 3.36, z + Math.sin(a) * 0.19], 0.025, 0.025, IRON);
  m.lathe(x, z, [[0.25, y + 3.34], [0.25, y + 3.38], [0.08, y + 3.56], [0.04, y + 3.66], [0, y + 3.74]], 4, { ...IRON, phase: Math.PI / 4 });
}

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
      for (const t of [length * 0.27, length * 0.74]) m.box(...at(t, 0.3), 0.045, 0.1, Math.max(sill, top - 2.6), top, { rot, ...IRON });
      // The white beam the leaf hangs from: over the pivot and out onto the wall, black at its end
      for (const out of [WALK + 0.02, -WALK - 0.02]) {
        m.box(...at(length / 2 + 0.55, out), length / 2 + 0.55, 0.045, deck - 0.34, deck + 0.02, { rot, bottom: true, ...WHITE });
        for (const t of [0.35, length * 0.36, length * 0.7, length - 0.1]) m.box(...at(t, out + Math.sign(out) * 0.03), 0.11, 0.035, deck - 0.36, deck + 0.05, { rot, bottom: true, ...IRON });
      }
      m.box(...at(length + 1.35), 0.75, WALK * 0.8, deck - 0.3, deck, { rot, bottom: true, ...BLACK });
      m.box(...at(length + 2.2), 0.2, WALK * 0.66, deck - 0.25, deck - 0.04, { rot, bottom: true, ...BLACK });
      // The pivot's iron foot
      { const [px, pz] = at(length + 0.1), y0 = copingAt(px); m.lathe(px, pz, [[0.3, deck - 0.42], [0.3, deck - 0.3]], 10, IRON); for (const a of [0.4, 1.9, 3.6, 5]) m.tube([[px + Math.cos(a) * 0.2, deck - 0.36, pz + Math.sin(a) * 0.2], [px + Math.cos(a) * 0.6, (deck - 0.36 + y0) / 2 + 0.05, pz + Math.sin(a) * 0.6], [px + Math.cos(a) * 0.95, y0 + 0.05, pz + Math.sin(a) * 0.95]], [0.07, 0.07, 0.09], 5, IRON); }
      // The wheel that lifts the sluice in the leaf, on the side of the water above
      if (above - below > 1) {
        const t = length * 0.52, [sx, sz] = at(t, -WALK - 0.3), y = deck + 1.12, r = 0.56;
        for (const u of [-0.34, 0.34]) { const p = at(t + u, -WALK - 0.14), q = at(t + u * 0.25, -WALK - 0.24); m.beam([p[0], deck - 0.1, p[1]], [q[0], y + 0.08, q[1]], 0.07, 0.08, IRON); }
        wheel(m, [sx, y, sz], [ux, uz], r, { spokes: 5, rim: 0.05 });
        const [rx, rz] = at(t + 0.12, -WALK - 0.2); m.box(rx, rz, 0.05, 0.045, top - 1.2, y + 0.45, { rot, kind: 'plain', color: [0.5, 0.42, 0.24], data: [0.8, 0, 0, 0] });
      }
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
      // the winch that opens the leaf, on the wall just above the gate, and the long pole it pushes it with
      const wx = tip - 1.9, wz = side * (LOCKS.half + 0.95), y = copingAt(wx); // (on the coping, off the path behind it)
      crab(m, wx, y, wz, 1, 0);
      { const [px, pz] = at(length * 0.36, -0.3); m.beam([wx + 0.1, y + 0.2, wz - side * 0.5], [px, top - 0.5, pz], 0.13, 0.15, { kind: 'plain', color: [0.13, 0.105, 0.075], data: [0.9, 0, 0, 0] }); }
      m.solidWall(...m.world(wx - 0.4, wz), ...m.world(wx + 0.4, wz), y - 0.2, y + 0.95, 0.2);
    }
  });

  // The stairs beside the locks, where the walls step down
  for (const { from, to, across } of LOCKS.stairs) {
    const n = Math.max(3, Math.round((copingAt(from) - copingAt(to)) / 0.18)), run = (to - from) / n;
    // (between stone cheeks, sloping down with them)
    for (const [q, half] of across) for (const w of [q - half - 0.28, q + half + 0.28]) { const a = copingAt(from) + 0.28, b = copingAt(to) + 0.28; m.beam([from - 0.1, a, w], [to + 0.1, b, w], 0.5, 0.75, { kind: 'stone', color: m.style.trim }); m.box(to + 0.45, w, 0.45, 0.32, b - 0.9, b + 0.42, { color: m.style.trim }); m.box(from - 0.4, w, 0.4, 0.32, a - 0.9, a + 0.42, { color: m.style.trim }); }
    for (const [q, half] of across) for (let i = 0; i < n; i++) {
      const s = from + run * i, y = copingAt(s) + 0.05;
      m.box(s + run / 2, q, run / 2, half, y - 0.35, y, { color: m.style.trim });
    }
  }
  // Mooring posts along the walls
  for (let k = 0; k + 1 < LOCKS.gates.length; k++) {
    const from = LOCKS.gates[k][1], to = LOCKS.gates[k + 1][0];
    for (const t of [0.36, 0.64]) for (const side of [1, -1]) {
      const s = from + (to - from) * t, y = copingAt(s);
      m.lathe(s, side * (LOCKS.half + 0.8), [[0.24, y], [0.2, y + 0.06], [0.11, y + 0.14], [0.1, y + 0.3], [0.2, y + 0.36], [0.24, y + 0.44], [0.17, y + 0.52], [0, y + 0.55]], 10, { ...IRON, smooth: true });
    }
    // Lamp posts beside the western wall
    for (const t of [0.12, 0.5, 0.88]) { const s = from + (to - from) * t; if (!LOCKS.stairs.some((f) => s > f.from - 1.5 && s < f.to + 1.5)) lantern(m, s, -LOCKS.half - 1.7, copingAt(s)); }
  }
  return m;
}
