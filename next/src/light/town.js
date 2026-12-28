// A coarse map of the town round the rider for light: how much sky each spot sees, where the sun reaches, what bounces, and where the lamps are.
// Made on the graphics card from the building footprints. When the rider has come a good stretch further a new one is made beside the old, a step a frame, and
// takes its place once it is whole; the sunny part is made again (a slice each frame) when the hour changes.
import * as THREE from 'three';
import { shed, phone, plainColour } from '../lean.js'; import { by, gentle } from '../gentle.js';
import { hash } from '../data.js';
import { L, WALL_H } from './chunks.js';
import { SPAN, land, lLand, LAND_V } from '../land.js';
import { coverPicture } from '../deck.js';
export const RES = 2.56, SUN_H = 80, WIN = by(phone ? 640 : 1024, 640, 320), HALF = WIN * RES / 2; // metres a spot, the tallest shade, spots along one side of the map, and how far it reaches
const STEP = 64, AWAY = 330; // the map moves in steps of STEP metres, once the rider is AWAY from its middle
const COL = { 0: [174, 148, 106], 1: [146, 74, 56], 2: [226, 220, 206], 3: [200, 192, 176], 4: [112, 132, 144], 5: [160, 156, 146], 6: [200, 190, 164], 7: [184, 190, 194], 8: [127, 139, 140] }, VS = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

// The land beyond the town takes its light from the outermost spots of this map. Those say "open country": else a lamp or a house on the edge draws a stripe as far as the horizon.
const RIM = 'bool atRim() { vec2 d = min(u, 1. - u) * sz; return min(d.x, d.y) < 1.; }', OPEN = { 0: [1, 1, .5, .5], 1: [1, 1, .5, .5], 4: [.361, .357, .353, 0] };
const plain = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }, SLICES = phone ? 8 : 4;
const WALLS = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.); }' });
/** The light that shop windows spill onto the pavement in front of them. */
function spill(order, ring, rings, use) {
  const p = [], q = []; for (const i of order) { if (!use[i]) continue; const a = ring.of(rings[i]), n = a.length / 2, t = hash(i, 73), b = (use[i] > 1 ? 1.7 : 1.9) * (.55 + hash(i, 74) * .8), c = use[i] > 1 ? [1, .62, .3] : t < .5 ? [1, .8, .55] : [.95, .93, .86]; for (let k = 0; k < n; k++) { const e = (k + 1) % n, x1 = a[k * 2], z1 = a[k * 2 + 1], x2 = a[e * 2], z2 = a[e * 2 + 1], l = Math.hypot(x2 - x1, z2 - z1); if (l < 2.5) continue; const nx = (z2 - z1) / l * 8, nz = -(x2 - x1) / l * 8, bx = nx * .3, bz = nz * .3; const A = [x1 - bx, z1 - bz, -.3], B = [x2 - bx, z2 - bz, -.3], C = [x1 + nx, z1 + nz, 1], D = [x2 + nx, z2 + nz, 1]; for (const v of [A, B, C, C, B, D]) { p.push(...v); q.push(c[0] * b, c[1] * b, c[2] * b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(q, 3)); return p.length ? g : null; }
/** Where a spot of the map lies, and a height as two bytes. */
const PLACE = `uniform vec2 org; ${LAND_V} vec2 here() { return org + u * sz * ${RES.toFixed(2)}; } vec2 two(float k) { float v = floor(clamp(k, 0., 1.) * 65535. + .5), a = floor(v / 256.); return vec2(a, v - a * 256.) / 255.; }`;
export class Town {
  /** lamps, trees: grids of { x, z, tall }. streets: src/streets.js. The houses come block by block: add(). */
  constructor(r, { lamps, trees, streets }) {
    this.r = r; this.lamps = lamps; this.trees = trees; this.s = streets; this.W = this.H = WIN; this.blocks = new Map(); this.walls = new THREE.Group(); this.job = null; this.shine = null; this.dirty = false; this.dir = null;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tri = new THREE.BufferGeometry(); this.tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mesh = new THREE.Mesh(this.tri); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh);
    const map = () => new THREE.WebGLArrayRenderTarget(WIN, WIN, 7, { depthBuffer: false, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), flat = () => new THREE.WebGLRenderTarget(WIN, WIN, { depthBuffer: false }); this.rt = map(); this.next = map(); this.a = flat(); this.b = flat(); this.e = flat(); this.l = flat(); this.tools();
  }
  keep(f) { const r = this.r, t = r.getRenderTarget(), a = r.autoClear, c = r.getClearColor(new THREE.Color()), k = r.getClearAlpha(), s = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; try { return f(); } finally { r.setRenderTarget(t); r.autoClear = a; r.setClearColor(c, k); r.shadowMap.autoUpdate = s; } }
  pass(mat, to, layer = 0, y0 = 0, y1 = this.H) { this.mesh.material = mat; to.scissorTest = true; to.scissor.set(0, y0, this.W, y1 - y0); this.r.setRenderTarget(to, layer); this.r.render(this.sc, this.cam); }
  mat(uniforms, body, head = '') { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader: `varying vec2 u; uniform vec2 sz; ${head}\n${body}` }); }
  /** What a block's houses look like from above, drawn once when it is built: their heights and the colours of their walls, the light their shops throw outside, and plain walls for the far shadows. */
  add(k, P) {
    const ring = P.lines('ring'), rings = P.get('rings'), h = P.get('h'), mh = P.get('mh'), rh = P.get('rh'), mat = P.get('mat'), col = P.get('col'), use = P.get('use'), order = Array.from({ length: P.head.own }, (_, i) => i).filter(i => mh[i] < 6 && h[i] > 2).sort((a, b) => h[a] - h[b]); if (!order.length) return;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const i of order) { const p = ring.of(rings[i]); for (let q = 0; q < p.length; q += 2) { x0 = Math.min(x0, p[q]); x1 = Math.max(x1, p[q]); z0 = Math.min(z0, p[q + 1]); z1 = Math.max(z1, p[q + 1]); } }
    const X = Math.floor(x0 / RES) - 1, Z = Math.floor(z0 / RES) - 1, W = Math.ceil(x1 / RES) + 1 - X, H = Math.ceil(z1 / RES) + 1 - Z; x0 = X * RES; z0 = Z * RES;
    const draw = f => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }) /* small pictures: drawn by the processor, without waiting for the graphics card */; for (const i of order) { g.fillStyle = f(i); g.beginPath(); for (let q = rings[i]; q < rings[i + 1]; q++) { const p = ring.of(q); for (let k = 0; k < p.length; k += 2) k ? g.lineTo((p[k] - x0) / RES, (p[k + 1] - z0) / RES) : g.moveTo((p[0] - x0) / RES, (p[1] - z0) / RES); g.closePath(); } g.fill('evenodd'); } return c.transferToImageBitmap(); };
    const high = draw(i => { const v = Math.round(Math.sqrt(Math.min(1, (h[i] - rh[i] * .4) / WALL_H)) * 255); return `rgb(${v},${v},${v})`; }), paint = draw(i => { const c = col[i], q = c >= 0 ? [c >> 16, c >> 8 & 255, c & 255] : COL[mat[i]] || COL[3]; return `rgb(${q.join()})`; });
    // plain walls of every building, for the far shadows
    let m = 0; for (const i of order) for (let q = rings[i]; q < rings[i + 1]; q++) m += ring.of(q).length / 2; const p = new Float32Array(m * 6), ix = new Uint32Array(m * 6); let v = 0, t = 0; for (const i of order) for (let q = rings[i]; q < rings[i + 1]; q++) { const a = ring.of(q), N = a.length / 2, y = h[i] - rh[i] * .4 + land(a[0], a[1]), b = v; for (let k = 0; k < N; k++) { p.set([a[k * 2], mh[i] + land(a[k * 2], a[k * 2 + 1]), a[k * 2 + 1], a[k * 2], y, a[k * 2 + 1]], v * 3); const e = b + (k + 1) % N * 2; ix.set([v, e, v + 1, v + 1, e, e + 1], t); v += 2; t += 6; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const w = new THREE.Mesh(shed(g), WALLS); this.walls.add(w);
    this.blocks.set(k, { X, Z, W, H, high, paint, walls: w, shops: spill(order, ring, rings, use) }); this.dirty = true;
  }
  remove(k) { const b = this.blocks.get(k); if (!b) return; this.blocks.delete(k); b.gone = true; b.high.close(); b.paint.close(); this.walls.remove(b.walls); b.walls.geometry.dispose(); b.shops?.dispose(); }
  tools() {
    const sz = { value: new THREE.Vector2(WIN, WIN) }, org = this.org = { value: new THREE.Vector2() }, { a: A, b: B, e: E, l } = this, copy = this.copy = this.mat({ sz, a: { value: null }, rim: { value: new THREE.Vector4() } }, `uniform sampler2D a; uniform vec4 rim; ${RIM} void main() { gl_FragColor = rim.x >= 0. && atRim() ? rim : texture2D(a, u); }`);
    /** The map may not be read while one of its layers is written, so work happens in flat copies. */
    this.put = (t, to, layer) => { copy.uniforms.a.value = t.texture; copy.uniforms.rim.value.set(...OPEN[layer] || [-1, 0, 0, 0]); this.pass(copy, to, layer); };
    this.mWall = this.mat({ sz, a: { value: null }, b: { value: null } }, 'uniform sampler2D a, b; void main() { gl_FragColor = vec4(texture2D(b, u).rgb, texture2D(a, u).r); }');
    // the ground (0) or, where there is one, the bridge over it (1): its height, and its rise per metre east and south
    this.mLand = this.mat({ sz, org, lLand, lv: { value: 0 } }, `uniform float lv; float hy(vec2 p) { vec2 h = landYY(p); return lv > .5 ? h.y : h.x; } void main() { vec2 p = here(), d = vec2(3., 0.), t = vec2(hy(p + d) - hy(p - d), hy(p + d.yx) - hy(p - d.yx)) / 6.; gl_FragColor = vec4(two((hy(p) + ${SPAN.toFixed(1)}) / ${(SPAN * 2).toFixed(1)}), floor(clamp(t * 254. + 128., 0., 255.) + .5) / 255.); }`, PLACE);
    // the bridges: how high the deck lies above the ground (0 to 32 m) and how much of a spot it covers
    this.mDeck = this.mat({ sz, org, lLand, k: { value: null } }, 'uniform sampler2D k; void main() { float near = 0.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) near = max(near, texture2D(k, u + vec2(i, j) / sz).r); if (near < .01) { gl_FragColor = vec4(0.); return; } vec2 h = landYY(here()); gl_FragColor = vec4(two((h.y - h.x) / 32.), texture2D(k, u).r, 0.); }', PLACE);
    const tW = { value: E.texture }, tL = { value: l.texture }, HH = `uniform sampler2D tW; float hh(vec2 q) { float a = texture2D(tW, q).a; return a * a * ${WALL_H.toFixed(1)}; }
      uniform sampler2D tL; float gg(vec2 q) { vec4 a = texture2D(tL, q); return (a.r * 65280. + a.g * 255.) / 65535. * ${(SPAN * 2).toFixed(1)}; }
      vec2 way(vec2 q) { if (hh(q) < 2.5) return q; float b = 9.; vec2 o = q; for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) { vec2 e = vec2(i, j); float l = length(e); if (l < b && hh(q + e / sz) < 2.5) { b = l; o = q + e / sz; } } return o; }`; // a spot inside a building borrows the nearest open ground
    this.mSky = this.mat({ sz, tW, tL, eye: { value: 1.5 } }, `uniform float eye; void main() { vec2 q = way(u); float own = hh(q), y = max(eye, own + .5) + gg(q); float up = 0., side = 0.; vec2 dir = vec2(0.); for (int k = 0; k < 16; k++) { float an = (float(k) + .5) / 16. * 6.2831853; vec2 d = vec2(cos(an), sin(an)); float t = 0., l = 2.2; for (int i = 0; i < 13; i++) { t = max(t, (hh(q + d * l / ${RES.toFixed(1)} / sz) + gg(q + d * l / ${RES.toFixed(1)} / sz) - y) / l); l *= 1.37; }
        float el = atan(t), s = sin(el), b = 1. - (el + s * cos(el)) / 1.5707963; up += 1. - s * s; side += b; dir += d * b; } gl_FragColor = vec4(up / 16., side / 16., dir / 16. * .5 + .5); }`, HH);
    // where the sun gets to: for each spot, the height below which the walls are in shade
    this.mSun = this.mat({ sz, tW, tL, sun: { value: new THREE.Vector4() } }, `uniform vec4 sun; void main() { vec2 q = way(u); float s = 0., l = 1.5, g = gg(q); for (int i = 0; i < 48; i++) { s = max(s, hh(q + sun.xz * l / ${RES.toFixed(1)} / sz) + gg(q + sun.xz * l / ${RES.toFixed(1)} / sz) - g - l * sun.w); l += 2.2 + l * .012; } gl_FragColor = vec4(vec3(1. - smoothstep(.3, 2.5, s)), s / ${SUN_H}.); }`, HH);
    // light thrown back by sunny walls and paving
    this.mBounce = this.mat({ sz, tW, tL, tS: { value: B.texture }, sun: this.mSun.uniforms.sun }, `uniform vec4 sun; uniform sampler2D tS; ${RIM} void main() { if (atRim()) { gl_FragColor = vec4(sqrt(clamp(vec3(.20, .19, .175) * max(sun.y, 0.) * .85, 0., 1.)), 0.); return; } vec2 q = way(u); vec3 c = vec3(0.); vec4 me = texture2D(tS, q); float g = me.r, gw = 1.; for (int k = 0; k < 12; k++) { float an = (float(k) + .5) / 12. * 6.2831853, l = 2.6, face; vec2 d = vec2(cos(an), sin(an)), p = q; face = max(dot(-d, sun.xz), 0.); for (int i = 0; i < 9; i++) { vec2 o = p; p = q + d * l / ${RES.toFixed(1)} / sz; float h = hh(p); if (h > 3.) { float s = texture2D(tS, o).a * ${SUN_H}., lit = clamp((min(h, 26.) - s) / max(l * 1.1, 6.), 0., 1.); vec3 a = texture2D(tW, p).rgb; c += a * a * face * lit * .62; break; } g += texture2D(tS, p).r / (1. + l * .1); gw += 1. / (1. + l * .1); l *= 1.45; } }
      c = c / 12. * 1.9 + vec3(.20, .19, .175) * g / gw * max(sun.y, 0.) * .85; gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), me.a); }`, HH);
  }
  /** A new map for a rider at x, z, a step at a time; the old one stays in use until it is whole. */
  *aim(x, z) {
    const x0 = Math.round(x / STEP) * STEP - HALF, z0 = Math.round(z / STEP) * STEP - HALF, { a: A, b: B, e: E, l, next: N } = this; this.at = [x0 + HALF, z0 + HALF]; this.dirty = false; this.org.value.set(x0, z0); this.x0 = x0; this.z0 = z0;
    const near = [...this.blocks.values()].filter(b => b.X * RES < x0 + HALF * 2 && (b.X + b.W) * RES > x0 && b.Z * RES < z0 + HALF * 2 && (b.Z + b.H) * RES > z0), sheet = (pic, back) => { const c = new OffscreenCanvas(WIN, WIN), g = c.getContext('2d', { alpha: false }); g.fillStyle = back; g.fillRect(0, 0, WIN, WIN); g.imageSmoothingEnabled = false; for (const b of near) if (!b.gone) g.drawImage(b[pic], b.X - Math.round(x0 / RES), b.Z - Math.round(z0 / RES)); return plain(c); };
    const tH = sheet('high', 'rgb(0,0,0)'); yield; const tC = sheet('paint', 'rgb(92,91,90)'); this.mWall.uniforms.a.value = tH; this.mWall.uniforms.b.value = tC; this.pass(this.mWall, E); this.put(E, N, 4); tH.dispose(); tC.dispose(); yield;
    const tK = plain(coverPicture(x0, z0, WIN, RES)); this.mDeck.uniforms.k.value = tK; this.pass(this.mDeck, N, 6); tK.dispose(); this.mLand.uniforms.lv.value = 0; this.pass(this.mLand, N, 5); this.mLand.uniforms.lv.value = 1; this.pass(this.mLand, l); yield; // chunks.js reads the ground as landY and landTilt; the light is worked out on top of the bridges
    for (const [layer, eye] of [[0, 1.5], [1, 14]]) { this.mSky.uniforms.eye.value = eye; for (let k = 0; k < SLICES; k++) { this.pass(this.mSky, A, 0, Math.floor(WIN * k / SLICES), Math.floor(WIN * (k + 1) / SLICES)); yield; } if (!layer) this.canopy(A, [...new Set(this.trees.near(...this.at, HALF + 20))]); this.put(A, N, layer); yield; }
    yield* this.lampLight(N, near); if (this.dir) yield* this.sunny(N); this.next = this.rt; this.rt = N; L.lTown.value = N.texture; L.lMap.value.set(x0, z0, 1 / (HALF * 2), 1 / (HALF * 2));
  }
  *sunny(to) { for (const [m, t] of [[this.mSun, this.b], [this.mBounce, this.a]]) for (let k = 0; k < 12; k++) { this.pass(m, t, 0, Math.floor(WIN * k / 12), Math.floor(WIN * (k + 1) / 12)); yield; } this.put(this.a, to, 2); }
  /** The sun moved: work out shade and bounce again, a slice each tick(). */
  sun(dir) { const l = Math.hypot(dir.x, dir.z); this.dir = dir; this.mSun.uniforms.sun.value.set(dir.x / l, dir.y, dir.z / l, dir.y / l); this.stale = true; }
  /** One step of whatever there is to do. x, z: where the rider is; quiet: no block is being built, so that what is new can be drawn in one go. */
  tick(x, z, quiet = true) {
    if (!this.job) { if (x !== undefined && (!this.at || Math.hypot(x - this.at[0], z - this.at[1]) > AWAY || this.dirty && quiet)) { this.stale = false; this.job = this.aim(x, z); } else if (this.stale && this.at) { this.stale = false; this.job = this.sunny(this.rt); } else return false; }
    if (this.keep(() => this.job.next().done)) this.job = null; return true;
  }
  /** Everything at once, behind the loading screen or after a jump. */
  whole(x, z) { while (this.job) this.tick(); this.at = null; do this.tick(x, z); while (this.job || this.stale); }
  stamp(list, f, mat) { // soft round marks on the map, all in one draw
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(list.length * 3), c = new Float32Array(list.length * 3); list.forEach((o, i) => { const q = f(o, i); a.set([(o.x - this.x0) / RES / this.W * 2 - 1, (o.z - this.z0) / RES / this.H * 2 - 1, q[0] / RES], i * 3); c.set(q[1], i * 3); }); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = list.length; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); this.r.render(s, this.cam); g.dispose();
  }
  canopy(to, trees) { const m = this.leafy ??= new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { s: { value: new THREE.Vector2(this.W, this.H) } }, vertexShader: 'attribute vec3 a; uniform vec2 s; varying vec2 v; void main() { v = position.xy; gl_Position = vec4(a.xy + position.xy * a.z / s * 2., 0., 1.); }', fragmentShader: 'varying vec2 v; void main() { float k = smoothstep(1., .3, length(v)); gl_FragColor = vec4(1. - k * .42, 1. - k * .34, 1., 1.); }' }); to.scissorTest = false; this.r.setRenderTarget(to); this.stamp(trees, o => [(o.tall || 13) * .42, [0, 0, 0]], m); }
  *lampLight(to, near) {
    const S = this.s, [cx, cz] = this.at, lamps = [...new Set(this.lamps.near(cx, cz, HALF + 24))], sum = new THREE.WebGLRenderTarget(this.W, this.H, { depthBuffer: false, type: THREE.HalfFloatType }), r = this.r; r.setRenderTarget(sum); r.setClearColor(0, 0); r.clear(); const add = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    // street lamps: a few old and orange, many warm white, many newer and nearly neutral, as in London now
    const pool = this.pool ??= new THREE.ShaderMaterial({ ...add, uniforms: { s: { value: new THREE.Vector2(this.W, this.H) } }, vertexShader: 'attribute vec3 a, c; uniform vec2 s; varying vec2 v; varying vec3 k; void main() { v = position.xy; k = c; gl_Position = vec4(a.xy + position.xy * a.z / s * 2., 0., 1.); }', fragmentShader: `varying vec2 v; varying vec3 k; void main() { float d = length(v); if (d > 1.) discard; float x = d * 24. / 4.9; gl_FragColor = vec4(k * pow(1. + x * x, -1.35) * (1. - d * d), 1.); }` });
    this.stamp(lamps, o => { const t = hash(o.id, 71), b = 3.8 + hash(o.id, 72) * 1.5, c = t < .18 ? [1, .5, .2] : t < .55 ? [1, .73, .46] : [1, .87, .7]; return [24, c.map(q => q * b)]; }, pool);
    yield;
    // the map misses many of the tall lamps over the carriageways, so every road gets some light of its own
    { const road = []; for (const e of new Set(S.grid.near(cx, cz, HALF + 32).map(i => S.segs[i][0]))) if (S.rank[e] <= 7) for (let q = 8 + hash(e, 75) * 12, k = 0; q < S.len[e]; q += 27, k++) { const o = S.at(e, q), d = (k & 1 ? 1 : -1) * S.w[e] / 2; road.push({ x: o.x - o.dz * d, z: o.z + o.dx * d, big: S.rank[e] < 4, lane: S.rank[e] > 6 }); } r.setRenderTarget(sum); this.stamp(road, (o, i) => { const b = o.big ? 2.7 : o.lane ? 1.3 : 2; return [o.big ? 32 : 24, o.big ? [b, b * .84, b * .68] : [b, b * .75, b * .5]]; }, pool); }
    // shop windows spill onto the pavement in front of them
    yield; const s = new THREE.Scene(), glow = this.glow ??= new THREE.ShaderMaterial({ ...add, uniforms: { m: { value: new THREE.Vector4() } }, vertexShader: 'attribute vec3 c; uniform vec4 m; varying float d; varying vec3 k; void main() { d = position.z; k = c; gl_Position = vec4((position.xy - m.xy) * m.zw * 2. - 1., 0., 1.); }', fragmentShader: 'varying float d; varying vec3 k; void main() { float x = max(d, 0.); gl_FragColor = vec4(k * (1. - x) * (1. - x) / (1. + x * 3.), 1.); }' }); glow.uniforms.m.value.set(this.x0, this.z0, 1 / (this.W * RES), 1 / (this.H * RES)); for (const b of near) if (b.shops && !b.gone) { const m = new THREE.Mesh(b.shops, glow); m.frustumCulled = false; s.add(m); } r.setRenderTarget(sum); r.render(s, this.cam);
    const root = this.root ??= this.mat({ sz: { value: new THREE.Vector2(this.W, this.H) }, a: { value: null } }, `uniform sampler2D a; ${RIM} void main() { gl_FragColor = atRim() ? vec4(0., 0., 0., 1.) : vec4(sqrt(clamp(texture2D(a, u).rgb / 5., 0., 1.)), 1.); }`); root.uniforms.a.value = sum.texture; this.pass(root, to, 3); root.uniforms.a.value = null; sum.dispose(); yield;
  }
}

/** Shadows of buildings far from the rider: one wide map, drawn again only after a good stretch of road. */
export class FarShade {
  constructor(r, town, size = gentle ? 1024 : phone ? 1536 : 3072, half = 620) {
    this.r = r; this.town = town; this.half = half; this.size = size; this.rt = plainColour(new THREE.WebGLRenderTarget(size, size)); const d = this.rt.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 2400); this.sc = new THREE.Scene(); this.sc.add(town.walls); this.at = null;
  }
  update(x, z, dir) {
    if (this.n === this.town.blocks.size && this.at && Math.hypot(this.at[0] - x, this.at[1] - z) < 130 && this.at[2] === dir) return; this.at = [x, z, dir]; this.n = this.town.blocks.size; const c = this.cam; const y = land(x, z); c.position.set(x, y, z).addScaledVector(dir, 1200); c.lookAt(x, y, z); c.updateMatrixWorld(); this.town.keep(() => { this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.sc, c); });
    L.lFar.value = this.rt.depthTexture; L.lFarM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); L.lSh.value.w = 1.3 / this.size;
  }
}
