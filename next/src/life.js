// Birds and squirrels. Pigeons near real benches where people sit about, gulls over the river, squirrels under the trees of the parks. How many and where exactly is a guess.
import { hash, damp } from './data.js';
import { KERB } from './ground.js';
import { Fleet, has } from './world.js';
import { Air } from './air.js';
export class Life {
  constructor(scene, streets, world, props) { this.s = streets; this.w = world; this.scene = scene; this.props = props; this.live = []; this.birds = []; this.gulls = []; this.flap = 0; }
  async fleet(id, list, o) { if (!has(id) || !list.length) return null; const f = await new Fleet(this.scene, id, list, { live: true, maxFar: 0, ...o }).load(); if (f) this.live.push(f); return f; }
  async build(say) {
    const S = this.s, bench = this.props.L.park_bench, T = S.g.tile; let n = 0; // tile by tile, or the ground map would be drawn anew for every flock
    for (const o of [...bench].sort((a, b) => Math.floor(a.x / T) - Math.floor(b.x / T) || Math.floor(a.z / T) - Math.floor(b.z / T))) { if (hash(o.id, 61) > .14) continue; const f = n++, hop = { x: o.x, z: o.z }, x0 = o.x + Math.sin(o.yaw) * 2.6, z0 = o.z - Math.cos(o.yaw) * 2.6, k = 3 + Math.floor(hash(o.id, 62) * 8);
      for (let i = 0; i < k; i++) { const a = hash(f, i) * 6.283, r = .4 + Math.sqrt(hash(i, f + 50)) * 2.6, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (S.surface(x, z) < 1) continue; this.birds.push({ hop, x, y: KERB, z, yaw: hash(i, f) * 6.283, phase: hash(i, 9) * 8, state: { fly: 0 }, f: 0, i, fl: f, home: [x, z] }); } }
    await this.fleet('pigeon', this.birds, { near: 34, far: 110, maxNear: 40, maxFar: 60, farShadow: false }); say?.();
    const nuts = this.props.K.tree.filter(o => o.id % 5 === 0 && o.tall > 7 && !S.nearest(o.x, o.z, 16, 6)).slice(0, 300).map(o => ({ x: o.x + .9, y: KERB, z: o.z + .5, yaw: o.id, phase: o.id, state: {} })); await this.w.add('squirrel', nuts, { near: 22, far: 22, maxFar: 0, maxNear: 10 }); say?.();
    const v = S.water || []; this.gulls = v.map(([x, z], i) => ({ cx: x, cz: z, x, y: 9, z, yaw: 0, phase: i * 1.7, state: { fly: 1 }, r: 16 + hash(i, 1) * 22, h: 5 + hash(i, 2) * 9, w: (.16 + hash(i, 3) * .1) * (i & 1 ? 1 : -1) })); await this.fleet('gull', this.gulls, { near: 110, far: 110, maxNear: 6 }); say?.();
    this.air = new Air(this.scene, this.props); return this;
  }
  update(dt, x, z, t, high, speed) {
    this.t = t; this.air?.update(dt, x, z, high);
    // pigeons lift off when a bike comes at them, circle, and settle again
    this.flap = 0; for (const b of this.birds) { const d = Math.hypot(b.x - x, b.z - z); if (d > 130) { if (b.f) { b.f = 0; b.x = b.home[0]; b.z = b.home[1]; } b.y = KERB; continue; } if (!b.f && !high && d < 4.2 && speed > 1.2) { b.f = 5 + hash(b.i, 4) * 3.5; b.T = b.f; b.away = Math.atan2(b.z - z, b.x - x) + (hash(b.i, 8) - .5) * 1.2; b.fx = b.x; b.fz = b.z; }
      if (b.f) { b.f = Math.max(0, b.f - dt); const u = 1 - b.f / b.T, up = Math.sin(Math.PI * Math.min(1, u)), r = Math.sin(Math.PI * u) * 13, a = b.away + u * 2.2, px = b.x, pz = b.z, k = u > .6 ? (u - .6) / .4 : 0, tx = b.fx + Math.cos(a) * r, tz = b.fz + Math.sin(a) * r; b.x = tx + (b.home[0] - tx) * k * k; b.z = tz + (b.home[1] - tz) * k * k; b.y = KERB + up * (4.5 + b.i % 5 * .7); if (dt && Math.hypot(b.x - px, b.z - pz) > .003) b.yaw = Math.atan2(b.x - px, -(b.z - pz)); b.state.fly = damp(b.state.fly, b.f > .25 ? 1 : 0, 9, dt); if (d < 30) this.flap = Math.max(this.flap, b.state.fly * (1 - d / 30)); if (!b.f) b.y = KERB; }
      else { b.state.fly = damp(b.state.fly, 0, 8, dt); const w = Math.sin(t * .4 + b.phase * 5); if (w > .3) { b.x += Math.sin(b.yaw) * .22 * dt; b.z -= Math.cos(b.yaw) * .22 * dt; } if (Math.hypot(b.x - b.home[0], b.z - b.home[1]) > 1.4) b.yaw = Math.atan2(b.home[0] - b.x, -(b.home[1] - b.z)); else b.yaw += Math.sin(t * .7 + b.phase) * dt * .5; } }
    for (const g of this.gulls) { const a = t * g.w + g.phase * 4; g.x = g.cx + Math.cos(a) * g.r; g.z = g.cz + Math.sin(a) * g.r; g.y = g.h + Math.sin(t * .5 + g.phase) * 1.5; g.yaw = Math.atan2(-Math.sin(a) * g.w, -Math.cos(a) * g.w); g.roll = g.w > 0 ? -.3 : .3; }
    for (const f of this.live) { f.place(x, z, high); f.draw(t); }
  }
}
