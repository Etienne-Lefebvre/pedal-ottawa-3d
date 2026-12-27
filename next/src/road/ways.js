// Stairs and the tracks of the light rail, where OpenStreetMap has them. A flight follows the ground: its steps are cut into the slope the survey gives. How many there are
// is often counted in the map; otherwise each rises about 16 cm. Handrails stand only where the map says there is one.
import * as THREE from 'three';
import { U } from '../data.js';
import { land } from '../land.js';
import { ground } from '../deck.js';
import { Shape, masonry } from '../deck-shapes.js';
const RISE = .16, GAUGE = 1.435; // metres; the Confederation Line runs on standard gauge

/** Even points along a flat polyline: [x, z, dx, dz] every `step` metres or a little less. */
function points(p, step) { const S = [0]; for (let k = 2; k < p.length; k += 2) S.push(S.at(-1) + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])); const L = S.at(-1), n = Math.max(1, Math.ceil(L / step)), out = []; for (let i = 0, k = 1; i <= n; i++) { const s = L * i / n; while (k < S.length - 1 && S[k] < s) k++; const l = S[k] - S[k - 1] || 1, t = (s - S[k - 1]) / l, dx = (p[k * 2] - p[k * 2 - 2]) / l, dz = (p[k * 2 + 1] - p[k * 2 - 1]) / l; out.push([p[k * 2 - 2] + dx * l * t, p[k * 2 - 1] + dz * l * t, dx, dz]); } return out; }
const done = (L, group) => L.filter(Boolean).map(([m, reach, shade]) => { m.geometry.computeBoundingSphere(); m.castShadow = shade; m.receiveShadow = true; m.reach = reach; group.add(m); return m; });

let MATS; const mats = noise => MATS ??= { hard: masonry(noise), iron: new THREE.MeshStandardMaterial({ color: 0x23282a, roughness: .5 }), steel: new THREE.MeshStandardMaterial({ color: 0x8a8785, roughness: .35, metalness: .8 }), bed: ballast(noise) };
/** The stairs and the tracks in one block of the city. */
export function buildStairs(sp, noise, group) {
  const L = sp.lines('stair'), q = sp.get('stairat'), B = new Map(), { hard, iron } = mats(noise);
  for (let i = 0; i < L.n; i++) {
    const [w10, count, rail] = q.subarray(i * 3, i * 3 + 3), w = w10 / 10, p = L.of(i), flat = points(p, .5), H = flat.map(([x, z]) => land(x, z)), rise = Math.abs(H.at(-1) - H[0]), climbed = H.reduce((s, h, k) => k ? s + Math.abs(h - H[k - 1]) : 0, 0); if (climbed < .3) continue; // as good as level: the path stays as it is
    const len = (flat.length - 1) * Math.hypot(flat[1][0] - flat[0][0], flat[1][1] - flat[0][1]), n = Math.max(2, Math.min(count > 1 && rise > climbed * .7 ? count : Math.round(climbed / RISE), Math.floor(len / .24))), T = points(p, len / n + 1e-6), key = Math.floor(p[0] / 200) + ',' + Math.floor(p[1] / 200); let b = B.get(key); if (!b) B.set(key, b = [new Shape(), new Shape()]);
    const side = ([x, z, dx, dz], o) => [x - dz * o, z + dx * o], h = w / 2, Y = k => { let y = -1e9, z = 1e9; for (const t of [T[k], T[k + 1]]) for (const o of [-h, 0, h]) { const l = land(...side(t, o)); y = Math.max(y, l); z = Math.min(z, l); } return [y + .015, z - .3]; };
    for (let k = 0; k + 1 < T.length; k++) { const [y, low] = Y(k), [a, c, d, e] = [side(T[k], -h), side(T[k], h), side(T[k + 1], h), side(T[k + 1], -h)], [, , dx, dz] = T[k]; b[0].quad([a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [e[0], y, e[1]], [0, 1, 0]); b[0].quad([a[0], low, a[1]], [c[0], low, c[1]], [c[0], y, c[1]], [a[0], y, a[1]], [-dx, 0, -dz]); b[0].quad([d[0], low, d[1]], [e[0], low, e[1]], [e[0], y, e[1]], [d[0], y, d[1]], [dx, 0, dz]); b[0].quad([a[0], low, a[1]], [e[0], low, e[1]], [e[0], y, e[1]], [a[0], y, a[1]], [dz, 0, -dx]); b[0].quad([c[0], low, c[1]], [d[0], low, d[1]], [d[0], y, d[1]], [c[0], y, c[1]], [-dz, 0, dx]); }
    if (!rail) continue; const R = points(p, 1.6); for (const o of [-h + .06, h - .06]) { let was = null; for (const t of R) { const [x, z] = side(t, o), y = land(x, z) + .08; b[1].post(x, z, y - .3, y + .92, .04, t[2], t[3]); if (was) for (const u of [.5, .92]) b[1].bar([was[0], was[1] + u - .03, was[2]], [x, y + u - .03, z], .045, .045); was = [x, y, z]; } } }
  return done([...B.values()].flatMap(([s, r]) => { const a = s.mesh(hard), c = r.mesh(iron); return [a && [a, 340, false], c && [c, 160, true]]; }), group);
}

/** The tracks in a block (railsIn in ../trains.js): lists of [x, z, dx, dz, height of the rails]. The ballast slopes down to the ground, on a bridge it ends beside the sleepers. */
export function buildRails(runs, noise, group) {
  if (!runs.length) return []; const P = [], N = [], V = [], I = [], steel = new Shape(), W = 1.75;
  for (const R of runs) { let s = 0; R.forEach(([x, z, dx, dz, y], k) => { if (k) s += Math.hypot(x - R[k - 1][0], z - R[k - 1][1]); const o = P.length / 3, out = [-1, 1].map(v => { if (R.bridge) return [v * 1.75, y - .3]; const a = ground(x - dz * v * 2.2, z + dx * v * 2.2) - .06, fall = Math.max(.12, Math.min(3, y - .17 - a)); return [v * (W - .45 + fall * 1.35 + .1), y - .17 - fall]; });
    for (const [u, h] of [out[0], [-W + .45, y - .17], [W - .45, y - .17], out[1]]) { P.push(x - dz * u, h, z + dx * u); N.push(0, 1, 0); V.push(s, u); } if (k) for (let j = 0; j < 3; j++) { const a = o - 4 + j, b = o + j; I.push(a, a + 1, b, a + 1, b + 1, b); } });
    for (const u of [-GAUGE / 2, GAUGE / 2]) for (let k = 1; k < R.length; k++) { const [a, b] = [R[k - 1], R[k]].map(([x, z, dx, dz, y]) => [x - dz * u, y - .15, z + dx * u]); steel.bar(a, b, .072, .15); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I);
  const M = mats(noise), o = new THREE.Mesh(g, M.bed), r = steel.mesh(M.steel); o.matrixAutoUpdate = false; return done([[o, 700, false], r && [r, 420, true]], group);
}
function ballast(noise) {
  const bed = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }); bed.onBeforeCompile = s => { s.uniforms.tNoise = { value: noise }; s.uniforms.uWet = U.uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tNoise; uniform float uWet;').replace('#include <color_fragment>', `#include <color_fragment>
      { float f = fwidth(vC.x) + fwidth(vC.y), near = smoothstep(.12, .02, f), t = abs(fract(vC.x / .62) - .5) * .62, tie = smoothstep(.31 - .125 - f, .31 - .125 + f * .3, t) * step(abs(vC.y), 1.24); tie = mix(.4 * step(abs(vC.y), 1.24), tie, smoothstep(.5, .15, f)); vec4 n = texture2D(tNoise, vC / 5.);
      vec4 g1 = texture2D(tNoise, vC / .83), g2 = texture2D(tNoise, vC.yx / .37); vec3 stone = vec3(.155, .145, .133) * (1. + near * ((g1.r - .5) * 1.5 + (g2.g - .5) * 1.3)) * (.75 + .5 * n.r); diffuseColor.rgb = mix(stone, vec3(.33, .32, .30) * (.85 + .3 * n.g), tie) * mix(1., .6, uWet); }`); }; bed.customProgramCacheKey = () => 'railbed'; return bed;
}
