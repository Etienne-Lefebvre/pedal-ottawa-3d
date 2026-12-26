// Tens of thousands of boxes that belong to the buildings: ribs, bands, balconies, porches, cornices, and what stands on the roofs. Each is one short record
// (28 bytes) and the graphics card makes the box of it. They are kept by squares of the map, the coarsest first, so that a square far away draws only the start of its list.
import * as THREE from 'three';
import { SKIN, SOAK, surfaces } from './facade/shader.js';

let UNIT; const TILE = 256, PX = 1500; // a detail is left out where it would be thinner than about one dot of the screen: PX times its size in metres away
/** A box from 0 to 1 in x (along the wall), y (up) and z (out from it), without its back; and the inner sides of a railing. aF: 0 side, 1 top or bottom, 2 inside of a railing. */
function unit() {
  const P = [], N = [], F = [], I = [], f = (n, k, ...c) => { const o = P.length / 3; for (const p of c) { P.push(...p); N.push(...n, 0); F.push(k); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
  f([0, 0, 127], 0, [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]); f([-127, 0, 0], 0, [0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]); f([127, 0, 0], 0, [1, 0, 1], [1, 0, 0], [1, 1, 1], [1, 1, 0]); f([0, 127, 0], 1, [0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]); f([0, -127, 0], 1, [0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]);
  f([0, 0, -127], 2, [1, 0, 1], [0, 0, 1], [1, 1, 1], [0, 1, 1]); f([127, 0, 0], 2, [0, 0, 1], [0, 0, 0], [0, 1, 1], [0, 1, 0]); f([-127, 0, 0], 2, [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]); f([0, 0, -127], 3, [1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]);
  return { p: new THREE.BufferAttribute(new Float32Array(P), 3), n: new THREE.BufferAttribute(new Int8Array(N), 4, true), f: new THREE.BufferAttribute(new Float32Array(F), 1), i: new THREE.BufferAttribute(new Uint16Array(I), 1) };
}
const HEAD = 'attribute float aF; attribute vec3 iP; attribute vec4 iS, iC; attribute vec2 iT; varying vec3 bQ, bN; varying vec4 bC;';
/** kind (iS.w): 0 a box on a wall, 1 a railing (open on top, seen from both sides), 2 a box that stands free (with a back), 3 a small gable roof: its top is drawn together to a ridge, and its slopes are shingled, 4 the same with a front that leans back (the roof of a hipped dormer). */
const PLACE = `vec3 bs = iS.xyz * .01, bt = vec3(iT.x, 0., iT.y), bo = vec3(-iT.y, 0., iT.x); float bk = mod(iS.w, 8.), show = aF < .5 ? 1. : aF < 1.5 ? step(abs(bk - 1.), .5) < .5 && (bk < 2.5 || normal.y < 0.) ? 1. : 0. : aF < 2.5 ? step(abs(bk - 1.), .5) : step(1.5, bk);
  vec3 bl = position * bs; if (bk > 2.5) bl.x = mix(bl.x, bs.x * .5, position.y); if (bk > 3.5) bl.z -= position.z * position.y * min(bs.x * .5, bs.z); if (aF > 1.5 && aF < 2.5) bl += normal * .03; vec3 transformed = iP + (bt * bl.x + vec3(0., bl.y, 0.) + bo * bl.z) * show;`;
export function materials(T) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9 }); m.name = 'boxes'; m.customProgramCacheKey = () => 'boxes';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, surfaces(T));
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', 'vec3 bn = normal; if (mod(iS.w, 8.) > 2.5 && abs(normal.x) > .5) bn = normalize(vec3(sign(normal.x) * iS.y, iS.x * .5, 0.)); if (mod(iS.w, 8.) > 3.5 && normal.z > .5) bn = normalize(vec3(0., iS.x * .5, iS.y)); vec3 objectNormal = vec3(iT.x, 0., iT.y) * bn.x + vec3(0., bn.y, 0.) + vec3(-iT.y, 0., iT.x) * bn.z;').replace('#include <begin_vertex>', PLACE + ' bN = objectNormal; bC = mod(iS.w, 8.) > 2.5 && (abs(normal.x) > .5 || (mod(iS.w, 8.) > 3.5 && normal.z > .5)) ? vec4(.29, .285, .275, 5.) : vec4(iC.rgb, iC.a * 255.); float bh = floor(iS.w / 8.) * .37; bQ = vec3(abs(normal.x) > .5 ? bl.z + bh : bl.x + bh, abs(normal.y) > .5 ? bl.z : transformed.y, iS.w);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bQ, bN; varying vec4 bC;').replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + SKIN + SOAK + ' vec3 fN; float fRough, fMetal;')
      .replace('#include <color_fragment>', `{ vec2 p = bQ.xy; float sd = floor(bQ.z / 8.), kd = floor(bC.a + .5), far = smoothstep(.04, .22, max(fwidth(p.x), fwidth(p.y))); if (kd > 9.5 && kd < 10.5) kd = 2.; vec4 nA = texture2D(tNoise, p / 17. + sd * .013), nB = texture2D(tNoise, p / 3.1 + sd * .007);
        vec3 c = skin(kd, srgb(bC.rgb), p, nA, nB, .35, far, fN, fRough); fMetal = kd > 6.5 && kd < 7.5 ? .3 : 0.; c *= bN.y < -.5 ? .72 : 1.; if (uWet > .01) c = soaked(c, kd, bN.y > .5 ? 1. : .45); diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(fRough, fRough * .55, uWet * step(.3, fRough));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
      .replace('#include <normal_fragment_maps>', '{ vec3 wn = normalize(bN), tg = abs(wn.y) > .99 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), wn)), bt = cross(wn, tg); normal = normalize((viewMatrix * vec4(tg * fN.x + bt * fN.y + wn * fN.z, 0.)).xyz); }'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); d.customProgramCacheKey = () => 'boxes-depth'; d.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', PLACE); }; return [m, d];
}
export class Boxes {
  /** mats: what materials() gives, shared by the whole city. */
  constructor(mats) { this.mats = mats; this.tiles = new Map(); this.n = 0; }
  /** x, y, z: the corner at the start of the wall, on the wall, at the foot. tx, tz: the way along the wall; out from it is (-tz, tx). w, h, d: along, up, out. */
  add(x, y, z, tx, tz, w, h, d, c, mat, kind = 0, seed = 0, far = 0) { const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE); let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = []); const a = Math.max(w, h), b = Math.min(w, h); t.push([x, y, z, tx, tz, w, h, d, c, mat, kind, seed & 1023, far || (kind === 1 ? h : Math.max(b, Math.min(a, d)))]); this.n++; }
  *flush(group) {
    const U = UNIT ??= unit(), [mat, depth] = this.mats; this.meshes = [];
    for (const [key, L] of this.tiles) {
      L.sort((a, b) => b[12] - a[12]); const n = L.length, p = new Float32Array(n * 3), s = new Uint16Array(n * 4), t = new Int16Array(n * 2), c = new Uint8Array(n * 4), size = new Float32Array(n), box = new THREE.Box3(), v = new THREE.Vector3();
      L.forEach(([x, y, z, tx, tz, w, h, d, col, m, kind, seed, k], i) => { p.set([x, y, z], i * 3); s.set([w * 100, h * 100, d * 100, seed * 8 + kind], i * 4); t.set([tx * 32767, tz * 32767], i * 2); c.set([col >> 16, col >> 8 & 255, col & 255, m], i * 4); size[i] = k; box.expandByPoint(v.set(x, y, z)); box.expandByPoint(v.set(x + tx * w - tz * d, y + h, z + tz * w + tx * d)); });
      const g = new THREE.InstancedBufferGeometry(), at = (a, k, norm) => new THREE.InstancedBufferAttribute(a, k, norm); g.setAttribute('position', U.p); g.setAttribute('normal', U.n); g.setAttribute('aF', U.f); g.setIndex(U.i); g.userData.shared = ['position', 'normal', 'aF']; g.setAttribute('iP', at(p, 3)); g.setAttribute('iS', at(s, 4)); g.setAttribute('iT', at(t, 2, true)); g.setAttribute('iC', at(c, 4, true)); g.instanceCount = n; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, mat); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'boxes ' + key; m.userData.size = size; group.add(m); this.meshes.push(m); yield; }
    this.tiles = null; return this.n;
  }
  /** How much of every square is worth drawing from here. */
  update(x, z, y = 0) { for (const m of this.meshes || []) { const b = m.geometry.boundingBox, d = Math.hypot(Math.max(0, b.min.x - x, x - b.max.x), Math.max(0, b.min.z - z, z - b.max.z), Math.max(0, y - b.max.y)), least = d / PX, s = m.userData.size; let lo = 0, hi = s.length; while (lo < hi) { const i = lo + hi >> 1; if (s[i] >= least) lo = i + 1; else hi = i; } m.geometry.instanceCount = lo; } }
}
