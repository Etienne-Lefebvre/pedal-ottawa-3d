// js/balconies.js
// Where the balconies of the apartment towers go. The walls' shader (js/modern-walls.js) puts glass doors in the same bays,
// so balconyBays() and the sum there have to stay the same.

/** Metres: solid wall at either end of a wall, how far a balcony reaches out, its slab, and the top of its railing over the slab's underside */
export const BALCONY = { pier: 0.6, depth: 1.45, slab: 0.18, rail: 1.25 };

/** What a railing is made of */
export const PANELS = 0, BARS = 1, GLAZED = 2;

/** The balconies on a storey of a wall: [from, to] in metres from its start. Two bays with one, two without, and none at the corners */
export function balconyBays(width, windowWidth) {
  const pier = Math.min(BALCONY.pier, width * 0.2), inner = width - pier * 2;
  const bays = Math.max(1, Math.floor(inner / windowWidth + 0.5)), bay = inner / bays, out = [];
  for (let i = 1; i < bays - 1; i++) {
    if (i % 4 !== 1 && i % 4 !== 2) continue;
    if (i % 4 === 2) out[out.length - 1][1] = pier + bay * (i + 1);
    else out.push([pier + bay * i, pier + bay * (i + 1)]);
  }
  return out;
}

/** The storeys with balconies in a wall `height` metres high: 1, 2... as long as the storey is whole. None on the ground floor */
export function balconyStoreys(height, storey) {
  const n = Math.floor((height + 0.05) / storey);
  return Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1);
}
