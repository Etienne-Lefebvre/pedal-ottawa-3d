// Everything that stands on the sidewalk: lamps, benches, bike racks, bins, bus stops, traffic lights and trees. Only what the map or the City's data has, where it has it.
import * as THREE from 'three';
import { season } from './season.js';
import { U, hash } from './data.js';
import { Greenery } from './green/index.js';
import { Grid, lightState } from './streets.js';
import { KERB } from './ground.js';
import { weather } from './clutter/age.js';
import { HEAD } from './models/lamp_tall.js';
import { TOP } from './models/lamp_globe.js';
import { TOP as FOUR } from './models/lamp_four.js';
import { VIEW, Still, upright } from './still.js';
import { ARM, WALK } from './models/traffic_light.js';
import { STEP, LENS, GLASS } from './models/signal_head.js';
import { land, on } from './land.js';
import { topAt } from './deck.js';
import { unpackTrees } from './treelist.js';
const Q = Math.PI / 2;

// id: [how near the full model shows, how far the light one does, how many; width of the obstacle]
const STREET = {
  lamp_tall: [{ near: 34, far: 360, maxNear: 60, maxFar: 1400, farShadow: false }, .11],
  lamp_double: [{ near: 34, far: 360, maxNear: 20, maxFar: 200, farShadow: false }, .12],
  lamp_post: [{ near: 30, far: 260, maxNear: 60, maxFar: 900, farShadow: false }, .1],
  lamp_globe: [{ near: 30, far: 420, maxNear: 30, maxFar: 260, farShadow: false }, .14],
  lamp_globe_black: [{ near: 30, far: 300, maxNear: 30, maxFar: 200, farShadow: false }, .14],
  lamp_four: [{ near: 30, far: 340, maxNear: 30, maxFar: 300, farShadow: false }, .14],
  lamp_five: [{ near: 30, far: 340, maxNear: 30, maxFar: 300, farShadow: false }, .14],
  park_bench: [{ near: 24, far: 190, maxFar: 260 }],
  post_plain: [{ near: 20, far: 170, maxNear: 60, maxFar: 300, farShadow: false }, .1],
  bin_plain: [{ near: 20, far: 160 }, .27],
  bike_stand: [{ near: 18, far: 110, maxNear: 8, maxFar: 60 }],
  bike_hoop: [{ near: 20, far: 130, maxNear: 60, maxFar: 400, farShadow: false }],
  bike_ring: [{ near: 20, far: 130, maxNear: 50, maxFar: 300, farShadow: false }, .06],
  traffic_light: [{ near: 40, far: 320, maxNear: 30, maxFar: 220 }, .13],
  repair_stand: [{ near: 26, far: 200, maxFar: 20 }, .16],
  water_tap: [{ near: 24, far: 180, maxFar: 40 }, .14],
  picnic_table: [{ near: 24, far: 220, maxFar: 120 }],
  patio_set: [{ near: 26, far: 220, maxNear: 30, maxFar: 160 }],
  stop_pole: [{ near: 36, far: 260 }, .06],
  stop_shelter: [{ near: 40, far: 320 }],
};
// nothing that has stood outside for twenty winters is quite upright: radians, and how many are far worse
const LEAN = { lamp_tall: [.006, .03], lamp_post: [.009, .04], park_bench: [.008], post_plain: [.02, .1], bin_plain: [.014, .06], bike_ring: [.02, .1], stop_pole: [.012, .08] };
const lean = (id, L) => { const [a, bad = 0] = LEAN[id] || []; if (a) L.forEach(o => { const i = o.id, g = k => hash(i, k) + hash(i, k + 1) - 1, w = a * (hash(i, 77) < bad ? 3.2 : 1); o.pitch = g(70) * w * 1.6; o.roll = g(73) * w * 1.6; }); };

/** The lamps by their kind, as next/tools/roadside.py found it from what the map says: [model, how tall it is drawn, how high its light hangs, how far out, the usual height where nobody recorded it]. */
const LAMP = { 0: ['lamp_tall', 7.7, HEAD[1], HEAD[0], 9], 1: ['lamp_post', 4.3, 3.94, 0, 4.3], 4: ['lamp_globe', 4, TOP, 0, 4], 5: ['lamp_globe_black', 4, TOP, 0, 4], 6: ['lamp_four', 3.65, FOUR, 0, 3.65], 7: ['lamp_five', 4.4, FOUR, 0, 4.4], 8: ['lamp_double', 7.7, HEAD[1], 0, 9] };

const CANVAS = [0x8c2f2a, 0x24543f, 0x23395d, 0xd9cfb8, 0x2b2c2f, 0xb9752c, 0xc9c4b8];
/** Patios are out from about the end of April to the middle of October: while a usual day has more than 9 °C */
export const patioTime = () => season.cold > 9;

export class Props {
  constructor(pack, scene, T, streets, world) {
    // the trees of the whole city are there from the start; everything else comes with its block (stand)
    this.patios = []; this.kinds = pack.head.kinds; this.words = pack.head.names; this.scene = scene; this.s = streets; this.w = world; this.last = null; this.K = Object.fromEntries(this.kinds.map(k => [k, []])); this.K.tree = unpackTrees(pack).map((o, i) => { const raw = ((o.x * 12.9898 + o.z * 78.233) % 6.283 + 6.283) % 6.283; return Object.assign(o, { y: KERB, raw, yaw: raw + Q, name: '', v: o.tall * 10, id: i, up: topAt(o.x, o.z) /* (the map has none below a bridge) */, state: {} }); });
    this.L = Object.fromEntries(Object.keys(STREET).map(k => [k, []])); this.each_ = {}; this.lampGrid = new Grid(48); this.sigGrid = new Grid(48); this.lit = new Grid(48); this.lit.n = 0; this.treeGrid = new Grid(48); for (const o of this.K.tree) { this.treeGrid.add(o, o.x, o.z, o.x, o.z); }
    // the lit lamps in the heads of the traffic lights: each knows which street it stands on and which way the traffic it stops is going
    const m = this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(LENS, 14, 8).scale(1, 1, .28), new THREE.MeshBasicMaterial({ toneMapped: false }), 2400); m.count = 0; m.frustumCulled = false; scene.add(m); this.walks = [0, 1].map(w => { const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(.37, .37).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: walkman(w), toneMapped: false }), 160); q.count = 0; q.frustumCulled = false; scene.add(q); return q; });
    this.pools = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffd6a0, 0, 24, 1.6); scene.add(l); return l; }); this.phase = ''; m.onBeforeRender = (r, s, cam) => cam.getWorldDirection(VIEW.d);
  }
  /** Points of the map by their kind. */
  read(P, ids, up) { const K = Object.fromEntries(this.kinds.map(k => [k, []])), names = this.words; for (let i = 0; i < ids.length; i++) { const [n, x, z, yaw, name, v] = P.subarray(i * 6, i * 6 + 6); K[this.kinds[n]].push({ x, y: KERB, z, raw: yaw, yaw: yaw + Q, name: name ? names[name - 1] : '', v, id: ids[i], up: up ? up[i] : 0, state: {} }); } return K; }
  /** Does something with every one of a kind, those that stand already and those to come. */
  each(k, f) { for (const q of this.L[k]) f(q); (this.each_[k] ??= []).push(f); }
  /** Puts up what stands on the streets of one block, a piece at a time. Its houses are there already. Gives the block's own lists. */
  *stand(b) {
    const S = this.s, P = b.s, K = this.read(P.get('pts'), P.get('ptsid'), P.get('ptsup')); for (const o of K.signal) o.yaw = o.raw - Q; yield; const L = yield* this.layout(K); for (const k in K) for (const o of K[k]) this.K[k].push(o);
    for (const [id, [, r]] of Object.entries(STREET)) { const list = L[id]; if (!list.length) continue; lean(id, list); for (const q of list) this.L[id].push(q); if (r) for (const q of list) S.post(q.x, q.z, r, q.up); this.fleet[id]?.more(list); yield; for (const f of this.each_[id] || []) for (const q of list) f(q); }
    for (const o of Object.values(LAMP).flatMap(([id]) => L[id])) this.lampGrid.add(o, o.lx, o.lz, o.lx, o.lz); for (const o of K.lamp) { this.lit.add(o, o.lx, o.lz, o.lx, o.lz); this.lit.n++; } for (const o of K.signal) this.sigGrid.add(o, o.x, o.z, o.x, o.z); yield; this.arms(K.signal); for (const [x, z, on] of P.head.signs) if (!on) S.post(x, z, .06); yield; yield* this.green.stand(b); this.last = null; return L;
  }
  /** Which model stands where. */
  *layout(K) { let n = 0; const rest = () => !(++n & 15);
    const S = this.s, L = Object.fromEntries(Object.keys(STREET).map(k => [k, []])), clear = (o, r) => !S.resolve({ x: o.x, z: o.z, up: o.up }, r);
    for (const o of K.lamp) { if (rest()) yield; const kind = o.v % 10, high = Math.floor(o.v / 10) / 10; if (kind === 3) { o.tall = 3.2; o.lx = o.x; o.lz = o.z; o.gone = true; continue; }
      const [id, own, light, out, usual] = LAMP[kind], h = high || usual, k = h / own, a = own > 6 ? Math.min(1.25, k) : kind === 1 ? 1 : Math.max(1, k); L[id].push(o); if (own > 6 || k > 1) { o.scale = [a, k, a]; o.tall = light * k; } else { o.y = KERB + h - own; o.tall = light + h - own; } /* a globe stays round: a lower lamp stands deeper */ o.lx = o.x + Math.sin(o.yaw) * out * a; o.lz = o.z - Math.cos(o.yaw) * out * a; }
    for (const o of K.bench) if (rest() && (yield), S.surface(o.x, o.z, o.up) !== 0) { L.park_bench.push(o); for (const a of [-.55, 0, .55]) S.post(o.x + Math.cos(o.yaw) * a, o.z + Math.sin(o.yaw) * a, .28, o.up); }
    L.post_plain = K.bollard; L.bin_plain = K.bin; L.traffic_light = K.signal; L.repair_stand = K.fix; L.water_tap = K.tap; for (const o of K.table) if (clear(o, .9)) { L.picnic_table.push(o); for (const a of [-.55, 0, .55]) S.post(o.x + Math.cos(o.yaw) * a, o.z + Math.sin(o.yaw) * a, .7, o.up); }
    for (const o of K.patio || []) { if (rest()) yield; if (!clear(o, .8)) continue; const i = Math.round(o.x / 14) * 31 + Math.round(o.z / 14); /* one colour for the tables of a patio */ o.color = CANVAS[Math.floor(hash(i, 61) * CANVAS.length)]; o.yaw += (hash(o.id, 62) - .5) * .5; const post = [o.x, o.z, .95]; S.on(o.up).posts.add(post, o.x - 1, o.z - 1, o.x + 1, o.z + 1); o.post = post; o.gone = !patioTime(); if (o.gone) post[2] = -9; L.patio_set.push(o); this.patios.push(o); }
    for (const o of K.busstop) { yield; const r = S.nearest(o.x, o.z, 30, 6); if (r) o.yaw = Math.atan2(r.x - o.x, -(r.z - o.z)); const roof = o.v && S.surface(o.x, o.z, o.up) !== 0 && clear(o, 1.9); (roof ? L.stop_shelter : L.stop_pole).push(o); if (roof) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), at = (a, b) => [o.x + c * a - s * b, o.z + s * a + c * b]; on(o.up, () => { S.wall(...at(-1.8, .75), ...at(1.8, .75)); for (const a of [-1.8, 1.8]) S.wall(...at(a, -.6), ...at(a, .75)); S.post(...at(2.35, -.25), .06); }); } }
    for (const o of K.rack) { if (rest()) yield; const hoop = o.v !== 1, bikes = hoop && hash(o.id, 44) < .3; (bikes ? L.bike_stand : hoop ? L.bike_hoop : L.bike_ring).push(o); if (hoop) for (const a of [-.36, 0, .36]) S.post(o.x - Math.sin(o.yaw) * a, o.z + Math.cos(o.yaw) * a, bikes ? .3 : .06, o.up); if (bikes) o.color = [0x23272c, 0x7d1b1e, 0x27466b, 0x2f5a46, 0xb9bcbc, 0x4d6c7c, 0x15161a, 0xd9d6cc][Math.floor(hash(o.id, 45) * 8)]; }
    return L;
  }
  async build(say) {
    const { w } = this; this.fleet = {}; for (const [id, n] of [['signal_arm', 220], ['signal_head', 440]]) { const f = await new Still(this.scene, id, [], { near: 34, far: 320, maxNear: 40, maxFar: n, farShadow: true }).load(); if (f) { w.fleets.push(f); this.fleet[id] = f; } }
    for (const [id, [o]] of Object.entries(STREET)) { const f = this.fleet[id] = await w.add(id, [], o); weather(f); say?.(); }
    this.green = await new Greenery(this).build(say);
  }
  update(x, z, t, all) {
    if (this.out !== patioTime()) { this.out = patioTime(); this.last = null; for (const o of this.patios) { o.gone = !this.out; o.post[2] = this.out ? .95 : -9; } }
    this.green?.update(x, z, t, all); const night = U.uNight.value, ph = lightState(0, t) + '' + lightState(1, t) + (t * 2 | 0) % 2, moved = !this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > 7 || this.all !== all; if (moved || ph !== this.phase) { this.phase = ph; this.signals(x, z, t, all); }
    { const d = VIEW.d, l = Math.hypot(d.x, d.z); if (l > .2 && (d.x * VIEW.x + d.z * VIEW.z) / l < .94) { VIEW.x = d.x / l; VIEW.z = d.z / l; for (const f of this.w.fleets) if (f instanceof Still) f.dirty = true; } } // turned round: other things are in sight
    if (!moved) return; this.last = [x, z]; this.all = all;
    const L = [...this.lampGrid.near(x, z, 45)].map(o => [o, (o.lx - x) ** 2 + (o.lz - z) ** 2]).sort((a, b) => a[1] - b[1]); this.pools.forEach((p, i) => { const o = L[i]?.[0]; p.intensity = o && night > .3 ? (o.tall > 5 ? 95 : 30) * night : 0; if (o) p.position.set(o.lx, o.tall - .2 + land(o.x, o.z, o.up), o.lz); });
  }
  /** The arms over the lanes and the yellow heads: one at the end of the arm, 5 m clear of the street, one on the pole. */
  arms(list) {
    const arms = [], heads = []; for (const o of list) { const y = land(o.x, o.z, o.up) + KERB, lx = Math.sin(o.raw), lz = -Math.cos(o.raw), fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), a = o.v || 2; arms.push({ x: o.x, z: o.z, m: upright(o.x, y + ARM, o.z, a < 0 ? o.yaw + Math.PI : o.yaw, Math.abs(a)) }); o.y0 = y; o.heads = [[o.x + lx * (a - Math.sign(a) * .3) + fx * .16, y + ARM - .34, o.z + lz * (a - Math.sign(a) * .3) + fz * .16], [o.x + fx * .3, y + 3.7, o.z + fz * .3]]; for (const [x, h, z] of o.heads) heads.push({ x, z, m: upright(x, h, z, o.yaw) }); o.walk = [o.x + fx * .418, y + WALK, o.z + fz * .418]; }
    this.fleet.signal_arm?.more(arms); this.fleet.signal_head?.more(heads);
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

