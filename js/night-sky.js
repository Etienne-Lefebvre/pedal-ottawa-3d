// js/night-sky.js
// The stars and the moon, in front of the sky (js/sky.js) and behind everything else. The stars stand where they do over
// Ottawa on that day and at that hour (js/sun.js, js/stars.js); the moon is always full. Two draw commands, at night only.

import * as THREE from 'three/webgpu';
import {
  Fn, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, exp, float, length, max, mix, normalize, positionGeometry, screenSize, sin, smoothstep, time, uniform, varying, vec2, vec3, vec4
} from 'three/tsl';
import { STARS } from './stars.js';
import { skyTurn, starAt } from './sun.js';
import { transparentEffectMRT } from './tsl-materials.js';

const COUNT = STARS.length / 4;
const MOON = 0.0072, HALO = 9; // the moon's half width in radians (the real one's is 0.0045), and how far its shine reaches in moons

/** The colour of a star by its colour index: bluish white, white, yellow, orange. Paler than in books, as eyes see it */
function starColour(bv, out) {
  const t = Math.min(1, Math.max(0, (bv + 0.2) / 1.9));
  return out.setRGB(0.72 + 0.28 * Math.min(1, t * 2.4), 0.82 + 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.6)) - 0.22 * Math.max(0, t - 0.5), 1 - 0.55 * t);
}

/** `clouds`: js/clouds.js, for what hides the stars; `reversed`: whether the depth counts down to 0 far away */
export function createNightSky(clouds, reversed = false) {
  const group = new THREE.Group(), flat = new THREE.PlaneGeometry(2, 2);
  group.name = 'NightSky';
  const faintest = uniform(4.5), dim = uniform(1); // how faint the stars are that still show, and how bright all of it is
  const moonDir = uniform(new THREE.Vector3(0, 1, 0)), moonColour = uniform(new THREE.Color(1, 1, 1));

  /** A spot of the sky on the screen, as far away as anything can be; `wide`: half its size as a share of half the screen */
  const place = (dir, wide) => { const far = cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(dir, 0)).xyz, 1)).toVar(); return vec4(far.xy.add(positionGeometry.xy.mul(wide).mul(far.w)), reversed ? float(0) : far.w, far.w); };
  const effect = (name) => {
    const m = new THREE.NodeMaterial();
    m.name = name; m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = m.fog = false; m.side = THREE.DoubleSide;
    m.mrtNode = transparentEffectMRT;
    return m;
  };
  const add = (geometry, material) => { const mesh = new THREE.Mesh(geometry, material); mesh.name = material.name; mesh.frustumCulled = false; mesh.renderOrder = -1; group.add(mesh); };

  // --- Stars -------------------------------------------------------------------------------------------------------------
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(flat.index); geometry.setAttribute('position', flat.attributes.position); geometry.instanceCount = COUNT;
  const where = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3), looks = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4), colour = new THREE.Color();
  for (let i = 0; i < COUNT; i++) { starColour(STARS[i * 4 + 3] / 100, colour); looks.setXYZW(i, colour.r, colour.g, colour.b, STARS[i * 4 + 2] / 100); }
  geometry.setAttribute('starDir', where); geometry.setAttribute('starLook', looks);
  const stars = effect('Stars'), dir = attribute('starDir', 'vec3'), look = attribute('starLook', 'vec4');
  const shine = varying(Fn(() => {
    // Every magnitude is 2.5 times fainter; eyes and screens squeeze that. Near the horizon the air and the town's light win
    const bright = exp(look.w.mul(-0.5)).mul(2.4).mul(smoothstep(faintest, faintest.sub(1.2), look.w)).mul(smoothstep(0.03, 0.4, dir.y));
    const twinkle = sin(time.mul(look.w.mul(1.7).add(3)).add(dir.x.mul(311)).add(dir.z.mul(173))).mul(mix(float(0.3), 0.08, dir.y)).add(1);
    return look.rgb.mul(bright.mul(twinkle).mul(dim).mul(float(1).sub(clouds.cloudsAt(max(dir, vec3(-1, 0.001, -1))).a).pow(3)));
  })());
  // (at least three pixels across: smaller ones would flicker while the view turns)
  stars.vertexNode = place(dir, vec2(1).div(screenSize).mul(max(screenSize.y.div(1440), 0.55)).mul(mix(float(2.6), 4.6, clamp(float(1.6).sub(look.w).div(3), 0, 1))));
  stars.colorNode = Fn(() => { const r = length(positionGeometry.xy); return vec4(shine.mul(exp(r.mul(r).mul(-5)).sub(0.0067).max(0)), 1); })();
  add(geometry, stars);

  // --- The moon ----------------------------------------------------------------------------------------------------------
  const disc = effect('Moon');
  const hidden = varying(clouds.cloudsAt(moonDir).a);
  disc.vertexNode = place(moonDir, vec2(cameraProjectionMatrix.element(0).x, cameraProjectionMatrix.element(1).y).mul(MOON * HALO));
  disc.colorNode = Fn(() => {
    const p = positionGeometry.xy.mul(HALO).toVar(), r = length(p).toVar();
    // the seas, where they are on the real one (Procellarum, Imbrium, Serenity, Tranquillity, Crises, Nubium, Fecundity)
    const sea = float(0).toVar();
    for (const [x, y, wide, deep] of [[-0.62, 0.22, 0.3, 0.7], [-0.27, 0.53, 0.28, 0.9], [0.27, 0.45, 0.19, 0.9], [0.46, 0.13, 0.24, 1], [0.8, 0.29, 0.1, 0.9], [-0.27, -0.35, 0.26, 0.75], [0.74, -0.12, 0.16, 0.7]])
      sea.addAssign(exp(length(p.sub(vec2(x, y))).div(wide).pow(2).mul(-1.4)).mul(deep));
    const face = smoothstep(1.06, 0.94, r).mul(float(1).sub(clamp(sea, 0, 1).mul(0.42))).mul(1.5);
    const halo = exp(max(r.sub(1), 0).mul(-0.75)).mul(0.1).add(exp(max(r.sub(1), 0).mul(-2.6)).mul(0.16)).mul(smoothstep(HALO, HALO * 0.6, r));
    const clear = float(1).sub(hidden);
    return vec4(moonColour.mul(face.mul(clear.pow(2)).add(halo.mul(clear.mul(0.8).add(0.2)))).mul(dim).mul(smoothstep(0, 0.06, moonDir.y)), 1);
  })();
  add(flat, disc);

  let last = '';
  /** The sky of an hour: `stars` the faintest magnitude that shows, `moon` its direction, `tint` its colour. Without them, none */
  function show({ day, hour, stars: limit, moon, tint, bright = 1 }) {
    group.visible = !!moon;
    if (!moon) return;
    faintest.value = limit; dim.value = bright;
    moonDir.value.fromArray(moon); moonColour.value.setHex(tint);
    const key = `${day} ${hour}`;
    if (key === last) return;
    last = key;
    const turn = skyTurn(day, hour);
    for (let i = 0; i < COUNT; i++) where.setXYZ(i, ...starAt(STARS[i * 4] / 100, STARS[i * 4 + 1] / 100, turn));
    where.needsUpdate = true;
  }
  show({});
  return { group, show };
}
