// tools/fronts.mjs — which side of a building is its front: the one towards the street of its address (addr:street in OpenStreetMap), otherwise towards the nearest street.
// A house on a corner, or one with a street behind its yard too, would otherwise get its door and porch on whichever wall is the longest.

const STREET = /foot|path|cycle|steps|service|track|pedestrian|corridor/, CELL = 100, FAR = 90; // metres: a street farther away than this isn't in front of a building
/** A street's name without accents, stops and capitals, so that "Rue de Notre-Dame-de-l'Île" is the same wherever it's written. */
export const bare = (name) => (name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The middle of an outline [x, z, x, z, …], from its area. */
export function middleOf(ring) {
  let a = 0, x = 0, z = 0; const n = ring.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, c = (ring[i] - ring[0]) * (ring[j + 1] - ring[1]) - (ring[j] - ring[0]) * (ring[i + 1] - ring[1]); a += c; x += (ring[i] + ring[j] - 2 * ring[0]) * c; z += (ring[i + 1] + ring[j + 1] - 2 * ring[1]) * c; }
  return Math.abs(a) < 0.01 ? [ring[0], ring[1]] : [ring[0] + x / a / 3, ring[1] + z / a / 3];
}

/**
 * buildings: [{ id, ring: [x, z, …] }]; roads: [{ name, kind, pts: [x, z, …] }]; streetOf(id): the street in its address, or nothing.
 * Returns id -> { x, z: the point of that street next to the building, known: whether the address says so }.
 */
export function frontsOf({ buildings, roads, streetOf }) {
  const cells = new Map(), out = new Map();
  for (const r of roads) { const named = bare(r.name), way = !STREET.test(r.kind); if (!way && !named) continue; const p = r.pts; for (let i = 0; i + 3 < p.length; i += 2) { const s = [p[i], p[i + 1], p[i + 2], p[i + 3], named, way]; for (let a = Math.floor(Math.min(s[0], s[2]) / CELL); a <= Math.floor(Math.max(s[0], s[2]) / CELL); a++) for (let c = Math.floor(Math.min(s[1], s[3]) / CELL); c <= Math.floor(Math.max(s[1], s[3]) / CELL); c++) { const k = a + ',' + c; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } } }
  for (const b of buildings) {
    const [x, z] = middleOf(b.ring), want = bare(streetOf(b.id)), i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL); let near = [FAR], own = [FAR];
    for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) for (const [ax, az, bx, bz, name, way] of cells.get(i + ',' + j) || []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
      if (way && d < near[0]) near = [d, px, pz]; if (want && name === want && d < own[0]) own = [d, px, pz];
    }
    const best = own[0] < FAR ? own : near; if (best[0] < FAR && best[0] > 1) out.set(b.id, { x: best[1], z: best[2], known: best === own });
  }
  return out;
}

/** The direction from a building to that point in 250 steps from 1, for the map: 1 is north, then clockwise. 0: not known. */
export const sideOf = (ring, front) => { if (!front) return 0; const [x, z] = middleOf(ring), a = Math.atan2(front.x - x, z - front.z); return 1 + Math.round(((a / (2 * Math.PI)) + 1) % 1 * 250) % 250; };
