import { LandmarkModel, WINDOW } from './landmark-kit.js';
import { CHATEAU_FRAME, LIMESTONE, LIMESTONE_TRIM } from './landmark-chateau.js';

// The lower terrace of the Château Laurier above the locks, and the glass pavilion of 1 Wellington Street at its end.
//
// Its height and its edge: the federal 1 m surface survey, in the Château's axes. The pavilion: OpenStreetMap's outline
// and the survey's height. The arches, piers, balustrades and lamps follow openly licensed photographs, simplified. The
// 4 m terrain grid smears the drop down to the locks over the path along the terrace, so js/terrain.js levels it.

const LEVEL = 28.05, STREET = 31.35, EDGE = -14.8, WEST = -23, EAST = 86;
/** The terrace's floor at x: level, then up to Wellington Street under the pavilion */
const floorAt = (x) => (x > 1 ? LEVEL : x < -16 ? STREET : LEVEL + ((1 - x) / 17) * (STREET - LEVEL));

const L = Math.hypot(CHATEAU_FRAME.ux, CHATEAU_FRAME.uz), ux = CHATEAU_FRAME.ux / L, uz = CHATEAU_FRAME.uz / L, { ox, oz } = CHATEAU_FRAME;
const world = ([x, z]) => ({ x: ox + ux * x - uz * z, z: oz + uz * x + ux * z });
export const CHATEAU_TERRACE = {
  ring: [[WEST, EDGE], [EAST, EDGE], [EAST, -5], [WEST, -5]].map(world),
  /** The floor's height at a place in the world */
  level: (x, z) => floorAt((x - ox) * ux + (z - oz) * uz),
  /** How high to draw the bare ground there: under the floor by the edge, down where it lies outside the wall (else
   *  Infinity: leave it), so that no slope between two grid points comes out through the arches */
  bare: (x, z) => {
    const u = (x - ox) * ux + (z - oz) * uz, w = -(x - ox) * uz + (z - oz) * ux;
    return u > WEST + 3 && u < EAST - 2 && w < (u > 1 ? -9 : -12.5) ? (u < 35 ? 21 : 19.5) : Infinity;
  }
};

export function buildTerrace() {
  const m = new LandmarkModel('Château Laurier terrace', CHATEAU_FRAME), { SHOPFRONT } = WINDOW, FOOT = 15, PITCH = 7.55;
  m.style.stone = LIMESTONE;
  m.style.trim = LIMESTONE_TRIM;
  const paving = { color: [0.3, 0.285, 0.25], data: [1.2, 1.2, 0, 0] }, frame = { color: [0.045, 0.07, 0.07], data: [1.3, 1.3, 0, 0.75] };

  // The wall above the locks: flat arches glazed behind, between buttresses with sloping shoulders
  const holes = [], n = Math.round((EAST - WEST) / PITCH), step = (EAST - WEST) / n;
  for (let i = 0; i < n; i++) holes.push({ at: (i + 0.5) * step, w: 5.2, spring: 24.7, rise: 1.25 });
  // (seen from the locks, east is on the left)
  const out = (x, d) => [x, EDGE - d], A = [EAST, EDGE], B = [WEST, EDGE], top = LEVEL - 0.1;
  m.arcade(A, B, FOOT, top, holes.map((h) => ({ ...h })), { t: 0.8, back: false, steps: 10 });
  m.wall([EAST, EDGE + 0.55], [WEST, EDGE + 0.55], FOOT, 26, { kind: 'glass', color: [0.05, 0.085, 0.08], data: [1.3, 1.1, 0, 0.45] });
  for (const h of holes) m.box(EAST - h.at, EDGE + 0.3, h.w / 2, 0.3, FOOT, 22.2);
  m.wall([EAST, -8], [EAST, EDGE], FOOT, top);
  for (let i = 0; i <= n; i++) {
    const x = Math.min(EAST - 0.6, Math.max(WEST + 0.6, EAST - i * step)), foot = 25.4;
    m.box(...out(x, 0.45), 0.75, 0.5, FOOT, foot, { top: false });
    m.slope([[x - 0.75, EDGE], [x + 0.75, EDGE], [x + 0.75, EDGE - 0.95], [x - 0.75, EDGE - 0.95]], foot, [[x - 0.75, EDGE], [x + 0.75, EDGE], [x + 0.75, EDGE - 0.3], [x - 0.75, EDGE - 0.3]], foot + 1.2, { kind: 'stone', color: m.style.trim, cap: {} });
    m.box(...out(x, 0.1), 0.6, 0.25, foot, top);
  }
  m.box((EAST + WEST) / 2, EDGE - 0.12, (EAST - WEST) / 2 + 0.2, 0.3, top - 0.35, top, { bottom: true, color: m.style.trim });

  // The floor over it, and the way up to the street under the pavilion
  m.flat([[1, EDGE], [EAST, EDGE], [EAST, -6], [1, -6]], LEVEL + 0.02, { kind: 'stone', ...paving });
  const P = (x, z, y = floorAt(x) + 0.02) => [x, y, z];
  m.quad('stone', P(-16, EDGE), P(-16, -9.6), P(1, -9.6), P(1, EDGE), paving);
  m.flat([[WEST, EDGE], [-16, EDGE], [-16, -5], [WEST, -5]], STREET + 0.02, { kind: 'stone', ...paving });
  m.tri('stone', P(1, EDGE - 0.02, top), P(-16, EDGE - 0.02, top), P(-16, EDGE - 0.02, STREET));
  m.wall([-16, EDGE - 0.02], [WEST, EDGE - 0.02], top, STREET);
  for (const [a, b] of [[-15.2, -8], [-7.2, 0.4]]) { const y = (x) => floorAt(x) + 0.05; m.beam([a, y(a) + 0.95, EDGE + 0.2], [b, y(b) + 0.95, EDGE + 0.2], 0.4, 0.2, { kind: 'stone', color: m.style.trim }); m.beam([a, y(a) + 0.1, EDGE + 0.2], [b, y(b) + 0.1, EDGE + 0.2], 0.4, 0.2, { kind: 'stone', color: m.style.trim }); for (let x = a + 0.2; x < b; x += 0.42) m.lathe(x, EDGE + 0.2, [[0.07, y(x) + 0.15], [0.14, y(x) + 0.35], [0.06, y(x) + 0.7], [0.1, y(x) + 0.88]], 5, { color: m.style.trim }); }
  m.balustrade([EAST - 0.3, EDGE + 0.2], [1, EDGE + 0.2], LEVEL, { pitch: step / 2 });
  m.balustrade([-16.4, EDGE + 0.2], [WEST, EDGE + 0.2], STREET, { pitch: 3 });
  m.balustrade([EAST - 0.2, -12.2], [EAST - 0.2, EDGE + 0.4], LEVEL);
  for (let i = 1; i < n - 3; i += 1) m.lamp(EAST - i * step, EDGE + 0.9, LEVEL, { h: 3.2 });

  // 1 Wellington Street: glass set back behind tall square piers under one long lintel
  const piers = [7, -0.4, -7.8, -15.2, -22.4], zs = [-13.4, -5.6], roof = 39;
  for (const x of piers) for (const z of zs) { m.box(x, z, 0.62, 0.62, 26, 37.2); m.box(x, z, 0.72, 0.72, floorAt(x) - 1, floorAt(x) + 0.9, { color: m.style.trim }); }
  for (const z of zs) m.box((piers[0] + piers[4]) / 2, z, (piers[0] - piers[4]) / 2 + 0.62, 0.55, 37.1, roof, { bottom: true });
  for (const x of piers) m.box(x, (zs[0] + zs[1]) / 2, 0.45, (zs[1] - zs[0]) / 2 - 0.5, 37.3, roof - 0.15, { bottom: true });
  m.box((piers[0] + piers[4]) / 2, zs[0], (piers[0] - piers[4]) / 2 + 0.75, 0.7, roof - 0.25, roof, { bottom: true, color: m.style.trim });
  m.quad('glass', [piers[4], roof - 0.3, zs[1]], [piers[4], roof - 0.3, zs[0]], [piers[0], roof - 0.3, zs[0]], [piers[0], roof - 0.3, zs[1]], { ...frame, data: [1.5, 1.5, 0, 0.35] });
  // (the glass canopy leaning on the lintel)
  m.quad('glass', [-20, roof + 0.05, -12.9], [-20, roof + 1.3, -10.6], [5.5, roof + 1.3, -10.6], [5.5, roof + 0.05, -12.9], { ...frame, data: [1.3, 1.3, 0, 0.3] });
  const box = [[-15.2, -10], [6.2, -10], [6.2, -5.9], [-15.2, -5.9]];
  box.forEach((q, i) => { const r = box[(i + 1) % 4]; m.wall(r, q, 28, roof - 0.3, { kind: 'glass', ...frame }); m.solidWall(...m.world(...q), ...m.world(...r), 25, roof); });
  m.box(-4.5, -10.05, 10.7, 0.25, 27, 29.4);
  m.window(-19, -5.62, 0, 1, STREET + 0.05, 3, 3.2, SHOPFRONT, { lights: 3, color: [0.08, 0.09, 0.09] });
  // Solid: the balustrade (as far in as the level ground reaches), the piers, and the wall seen from the locks
  const wall = (x0, z0, x1, z1, y0, y1, half) => m.solidWall(...m.world(x0, z0), ...m.world(x1, z1), y0, y1, half);
  wall(2.5, -12.5, EAST, -12.5, 24, 29.2); wall(WEST, -14.2, 2.5, -14.2, 24, 32.5); wall(2.5, -14.2, 2.5, -12.5, 24, 29.2);
  wall(WEST, EDGE - 2.1, EAST, EDGE - 2.1, FOOT, 27.2, 0.3); // (the terrain grid climbs to the terrace there)
  for (const x of piers) for (const z of zs) wall(x - 0.6, z, x + 0.6, z, 26, roof, 0.6);
  return m;
}
