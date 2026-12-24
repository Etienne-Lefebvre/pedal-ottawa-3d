// js/sky.js
// The sky over the city: the colours of the air (js/atmosphere.js), the sun, and the clouds (js/clouds.js). js/lighting.js
// tells it the hour and the weather, and has the scene's light, the haze and the windows follow it.

import * as THREE from 'three/webgpu';
import {
  Fn, cameraPosition, clamp, dot, exp, float, length, max, mix, normalize, positionWorld, pow, smoothstep, sqrt, texture, uniform, vec2, vec3, vec4
} from 'three/tsl';
import { createAtmosphere, skyAverage } from './atmosphere.js';
import { createClouds } from './clouds.js';

const SIZE = 48; // pixels across and up of the two pictures of the air
const GLOW = 0.76; // how much haze throws the sunlight straight on
const SUN = Math.cos(0.27 * Math.PI / 180), EDGE = Math.cos(0.24 * Math.PI / 180); // half the width of the sun

const table = () => {
  const t = new THREE.DataTexture(new Uint16Array(SIZE * SIZE * 4), SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.name = 'Sky';
  return t;
};

/** `clouds`: see createClouds (js/clouds.js) */
export function createSky(renderer, { clouds: cloudSettings } = {}) {
  const clouds = createClouds(renderer, cloudSettings);
  const air = table(), mist = table();
  const u = {
    sunDir: clouds.sky.sunDir,
    exposure: uniform(8), // from "sunlight above the air is 1" to the brightness of the scene
    sunlight: uniform(new THREE.Color(1, 1, 1)), // on the clouds
    skylight: uniform(new THREE.Color(0.1, 0.1, 0.2)), // the sky's own light on them
    disc: uniform(new THREE.Color(1, 1, 1)), showDisc: uniform(1),
    late: uniform(0), // 1 after sunset: only the clouds on that side still glow
    murk: uniform(1), // how fast distant clouds fade into the haze
    deck: clouds.sky.deck, deckLight: uniform(new THREE.Color(0.5, 0.5, 0.5)), deckEdge: uniform(new THREE.Color(0.5, 0.5, 0.5)),
    night: uniform(0), nightTop: uniform(new THREE.Color(0x101d38)), nightEdge: uniform(new THREE.Color(0x2a3450)) // (the town's light in the haze over the roofs)
  };

  const colour = Fn(() => {
    const dir = normalize(positionWorld.sub(cameraPosition)).toVar(), up = max(dir.y, 0).toVar();
    const sunFlat = normalize(vec2(u.sunDir.x, u.sunDir.z).add(vec2(0, 1e-5))), beside = dot(dir.xz.div(max(length(dir.xz), 1e-4)), sunFlat), toSun = dot(dir, u.sunDir).toVar();
    const at = vec2(sqrt(clamp(float(0.5).sub(beside.mul(0.5)), 0, 1)), sqrt(up)).mul((SIZE - 1) / SIZE).add(0.5 / SIZE);
    const glow = float(3 / (8 * Math.PI) * (1 - GLOW * GLOW) / (2 + GLOW * GLOW)).mul(toSun.mul(toSun).add(1)).div(pow(float(1 + GLOW * GLOW).sub(toSun.mul(2 * GLOW)), 1.5));
    const clear = texture(air, at).rgb.add(texture(mist, at).rgb.mul(glow)).mul(u.exposure).toVar();

    const cloud = clouds.cloudsAt(dir).toVar();
    // the further away, the more a cloud looks like the haze in front of it
    const near = exp(float(-0.035).mul(u.murk).div(up.add(0.01))).mul(smoothstep(0.015, 0.09, up)).toVar();
    const veil = cloud.b.mul(near).mul(smoothstep(0.02, 0.2, up));
    const lit = u.sunlight.mul(mix(float(1), smoothstep(-0.7, 1, beside).mul(0.85).add(0.15), u.late)).toVar();
    const light = lit.mul(float(0.5).add(glow.mul(0.9))).add(u.skylight.mul(0.5));
    const behind = mix(clear, light, veil).add(u.disc.mul(smoothstep(SUN, EDGE, toSun)).mul(u.showDisc).mul(float(1).sub(cloud.a).pow(2)).mul(float(1).sub(cloud.b.mul(0.6))));
    const heaped = lit.mul(cloud.r).add(u.skylight.mul(cloud.g));
    const fair = behind.mul(float(1).sub(cloud.a)).add(mix(clear.mul(cloud.a), heaped, near));

    // one grey ceiling: brighter overhead, paler and even towards the horizon
    const grey = mix(u.deckEdge, u.deckLight, smoothstep(0, 0.75, sqrt(up))).mul(mix(float(0.62), 1.38, cloud.g));
    const day = mix(fair, grey, u.deck);
    return vec4(mix(day, mix(u.nightEdge, u.nightTop, smoothstep(-0.05, 0.45, dir.y)), u.night), 1);
  })();

  const material = new THREE.NodeMaterial();
  material.name = 'Sky';
  material.colorNode = colour;
  material.side = THREE.BackSide;
  material.depthWrite = material.fog = false;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  mesh.name = 'Sky';
  mesh.frustumCulled = false;
  mesh.userData.clouds = clouds; // (for the scripts that measure them)

  // (one for each amount of haze: they take a while to work out)
  const known = new Map();
  const atmosphereFor = (haze) => { const key = haze.toFixed(2); if (!known.has(key)) known.set(key, createAtmosphere({ haze })); return known.get(key); };
  let last = '';

  /** The colours of the air for this sun and haze. Returns { average, sun, low }: the sky's average light and what is left of the sunlight among the clouds and in the streets */
  function setAir(sunDir, haze) {
    u.sunDir.value.copy(sunDir).normalize();
    const atmosphere = atmosphereFor(haze), up = u.sunDir.value.y, key = `${up.toFixed(4)} ${haze.toFixed(2)}`, result = atmosphere.tables(up, SIZE, SIZE);
    if (key !== last) {
      for (const [texture, values] of [[air, result.air], [mist, result.mist]]) {
        for (let i = 0; i < values.length; i++) texture.image.data[i] = THREE.DataUtils.toHalfFloat(values[i]);
        texture.needsUpdate = true;
      }
      last = key;
    }
    return { average: skyAverage(result, up), sun: atmosphere.sunAt(up, 2), low: atmosphere.sunAt(up) };
  }

  return { mesh, clouds, light: u, setAir };
}
