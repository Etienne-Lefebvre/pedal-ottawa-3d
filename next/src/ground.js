// Streets, pavements, parks, kerbs, the Thames and its bridges. How they look close up is in src/road/.
import * as THREE from 'three';
import { U } from './data.js';
import { beyond } from './edge.js';
import { roadMat, paveMat, pathMat, kerbMat } from './road/shade.js';
import { waterMat, wallMat } from './road/water.js';
import { findKerbs, cutRamps, Kerbs } from './road/kerb.js';
import { HILLS, land, old, drape, layTile, raise, bendLine } from './land.js';
import { punch, buildDip } from './dip-shapes.js';

export const KERB = .12, WATER = -5.2;

// Offsets a polyline sideways with mitred joins, writing a flat strip.
export class Strips {
  constructor() { this.p = []; this.uv = []; this.i = []; this.n = []; }
  side(pts, closed) { // unit normals per point
    const n = pts.length / 2, out = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) {
      let a = k - 1, b = k + 1; if (closed) { if (a < 0) a = n - 2; if (b > n - 1) b = 1; } else { a = Math.max(0, a); b = Math.min(n - 1, b); }
      let x1 = pts[k * 2] - pts[a * 2], z1 = pts[k * 2 + 1] - pts[a * 2 + 1], x2 = pts[b * 2] - pts[k * 2], z2 = pts[b * 2 + 1] - pts[k * 2 + 1];
      const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1; x1 /= l1; z1 /= l1; x2 /= l2; z2 /= l2; if (a === k) { x1 = x2; z1 = z2; } if (b === k) { x2 = x1; z2 = z1; }
      let nx = -(z1 + z2), nz = x1 + x2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const c = Math.max(.45, nx * -z1 + nz * x1); out[k * 2] = nx / c; out[k * 2 + 1] = nz / c;
    } return out;
  }
  // a strip from (offset o1, height y1) to (o2, y2)
  add(pts, o1, y1, o2, y2, u0 = 0) {
    pts = bendLine(pts);
    const n = pts.length / 2; if (n < 2) return; const closed = Math.hypot(pts[0] - pts[n * 2 - 2], pts[1] - pts[n * 2 - 1]) < .01, N = this.side(pts, closed); let s = u0, b = this.p.length / 3;
    for (let k = 0; k < n; k++) {
      if (k) s += Math.hypot(pts[k * 2] - pts[k * 2 - 2], pts[k * 2 + 1] - pts[k * 2 - 1]);
      const x = pts[k * 2], z = pts[k * 2 + 1], nx = N[k * 2], nz = N[k * 2 + 1], w = Math.hypot(o2 - o1, y2 - y1) || 1, ny = Math.abs(o2 - o1) / w, h = (y1 - y2) / w * Math.sign(o2 - o1 || (o1 || 1)) ;
      this.p.push(x + nx * o1, y1, z + nz * o1, x + nx * o2, y2, z + nz * o2); this.uv.push(s, 0, s, 1);
      const sx = ny > .5 ? 0 : nx * Math.sign(o1 || 1), sz = ny > .5 ? 0 : nz * Math.sign(o1 || 1); this.n.push(sx, ny > .5 ? 1 : 0, sz, sx, ny > .5 ? 1 : 0, sz);
      if (k) { const q = b + k * 2; this.i.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    }
  }
  quad(x, z, yaw, l, w, y = .014) { // painted rectangle centred on x, z; l along yaw
    const c = Math.cos(yaw), s = Math.sin(yaw), b = this.p.length / 3; for (const [a, d] of [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]) { this.p.push(x + c * a - s * d, y, z + s * a + c * d); this.uv.push(a, d); this.n.push(0, 1, 0); }
    this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.i); return g; }
}

// World-space mapped material with large-scale variation, damp patches and a wet look.
export function groundMat(tex, size, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughness: o.rough ?? .93, metalness: 0, color: o.color ?? 0xffffff, normalScale: new THREE.Vector2(o.bump ?? 1, o.bump ?? 1), side: o.side ?? THREE.FrontSide, polygonOffset: !!o.lift, polygonOffsetFactor: -2, polygonOffsetUnits: -(o.lift || 0) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWet: U.uWet, tNoise: { value: o.noise } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', `vec4 wp0 = modelMatrix * vec4(position, 1.); vW = wp0.xz; vMapUv = vW / ${size.toFixed(1)}; vNormalMapUv = vMapUv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float uWet; uniform sampler2D tNoise; float gPud;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 n1 = texture2D(tNoise, vW / 61.), n2 = texture2D(tNoise, vW / 13.);
        diffuseColor.rgb *= ${o.vary ?? '.72 + .56 * n1.r * (.6 + .8 * n2.r)'};
        ${o.frag ?? ''}
        gPud = uWet * smoothstep(.5, .62, n1.g * .6 + n2.r * .4) * ${o.puddle ?? '1.'};
        diffuseColor.rgb *= mix(1., .55, uWet) * mix(1., .72, gPud);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .42, uWet), .04, gPud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), gPud * .97));');
  };
  m.customProgramCacheKey = () => 'g' + size + (o.key || '') + (o.frag || '').length + (o.vary || '').length;
  return m;
}

export function buildGround(pack, T, scene) {
  const { head } = pack, V = pack.get('v'), I = pack.get('i'), group = new THREE.Group(); scene.add(group);
  const mats = [
    roadMat(T), paveMat(T),
    groundMat(T.grass, 2, { noise: T.noise, key: 'grass', rough: 1, puddle: '0.', vary: '.6 + .9 * n1.r' }),
    groundMat(T.gravel, 2, { noise: T.noise, key: 'gravel', rough: 1 }),
    pathMat(T), // paths of asphalt
  ];
  const Y = HILLS ? [0, KERB, KERB + .024, KERB + .014, KERB + .008] : [0, KERB, KERB + .015, KERB + .005, KERB + .003], /* two layers may each miss the ground by 8 mm */ tiles = new Map(), cross = findKerbs(pack), ramps = new Map(); // dropped kerbs, listed under every tile they touch
  for (const c of cross) for (const r of c.side) if (r?.ramp) for (const k of new Set([[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => Math.floor((r.x + a) / head.tile) + ',' + Math.floor((r.z + b) / head.tile)))) { if (!ramps.has(k)) ramps.set(k, []); ramps.get(k).push(r); }
  for (const t of head.tiles) {
    const [tx, tz] = t, rec = { tx, tz, layers: [] }, hilly = [];
    for (let k = 0; k < 5; k++) {
      const [vo, vn, io, ii] = k < 4 ? t.slice(2 + k * 4, 6 + k * 4) : t.slice(22, 26); rec.layers.push([vo, vn, io, ii]); if (!ii) continue;
      let p, n, ix = I.subarray(io, io + ii), y = Y[k]; const drop = k === 1 && ramps.get(tx + ',' + tz);
      if (drop) { const f = new Float32Array(vn * 2); for (let i = 0; i < vn * 2; i++) f[i] = (V[vo * 2 + i] - 2000) / 100; const c = cutRamps(f, ix, drop, tx * head.tile, tz * head.tile, y); p = c.pos; n = c.nor; ix = c.idx; }
      else { p = new Float32Array(vn * 3); n = new Float32Array(vn * 3); for (let i = 0; i < vn; i++) { p[i * 3] = (V[(vo + i) * 2] - 2000) / 100; p[i * 3 + 1] = y; p[i * 3 + 2] = (V[(vo + i) * 2 + 1] - 2000) / 100; n[i * 3 + 1] = 1; } }
      if (HILLS) { hilly[k] = { p, n, ix, y }; continue; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); if (k > 1) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vn * 2), 2)); g.setIndex(new THREE.BufferAttribute(p.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1));
      const m = new THREE.Mesh(g, mats[k]); m.position.set(tx * head.tile, 0, tz * head.tile); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m);
    }
    if (HILLS) layTile(Array.from({ length: 5 }, (_, k) => hilly[k]), tx * head.tile, tz * head.tile).forEach((g, k) => { g = punch(g, tx * head.tile, tz * head.tile); if (!g) return; if (k > 1) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const m = new THREE.Mesh(g, mats[k]); m.position.set(tx * head.tile, 0, tz * head.tile); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); });
    tiles.set(tx + ',' + tz, rec);
  }
  // kerbstones, gathered for blocks of three by three tiles. Paint, ironwork and the rest come later, from src/road/index.js
  const K = pack.lines('kerb'), stones = kerbMat(), kb = new Map(); for (const t of head.tiles) { const k = Math.floor(t[0] / 3) + ',' + Math.floor(t[1] / 3); if (!kb.has(k)) kb.set(k, new Kerbs()); const r = ramps.get(t[0] + ',' + t[1]) || []; for (let i = t[18]; i < t[18] + t[19]; i++) kb.get(k).add(K.of(i), r); }
  kb.forEach(k => { const m = old(() => k.mesh(stones, KERB)); m.geometry = punch(m.geometry); group.add(m); }); const put = (S, mat, order = 1) => { if (!S.i.length) return; const m = new THREE.Mesh(raise(S.geo()), mat); m.receiveShadow = true; m.renderOrder = order; m.matrixAutoUpdate = false; group.add(m); return m; };
  buildDip(group, mats[0], T.noise);
  // water, bridges, embankment
  const raw = (k, y, mat, shadow) => { const v = pack.get(k + '.v'), n = v.length / 2; if (!n) return; const levels = k === 'river' ? pack.get('river.y') : null; const p = new Float32Array(n * 3), nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = v[i * 2]; p[i * 3 + 1] = levels ? levels[i] : y; p[i * 3 + 2] = v[i * 2 + 1]; nn[i * 3 + 1] = mat.down ? -1 : 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(pack.get(k + '.i')), 1)); const m = new THREE.Mesh(k === 'river' ? g : drape(g), mat); m.receiveShadow = !!shadow; group.add(m); return m; };
  const water = waterMat(T, true), pond = waterMat(T, false); const riverMesh = raw('river', WATER, water, true); raw('pond', -.45, pond, true);
  const wall = wallMat(T);
  // quay walls: from the ground at the water's edge down into the water, whose level each point of the bank knows. Where the ground reaches the water by itself, the wall is hidden in it
  { const B = pack.lines('bank'), Y = pack.get('bank.y'), P = [], NN = [], UV = [], IX = []; let o = 0; for (let i = 0; i < B.n; i++) { const l = B.of(i), n = l.length / 2; let s = 0; for (let k = 0; k + 1 < n; k++) { const x0 = l[k * 2], z0 = l[k * 2 + 1], x1 = l[k * 2 + 2], z1 = l[k * 2 + 3], L = Math.hypot(x1 - x0, z1 - z0); if (L < .01) continue; const m = Math.max(1, Math.ceil(L / 2)), nx = (z1 - z0) / L, nz = -(x1 - x0) / L; for (let q = 0; q < m; q++) { const at = t => { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, low = Y[o + k] + (Y[o + k + 1] - Y[o + k]) * t; return [x, land(x, z) + .02, z, low - 1.2, s + L * t]; }, a = at(q / m), b = at((q + 1) / m), c = P.length / 3; for (const [x, y, z, w, u] of [a, b]) { P.push(x, y, z, x, Math.min(w, y - .1), z); NN.push(nx, 0, nz, nx, 0, nz); UV.push(u, 0, u, 1); } IX.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); } s += L; } o += n; }
    if (IX.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(IX); const m = new THREE.Mesh(g, wall); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); } }
  { const meadow = groundMat(T.grass, 2, { noise: T.noise, key: 'beyond', rough: 1, puddle: '0.', vary: 'mix(.6 + .9 * n1.r, 1.05, smoothstep(80., 400., length(vViewPosition)))' }); meadow.side = THREE.DoubleSide; group.add(beyond(pack, head.bounds, meadow, water)); }
  // land beyond the edge of the data, under everything
  const far = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f716c, roughness: 1 })); far.position.y = HILLS ? -60 : WATER - 9; group.add(far);
  return { group, stones, tiles, cross, V, I, tile: head.tile, bounds: head.bounds, water, pond, river: riverMesh, keepIn: keeper(head), update(dt) { this.road?.update(dt); } };
}

/** Plate girders of a railway bridge: stiffeners, flanges and rivets, streaked with rust. uv.x runs along in metres. */
function girder() {
  const m = new THREE.MeshStandardMaterial({ color: 0x4d5a57, roughness: .62, metalness: .25, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = vec3(uv.x, position.y, position.x + position.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; float gh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
    float gp = fwidth(vG.x) + 1e-4, u = abs(fract(vG.x / 1.6) - .5) * 1.6, rib = smoothstep(.72 - gp, .74 + gp, u), y = vG.y, fl = max(step(7.72, y), step(y, 5.58)); float shade = smoothstep(.5, .72, u) * (1. - rib);
    vec2 rv = vec2(fract(vG.x / .16) - .5, fract(y / .16) - .5) * .16; float near = smoothstep(.02, .006, gp), riv = smoothstep(.026, .016, length(rv)) * max(rib, fl) * near; float n = gh(floor(vec2(vG.x * 3., 0.))), run = smoothstep(.72, 1., n) * smoothstep(5.4, 7.7, y);
    diffuseColor.rgb *= 1. - .3 * shade + .16 * rib + .2 * fl + .3 * riv; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .075, .035), run * .5 + .14 * gh(floor(vG.xy * 2.)));`); };
  m.customProgramCacheKey = () => 'girder'; return m;
}
/** The underside: soot-dark brick jack arches between steel cross girders. */
function vault() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, side: THREE.DoubleSide }); m.down = true;
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vV;').replace('#include <project_vertex>', '#include <project_vertex>\nvV = vec2(position.x * .82 + position.z * .57, position.z * .82 - position.x * .57);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vV; float vh(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
    float w = 2.4, a = fract(vV.x / w) - .5, g = smoothstep(.43, .44, abs(a)), px = fwidth(vV.x) + fwidth(vV.y), fade = smoothstep(.09, .02, px); vec2 b = vec2(vV.y / .225, vV.x / .075); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b), id = floor(b); float mort = max(step(f.x, .06), step(f.y, .16)) * fade; vec3 brick = mix(vec3(.17, .115, .075), vec3(.105, .07, .05), vh(id) * fade + .5 * (1. - fade)); brick = mix(brick, vec3(.19, .17, .145), mort * .7);
    brick *= .3 + .42 * cos(a * 3.1416); vec3 steel = vec3(.075, .09, .088) * (1. + .25 * step(.47, abs(a))); diffuseColor.rgb = mix(brick, steel, g);`); };
  m.customProgramCacheKey = () => 'vault'; return m;
}
/** Holds the rider 6 m inside the outline of the ride area, which need not be a rectangle. */
function keeper(head) {
  const A = head.area; if (!A) return () => {}; const n = A.length;
  return p => {
    let c = false, b = 1e9, bx = 0, bz = 0, nx = 0, nz = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [x0, z0] = A[j], [x1, z1] = A[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / L / L)), x = x0 + dx * t, z = z0 + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; bx = x; bz = z; nx = -dz / L; nz = dx / L; } if (z1 > p.z !== z0 > p.z && p.x < (x0 - x1) * (p.z - z1) / (z0 - z1) + x1) c = !c; }
    if (c && b >= 6) return; const s = keeper.side ??= Math.sign(A.reduce((q, [x, z], i) => { const [u, w] = A[(i + 1) % n]; return q + x * w - u * z; }, 0)) || 1; p.x = bx + nx * s * 6; p.z = bz + nz * s * 6;
  };
}
