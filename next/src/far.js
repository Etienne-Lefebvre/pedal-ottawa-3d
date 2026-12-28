// The city from afar (data/far.z, cut by next/tools/split.mjs): plain houses and a coarse ground, there from the start and everywhere. Where a block of the real city stands (blocks.js), they make way.
import * as THREE from 'three';
import { openPack, U } from './data.js';
import { land } from './land.js';
import { phone } from './lean.js'; import { by } from './gentle.js';
const PART = 2048, STEP = 32, FINE = 8, FREE = 65535; // metres along one side of a mesh of houses; between the corners of the ground, and along the outline of the map; the block of a house that never makes way
// 0 not known (the land past the outline of the map), 1 road, 2 sidewalk, 3 lawn, 4 gravel, 5 path of asphalt, 6 water
const TONE = [[106, 112, 82], [88, 88, 90], [146, 142, 134], [86, 108, 58], [140, 130, 112], [104, 104, 104], [0, 0, 0]], SHADE = [70, 88, 48];
const MASK = 'uniform sampler2D tUp; uniform vec4 uGrid;'; // uGrid: the first block east and south, how many there are along x, and their size in metres

export class Far {
  /** blocks: src/blocks.js, which says when a block stands. */
  constructor(scene, blocks) { this.scene = scene; this.blocks = blocks; this.group = new THREE.Group(); this.group.name = 'far'; this.group.matrixAutoUpdate = false; scene.add(this.group); }
  /** Fetches it and builds it a piece at a time. rest: gives the browser a breath. */
  async load(rest) {
    const P = await openPack('./data/far.z'), { bounds: [x0, z0, x1, z1], size } = P.head, bx = Math.floor(x0 / size), bz = Math.floor(z0 / size), nx = Math.ceil(x1 / size) - bx, nz = Math.ceil(z1 / size) - bz;
    this.nx = nx; this.bx = bx; this.bz = bz; const up = this.up = new THREE.DataTexture(new Uint8Array(nx * nz), nx, nz, THREE.RedFormat); up.unpackAlignment = 1; for (const b of this.blocks.up) this.set(b, true); up.needsUpdate = true;
    this.u = { tUp: { value: up }, uGrid: { value: new THREE.Vector4(bx, bz, nx, size) }, uOrg: { value: new THREE.Vector2(x0, z0) }, uNight: U.uNight }; let t = performance.now(); const breathe = async () => { if (performance.now() - t > 8) { await rest(); t = performance.now(); } };
    await this.ground(P, breathe); await this.houses(P, breathe); this.blocks.far = this; for (const b of this.blocks.up) this.set(b, true); return this;
  }
  /** A block stands now, or is gone again. */
  set(b, on) { const i = (b.z - this.bz) * this.nx + b.x - this.bx, a = this.up.image.data; if (i >= 0 && i < a.length) { a[i] = on ? 255 : 0; this.up.needsUpdate = true; } }
  async ground(P, breathe) {
    const { bounds: [x0, z0, x1, z1], cell, cols, rows } = P.head, K = P.get('ground'), k = phone ? 2 : 1, W = Math.floor(cols / k), H = Math.floor(rows / k), px = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) { const v = K[j * k * cols + i * k], c = v > 7 && v < 14 ? SHADE : TONE[v & 7], o = (j * W + i) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = (v & 7) === 6 ? 0 : 255; } if (!(j & 63)) await breathe(); }
    const map = this.map = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = 8; map.needsUpdate = true; map.onUpdate = () => { map.image.data = null; map.onUpdate = null; };
    // squares of 32 m; finer ones along the outline, which stay when the blocks beside them stand and lie a little lower than those
    const pos = [], edge = [], ix = [], nc = Math.ceil((x1 - x0) / STEP), nr = Math.ceil((z1 - z0) / STEP), at = new Map(), put = (x, z, low) => { const q = (x - x0) / FINE * 8192 + (z - z0) / FINE + (low ? .5 : 0); let i = at.get(q); if (i === undefined) { at.set(q, i = edge.length); pos.push(x, land(Math.min(x1 - .01, x), Math.min(z1 - .01, z)) - (low ? .9 : .25), z); edge.push(low); } return i; };
    const quad = (x, z, s, low) => { const a = put(x, z, low), b = put(x + s, z, low), c = put(x, z + s, low), d = put(x + s, z + s, low); ix.push(a, d, b, a, c, d); };
    for (let j = 0; j < nr; j++) { for (let i = 0; i < nc; i++) { let none = 0, some = 0; for (let b = 0; b < STEP / cell; b++) for (let a = 0; a < STEP / cell; a++) { const v = K[Math.min(rows - 1, j * STEP / cell + b) * cols + Math.min(cols - 1, i * STEP / cell + a)]; if (v & 7) some = 1; else none = 1; } const x = x0 + i * STEP, z = z0 + j * STEP; if (none && some) for (let b = 0; b < STEP; b += FINE) for (let a = 0; a < STEP; a += FINE) quad(x + a, z + b, FINE, 1); else quad(x, z, STEP, none ? 1 : 0); } if (!(j & 7)) await breathe(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(ix); g.computeVertexNormals(); await breathe();
    const m = new THREE.MeshStandardMaterial({ roughness: 1 }), size = [x1 - x0, z1 - z0].map(v => (1 / v).toFixed(9)); m.name = 'far ground'; m.customProgramCacheKey = () => 'farground';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, { tLand: { value: map } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aE; varying float vE; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz; vE = aE;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vE; varying vec2 vW; ${MASK} uniform vec2 uOrg; uniform sampler2D tLand;`).replace('#include <color_fragment>', `if (vE < .5 && texelFetch(tUp, ivec2(floor(vW / uGrid.w) - uGrid.xy), 0).r > .5) discard; vec4 q = texture2D(tLand, (vW - uOrg) * vec2(${size.join()})); if (q.a < .5) discard; diffuseColor.rgb *= q.rgb / max(q.a, .01);`); };
    const mesh = new THREE.Mesh(g, m); mesh.name = 'far ground'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; this.group.add(mesh);
  }
  async houses(P, breathe) {
    const { bounds: [x0, z0], per } = P.head, N = P.get('n'), XY = P.get('xy'), foot = P.get('foot'), H = P.get('h'), C = P.get('col'), R = P.get('roof'), parts = new Map(); let i = 0, o = 0;
    for (const [bx, bz, n] of per) for (let e = i + n, tag = bx === null ? FREE : (bz - this.bz) * this.nx + bx - this.bx; i < e; o += N[i++]) { const k = Math.floor((x0 + XY[o * 2] * .2) / PART) + ',' + Math.floor((z0 + XY[o * 2 + 1] * .2) / PART); let q = parts.get(k); if (!q) parts.set(k, q = { L: [], v: 0, t: 0 }); if (phone && H[i] < by(60, 90, 120)) continue; /* phones: from 6 m up, light starts from 9 or 12 */ q.L.push([i, o, tag]); q.v += N[i] * 2; q.t += N[i] * 9 - 6; }
    const m = new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }); m.name = 'far houses'; m.customProgramCacheKey = () => 'farhouses';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aB; attribute vec3 aC, aR; varying vec3 vC, vR, vP; ${MASK} uniform vec2 uOrg;`).replace('#include <begin_vertex>', `vec3 transformed = vec3(uOrg.x + position.x * .2, position.y * .05 - 100., uOrg.y + position.z * .2); vP = transformed; vC = aC; vR = aR; if (aB < ${FREE - 1}.) { int k = int(aB + .5), n = int(uGrid.z); if (texelFetch(tUp, ivec2(k % n, k / n), 0).r > .5) transformed = vec3(0., -9000., 0.); }`);
      // rows of windows that melt into an even tone where they get too small to see
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vC, vR, vP; uniform float uNight; vec3 fGlow; float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec3 lin(vec3 c) { return c * c * (c * .3 + .7); }`)
        .replace('#include <color_fragment>', `vec3 fN = normalize(cross(dFdx(vP), dFdy(vP))); fGlow = vec3(0.); if (abs(fN.y) > .6) diffuseColor.rgb = lin(vR); else { vec2 q = vec2(dot(vP.xz, normalize(vec2(-fN.z, fN.x) + 1e-5)) / 3.1, vP.y / 3.4), w = fwidth(q), f = abs(fract(q) - .5); float k = smoothstep(1., .25, max(w.x, w.y)), pane = mix(.3, smoothstep(.31 + w.x, .31 - w.x, f.x) * smoothstep(.3 + w.y, .3 - w.y, f.y), k); diffuseColor.rgb = lin(vC) * (1. - pane * .72) + vec3(.02, .026, .032) * pane; fGlow = vec3(1., .72, .4) * pane * mix(.32, step(.68, fh(floor(q))), k) * uNight * .9; }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fGlow;'); };
    for (const { L, v, t } of parts.values()) {
      if (!L.length) continue; const p = new Uint16Array(v * 4), c = new Uint8Array(v * 8), ix = v > 65535 ? new Uint32Array(t) : new Uint16Array(t), box = new THREE.Box3(), V = new THREE.Vector3(); let a = 0, w = 0, count = 0;
      for (const [i, o, tag] of L) {
        const n = N[i], ring = []; let mx = 0, mz = 0; for (let k = 0; k < n; k++) { mx += XY[(o + k) * 2]; mz += XY[(o + k) * 2 + 1]; ring.push(new THREE.Vector2(XY[(o + k) * 2], XY[(o + k) * 2 + 1])); } const y = land(x0 + mx / n * .2, z0 + mz / n * .2) + foot[i] * .1, lo = Math.max(0, Math.round((y - (foot[i] ? 0 : 3) + 100) * 20)), hi = Math.round((y + H[i] * .1 + 100) * 20);
        for (let k = 0; k < n; k++) for (const top of [0, 1]) { const e = a + k * 2 + top; p.set([ring[k].x, top ? hi : lo, ring[k].y, tag], e * 4); c.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2], 255, R[i * 3], R[i * 3 + 1], R[i * 3 + 2], 255], e * 8); }
        box.expandByPoint(V.set(x0 + ring[0].x * .2, lo / 20 - 100, z0 + ring[0].y * .2)); box.expandByPoint(V.set(x0 + ring[n >> 1].x * .2, hi / 20 - 100, z0 + ring[n >> 1].y * .2));
        for (let k = 0; k < n; k++) { const b = a + k * 2, d = a + (k + 1) % n * 2; ix.set([b, b + 1, d, d, b + 1, d + 1], w); w += 6; } for (const [q, r, s] of THREE.ShapeUtils.triangulateShape(ring, [])) { ix.set([a + q * 2 + 1, a + s * 2 + 1, a + r * 2 + 1], w); w += 3; } a += n * 2; if (!(++count & 255)) await breathe(); }
      const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(p, 4), cb = new THREE.InterleavedBuffer(c, 8); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(cb, 3, 0, true)); g.setAttribute('aR', new THREE.InterleavedBufferAttribute(cb, 3, 4, true)); g.setIndex(new THREE.BufferAttribute(ix.subarray(0, w), 1)); box.expandByScalar(60); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.userData.shed = true; for (const b of [ib, cb, g.index]) b.onUpload(function () { this.array = null; });
      const q = new THREE.Mesh(g, m); q.name = 'far houses'; q.matrixAutoUpdate = false; q.receiveShadow = true; this.group.add(q); await breathe(); }
  }
}
