// Everything that stands on the sidewalk: lamps, benches, bike racks, bins, bus stops, traffic lights and trees. Only what the map or the City's data has, where it has it.
import * as THREE from 'three';
import { U, hash } from './data.js';
import { Greenery } from './green/index.js';
import { Grid, lightState } from './streets.js';
import { KERB } from './ground.js';
import { weather } from './clutter/age.js';
import { HEAD } from './models/lamp_tall.js';
import { VIEW, Still, upright } from './still.js';
import { ARM, WALK } from './models/traffic_light.js';
import { STEP, LENS, GLASS } from './models/signal_head.js';
import { nameSigns } from './name-signs.js';
import { land, on } from './land.js';
const Q = Math.PI / 2;

// id: [how near the full model shows, how far the light one does, how many; width of the obstacle]
const STREET = {
  lamp_tall: [{ near: 34, far: 360, maxNear: 60, maxFar: 1400, farShadow: false }, .11],
  lamp_post: [{ near: 30, far: 260, maxNear: 60, maxFar: 900, farShadow: false }, .1],
  park_bench: [{ near: 24, far: 190, maxFar: 260 }],
  post_plain: [{ near: 20, far: 170, maxNear: 60, maxFar: 300, farShadow: false }, .1],
  bin_plain: [{ near: 20, far: 160 }, .27],
  bike_stand: [{ near: 18, far: 110, maxNear: 8, maxFar: 60 }],
  bike_hoop: [{ near: 20, far: 130, maxNear: 60, maxFar: 400, farShadow: false }],
  bike_ring: [{ near: 20, far: 130, maxNear: 50, maxFar: 300, farShadow: false }, .06],
  traffic_light: [{ near: 40, far: 320, maxNear: 30, maxFar: 220 }, .13],
  stop_pole: [{ near: 36, far: 260 }, .06],
  stop_shelter: [{ near: 40, far: 320 }],
};
// nothing that has stood outside for twenty winters is quite upright: radians, and how many are far worse
const LEAN = { lamp_tall: [.006, .03], lamp_post: [.009, .04], park_bench: [.008], post_plain: [.02, .1], bin_plain: [.014, .06], bike_ring: [.02, .1], stop_pole: [.012, .08] };
const lean = (id, L) => { const [a, bad = 0] = LEAN[id] || []; if (a) L.forEach((o, i) => { const g = k => hash(i, k) + hash(i, k + 1) - 1, w = a * (hash(i, 77) < bad ? 3.2 : 1); o.pitch = g(70) * w * 1.6; o.roll = g(73) * w * 1.6; }); };

export class Props {
  constructor(pack, scene, T, streets, world) {
    const P = pack.get('pts'), kinds = pack.head.kinds, names = pack.head.names, tree = pack.get('tree'), up = pack.get('ptsup'); this.scene = scene; this.names = pack.head.signs || []; this.s = streets; this.w = world; this.last = null; const by = kinds.map(() => []); let nt = 0;
    for (let i = 0; i < P.length; i += 6) { const yaw = P[i + 3], k = kinds[P[i]], o = { x: P[i + 1], y: KERB, z: P[i + 2], raw: yaw, yaw: yaw + Q, name: P[i + 4] ? names[P[i + 4] - 1] : '', v: P[i + 5], id: i / 6, up: up[i / 6], state: {} }; if (k === 'tree') { o.crown = tree[nt * 3]; o.shape = tree[nt * 3 + 1]; o.year = tree[nt * 3 + 2]; nt++; } by[P[i]].push(o); }
    this.K = Object.fromEntries(kinds.map((k, i) => [k, by[i]]));
    // the lit lamps in the heads of the traffic lights: each knows which street it stands on and which way the traffic it stops is going
    const m = this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(LENS, 14, 8).scale(1, 1, .28), new THREE.MeshBasicMaterial({ toneMapped: false }), 2400); m.count = 0; m.frustumCulled = false; scene.add(m); this.walks = [0, 1].map(w => { const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(.37, .37).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: walkman(w), toneMapped: false }), 160); q.count = 0; q.frustumCulled = false; scene.add(q); return q; }); for (const o of this.K.signal) o.yaw = o.raw - Q; this.sigGrid = gridOf(this.K.signal);
    this.pools = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffd6a0, 0, 24, 1.6); scene.add(l); return l; }); this.phase = ''; m.onBeforeRender = (r, s, cam) => cam.getWorldDirection(VIEW.d);
  }
  /** Which model stands where. */
  layout() {
    const { K, s: S } = this, L = Object.fromEntries(Object.keys(STREET).map(k => [k, []])), clear = (o, r) => !S.resolve({ x: o.x, z: o.z, up: o.up }, r);
    for (const o of K.lamp) { // the map says "bent mast" or "straight mast" for one lamp in three. The others: tall ones along the streets, low ones along the paths
      if (o.v === 3) { o.tall = 3.2; o.gone = true; continue; } const q = S.nearest(o.x, o.z, 14, 6), high = o.v === 1 || (!o.v && q && q.d < S.w[q.e] / 2 + 6), l = high ? L.lamp_tall : L.lamp_post; l.push(o); o.tall = high ? HEAD[1] : 3.9; const c = high ? HEAD[0] : 0; o.lx = o.x + Math.sin(o.yaw) * c; o.lz = o.z - Math.cos(o.yaw) * c; }
    for (const o of K.bench) if (S.surface(o.x, o.z, o.up) !== 0) { L.park_bench.push(o); for (const a of [-.55, 0, .55]) S.post(o.x + Math.cos(o.yaw) * a, o.z + Math.sin(o.yaw) * a, .28, o.up); }
    L.post_plain = K.bollard; L.bin_plain = K.bin; L.traffic_light = K.signal;
    for (const o of K.busstop) { const r = S.nearest(o.x, o.z, 30, 6); if (r) o.yaw = Math.atan2(r.x - o.x, -(r.z - o.z)); const roof = o.v && S.surface(o.x, o.z, o.up) !== 0 && clear(o, 1.9); (roof ? L.stop_shelter : L.stop_pole).push(o); if (roof) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), at = (a, b) => [o.x + c * a - s * b, o.z + s * a + c * b]; on(o.up, () => { S.wall(...at(-1.8, .75), ...at(1.8, .75)); for (const a of [-1.8, 1.8]) S.wall(...at(a, -.6), ...at(a, .75)); S.post(...at(2.35, -.25), .06); }); } }
    for (const o of K.rack) { const hoop = o.v !== 1, bikes = hoop && hash(o.id, 44) < .3; (bikes ? L.bike_stand : hoop ? L.bike_hoop : L.bike_ring).push(o); if (hoop) for (const a of [-.36, 0, .36]) S.post(o.x - Math.sin(o.yaw) * a, o.z + Math.cos(o.yaw) * a, bikes ? .3 : .06, o.up); if (bikes) o.color = [0x23272c, 0x7d1b1e, 0x27466b, 0x2f5a46, 0xb9bcbc, 0x4d6c7c, 0x15161a, 0xd9d6cc][Math.floor(hash(o.id, 45) * 8)]; }
    return L;
  }
  async build(say) {
    const { w, s: S } = this, L = this.L = this.layout(); await this.arms(); nameSigns(this.names, this.scene, S); for (const [id, [o, r]] of Object.entries(STREET)) { const list = L[id]; if (!list.length) continue; lean(id, list); if (r) for (const q of list) S.post(q.x, q.z, r, q.up); const f = await w.add(id, list, o); weather(f); say?.(); }
    this.lampGrid = new Grid(48); for (const o of [...L.lamp_tall, ...L.lamp_post]) this.lampGrid.add(o, o.lx, o.lz, o.lx, o.lz);
    this.green = await new Greenery(this).build(say);
  }
  update(x, z, t, all) {
    this.green?.update(x, z, t, all); const night = U.uNight.value, ph = lightState(0, t) + '' + lightState(1, t) + (t * 2 | 0) % 2, moved = !this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > 7 || this.all !== all; if (moved || ph !== this.phase) { this.phase = ph; this.signals(x, z, t, all); }
    { const d = VIEW.d, l = Math.hypot(d.x, d.z); if (l > .2 && (d.x * VIEW.x + d.z * VIEW.z) / l < .94) { VIEW.x = d.x / l; VIEW.z = d.z / l; for (const f of this.w.fleets) if (f instanceof Still) f.dirty = true; } } // turned round: other things are in sight
    if (!moved) return; this.last = [x, z]; this.all = all;
    const L = [...this.lampGrid.near(x, z, 45)].map(o => [o, (o.lx - x) ** 2 + (o.lz - z) ** 2]).sort((a, b) => a[1] - b[1]); this.pools.forEach((p, i) => { const o = L[i]?.[0]; p.intensity = o && night > .3 ? (o.tall > 5 ? 95 : 30) * night : 0; if (o) p.position.set(o.lx, o.tall - .2 + land(o.x, o.z, o.up), o.lz); });
  }
  /** The arms over the lanes and the yellow heads: one at the end of the arm, 5 m clear of the street, one on the pole. */
  async arms() {
    const arms = [], heads = []; for (const o of this.K.signal) { const y = land(o.x, o.z, o.up) + KERB, lx = Math.sin(o.raw), lz = -Math.cos(o.raw), fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), a = o.v || 2; arms.push({ x: o.x, z: o.z, m: upright(o.x, y + ARM, o.z, a < 0 ? o.yaw + Math.PI : o.yaw, Math.abs(a)) }); o.y0 = y; o.heads = [[o.x + lx * (a - Math.sign(a) * .3) + fx * .16, y + ARM - .34, o.z + lz * (a - Math.sign(a) * .3) + fz * .16], [o.x + fx * .3, y + 3.7, o.z + fz * .3]]; for (const [x, h, z] of o.heads) heads.push({ x, z, m: upright(x, h, z, o.yaw) }); o.walk = [o.x + fx * .418, y + WALK, o.z + fz * .418]; }
    for (const [id, list, n] of [['signal_arm', arms, 220], ['signal_head', heads, 440]]) if (list.length) { const f = await new Still(this.scene, id, list, { near: 34, far: 320, maxNear: 40, maxFar: n, farShadow: true }).load(); if (f) this.w.fleets.push(f); }
  }
  /** What people on foot see, in step with the cars beside them: 0 the hand, 1 the hand flashing, 2 walk. */
  walking(o, t) { const p = (t + (o.group ??= this.s.group(o.raw, o.x, o.z)) * 17) % 34; return p < 7 ? 2 : p < 13 ? 1 : 0; }
  signals(x, z, t, all) {
    const S = this.s, D = this.D ??= new THREE.Object3D(), C = this.C ??= new THREE.Color(), m = this.lights, W = this.walks, k = [0, 0]; let n = 0; D.scale.setScalar(1);
    if (!all) for (const o of this.sigGrid.near(x, z, 340)) { const d = Math.hypot(o.x - x, o.z - z); if (d > 340 || n > 2390 || !o.heads) continue; const st = lightState(o.group ??= S.group(o.raw, o.x, o.z), t); D.rotation.set(0, -o.yaw, 0);
      for (const [hx, hy, hz] of o.heads) for (let i = 0; i < 3; i++) { const b = i === st ? 2.6 : .04, c = LIT[i]; D.position.set(hx - Math.sin(o.yaw) * GLASS, hy + (1 - i) * STEP, hz + Math.cos(o.yaw) * GLASS); D.updateMatrix(); m.setMatrixAt(n, D.matrix); m.setColorAt(n++, C.setRGB(c[0] * b, c[1] * b, c[2] * b)); }
      const w = this.walking(o, t); if (d < 130 && !(w === 1 && t % 1 > .5)) { const i = w === 2 ? 1 : 0; if (k[i] < 160) { D.position.set(...o.walk); D.updateMatrix(); W[i].setMatrixAt(k[i]++, D.matrix); } } }
    m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; for (const i of [0, 1]) { W[i].count = k[i]; W[i].instanceMatrix.needsUpdate = true; }
  }
}
const LIT = [[1, .05, .03], [1, .5, .03], [.05, 1, .35]];
/** The two pictures of the pedestrian light: an orange hand, a white walking person. */
function walkman(go) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#060606'; g.fillRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = go ? '#fdfdf6' : '#ff6a1c'; g.lineCap = g.lineJoin = 'round'; const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (go) { g.beginPath(); g.arc(66, 24, 10, 0, 7); g.fill(); L(17, 64, 48, 60, 72); L(11, 60, 74, 74, 92, 80, 112); L(11, 58, 74, 52, 94, 36, 110); L(9, 66, 46, 82, 62, 94, 64); L(9, 58, 46, 42, 58, 36, 72); }
  else { for (const [x, y] of [[46, 30], [59, 22], [72, 24], [84, 33]]) L(10, x, 66, x, y); g.beginPath(); g.roundRect(41, 58, 48, 48, 14); g.fill(); L(11, 44, 84, 28, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function gridOf(list) { const g = new Grid(48); for (const o of list) g.add(o, o.x, o.z, o.x, o.z); return g; }
