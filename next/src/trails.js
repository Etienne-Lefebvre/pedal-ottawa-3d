// The pathways that run on their own, beside or away from the streets: lines that walkers (people.js) and other cyclists follow. How many are out there is a guess, where the paths are isn't: OpenStreetMap has them.
import { Grid } from './streets.js';
import { KERB } from './ground.js';
import { clamp, damp, angleTo, hash } from './data.js';

export class Trails {
  constructor() { this.grid = new Grid(24); this.n = 0; }
  /** The pathways of one block, once. sp: its streets. */
  add(sp) {
    const L = sp.lines('track'), q = sp.get('trackat'); for (let i = 0; i < L.n; i++) { const [w, one, , street, up] = q.subarray(i * 7, i * 7 + 7), p = L.of(i); if (street || p.length < 4) continue; const S = [0]; for (let k = 2; k < p.length; k += 2) S.push(S.at(-1) + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]));
      const T = { p, S, len: S.at(-1), half: Math.max(.8, w / 20), one, up }; if (T.len < 6) continue; this.n++; for (let k = 2; k < p.length; k += 2) this.grid.add([T, k], p[k - 2], p[k - 1], p[k], p[k + 1]); }
  }
  /** The pathway closest to a spot: { T, s: metres along it, d: metres off }, or null. */
  near(x, z, r, not) {
    let b = null, bd = r; for (const [T, k] of this.grid.near(x, z, r)) { if (T === not) continue; const p = T.p, ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; b = { T, s: T.S[k / 2 - 1] + t * Math.sqrt(l), d }; } } return b;
  }
  /** Where s metres along a pathway are, and which way it runs there. */
  at(T, s, o = {}) { const { p, S } = T; let k = 1; while (k < S.length - 1 && S[k] < s) k++; const l = S[k] - S[k - 1] || 1, t = clamp((s - S[k - 1]) / l, 0, 1), dx = p[k * 2] - p[k * 2 - 2], dz = p[k * 2 + 1] - p[k * 2 - 1]; o.x = p[k * 2 - 2] + dx * t; o.z = p[k * 2 - 1] + dz * t; o.dx = dx / l; o.dz = dz / l; return o; }
  /** Moves v (trail, s, dir) on by m metres, onto the next pathway where this one ends: the one that goes straight on. False when it had to turn round. */
  go(v, m) {
    v.s += v.dir * m; const T = v.trail; if (v.s >= 0 && v.s <= T.len) return true; const o = this.at(T, v.dir > 0 ? T.len : 0, {}), fx = o.dx * v.dir, fz = o.dz * v.dir; let best = null, bs = -.3;
    for (const [N, k] of this.grid.near(o.x, o.z, 2)) { if (N === T) continue; const p = N.p, ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, l = Math.hypot(dx, dz) || 1, t = clamp(((o.x - ax) * dx + (o.z - az) * dz) / l / l, 0, 1); if (Math.hypot(ax + dx * t - o.x, az + dz * t - o.z) > 1.6) continue; const s = N.S[k / 2 - 1] + t * l; for (const dir of [1, -1]) { if ((dir > 0 ? N.len - s : s) < 3 || (N.one && dir < 0)) continue; const c = (dx * fx + dz * fz) / l * dir + (hash(Math.round(ax), 7) - .5) * .3; if (c > bs) { bs = c; best = [N, s, dir]; } } }
    if (best) { [v.trail, v.s, v.dir] = best; return true; } v.dir = -v.dir; v.s = clamp(v.s, 0, T.len); return false;
  }
}

/** Others on bikes along the pathways. They keep right, ride round walkers, and slow down behind you. */
export class Riders {
  constructor(trails, traffic) { this.t = trails; this.x = traffic; this.v = []; this.k = 1; this.type = traffic.types.findIndex(t => t.id === 'cyclist'); this.o = {}; }
  rnd() { return hash(this.k++, 613); }
  /** near: nobody appears closer than that. */
  spawn(x, z, near) {
    const a = this.rnd() * 6.283, r = near + this.rnd() * (190 - near), q = this.t.near(x + Math.cos(a) * r, z + Math.sin(a) * r, 24), K = this.x.types[this.type]; if (!q) return; const dir = q.T.one || this.rnd() < .5 ? 1 : -1, o = this.t.at(q.T, q.s, this.o); if (Math.hypot(o.x - x, o.z - z) < near) return; for (const v of this.v) if (Math.hypot(v.x - o.x, v.z - o.z) < 9) return;
    const off = q.T.half * .5, sp = 3.9 + this.rnd() * 2.6; this.v.push({ t: this.type, trail: q.T, s: q.s, dir, off, max: sp, v: sp, x: o.x - o.dz * off * dir, z: o.z + o.dx * off * dir, y: KERB, yaw: Math.atan2(o.dx * dir, -o.dz * dir), up: q.T.up, color: K.c[Math.floor(this.rnd() * K.c.length)], phase: this.rnd() * 9, side: 0, brake: 0, state: { roll: 0, crank: 0, speed: 0 } });
  }
  update(dt, B, cold, many) {
    const L = this.v, want = Math.round(many * (this.t.near(B.x, B.z, 60) ? 1 : .5)); for (let i = 0; i < (cold ? 120 : 2) && L.length < want; i++) this.spawn(B.x, B.z, cold ? 16 : 105); const P = this.x.people.cells;
    for (let i = L.length - 1; i >= 0; i--) { const v = L[i], d = Math.hypot(v.x - B.x, v.z - B.z); if (d > 230 || L.length > want + 3) { L.splice(i, 1); continue; } const fx = Math.sin(v.yaw), fz = -Math.cos(v.yaw); let go = v.max, pull = 0;
      const mind = (x, z, sp, wide) => { const dx = x - v.x, dz = z - v.z, f = dx * fx + dz * fz, s = dx * -fz + dz * fx; if (f < .3 || f > 9 || Math.abs(s) > wide) return; pull += (s > 0 ? -1 : 1) * (1 - f / 9) * 1.3; if (f < 4.5) go = Math.min(go, Math.max(sp, .4 + f * .5)); };
      if (d < 90) { if ((B.up || 0) === v.up) mind(B.x, B.z, Math.max(0, this.x.bv || 0), 1.2); for (const o of L) if (o !== v) mind(o.x, o.z, o.v * Math.max(0, Math.cos(o.yaw - v.yaw)), .9); for (let k = 1; k < 8; k += 2) { const n = Math.floor((v.x + fx * k) / 2) * 7919 + Math.floor((v.z + fz * k) / 2); for (const o of P.get(n) || []) mind(o.x, o.z, o.v, .95); } }
      v.side = damp(v.side, clamp(pull, -1, 1) * Math.min(1.1, v.trail.half * .8), 2.4, dt); v.v = damp(v.v, go, go < v.v ? 3 : .8, dt); if (!this.t.go(v, v.v * dt) && d > 50) { L.splice(i, 1); continue; }
      const o = this.t.at(v.trail, clamp(v.s + v.dir * 1.6, 0, v.trail.len), this.o), off = clamp(v.off + v.side, -v.trail.half * .7, v.trail.half * .85); v.off = damp(v.off, v.trail.half * .5, 1, dt); const X = o.x - o.dz * off * v.dir, Z = o.z + o.dx * off * v.dir, turn = angleTo(v.yaw, Math.atan2(X - v.x, v.z - Z)); v.yaw += clamp(turn * 3.2, -2.4, 2.4) * dt; const m = v.v * dt; v.x += Math.sin(v.yaw) * m; v.z -= Math.cos(v.yaw) * m; { const q = this.t.at(v.trail, v.s, this.o), e = Math.hypot(q.x - v.x, q.z - v.z); if (e > 6) { v.x += (q.x - v.x) * Math.min(1, dt * 2); v.z += (q.z - v.z) * Math.min(1, dt * 2); } } v.up = v.trail.up; v.roll = clamp(-turn * v.v * .05, -.2, .2);
      v.state.speed = v.v; v.state.roll += m / .31; v.state.crank += m / 1.05; }
  }
}
