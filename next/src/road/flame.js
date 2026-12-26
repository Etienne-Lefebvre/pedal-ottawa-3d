// The Centennial Flame on Parliament Hill, first lit on 1 January 1967: gas that burns on the water of a low granite basin. The place and the width are OpenStreetMap's (w296732958), the rest follows photographs
// (tools/data/landmark-photos.md): a rim of granite, a dark red cone that the water runs over, one bronze shield for each of the 13 provinces and territories, an iron cap in the middle. It burns in winter too: the flame keeps the
// water from freezing. Assumed: the heights, how high the flames stand, and that the basin has a side for every shield.
import * as THREE from 'three';
import { U } from '../data.js';
const TAU = Math.PI * 2, SIDES = 13, STONE = 0x9b8b84, LID = 0x857069, CONE = 0x4a2220, SHIELD = 0x46554b, BRASS = 0x9a7a45, IRON = 0x17120f;
const AT = [-436.9, -303.4];
export const isFlame = (x, z) => Math.hypot(x - AT[0], z - AT[1]) < 6;

const uC = { value: new THREE.Vector3() }, HEAD = `uniform float uTime, uNight; uniform vec3 uC; varying vec2 vU; varying vec3 vP;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`;
const make = (vertex, fragment, more) => new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, uC }, vertexShader: HEAD + vertex, fragmentShader: HEAD + fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...more });
/** wet: what the water runs over, where no snow stays. fire: an upright picture that always faces the rider. pool: its light on the water and the paving, only after dark */
export const fireMats = () => ({
  wet: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .1, side: THREE.DoubleSide, defines: { STANDARD: '', NO_SNOW: '' } }),
  fire: make(`void main() { vU = uv; vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vP = position + r * uv.x * .95 + vec3(uv.y * uv.y * .22, uv.y * 1.35, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    `void main() { float x = vU.x, y = vU.y, t = uTime; vec2 q = vec2(x * 2.4 + uC.x, y * 2.1 - t * 1.9);
      float a = ns(q) * .6 + ns(q * 2.3 + vec2(3.1, -t * 1.3)) * .28 + ns(q * 5.1 + vec2(7.7, -t * 2.1)) * .12, wide = mix(.82, .1, pow(y, .75)); float d = abs(x + (a - .5) * 1.5 * y) / wide;
      float body = smoothstep(1.05, .3, d) * smoothstep(.02, .3, a * 1.45 + .12 - y * .95) * smoothstep(0., .05, y), lick = smoothstep(.28, .62, ns(vec2(x * 6. + a * 2., y * 3.2 - t * 3.))); float f = body * mix(.4, 1., lick); if (f < .01) discard;
      vec3 c = mix(vec3(1., .2, .02), vec3(1., .66, .16), smoothstep(.25, .95, f)); gl_FragColor = vec4(c * f * mix(4.2, 6.5, uNight), f * .5); }`, { premultipliedAlpha: true }),
  pool: make(`void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    `void main() { float d = length(vP.xz - uC.xz), k = uNight * smoothstep(9., .4, d) / (1. + d * d * .35) * (.8 + .4 * ns(vec2(uTime * 5., 1.))); if (k < .002) discard; gl_FragColor = vec4(vec3(1., .42, .1) * k * mix(.2, .6, smoothstep(2.1, 2.4, d)), 0.); }`, { premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
});

/** T: the stone. wet, fire, pool: shapes of their own. r: how wide the basin is from its middle; y: the ground */
export function buildFlame(cx, cz, r, y, { T, wet, fire, pool, turned }) {
  const g = y(cx, cz), o = { at: (u, v, h = 0) => [cx + u, g + h, cz + v], dir: (u, v) => [u, v] }, slope = d => .2 + (r - .42 - d) / (r - 1.14) * .3, ring = (s, hex, p) => turned(s, hex, o, p, SIDES); uC.value.set(cx, g, cz);
  ring(T, STONE, [[r - .06, -.5], [r - .06, .44]]); ring(T, LID, [[r - .06, .44], [r, .44], [r, .52], [r - .42, .52], [r - .42, .2]]); ring(wet, CONE, [[r - .4, .2], [.72, .5], [.66, .56], [0, .58]]); ring(wet, IRON, [[.23, .55], [.25, .76], [.19, .84], [0, .86]]);
  for (let k = 0; k < SIDES; k++) {
    const t = (k + .5) / SIDES * TAU, c = Math.cos(t), s = Math.sin(t), P = (d, v, h = .035) => [cx + c * d - s * v, g + slope(d) + h, cz + s * d + c * v], n = [c * .2, .98, s * .2]; wet.tone(SHIELD); wet.quad(P(1.12, -.14), P(1.12, .14), P(1.36, .14), P(1.36, -.14), n); wet.quad(P(1.36, -.14), P(1.36, .14), P(1.5, .015), P(1.5, -.015), n); wet.fill();
    const e = k / SIDES * TAU, C = Math.cos(e), S = Math.sin(e), Q = (d, v) => [cx + C * d - S * v, g + slope(d) + .012, cz + S * d + C * v]; wet.tone(BRASS); wet.quad(Q(.74, -.012), Q(.74, .012), Q(r - .43, .012), Q(r - .43, -.012), [0, 1, 0]); wet.fill();
  }
  const m = fire.p.length / 3, base = [cx, g + .54, cz]; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { fire.p.push(...base); fire.n.push(0, 1, 0); fire.u.push(u, v); } fire.i.push(m, m + 1, m + 2, m, m + 2, m + 3);
  ring(pool, 0, [[r, .53], [r - .42, .53], [r - .42, .22]]); ring(pool, 0, [[r - .4, .215], [.72, .515], [.66, .575], [0, .595]]);
  for (let a = -9; a < 9; a++) for (let b = -9; b < 9; b++) { if (Math.hypot(a + .5, b + .5) > 9.5) continue; const q = (u, v) => [cx + u, y(cx + u, cz + v) + .03, cz + v]; pool.quad(q(a, b), q(a + 1, b), q(a + 1, b + 1), q(a, b + 1), [0, 1, 0]); }
}
