// tools/clear-heights.mjs — small buildings the federal survey makes far too high. It gives the highest thing over every square metre, so a garage under a maple is as high as the maple,
// and a house beside a tower gets some of the tower. What such a building really measures shows where nothing hangs over it: in the lowest fifth of its cells.
// next/tools/gather.mjs uses it for every building nobody has given a height by hand.
import { inRings, pairs, toRings } from '../js/building-shapes.js';

const HOUSE = /^(detached|house|semidetached_house|semi|terrace|residential|bungalow|cabin)$/, HUT = /^(garage|garages|shed|carport|hut|roof)$/, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(v * 10) / 10;

/** The heights of a building's cells, lowest first */
export function cellsOver(ring, at) {
  const p = pairs(ring), R = toRings(p), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), out = [];
  for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x++) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z++) if (inRings(R, x, z)) { const h = at(x, z); if (Number.isFinite(h)) out.push(h); }
  return out.sort((a, b) => a - b);
}

/** A believable height for a small building whose own is spoiled, or null where it is fine. levels: its storeys where the map says so */
export function clearHeight({ ring, kind, h, levels = 0, area }, at) {
  if (area > 300 || levels >= 4) return null;
  const hut = HUT.test(kind), house = HOUSE.test(kind); if (h <= (hut ? (area < 70 ? 5 : 6.5) : 12.5)) return null;
  const cells = cellsOver(ring, at); if (cells.length < 5) return null;
  const q = (f) => cells[Math.floor((cells.length - 1) * f)], low = q(0.2);
  if (hut) return r1(clamp(low, 2.6, area < 70 ? 3.6 : 5));
  // (a tall house shows its walls and roof all over; one under a tree is low at one end)
  if (h - q(0.3) < 3.5 && !(h > 16 && (house || area < 100))) return null;
  return r1(levels ? levels * 3.2 + (house ? 2.2 : 1) : clamp(low, house ? 6 : 4, house || area < 150 ? 10 : 13));
}
