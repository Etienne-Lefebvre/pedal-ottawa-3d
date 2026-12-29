// Streets, pavements, parks, kerbs, the Thames and its bridges. How they look close up is in src/road/.
import * as THREE from 'three';
import { U } from './data.js';
import { beyond } from './edge.js';
import { roadMat, highMat, paveMat, pathMat, kerbMat } from './road/shade.js';
import { waterMat, wallMat } from './road/water.js';
import { cutRamps, Kerbs } from './road/kerb.js';
import { readCrossings } from './road/crossings.js';
import { HILLS, land, on, drape, layTile, bendLine } from './land.js';
import { pavement } from './pavement.js';
import { allDecks, deckAt, readDecks } from './deck.js';
import { deckKit, clear } from './deck-shapes.js';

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

/** The ground: at once what reaches across the whole city (water, the walls beside it, the land beyond the map), and block by block the rest. */
export function buildGround(pack, T, scene) {
  const { head } = pack, group = new THREE.Group(); scene.add(group);
  const mats = [
    roadMat(T), paveMat(T),
    groundMat(T.grass, 2, { noise: T.noise, key: 'grass', rough: 1, puddle: '0.', vary: '.6 + .9 * n1.r' }),
    groundMat(T.gravel, 2, { noise: T.noise, key: 'gravel', rough: 1 }),
    pathMat(T), // paths of asphalt
  ], high = highMat(T);
  /** A surface as [shape, material]: what belongs to the highway has its own. */
  const sorted = (g, x, z, up) => { const on = up ? null : pavement(x, z, x + S, z + S); if (!up && !on) return [[g, mats[0]]]; const P = g.attributes.position, I = g.index.array, own = [], rest = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], at = [x + (P.getX(a) + P.getX(b) + P.getX(c)) / 3, z + (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3], n = up && deckAt(...at); (n ? list[n - 1].highway : on?.(...at)) ? own.push(a, b, c) : rest.push(a, b, c); } if (!own.length) return [[g, mats[0]]]; if (!rest.length) return [[g, high]]; g.computeBoundingSphere(); /* (both share their corners, which leave the memory after the first is drawn) */ return [[rest, mats[0]], [own, high]].map(([ix, m]) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(P.count > 65535 ? new THREE.BufferAttribute(new Uint32Array(ix), 1) : new THREE.BufferAttribute(new Uint16Array(ix), 1)); h.boundingSphere = g.boundingSphere.clone(); return [h, m]; }); };
  const Y = HILLS ? [0, KERB, KERB + .024, KERB + .014, KERB + .008] : [0, KERB, KERB + .015, KERB + .005, KERB + .003], /* two layers may each miss the ground by 8 mm */ S = head.tile, tiles = new Map(), over = new Map(), cross = readCrossings(pack), ramps = new Map(), stones = kerbMat(); // dropped kerbs, listed under every tile they touch
  for (const c of cross) for (const r of c.side) if (r?.ramp) for (const k of new Set([[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => Math.floor((r.x + a) / S) + ',' + Math.floor((r.z + b) / S)))) { if (!ramps.has(k)) ramps.set(k, []); ramps.get(k).push(r); }
  readDecks(pack); const list = allDecks(), decks = deckKit(pack, T.noise);
  /** What the block holds is known from now on, to everybody who asks what lies where. Nothing is drawn yet. */
  const know = ({ g }) => { g.recs = []; const V = g.get('v'), I = g.get('i'), K = g.lines('kerb'), id = g.get('kerbid'); for (const [rows, up, below] of [[g.head.tiles, 0], [g.head.under, 0, 1], [g.head.over, 1]]) for (const t of rows) { const rec = { tx: t[0], tz: t[1], V, I, up, below, layers: Array.from({ length: 5 }, (_, k) => k < 4 ? t.slice(2 + k * 4, 6 + k * 4) : t.slice(22, 26)), kerbs: Array.from({ length: t[19] }, (_, i) => [id[t[18] + i], K.of(t[18] + i)]) }, k = t[0] + ',' + t[1]; if (below) (tiles.get(k) || rec).under = rec; else (up ? over : tiles).set(k, rec); g.recs.push(rec); } };
  /** Draws one block of 512 m into its group, a piece at a time. The ground beside the bridges, the ground below them, and the bridges themselves. */
  const build = function* ({ g, box, group }) {
    const tops = []; for (const rec of g.recs) { const { tx, tz, V, I, up, below } = rec, hilly = [];
      for (let k = 0; k < 5; k++) {
        const [vo, vn, io, ii] = rec.layers[k]; if (!ii) continue; let p, n, ix = I.subarray(io, io + ii); const y = Y[k], drop = k === 1 && ramps.get(tx + ',' + tz);
        if (drop) { const f = new Float32Array(vn * 2); for (let i = 0; i < vn * 2; i++) f[i] = (V[vo * 2 + i] - 2000) / 100; const c = cutRamps(f, ix, drop, tx * S, tz * S, y); p = c.pos; n = c.nor; ix = c.idx; }
        else { p = new Float32Array(vn * 3); n = new Float32Array(vn * 3); for (let i = 0; i < vn; i++) { p[i * 3] = (V[(vo + i) * 2] - 2000) / 100; p[i * 3 + 1] = y; p[i * 3 + 2] = (V[(vo + i) * 2 + 1] - 2000) / 100; n[i * 3 + 1] = 1; } } hilly[k] = { p, n, ix, y }; }
      yield; const L = yield* layTile(Array.from({ length: 5 }, (_, k) => hilly[k]), tx * S, tz * S, up);
      for (let k = 0; k < 5; k++) { let g = L[k]; if (g && below) g = clear(g, tx * S, tz * S); if (!g) continue; if (k > 1) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const [h, mat] of k ? [[g, mats[k]]] : sorted(g, tx * S, tz * S, up)) { const m = new THREE.Mesh(h, mat); m.position.set(tx * S, 0, tz * S); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'ground'; group.add(m); } if (up) tops.push([g, tx * S, tz * S]); }
      yield; }
    // kerbstones. Paint, ironwork and the rest come from src/road/index.js
    for (const [up, below] of [[0], [0, 1], [1]]) { const kb = new Kerbs(); for (const r of g.recs) if (r.up === up && !!r.below === !!below) { let n = 0; for (const [, l] of r.kerbs) { on(up, () => kb.add(l, ramps.get(r.tx + ',' + r.tz) || [])); if (!(++n & 15)) yield; } } yield; if (!kb.n) continue; const m = on(up, () => kb.mesh(stones, KERB)); if (below) { m.geometry = clear(m.geometry); if (!m.geometry) continue; } m.name = 'curbs'; group.add(m); yield; }
    yield* decks(group, tops, box);
  };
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
  return { group, stones, tiles, over, cross, tile: S, bounds: head.bounds, water, pond, river: riverMesh, keepIn: keeper(head), know, build, /** The kerb lines of one tile: [number, line]. */ kerbs: k => tiles.get(k)?.kerbs || [], update(dt) { this.road?.update(dt); } };
}

/** Holds the rider 6 m inside the outline of the ride area, which need not be a rectangle. */
function keeper(head) {
  const A = head.area; if (!A) return () => {}; const n = A.length;
  return p => {
    let c = false, b = 1e9, bx = 0, bz = 0, nx = 0, nz = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [x0, z0] = A[j], [x1, z1] = A[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / L / L)), x = x0 + dx * t, z = z0 + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; bx = x; bz = z; nx = -dz / L; nz = dx / L; } if (z1 > p.z !== z0 > p.z && p.x < (x0 - x1) * (p.z - z1) / (z0 - z1) + x1) c = !c; }
    if (c && b >= 6) return false; const s = keeper.side ??= Math.sign(A.reduce((q, [x, z], i) => { const [u, w] = A[(i + 1) % n]; return q + x * w - u * z; }, 0)) || 1; p.x = bx + nx * s * 6; p.z = bz + nz * s * 6; return true;
  };
}
