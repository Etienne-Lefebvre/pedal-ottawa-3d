// The height of the ground. Their London is flat: road at 0, paving at .12. Here every height in the game stays "above the street at this spot",
// and the hills are added where something is drawn: once, while loading, for what stands still, and every frame for what moves.
// The proof lays Ottawa's real ground under London (?hills); without it nothing changes, so that the two can be compared.
import * as THREE from 'three';
import { parseTerrain, gridHeight, cutAtFolds } from '../ours/js/terrain-grid.js';

export const HILLS = typeof location !== 'undefined' && /[?&]hills/.test(location.search);
// Laurier at Elgin lies at this spot of London, and its height counts as 0
export const LAURIER = [-792, -497];
export const SPAN = 64; // the picture for the shaders holds heights from -SPAN to SPAN
const load = async () => { const g = parseTerrain(await (await fetch('./ours/data/ottawa-terrain.bin')).arrayBuffer()), base = gridHeight(g, 0, 0); for (let i = 0; i < g.heights.length; i++) g.heights[i] -= base; g.minX += LAURIER[0]; g.maxX += LAURIER[0]; g.minZ += LAURIER[1]; g.maxZ += LAURIER[1]; return g; };
/** Heights on a grid of 4 m, each cell cut in two along one diagonal: exactly the ground that is drawn. */
export const GRID = HILLS ? await load() : null;
/** The ground's height under x, z. */
export const land = HILLS ? (x, z) => gridHeight(GRID, x, z) : () => 0;
/** How the ground lies under something that is 2a long (along the compass angle yaw) and 2b wide: its height in the middle, and the rise per metre ahead and to the right. */
export function lie(x, z, yaw, a, b, out = { y: 0, ahead: 0, side: 0 }) {
  if (!HILLS) { out.y = out.ahead = out.side = 0; return out; } const s = Math.sin(yaw), c = Math.cos(yaw), f = land(x + s * a, z - c * a), r = land(x - s * a, z + c * a), l = land(x - c * b, z - s * b), q = land(x + c * b, z + s * b);
  out.y = (f + r) / 2; out.ahead = (f - r) / (2 * a); out.side = (q - l) / (2 * b); return out;
}
/** The same as rises per metre east and south. */
const L = { y: 0, ahead: 0, side: 0 };
export function tilt(x, z, a = 1, out = [0, 0]) { lie(x, z, 0, a, a, L); out[0] = L.side; out[1] = -L.ahead; return out; }
/** Heights above the street at the camera, for everything that asks how high it is. */
export const above = p => HILLS ? p.y - land(p.x, p.z) : p.y;

/** Lays a flat shape on the ground: cut where the ground folds, so that layers a centimetre apart never meet, then lifted. ox, oz: where the shape's own zero lies. */
export function drape(g, ox = 0, oz = 0, tolerance = .012) {
  if (!HILLS) return g; const at = GRID, src = g.index ? g.toNonIndexed() : g, P = src.attributes.position.array, W = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { W[i] = P[i] + ox; W[i + 1] = P[i + 1]; W[i + 2] = P[i + 2] + oz; }
  const { positions: Q, weights, sources } = cutAtFolds(W, at, tolerance), n = Q.length / 3, names = Object.keys(src.attributes).filter(k => k !== 'position');
  // corners that came out the same are kept once
  const made = names.map(k => { const a = src.attributes[k], s = a.itemSize, o = new a.array.constructor(n * s), whole = !(o instanceof Float32Array); for (let v = 0; v < n; v++) { const t = sources[v] * 3; for (let c = 0; c < s; c++) { const x = weights[v * 3] * a.array[t * s + c] + weights[v * 3 + 1] * a.array[(t + 1) * s + c] + weights[v * 3 + 2] * a.array[(t + 2) * s + c]; o[v * s + c] = whole ? Math.round(x) : x; } } return [k, o, s, a.normalized]; });
  const seen = new Map(), at2 = [], ix = new Uint32Array(n); for (let v = 0; v < n; v++) { let k = `${Math.round(Q[v * 3] * 1e3)},${Math.round(Q[v * 3 + 1] * 1e4)},${Math.round(Q[v * 3 + 2] * 1e3)}`; for (const [, o, s] of made) for (let c = 0; c < s; c++) k += ',' + (o instanceof Float32Array ? Math.round(o[v * s + c] * 500) : o[v * s + c]); let i = seen.get(k); if (i === undefined) { seen.set(k, i = at2.length); at2.push(v); } ix[v] = i; }
  const m = at2.length, p = new Float32Array(m * 3), out = new THREE.BufferGeometry(); for (let i = 0; i < m; i++) { const v = at2[i] * 3; p[i * 3] = Q[v] - ox; p[i * 3 + 1] = Q[v + 1] + land(Q[v], Q[v + 2]); p[i * 3 + 2] = Q[v + 2] - oz; }
  out.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (const [k, o, s, norm] of made) { const a = new o.constructor(m * s); for (let i = 0; i < m; i++) for (let c = 0; c < s; c++) a[i * s + c] = o[at2[i] * s + c]; out.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); }
  out.setIndex(new THREE.BufferAttribute(m > 65535 ? ix : Uint16Array.from(ix), 1)); if (out.attributes.normal) lean(out, ox, oz); return out;
}
/** Turns the normals of a shape that was sheared up the slope. */
export function lean(g, ox = 0, oz = 0) { const p = g.attributes.position, n = g.attributes.normal, t = [0, 0]; for (let i = 0; i < p.count; i++) { tilt(p.getX(i) + ox, p.getZ(i) + oz, 2, t); const y = n.getY(i), x = n.getX(i) - y * t[0], z = n.getZ(i) - y * t[1], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } }
/** Lifts every corner of a shape whose corners lie close together. */
export function raise(g, ox = 0, oz = 0) { if (!HILLS) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + land(p.getX(i) + ox, p.getZ(i) + oz)); if (g.attributes.normal) lean(g, ox, oz); return g; }
/** More points on a line [x, z, ...] wherever the ground folds under it. */
export function bendLine(l) {
  if (!HILLS) return l; const { cell, minX, minZ } = GRID, out = [l[0], l[1]]; for (let k = 2; k < l.length; k += 2) { const x = l[k - 2], z = l[k - 1], X = l[k], Z = l[k + 1], T = [], u = [(x - minX) / cell, (z - minZ) / cell], v = [(X - minX) / cell, (Z - minZ) / cell]; u.push(u[0] - u[1]); v.push(v[0] - v[1]);
    for (let f = 0; f < 3; f++) { const a = Math.min(u[f], v[f]), b = Math.max(u[f], v[f]); for (let c = Math.floor(a) + 1; c < b; c++) T.push((c - u[f]) / (v[f] - u[f])); } T.sort((a, b) => a - b); let y0 = land(x, z), t0 = 0; const y1 = land(X, Z), d = Math.hypot(X - x, Z - z);
    for (const t of T) { if ((t - t0) * d < .05 || (1 - t) * d < .05) continue; const y = land(x + (X - x) * t, z + (Z - z) * t); if (Math.abs(y0 + (y1 - y0) * (t - t0) / (1 - t0) - y) < .004) continue; out.push(x + (X - x) * t, z + (Z - z) * t); t0 = t; y0 = y; } out.push(X, Z); }
  return out;
}

// ---------- for the shaders
const f = v => v.toFixed(4);
const data = HILLS ? new THREE.DataTexture(GRID.heights, GRID.cols, GRID.rows, THREE.RedFormat, THREE.FloatType) : null; if (data) { data.minFilter = data.magFilter = THREE.NearestFilter; data.needsUpdate = true; }
export const lLand = { value: data };
/** For vertex shaders: the drawn ground itself, landY(xz). Needs the uniform lLand. */
export const LAND_V = HILLS ? `uniform highp sampler2D lLand; float landY(vec2 p) { vec2 q = clamp((p - vec2(${f(GRID.minX)}, ${f(GRID.minZ)})) / ${f(GRID.cell)}, vec2(0.), vec2(${f(GRID.cols - 1.001)}, ${f(GRID.rows - 1.001)})), i = floor(q), e = q - i; ivec2 c = ivec2(i); float a = texelFetch(lLand, c, 0).r, d = texelFetch(lLand, c + 1, 0).r; return e.x >= e.y ? a + e.x * (texelFetch(lLand, c + ivec2(1, 0), 0).r - a) + e.y * (d - texelFetch(lLand, c + ivec2(1, 0), 0).r) : a + e.y * (texelFetch(lLand, c + ivec2(0, 1), 0).r - a) + e.x * (d - texelFetch(lLand, c + ivec2(0, 1), 0).r); }` : 'float landY(vec2 p) { return 0.; }';
/** For lit fragments: landY(xz) and landTilt(xz) from the sixth layer of the town map, which costs no picture of its own. */
export const LAND_F = HILLS ? `float landH(vec4 a) { return (a.r * 65280. + a.g * 255.) / 65535. * ${f(SPAN * 2)} - ${f(SPAN)}; } float landY(vec2 p) { return landH(texture(lTown, lUv(p, 5.))); } vec2 landTilt(vec2 p) { return (texture(lTown, lUv(p, 5.)).ba * 255. - 128.) / 254.; }` : 'float landY(vec2 p) { return 0.; } vec2 landTilt(vec2 p) { return vec2(0.); }';
/** That layer: height in two bytes, then the rise per metre east and south, for a map of W x H spots of `res` metres from x0, z0. */
export function landPicture(x0, z0, W, H, res) {
  const a = new Uint8Array(W * H * 4), t = [0, 0]; for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { const x = x0 + (k + .5) * res, z = z0 + (j + .5) * res, h = Math.max(0, Math.min(65535, Math.round((land(x, z) + SPAN) / (SPAN * 2) * 65535))); tilt(x, z, 3, t); a[i] = h >> 8; a[i + 1] = h & 255; a[i + 2] = Math.max(0, Math.min(255, Math.round(t[0] * 254 + 128))); a[i + 3] = Math.max(0, Math.min(255, Math.round(t[1] * 254 + 128))); }
  const p = new THREE.DataTexture(a, W, H); p.needsUpdate = true; return p;
}
if (HILLS && typeof window !== 'undefined') window.LAND = { land, lie, GRID, above };
