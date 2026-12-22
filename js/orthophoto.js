import { float, vec3 } from 'three/tsl';
import { FRAME } from './geneva-frame.js';

// The aerial photo of the world frame. Ottawa has none yet, so nothing is loaded and the photo's weight is always 0:
// the materials that would fade into it keep their own colours. (Slop Geneva loaded swisstopo's SWISSIMAGE here.)

const [minE, minN, maxE, maxN] = FRAME.lv95;

/** TSL nodes for the photo at a world position: its colour, and its weight (0: no photo) */
export function orthoAt() {
  return { color: vec3(0), weight: float(0) };
}

export const ORTHO_FRAME = { minX: minE - FRAME.E0, minZ: FRAME.N0 - maxN, sizeX: maxE - minE, sizeZ: maxN - minN };
