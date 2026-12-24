// js/lamp-shine.js
// The streaks that the street lamps leave on the ground around Elgin and Laurier and along Elgin (js/photo-surfaces.js says
// where): faint on dry asphalt, long and clear in the rain.
//
// js/lamp-field.js knows how much lamplight reaches a spot, not which lamp it comes from. So a second small map holds the
// nearest lamps of every 4 m there. A spot on the road looks along its mirrored line of sight up to the
// height of the lamps, reads which ones hang there, and works out the highlight of each, unless a building stands between.

import * as THREE from 'three/webgpu';
import {
  Continue, Fn, If, Loop, cameraPosition, clamp, dot, float, floor, int, ivec2, length, max, min, mix, normalWorld, normalize, positionWorld, pow,
  reflect, smoothstep, sqrt, textureLoad, uniform, vec2, vec3
} from 'three/tsl';
import { builtOn } from './glass.js';
import { STREETS, alongStreets, fromStreets, lookGrid, photoShare, toStreets } from './photo-surfaces.js';
import { snowCover } from './seasons.js';

const LAMPS = 7; // nearest ones that a cell holds. The last one only says how far the others may be: they fade out before
// it takes their place in the next cell, or its edge would show on the road
const APART = 24; // m from the mirrored line of sight at which a lamp has faded away at the latest
const FAR = 90; // m along the ground that a mirrored line of sight is followed
const HANGS = 7.5; // m of a lamp over the road, to find the cell
const CELL = 4, { s0: S0, q0: Q0, cols: COLS, rows: ROWS } = lookGrid(CELL, FAR); // m per cell, along the streets
const data = new Uint16Array(COLS * LAMPS * ROWS * 4); // (half floats: to a few centimetres, for lamps this near)
const map = new THREE.DataTexture(data, COLS * LAMPS, ROWS, THREE.RGBAFormat, THREE.HalfFloatType); // (read cell by cell, never blended)
map.name = 'lamps to mirror';
const power = uniform(0);

/** How brightly the lamps burn: what the ground right under one gets (LampLight's intensity) */
export const setLampShine = (intensity) => { power.value = intensity; };

/**
 * Fills the map: per cell its nearest lamps ({ x, y, z } in the world), each as x from the middle of the cell, the height
 * (world), z from the middle, and 1 (0: no lamp)
 */
export function mapLampsToMirror(lamps) {
  const all = new Float32Array(data.length), AROUND = 40;
  const near = lamps.map((lamp) => { const [s, q] = toStreets(lamp.x, lamp.z); return { ...lamp, s, q }; })
    .filter(({ s, q }) => s > S0 - AROUND && q > Q0 - AROUND && s < S0 + COLS * CELL + AROUND && q < Q0 + ROWS * CELL + AROUND);
  // (first the lamps that a block of cells can need at all: those no further from its middle than the last it holds, and its width)
  const BLOCK = 12, across = BLOCK * CELL * Math.SQRT2;
  for (let br = 0; br < ROWS; br += BLOCK) for (let bc = 0; bc < COLS; bc += BLOCK) {
    const ms = S0 + (bc + BLOCK / 2) * CELL, mq = Q0 + (br + BLOCK / 2) * CELL;
    const far = near.map((l) => Math.hypot(l.s - ms, l.q - mq)), limit = [...far].sort((a, b) => a - b)[Math.min(LAMPS, far.length) - 1] + across;
    const some = near.filter((_, i) => far[i] <= limit);
    for (let r = br; r < Math.min(ROWS, br + BLOCK); r++) for (let c = bc; c < Math.min(COLS, bc + BLOCK); c++) fillCell(r, c, some);
  }
  function fillCell(r, c, some) {
    const s = S0 + (c + 0.5) * CELL, q = Q0 + (r + 0.5) * CELL, [x, z] = fromStreets(s, q);
    const best = []; // nearest first
    for (const lamp of some) {
      const d = (lamp.s - s) ** 2 + (lamp.q - q) ** 2;
      if (best.length === LAMPS && d >= best[LAMPS - 1].d) continue;
      let i = best.length;
      while (i && best[i - 1].d > d) i--;
      best.splice(i, 0, { lamp, d });
      if (best.length > LAMPS) best.pop();
    }
    best.forEach(({ lamp }, i) => all.set([lamp.x - x, lamp.y, lamp.z - z, 1], ((r * COLS + c) * LAMPS + i) * 4));
  }
  for (let i = 0; i < all.length; i++) data[i] = THREE.DataUtils.toHalfFloat(all[i]);
  map.needsUpdate = true;
  return { all, s0: S0, q0: Q0, cols: COLS, rows: ROWS, cell: CELL, lamps: LAMPS };
}

/** The light that the ground here throws at the camera from the lamps. `rough`: 0.1 for a puddle to 0.6 for dry asphalt */
export const lampShine = Fn(([rough]) => {
  const out = vec3(0).toVar(), n = normalWorld.toVar(), here = photoShare().mul(snowCover.mul(0.85).oneMinus()).toVar();
  If(power.mul(here).greaterThan(0.001), () => { // (nothing to look up by day, or elsewhere)
    const view = normalize(cameraPosition.sub(positionWorld)).toVar(), nv = max(dot(n, view), 0.03).toVar();
    // Where the mirrored line of sight reaches the height of the lamps (over level ground: the grain would scatter it)
    const back = reflect(view.negate(), vec3(0, 1, 0)).toVar();
    const reach = float(HANGS).div(max(back.y, 0.02)).min(FAR);
    const there = positionWorld.xz.add(back.xz.mul(reach)).toVar();
    const cell = clamp(floor(alongStreets(there).sub(vec2(S0, Q0)).div(CELL)), vec2(0), vec2(COLS - 1, ROWS - 1)).toVar();
    const flat = cell.add(0.5).mul(CELL).add(vec2(S0, Q0)), middle = vec2(...STREETS.u).mul(flat.x).add(vec2(...STREETS.v).mul(flat.y)).toVar();
    const ahead = there.sub(middle).toVar();
    const a2 = pow(max(rough, 0.1), 4).toVar();
    const lampAt = (i) => textureLoad(map, ivec2(int(cell.x).mul(LAMPS).add(i), int(cell.y))).toVar();
    const last = lampAt(LAMPS - 1), apart = mix(float(APART), min(length(last.xz.sub(ahead)), APART), last.w).toVar();
    Loop({ start: int(0), end: int(LAMPS - 1), type: 'int', condition: '<' }, ({ i }) => {
      const lamp = lampAt(i), share = smoothstep(apart, apart.mul(0.35), length(lamp.xz.sub(ahead))).mul(lamp.w).toVar();
      If(share.lessThanEqual(0), () => { Continue(); });
      const to = vec3(lamp.x.add(middle.x), lamp.y, lamp.z.add(middle.y)).sub(positionWorld).toVar(), d2 = dot(to, to).toVar();
      const light = to.div(sqrt(d2)).toVar(), h = normalize(light.add(view)).toVar();
      const nl = max(dot(n, light), 0).toVar(), nh = clamp(dot(n, h), 0, 1).toVar();
      // (the usual highlight of a rough, wet surface: GGX, with water's reflection)
      const lobe = a2.div(pow(nh.mul(nh).mul(a2.sub(1)).add(1), 2).mul(Math.PI));
      const shade = float(0.5).div(nl.mul(sqrt(nv.mul(nv).mul(a2.oneMinus()).add(a2))).add(nv.mul(sqrt(nl.mul(nl).mul(a2.oneMinus()).add(a2)))).max(0.01));
      const mirrored = pow(clamp(dot(view, h), 0, 1).oneMinus(), 5).mul(0.97).add(0.03);
      const shine = lobe.mul(shade).mul(mirrored).mul(nl).mul(HANGS * HANGS).div(d2.max(9)).mul(share).toVar();
      If(shine.mul(power).greaterThan(0.002), () => {
        // Is there a building on the way?
        for (const part of [0.2, 0.42, 0.64, 0.86]) shine.mulAssign(smoothstep(0.95, 0.3, builtOn(positionWorld.xz.add(to.xz.mul(part)))));
        out.addAssign(vec3(1, 0.79, 0.51).mul(shine));
      });
    });
    out.mulAssign(power.mul(here));
    out.assign(out.div(out.r.mul(0.6).add(1))); // (a puddle right under a lamp would blind)
  });
  return out;
});

/** How rough the ground is to the lamps: `dry` and `wet`, by `film` and `puddle`, its water (0 to 1) */
export const wetGloss = (dry, wet, film, puddle) => mix(mix(float(dry), float(wet), film), float(0.14), puddle);
