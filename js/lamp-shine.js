// js/lamp-shine.js
// The streaks that the street lamps leave on the ground around Elgin and Laurier (PILOT in js/photo-surfaces.js): faint on
// dry asphalt, long and clear in the rain.
//
// js/lamp-field.js knows how much lamplight reaches a spot, not which lamp it comes from. So a second small map holds the
// nearest lamps of every 4 m around the corner. A spot on the road looks along its mirrored line of sight up to the
// height of the lamps, reads which ones hang there, and works out the highlight of each, unless a building stands between.

import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, cameraPosition, clamp, dot, float, floor, int, ivec2, length, max, mix, normalWorld, normalize, positionWorld, pow,
  reflect, smoothstep, sqrt, textureLoad, uniform, vec2, vec3
} from 'three/tsl';
import { roofUnder } from './glass.js';
import { PILOT, photoShare } from './photo-surfaces.js';
import { snowCover } from './seasons.js';

const CELL = 4, COUNT = 168; // m per cell, cells each way: the pilot area and 80 m around it
const LAMPS = 4; // nearest ones that a cell holds
const APART = 24; // m from the mirrored line of sight at which a lamp has faded away: seldom more than LAMPS are nearer
const FAR = 90; // m along the ground that a mirrored line of sight is followed
const HANGS = 7.5; // m of a lamp over the road, to find the cell
const data = new Float32Array(COUNT * LAMPS * COUNT * 4);
const map = new THREE.DataTexture(data, COUNT * LAMPS, COUNT, THREE.RGBAFormat, THREE.FloatType); // (read cell by cell, never blended)
map.name = 'lamps to mirror';
const power = uniform(0);

/** How brightly the lamps burn: what the ground right under one gets (LampLight's intensity) */
export const setLampShine = (intensity) => { power.value = intensity; };

/**
 * Fills the map: per cell its nearest lamps ({ x, y, z } in the world), each as x from the middle of the area, the height,
 * z from the middle, and 1 (0: no lamp)
 */
export function mapLampsToMirror(lamps) {
  const half = COUNT * CELL / 2, near = lamps.filter((l) => Math.max(Math.abs(l.x - PILOT.x), Math.abs(l.z - PILOT.z)) < half + 40);
  data.fill(0);
  // (first the lamps that a block of cells can need at all: those no further from its middle than its fourth, and its width)
  const BLOCK = 12, across = BLOCK * CELL * Math.SQRT2;
  for (let br = 0; br < COUNT; br += BLOCK) for (let bc = 0; bc < COUNT; bc += BLOCK) {
    const mx = (bc + BLOCK / 2) * CELL - half + PILOT.x, mz = (br + BLOCK / 2) * CELL - half + PILOT.z;
    const far = near.map((l) => Math.hypot(l.x - mx, l.z - mz)), limit = [...far].sort((a, b) => a - b)[Math.min(LAMPS, far.length) - 1] + across;
    const some = near.filter((_, i) => far[i] <= limit);
    for (let r = br; r < br + BLOCK; r++) for (let c = bc; c < bc + BLOCK; c++) fillCell(r, c, some);
  }
  function fillCell(r, c, some) {
    const x = (c + 0.5) * CELL - half + PILOT.x, z = (r + 0.5) * CELL - half + PILOT.z;
    const best = []; // nearest first
    for (const lamp of some) {
      const d = (lamp.x - x) ** 2 + (lamp.z - z) ** 2;
      if (best.length === LAMPS && d >= best[LAMPS - 1].d) continue;
      let i = best.length;
      while (i && best[i - 1].d > d) i--;
      best.splice(i, 0, { lamp, d });
      if (best.length > LAMPS) best.pop();
    }
    best.forEach(({ lamp }, i) => data.set([lamp.x - PILOT.x, lamp.y, lamp.z - PILOT.z, 1], (r * COUNT * LAMPS + c * LAMPS + i) * 4));
  }
  map.needsUpdate = true;
  return data;
}

/** The light that the ground here throws at the camera from the lamps. `rough`: 0.1 for a puddle to 0.6 for dry asphalt */
export const lampShine = Fn(([rough]) => {
  const out = vec3(0).toVar(), n = normalWorld.toVar(), share = photoShare().mul(snowCover.mul(0.85).oneMinus()).toVar();
  If(power.mul(share).greaterThan(0.001), () => { // (nothing to look up by day, or elsewhere)
    const view = normalize(cameraPosition.sub(positionWorld)).toVar(), nv = max(dot(n, view), 0.03).toVar();
    // Where the mirrored line of sight reaches the height of the lamps (over level ground: the grain would scatter it)
    const back = reflect(view.negate(), vec3(0, 1, 0)).toVar();
    const reach = float(HANGS).div(max(back.y, 0.02)).min(FAR);
    const ahead = positionWorld.xz.add(back.xz.mul(reach)).sub(vec2(PILOT.x, PILOT.z)).toVar();
    const cell = floor(ahead.div(CELL)).add(COUNT / 2).toVar();
    cell.assign(clamp(cell, 0, COUNT - 1));
    const a2 = pow(max(rough, 0.1), 4).toVar();
    Loop({ start: int(0), end: int(LAMPS), type: 'int', condition: '<' }, ({ i }) => {
      const lamp = textureLoad(map, ivec2(int(cell.x).mul(LAMPS).add(i), int(cell.y))).toVar();
      const to = vec3(lamp.x.add(PILOT.x), lamp.y, lamp.z.add(PILOT.z)).sub(positionWorld).toVar(), d2 = dot(to, to).toVar();
      const light = to.div(sqrt(d2)).toVar(), h = normalize(light.add(view)).toVar();
      const nl = max(dot(n, light), 0).toVar(), nh = clamp(dot(n, h), 0, 1).toVar();
      // (the usual highlight of a rough, wet surface: GGX, with water's reflection)
      const lobe = a2.div(pow(nh.mul(nh).mul(a2.sub(1)).add(1), 2).mul(Math.PI));
      const shade = float(0.5).div(nl.mul(sqrt(nv.mul(nv).mul(a2.oneMinus()).add(a2))).add(nv.mul(sqrt(nl.mul(nl).mul(a2.oneMinus()).add(a2)))).max(0.01));
      const mirrored = pow(clamp(dot(view, h), 0, 1).oneMinus(), 5).mul(0.97).add(0.03);
      const shine = lobe.mul(shade).mul(mirrored).mul(nl).mul(HANGS * HANGS).div(d2.max(9))
        .mul(smoothstep(APART, APART * 0.4, length(lamp.xz.sub(ahead)))).mul(lamp.w).toVar();
      If(shine.mul(power).greaterThan(0.002), () => {
        // Is there a building on the way?
        for (const part of [0.2, 0.42, 0.64, 0.86]) {
          const at = positionWorld.add(to.mul(part));
          shine.mulAssign(smoothstep(-1, 1, at.y.sub(roofUnder(at.xz))));
        }
        out.addAssign(vec3(1, 0.79, 0.51).mul(shine));
      });
    });
    out.mulAssign(power.mul(share));
    out.assign(out.div(out.r.mul(0.6).add(1))); // (a puddle right under a lamp would blind)
  });
  return out;
});

/** How rough the ground is to the lamps: `dry` and `wet`, by `film` and `puddle`, its water (0 to 1) */
export const wetGloss = (dry, wet, film, puddle) => mix(mix(float(dry), float(wet), film), float(0.14), puddle);
