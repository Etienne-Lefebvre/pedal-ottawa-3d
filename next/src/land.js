// The height of the ground. Their London is flat: road at 0, paving at .12. Here every height in the game stays "above the street at this spot",
// and the hills are added where something is drawn: once, while loading, for what stands still, and every frame for what moves.
// Bridges are a second level: `up` says which of the two somebody or something is on. deck.js knows where they are.
// next/tools/ground.mjs makes the grids from Ottawa's terrain, streets and the measured decks. Its height 0 is the street at Laurier and Elgin, where x and z are 0 as well.
import * as THREE from 'three';
import { gridHeight } from '../ours/js/terrain-grid.js'; // the ride's own reader of heights
import { MAP } from './map.js';
import { laying, cut, bend } from './lay.js';

export const HILLS = true;
export const SPAN = 64; // the picture for the shaders holds heights from -SPAN to SPAN
/** Heights on a grid of 4 m, each cell cut in two along one diagonal: exactly the ground that is drawn. */
export const GRID = (() => { const { cols, rows, at: [cell, minX, minZ, scale] } = MAP.head.height, lo = MAP.get('h.lo'), hi = MAP.get('h.hi'), y = new Int32Array(cols + 1), heights = new Float32Array(lo.length); /* y: the row above, one place to the right */ for (let j = 0, i = 0; j < rows; j++) for (let c = 0, a = 0, k = 1; k <= cols; k++, i++) { const r = lo[i] | hi[i] << 8, u = y[k], v = a + u - c + (r & 1 ? -(r + 1 >> 1) : r >> 1); c = u; a = y[k] = v; heights[i] = v * scale; } return { cols, rows, cell, minX, minZ, heights }; })();
/** The same grid with the decks of the bridges in place of the ground below them. Next to a bridge it goes on a few metres; elsewhere it is the ground. */
export const GRID2 = (() => { const at = MAP.get('h.deckat'), y = MAP.get('h.deck'), heights = Float32Array.from(GRID.heights); for (let i = 0; i < at.length; i++) heights[at[i]] = y[i] * .005; return { ...GRID, heights }; })();
let cur = GRID;
/** The level that counts where nobody says which: 1 on the bridges, 0 on the ground. Set it back to 0 afterwards. */
export let LEVEL = 0;
export const level = up => { LEVEL = up ? 1 : 0; cur = up ? GRID2 : GRID; };
/** Does something with all heights on one level. */
export const on = (up, f) => { const was = LEVEL; level(up); try { return f(); } finally { level(was); } };
/** The height of the ground under x, z, or of the bridge if up is 1. */
export const land = HILLS ? (x, z, up) => { if (FROZEN.at !== null && !(up === undefined ? LEVEL : up)) { const h = FROZEN.at(x, z); if (h === h) return h; } return gridHeight(up === undefined ? cur : up ? GRID2 : GRID, x, z); } : () => 0;
/** Ground that is there only in winter: the ice on the canal. at(x, z) gives its height, or NaN beside it (ice.js). */
export const FROZEN = { at: null };
/** How the ground lies under something that is 2a long (along the compass angle yaw) and 2b wide: its height in the middle, and the rise per metre ahead and to the right. */
export function lie(x, z, yaw, a, b, out = { y: 0, ahead: 0, side: 0 }, up) {
  if (!HILLS) { out.y = out.ahead = out.side = 0; return out; } const s = Math.sin(yaw), c = Math.cos(yaw), f = land(x + s * a, z - c * a, up), r = land(x - s * a, z + c * a, up), l = land(x - c * b, z - s * b, up), q = land(x + c * b, z + s * b, up);
  out.y = (f + r) / 2; out.ahead = (f - r) / (2 * a); out.side = (q - l) / (2 * b); return out;
}
/** The same as rises per metre east and south. */
const L = { y: 0, ahead: 0, side: 0 };
export function tilt(x, z, a = 1, out = [0, 0], up) { lie(x, z, 0, a, a, L, up); out[0] = L.side; out[1] = -L.ahead; return out; }
/** Heights above the street at the camera, for everything that asks how high it is. */
export const above = p => HILLS ? p.y - land(p.x, p.z) : p.y;

const TOL = .008; // how far a piece of road, paving or paint may miss the ground between its corners, in metres
/** Lays a flat shape on the ground: cut where it would miss it, then lifted. ox, oz: where the shape's own zero lies. */
export function drape(g, ox = 0, oz = 0, tol = TOL) {
  if (!HILLS) return g; const names = Object.keys(g.attributes).filter(k => k !== 'position'), A = names.map(k => g.attributes[k]), Q = g.attributes.position.array, m = Q.length / 3, n = 3 + A.reduce((t, q) => t + q.itemSize, 0), V = new Float64Array(m * n);
  for (let i = 0; i < m; i++) { let o = i * n; V[o++] = Q[i * 3] + ox; V[o++] = Q[i * 3 + 2] + oz; V[o++] = Q[i * 3 + 1]; for (const q of A) for (let c = 0; c < q.itemSize; c++) V[o++] = q.array[i * q.itemSize + c]; }
  const { more, index } = cut(cur, V, n, g.index ? g.index.array : Array.from({ length: m }, (_, i) => i), tol), N = m + more.length / n, at = (i, c) => i < m ? V[i * n + c] : more[(i - m) * n + c], p = new Float32Array(N * 3), out = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) { const x = at(i, 0), z = at(i, 1); p[i * 3] = x - ox; p[i * 3 + 1] = at(i, 2) + land(x, z); p[i * 3 + 2] = z - oz; } out.setAttribute('position', new THREE.BufferAttribute(p, 3)); let c0 = 3;
  A.forEach((q, k) => { const w = q.itemSize, d = new q.array.constructor(N * w), whole = !(d instanceof Float32Array); d.set(q.array); for (let i = m; i < N; i++) for (let c = 0; c < w; c++) { const v = more[(i - m) * n + c0 + c]; d[i * w + c] = whole ? Math.round(v) : v; } c0 += w; out.setAttribute(names[k], new THREE.BufferAttribute(d, w, q.normalized)); });
  out.setIndex(new THREE.BufferAttribute(N > 65535 ? Uint32Array.from(index) : Uint16Array.from(index), 1)); if (out.attributes.normal) lean(out, ox, oz); return out;
}
/** Where a model hides the ground (the Château's terrace), it is drawn no higher than this: dip.at(x, z). sights.js sets it. What the game asks of land() stays the same. */
export const dip = { at: null };
/** The ground as it is drawn there. */
export const drawn = (x, z) => dip.at && !LEVEL ? Math.min(land(x, z), dip.at(x, z)) : land(x, z);
/** Whether it is drawn lower than it is within r metres: nothing small may stand there, or it hangs in the air. */
export const sunk = (x, z, r = 0) => { if (!dip.at || LEVEL) return false; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (dip.at(x + a, z + b) < land(x + a, z + b) - .02) return true; return false; };
const tri = (R, H) => THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), H.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
/** The layers of one tile of ground, laid together. layers: [{ p, n, ix, y }], p and n as three numbers a corner; whatever does not lie flat at height y (the ramps of dropped kerbs) is cut on its own. A generator: it does a small piece at a time. */
export function* layTile(layers, ox, oz, up) {
  const G = up ? GRID2 : GRID, flat = layers.map(({ p, n, ix, y } = {}) => { const I = [], rest = []; if (!ix) return { P: [], I, rest }; const P = new Float64Array(p.length / 3 * 2); for (let i = 0; i < p.length / 3; i++) { P[i * 2] = p[i * 3] + ox; P[i * 2 + 1] = p[i * 3 + 2] + oz; } for (let t = 0; t < ix.length; t += 3) { let up = true; for (let c = 0; c < 3; c++) { const i = ix[t + c] * 3; if (Math.abs(p[i + 1] - y) > 1e-4 || n[i + 1] < .9999) up = false; } (up ? I : rest).push(ix[t], ix[t + 1], ix[t + 2]); } return { P, I, rest }; });
  yield; const { out } = yield* laying(G, flat, tri, { tol: TOL }), done = []; yield; for (let k = 0; k < out.length; k++) { done.push(on(up, () => finish(out[k], k))); yield; } return done;
  function finish({ P, I }, k) {
    if (!layers[k]) return null; const { p, n, y } = layers[k], { rest } = flat[k]; let m = P.length / 2, X = null; if (rest.length) { const V = new Float64Array(p.length * 2); for (let i = 0; i < p.length / 3; i++) V.set([p[i * 3] + ox, p[i * 3 + 2] + oz, p[i * 3 + 1], n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], i * 6); X = cut(G, V, 6, rest, TOL); X.V = V; X.n = p.length / 3; }
    const map = new Map(), extra = []; if (X) for (const i of X.index) if (!map.has(i)) { map.set(i, m + extra.length); extra.push(i); } const N = m + extra.length, q = new Float32Array(N * 3), nn = new Int8Array(N * 4), ix = N > 65535 ? new Uint32Array(I.length + (X?.index.length || 0)) : new Uint16Array(I.length + (X?.index.length || 0)), t = [0, 0];
    const set = (i, x, h, z, a, b, c) => { q[i * 3] = x - ox; q[i * 3 + 1] = h + drawn(x, z); q[i * 3 + 2] = z - oz; if (sunk(x, z, 2)) t[0] = t[1] = 0; else tilt(x, z, 2, t); a -= b * t[0]; c -= b * t[1]; const l = 127 / Math.hypot(a, b, c); nn[i * 4] = a * l; nn[i * 4 + 1] = b * l; nn[i * 4 + 2] = c * l; };
    for (let i = 0; i < m; i++) set(i, P[i * 2], y, P[i * 2 + 1], 0, 1, 0); extra.forEach((e, k) => { const o = e < X.n ? X.V : X.more, w = (e < X.n ? e : e - X.n) * 6; set(m + k, o[w], o[w + 2], o[w + 1], o[w + 3], o[w + 4], o[w + 5]); });
    for (let i = 0; i < I.length; i += 3) { ix[i] = I[i]; ix[i + 1] = I[i + 2]; ix[i + 2] = I[i + 1]; } X?.index.forEach((v, i) => { ix[I.length + i] = map.get(v); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; }
}
/** Turns the normals of a shape that was sheared up the slope. */
export function lean(g, ox = 0, oz = 0) { const p = g.attributes.position, n = g.attributes.normal, t = [0, 0]; for (let i = 0; i < p.count; i++) { tilt(p.getX(i) + ox, p.getZ(i) + oz, 2, t); const y = n.getY(i), x = n.getX(i) - y * t[0], z = n.getZ(i) - y * t[1], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } }
/** Lifts every corner of a shape whose corners lie close together. */
export function raise(g, ox = 0, oz = 0) { if (!HILLS) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + land(p.getX(i) + ox, p.getZ(i) + oz)); if (g.attributes.normal) lean(g, ox, oz); return g; }
/** More points on a line [x, z, ...] wherever it would miss the ground. */
export const bendLine = l => HILLS ? bend(cur, l, TOL) : l;

// ---------- for the shaders
// Paint and other things that lie flat on the street may dip under it, since both may miss the ground by TOL. They are drawn a little nearer to the eye, along the line of sight, so that nothing moves in the picture.
if (HILLS) THREE.ShaderChunk.project_vertex += '\n#ifdef NEARER\nmvPosition.xyz *= .993; gl_Position = projectionMatrix * mvPosition;\n#endif\n';
export const onTop = m => { if (HILLS) m.defines = { ...m.defines, NEARER: '' }; return m; };
const f = v => v.toFixed(4);
// both grids side by side, as whole numbers of half centimetres: 4 bytes a corner of the grid
const data = HILLS ? new THREE.DataTexture((() => { const n = GRID.cols * GRID.rows, a = new Int16Array(n * 2), k = 1 / MAP.head.height.at[3]; for (let i = 0; i < n; i++) { a[i * 2] = Math.round(GRID.heights[i] * k); a[i * 2 + 1] = Math.round(GRID2.heights[i] * k); } return a; })(), GRID.cols, GRID.rows, THREE.RGIntegerFormat, THREE.ShortType) : null; if (data) { data.internalFormat = 'RG16I'; data.minFilter = data.magFilter = THREE.NearestFilter; data.needsUpdate = true; data.onUpdate = () => { data.image.data = null; data.onUpdate = null; }; }
export const lLand = { value: data };
/** For vertex shaders: the drawn ground itself, landY(xz), and landYY(xz): the ground and the bridge. Needs the uniform lLand. */
export const LAND_V = HILLS ? `uniform highp isampler2D lLand; vec2 landYY(vec2 p) { vec2 q = clamp((p - vec2(${f(GRID.minX)}, ${f(GRID.minZ)})) / ${f(GRID.cell)}, vec2(0.), vec2(${f(GRID.cols - 1.001)}, ${f(GRID.rows - 1.001)})), i = floor(q), e = q - i; ivec2 c = ivec2(i); vec2 a = vec2(texelFetch(lLand, c, 0).rg), d = vec2(texelFetch(lLand, c + 1, 0).rg), b = vec2(texelFetch(lLand, c + (e.x >= e.y ? ivec2(1, 0) : ivec2(0, 1)), 0).rg); return ${MAP.head.height.at[3].toFixed(6)} * (e.x >= e.y ? a + e.x * (b - a) + e.y * (d - b) : a + e.y * (b - a) + e.x * (d - b)); } float landY(vec2 p) { return landYY(p).x; }` : 'vec2 landYY(vec2 p) { return vec2(0.); } float landY(vec2 p) { return 0.; }';
/** For lit fragments: landY(xz) and landTilt(xz) from the sixth layer of the town map, which costs no picture of its own. */
export const LAND_F = HILLS ? `float landH(vec4 a) { return (a.r * 65280. + a.g * 255.) / 65535. * ${f(SPAN * 2)} - ${f(SPAN)}; } float landY(vec2 p) { return landH(texture(lTown, lUv(p, 5.))); } vec2 landTilt(vec2 p) { vec3 q = lUv(p, 5.); vec2 e = abs(q.xy - .5); return max(e.x, e.y) > .499 ? vec2(0.) /* the map ends here: its last row would draw stripes */ : (texture(lTown, q).ba * 255. - 128.) / 254.; }` : 'float landY(vec2 p) { return 0.; } vec2 landTilt(vec2 p) { return vec2(0.); }';
if (HILLS && typeof window !== 'undefined') window.LAND = { land, lie, GRID, GRID2, above };
