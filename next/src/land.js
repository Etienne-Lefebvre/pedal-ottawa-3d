// The height of the ground. Their London is flat: road at 0, paving at .12. Here every height in the game stays "above the street at this spot",
// and the hills are added where something is drawn: once, while loading, for what stands still, and every frame for what moves.
// The proof lays Ottawa's real ground under London (?hills); without it nothing changes, so that the two can be compared.
import * as THREE from 'three';
import { parseTerrain, gridHeight } from '../ours/js/terrain-grid.js';
import { lay, cut, bend } from './lay.js';
import { BRIDGE, dig, DIP_F, DIP_V } from './dip.js';

const REAL = typeof location !== 'undefined' && /[?&]hills/.test(location.search); // without it, a bridge stands in a level town
export const HILLS = REAL || BRIDGE;
// Laurier at Elgin lies at this spot of London, and its height counts as 0
export const LAURIER = [-792, -497];
export const SPAN = 64; // the picture for the shaders holds heights from -SPAN to SPAN
const load = async () => { const g = parseTerrain(await (await fetch('./ours/data/ottawa-terrain.bin')).arrayBuffer()), base = gridHeight(g, 0, 0); for (let i = 0; i < g.heights.length; i++) g.heights[i] = REAL ? g.heights[i] - base : 0; g.minX += LAURIER[0]; g.maxX += LAURIER[0]; g.minZ += LAURIER[1]; g.maxZ += LAURIER[1]; return g; };
/** Heights on a grid of 4 m, each cell cut in two along one diagonal: exactly the ground that is drawn. */
export const GRID = HILLS ? await load() : null;
let holes = BRIDGE;
/** The ground's height under x, z. Where one street crosses another there are two: low picks the lower one. */
export const land = BRIDGE ? (x, z, low) => gridHeight(GRID, x, z) - (holes ? dig(x, z, low) : 0) : HILLS ? (x, z) => gridHeight(GRID, x, z) : () => 0;
/** How the ground lies under something that is 2a long (along the compass angle yaw) and 2b wide: its height in the middle, and the rise per metre ahead and to the right. */
export function lie(x, z, yaw, a, b, out = { y: 0, ahead: 0, side: 0 }, low = 0) {
  if (!HILLS) { out.y = out.ahead = out.side = 0; return out; } const s = Math.sin(yaw), c = Math.cos(yaw), f = land(x + s * a, z - c * a, low), r = land(x - s * a, z + c * a, low), l = land(x - c * b, z - s * b, low), q = land(x + c * b, z + s * b, low);
  out.y = (f + r) / 2; out.ahead = (f - r) / (2 * a); out.side = (q - l) / (2 * b); return out;
}
/** The old street everywhere, as it was before anything was dug: what lies on it is cut out afterwards (punch in dip-shapes.js). */
export function old(f) { if (!holes) return f(); holes = false; try { return f(); } finally { holes = true; } }
/** The same as rises per metre east and south. */
const L = { y: 0, ahead: 0, side: 0 };
export function tilt(x, z, a = 1, out = [0, 0]) { lie(x, z, 0, a, a, L); out[0] = L.side; out[1] = -L.ahead; return out; }
/** Heights above the street at the camera, for everything that asks how high it is. */
export const above = p => HILLS ? p.y - land(p.x, p.z) : p.y;

const TOL = .008; // how far a piece of road, paving or paint may miss the ground between its corners, in metres
/** Lays a flat shape on the ground: cut where it would miss it, then lifted. ox, oz: where the shape's own zero lies. */
export const drape = (...a) => old(() => drapeIt(...a));
function drapeIt(g, ox = 0, oz = 0, tol = TOL) {
  if (!HILLS) return g; const names = Object.keys(g.attributes).filter(k => k !== 'position'), A = names.map(k => g.attributes[k]), Q = g.attributes.position.array, m = Q.length / 3, n = 3 + A.reduce((t, q) => t + q.itemSize, 0), V = new Float64Array(m * n);
  for (let i = 0; i < m; i++) { let o = i * n; V[o++] = Q[i * 3] + ox; V[o++] = Q[i * 3 + 2] + oz; V[o++] = Q[i * 3 + 1]; for (const q of A) for (let c = 0; c < q.itemSize; c++) V[o++] = q.array[i * q.itemSize + c]; }
  const { more, index } = cut(GRID, V, n, g.index ? g.index.array : Array.from({ length: m }, (_, i) => i), tol), N = m + more.length / n, at = (i, c) => i < m ? V[i * n + c] : more[(i - m) * n + c], p = new Float32Array(N * 3), out = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) { const x = at(i, 0), z = at(i, 1); p[i * 3] = x - ox; p[i * 3 + 1] = at(i, 2) + land(x, z); p[i * 3 + 2] = z - oz; } out.setAttribute('position', new THREE.BufferAttribute(p, 3)); let c0 = 3;
  A.forEach((q, k) => { const w = q.itemSize, d = new q.array.constructor(N * w), whole = !(d instanceof Float32Array); d.set(q.array); for (let i = m; i < N; i++) for (let c = 0; c < w; c++) { const v = more[(i - m) * n + c0 + c]; d[i * w + c] = whole ? Math.round(v) : v; } c0 += w; out.setAttribute(names[k], new THREE.BufferAttribute(d, w, q.normalized)); });
  out.setIndex(new THREE.BufferAttribute(N > 65535 ? Uint32Array.from(index) : Uint16Array.from(index), 1)); if (out.attributes.normal) lean(out, ox, oz); return out;
}
const tri = (R, H) => THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), H.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
/** The layers of one tile of ground, laid together. layers: [{ p, n, ix, y }], p and n as three numbers a corner; whatever does not lie flat at height y (the ramps of dropped kerbs) is cut on its own. */
export const layTile = (...a) => old(() => layIt(...a));
function layIt(layers, ox, oz) {
  const flat = layers.map(({ p, n, ix, y } = {}) => { const I = [], rest = []; if (!ix) return { P: [], I, rest }; const P = new Float64Array(p.length / 3 * 2); for (let i = 0; i < p.length / 3; i++) { P[i * 2] = p[i * 3] + ox; P[i * 2 + 1] = p[i * 3 + 2] + oz; } for (let t = 0; t < ix.length; t += 3) { let up = true; for (let c = 0; c < 3; c++) { const i = ix[t + c] * 3; if (Math.abs(p[i + 1] - y) > 1e-4 || n[i + 1] < .9999) up = false; } (up ? I : rest).push(ix[t], ix[t + 1], ix[t + 2]); } return { P, I, rest }; });
  return lay(GRID, flat, tri, { tol: TOL }).out.map(({ P, I }, k) => {
    if (!layers[k]) return null; const { p, n, y } = layers[k], { rest } = flat[k]; let m = P.length / 2, X = null; if (rest.length) { const V = new Float64Array(p.length * 2); for (let i = 0; i < p.length / 3; i++) V.set([p[i * 3] + ox, p[i * 3 + 2] + oz, p[i * 3 + 1], n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], i * 6); X = cut(GRID, V, 6, rest, TOL); X.V = V; X.n = p.length / 3; }
    const map = new Map(), extra = []; if (X) for (const i of X.index) if (!map.has(i)) { map.set(i, m + extra.length); extra.push(i); } const N = m + extra.length, q = new Float32Array(N * 3), nn = new Int8Array(N * 4), ix = N > 65535 ? new Uint32Array(I.length + (X?.index.length || 0)) : new Uint16Array(I.length + (X?.index.length || 0)), t = [0, 0];
    const set = (i, x, h, z, a, b, c) => { q[i * 3] = x - ox; q[i * 3 + 1] = h + land(x, z); q[i * 3 + 2] = z - oz; tilt(x, z, 2, t); a -= b * t[0]; c -= b * t[1]; const l = 127 / Math.hypot(a, b, c); nn[i * 4] = a * l; nn[i * 4 + 1] = b * l; nn[i * 4 + 2] = c * l; };
    for (let i = 0; i < m; i++) set(i, P[i * 2], y, P[i * 2 + 1], 0, 1, 0); extra.forEach((e, k) => { const o = e < X.n ? X.V : X.more, w = (e < X.n ? e : e - X.n) * 6; set(m + k, o[w], o[w + 2], o[w + 1], o[w + 3], o[w + 4], o[w + 5]); });
    for (let i = 0; i < I.length; i += 3) { ix[i] = I[i]; ix[i + 1] = I[i + 2]; ix[i + 2] = I[i + 1]; } X?.index.forEach((v, i) => { ix[I.length + i] = map.get(v); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; });
}
/** Turns the normals of a shape that was sheared up the slope. */
export function lean(g, ox = 0, oz = 0) { const p = g.attributes.position, n = g.attributes.normal, t = [0, 0]; for (let i = 0; i < p.count; i++) { tilt(p.getX(i) + ox, p.getZ(i) + oz, 2, t); const y = n.getY(i), x = n.getX(i) - y * t[0], z = n.getZ(i) - y * t[1], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } }
/** Lifts every corner of a shape whose corners lie close together. */
export function raise(g, ox = 0, oz = 0) { if (!HILLS) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + land(p.getX(i) + ox, p.getZ(i) + oz)); if (g.attributes.normal) lean(g, ox, oz); return g; }
/** More points on a line [x, z, ...] wherever it would miss the ground. */
export const bendLine = l => HILLS ? bend(GRID, l, TOL) : l;

// ---------- for the shaders
// Paint and other things that lie flat on the street may dip under it, since both may miss the ground by TOL. They are drawn a little nearer to the eye, along the line of sight, so that nothing moves in the picture.
if (HILLS) THREE.ShaderChunk.project_vertex += '\n#ifdef NEARER\nmvPosition.xyz *= .993; gl_Position = projectionMatrix * mvPosition;\n#endif\n';
export const onTop = m => { if (HILLS) m.defines = { ...m.defines, NEARER: '' }; return m; };
const f = v => v.toFixed(4);
const data = HILLS ? new THREE.DataTexture(GRID.heights, GRID.cols, GRID.rows, THREE.RedFormat, THREE.FloatType) : null; if (data) { data.minFilter = data.magFilter = THREE.NearestFilter; data.needsUpdate = true; }
export const lLand = { value: data };
/** For vertex shaders: the drawn ground itself, landY(xz). Needs the uniform lLand. */
export const LAND_V = HILLS ? `uniform highp sampler2D lLand; float landY(vec2 p) { vec2 q = clamp((p - vec2(${f(GRID.minX)}, ${f(GRID.minZ)})) / ${f(GRID.cell)}, vec2(0.), vec2(${f(GRID.cols - 1.001)}, ${f(GRID.rows - 1.001)})), i = floor(q), e = q - i; ivec2 c = ivec2(i); float a = texelFetch(lLand, c, 0).r, d = texelFetch(lLand, c + 1, 0).r; return e.x >= e.y ? a + e.x * (texelFetch(lLand, c + ivec2(1, 0), 0).r - a) + e.y * (d - texelFetch(lLand, c + ivec2(1, 0), 0).r) : a + e.y * (texelFetch(lLand, c + ivec2(0, 1), 0).r - a) + e.x * (d - texelFetch(lLand, c + ivec2(0, 1), 0).r); }` : 'float landY(vec2 p) { return 0.; }';
/** For lit fragments: landY(xz) and landTilt(xz) from the sixth layer of the town map, which costs no picture of its own. */
export const LAND_F = HILLS ? `float landH(vec4 a) { return (a.r * 65280. + a.g * 255.) / 65535. * ${f(SPAN * 2)} - ${f(SPAN)}; } float landY(vec2 p) { return landH(texture(lTown, lUv(p, 5.))); } vec2 landTilt(vec2 p) { return (texture(lTown, lUv(p, 5.)).ba * 255. - 128.) / 254.; }` : 'float landY(vec2 p) { return 0.; } vec2 landTilt(vec2 p) { return vec2(0.); }';
export { DIP_F, DIP_V };
/** That layer: height in two bytes, then the rise per metre east and south, for a map of W x H spots of `res` metres from x0, z0. */
export function landPicture(x0, z0, W, H, res) {
  return old(() => { /* the light sees the old street */ const a = new Uint8Array(W * H * 4), t = [0, 0]; for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { const x = x0 + (k + .5) * res, z = z0 + (j + .5) * res, h = Math.max(0, Math.min(65535, Math.round((land(x, z) + SPAN) / (SPAN * 2) * 65535))); tilt(x, z, 3, t); a[i] = h >> 8; a[i + 1] = h & 255; a[i + 2] = Math.max(0, Math.min(255, Math.round(t[0] * 254 + 128))); a[i + 3] = Math.max(0, Math.min(255, Math.round(t[1] * 254 + 128))); }
  const p = new THREE.DataTexture(a, W, H); p.needsUpdate = true; return p; });
}
if (HILLS && typeof window !== 'undefined') window.LAND = { land, lie, GRID, above };
