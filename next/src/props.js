// Everything that stands on the sidewalk: lamps, benches, bike racks, bins, bus stops, traffic lights and trees. Only what the map or the City's data has, where it has it.
import * as THREE from 'three';
import { U, hash } from './data.js';
import { Greenery } from './green/index.js';
import { Grid, lightState } from './streets.js';
import { KERB } from './ground.js';
import { weather } from './clutter/age.js';
import { HEAD } from './models/lamp_tall.js';
import { VIEW } from './still.js';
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
  traffic_light: [{ near: 34, far: 300 }, .1],
  stop_pole: [{ near: 36, far: 260 }, .06],
  stop_shelter: [{ near: 40, far: 320 }],
};
// nothing that has stood outside for twenty winters is quite upright: radians, and how many are far worse
const LEAN = { lamp_tall: [.006, .03], lamp_post: [.009, .04], park_bench: [.008], post_plain: [.02, .1], bin_plain: [.014, .06], bike_ring: [.02, .1], traffic_light: [.008, .04], stop_pole: [.012, .08] };
const lean = (id, L) => { const [a, bad = 0] = LEAN[id] || []; if (a) L.forEach((o, i) => { const g = k => hash(i, k) + hash(i, k + 1) - 1, w = a * (hash(i, 77) < bad ? 3.2 : 1); o.pitch = g(70) * w * 1.6; o.roll = g(73) * w * 1.6; }); };

export class Props {
  constructor(pack, scene, T, streets, world) {
    const P = pack.get('pts'), kinds = pack.head.kinds, names = pack.head.names, tree = pack.get('tree'), up = pack.get('ptsup'); this.scene = scene; this.s = streets; this.w = world; this.last = null; const by = kinds.map(() => []); let nt = 0;
    for (let i = 0; i < P.length; i += 6) { const yaw = P[i + 3], k = kinds[P[i]], o = { x: P[i + 1], y: KERB, z: P[i + 2], raw: yaw, yaw: yaw + Q, name: P[i + 4] ? names[P[i + 4] - 1] : '', v: P[i + 5], id: i / 6, up: up[i / 6], state: {} }; if (k === 'tree') { o.crown = tree[nt * 3]; o.shape = tree[nt * 3 + 1]; o.year = tree[nt * 3 + 2]; nt++; } by[P[i]].push(o); }
    this.K = Object.fromEntries(kinds.map((k, i) => [k, by[i]]));
    // the lit lamps in the heads of the traffic lights: each knows which street it stands on and which way the traffic it stops is going
    const m = this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.088, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), 1800); m.count = 0; m.frustumCulled = false; scene.add(m); for (const o of this.K.signal) o.yaw = o.raw - Q; this.sigGrid = gridOf(this.K.signal);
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
    const { w, s: S } = this, L = this.L = this.layout(); for (const [id, [o, r]] of Object.entries(STREET)) { const list = L[id]; if (!list.length) continue; lean(id, list); if (r) for (const q of list) S.post(q.x, q.z, r, q.up); const f = await w.add(id, list, o); weather(f); say?.(); }
    this.lampGrid = new Grid(48); for (const o of [...L.lamp_tall, ...L.lamp_post]) this.lampGrid.add(o, o.lx, o.lz, o.lx, o.lz);
    this.green = await new Greenery(this).build(say);
  }
  update(x, z, t, all) {
    this.green?.update(x, z, t, all); const night = U.uNight.value, ph = lightState(0, t) + '' + lightState(1, t), moved = !this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > 7 || this.all !== all; if (moved || ph !== this.phase) { this.phase = ph; this.signals(x, z, t, all); }
    if (!moved) return; this.last = [x, z]; this.all = all;
    const L = [...this.lampGrid.near(x, z, 45)].map(o => [o, (o.lx - x) ** 2 + (o.lz - z) ** 2]).sort((a, b) => a[1] - b[1]); this.pools.forEach((p, i) => { const o = L[i]?.[0]; p.intensity = o && night > .3 ? (o.tall > 5 ? 95 : 30) * night : 0; if (o) p.position.set(o.lx, o.tall - .2 + land(o.x, o.z, o.up), o.lz); });
  }
  signals(x, z, t, all) { const S = this.s, D = this.D ??= new THREE.Object3D(), C = this.C ??= new THREE.Color(), m = this.lights; let n = 0; D.rotation.set(0, 0, 0); D.scale.setScalar(1); if (!all) for (const o of this.sigGrid.near(x, z, 340)) { if (Math.hypot(o.x - x, o.z - z) > 340 || n > 1790) continue; const st = lightState(S.group(o.raw), t); for (let i = 0; i < 3; i++) { const k = (i === 0 ? st === 0 : i === 1 ? st === 1 : st === 2) ? 2.6 : .045, c = [[1, .05, .03], [1, .5, .03], [.05, 1, .35]][i]; const h = 3.14 - i * .28, R = o.roll || 0; D.position.set(o.x + Math.sin(o.yaw) * .25 - R * Math.cos(o.yaw) * h, KERB + h + land(o.x, o.z, o.up), o.z - Math.cos(o.yaw) * .25 + ((o.pitch || 0) - R * Math.sin(o.yaw)) * h); D.updateMatrix(); m.setMatrixAt(n, D.matrix); m.setColorAt(n++, C.setRGB(c[0] * k, c[1] * k, c[2] * k)); } } m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
function gridOf(list) { const g = new Grid(48); for (const o of list) g.add(o, o.x, o.z, o.x, o.z); return g; }
