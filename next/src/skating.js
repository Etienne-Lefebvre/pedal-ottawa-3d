// You on skates. At the top of the canal's stairs, or beside a rink, the bike is parked and the same rider goes on over the ice: how they push, glide, lean and stop, and what they see.
// The rest of the game keeps asking the bike where you are (bike.pos, yaw, v), so the skater moves those; only what is drawn is different.
import * as THREE from 'three';
import { U, clamp, damp, lerp, angleTo } from './data.js';
import { land } from './land.js';
import { KERB } from './ground.js';
import { season } from './season.js'; import { tr } from './lang.js';
import { LOOK } from './light/finish.js';
import { REST, mixGrip, RELAX, FIST } from './hero/body.js'; import { INDEX } from './hero/rig.js'; import { solve, blink } from './hero/acts.js';
import { rbox, box, capsule, merge } from './shapes.js'; import { materials } from './kit.js';
import { SHEETS, along, byHut, canalTrack, inside, nearest, onCanal, onStairs, stairs } from './ice.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2, quiet = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const BLADE = .058, REACH = 5; // metres one stands higher on skates, and from how far the stairs can be used

/** A white boot with its blade, about the foot bone. */
function boot(s) { const a = REST[INDEX['foot' + s]], x = a.x, hex = 0xe9e6df; const g = merge([rbox(.108, .1, .3, .042, hex, x, .054, -.055), capsule([x, .1, .018], [x * .985, .235, .02], .066, hex), box(.052, .16, .02, 0xd2cfc8, x, .165, -.058, -.14), rbox(.092, .018, .296, .008, 0x3a2a20, x, .002, -.055), box(.02, .036, .055, 0x2f3033, x, -.02, -.14), box(.02, .036, .055, 0x2f3033, x, -.02, .035), box(.0065, .028, .33, 0xc9cfd4, x, -.044, -.06)]); const m = new THREE.Mesh(g, materials().leather); m.castShadow = true; m.receiveShadow = true; m.name = 'skate'; return m; }

export class Skater {
  constructor(bike, way) { this.B = bike; this.way = way; this.on = false; this.ph = 0; this.ef = 0; this.t = 0; this.eye = V(); this.last = 0; this.veil = document.createElement('div'); this.veil.style.cssText = 'position:fixed;inset:0;background:#dfe7ee;opacity:0;pointer-events:none;transition:opacity .22s;z-index:4'; document.body.append(this.veil); }
  boots() { const h = this.B.hero; if (this.shoes || !h) return; this.shoes = ['L', 'R'].map(s => { const m = boot(s), i = INDEX['foot' + s]; m.geometry.applyMatrix4(h.skel.boneInverses[i]); h.body.bones[i].add(m); m.visible = false; return m; }); }
  /** What one could do here: { on: true, text } to put skates on, { on: false, text } to go back to the bike, or null. */
  offer() {
    if (!season.skating) return null; const p = this.B.pos; if (this.on) { const s = this.exit(); return s ? { on: false, text: tr('Back to the bike', 'Reprendre le vélo') } : null; } if (Math.abs(this.B.v) > 4 || p.up) return null; for (const s of stairs()) if (Math.hypot(s.x + s.ux * (s.wall - 1) - p.x, s.z + s.uz * (s.wall - 1) - p.z) < REACH) return { on: true, text: tr('Put on skates', 'Mettre les patins'), stair: s };
    for (const q of SHEETS) if (!q.canal && nearest(q.track, p.x, p.z)[1] < 40 && this.gap(q.ring, p.x, p.z) < REACH) return { on: true, text: tr('Put on skates', 'Mettre les patins'), sheet: q }; return null;
  }
  gap(R, x, z) { let b = 1e9; for (let i = 0, k = R.length - 1; i < R.length; k = i++) { const [a, c] = R[k], dx = R[i][0] - a, dz = R[i][1] - c, t = clamp(((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(a + dx * t - x, c + dz * t - z)); } return b; }
  /** The stairs (or the side of the rink) close enough to leave the ice. */
  exit() { const p = this.B.pos; if (!this.sheet.canal) return this.gap(this.sheet.ring, p.x, p.z) < 2.6 ? this.sheet : null; for (const s of stairs()) { const [x, z] = this.foot(s); if (Math.hypot(x - p.x, z - p.z) < REACH) return s; } return null; }
  /** The spot on the swept ice in front of a flight of stairs. */
  foot(s) { if (s.ice) return s.ice; let x = s.x + s.ux * (s.to + 1.8), z = s.z + s.uz * (s.to + 1.8); const q = SHEETS[0], [T, at] = canalTrack(x, z), m = along(T, at, {}), L = Math.hypot(m.x - x, m.z - z) || 1; for (let k = 0; k < L * 4 && !(inside(q.ring, x, z) && this.gap(q.ring, x, z) > 1 && !byHut(x, z, .4)); k++) { x += (m.x - x) / L * .25; z += (m.z - z) / L * .25; } return s.ice = [x, z]; }
  toggle() { const o = this.offer(); if (!o || this.busy) return; this.cut(() => o.on ? this.start(o) : this.stop(this.sheet.canal ? this.exit() : null)); }
  cut(f) { this.busy = true; this.veil.style.opacity = 1; setTimeout(() => { f(); setTimeout(() => { this.veil.style.opacity = 0; this.busy = false; }, 90); }, 240); }
  /** Puts skates on. o: { stair } or { sheet }; s: metres along the canal, to begin there instead of at the foot of the stairs. */
  start(o, s) {
    const B = this.B; this.boots(); const st = o.stair; this.sheet = o.sheet || SHEETS[0]; if (st) this.park(st); else this.spot = [B.pos.x, B.pos.z, B.yaw]; this.walls = this.sheet.canal ? this.way.things : []; B.place(this.spot[0], this.spot[1], this.spot[2], 0); B.pose(.016); B.v = 0; B.effort = B.stand = B.cadence = B.brake = 0;
    const q = this.sheet.track; let x, z, yaw; if (s !== undefined) { const p = along(q, s, {}); x = p.x - p.dz * p.half * .35; z = p.z + p.dx * p.half * .35; yaw = Math.atan2(p.dx, -p.dz); } else if (st) { [x, z] = this.foot(st); const p = along(q, nearest(q, x, z)[0], {}); yaw = Math.atan2(p.dx, -p.dz); if (Math.abs(angleTo(B.camYaw, yaw)) > Math.PI / 2) yaw += Math.PI; } else { const [a] = nearest(q, B.pos.x, B.pos.z), p = along(q, a, {}); x = p.x; z = p.z; yaw = Math.atan2(p.dx, -p.dz); }
    this.on = B.skates = true; B.rider(false); this.put(x, z, yaw); this.see(); B.hero?.lap(false);
  }
  put(x, z, yaw) { const B = this.B; B.pos.set(x, 0, z); B.pos.up = 0; B.yaw = B.camYaw = yaw; B.v = 0; B.steer = B.lean = B.look = B.camPitch = 0; B.y = this.sheet.y; B.feel.reset(); this.eye.set(0, 0, 0); this.ef = 0; }
  /** Where the bike waits: beside the top of the stairs, along the canal. */
  park(s) { for (const [l, d] of [[1, 2.2], [-1, 2.2], [1, 3.4], [-1, 3.4], [1, 5], [-1, 5], [0, 4], [0, 6]]) { const w = l * (s.half + .7), h = s.wall - d, p = { x: s.x + s.ux * h + s.uz * w, z: s.z + s.uz * h - s.ux * w }; this.B.s.resolve(p, .5); this.spot = [p.x, p.z, s.yaw + Math.PI / 2]; if (!onCanal(p.x, p.z) && !this.B.s.resolve({ x: p.x, z: p.z }, .4) && Math.hypot(p.x - s.x, p.z - s.z) < 9) return; } }
  stop(s) { const B = this.B, h = B.hero; if (!this.on) return; this.on = B.skates = false; if (s?.top) this.park(s); for (const m of this.shoes || []) m.visible = false; h?.eyes(false); B.rider(true); B.place(this.spot[0], this.spot[1], this.spot[2], 0); }
  /** First person or from behind: the same whole figure, with the head left out when one looks through its eyes. */
  see() { const h = this.B.hero; if (!h || !this.on) return; h.show(true); h.eyes(this.B.view === 0); for (const m of this.shoes) m.visible = true; }
  back() { const p = this.B.pos, q = this.sheet.track, s = nearest(q, p.x, p.z)[0], o = along(q, s, {}); this.put(o.x, o.z, Math.atan2(o.dx, -o.dz)); }

  update(dt, I, bus) {
    const B = this.B, p = B.pos, fast = I.sprint && I.go, top = fast ? 8.8 : 6.1, ox = p.x, oz = p.z; this.t += dt; this.ef = damp(this.ef, I.go ? 1 : 0, I.go ? 3.5 : 2.2, dt);
    if (this.ef > .04) this.ph = (this.ph + dt * (.44 + .045 * Math.abs(B.v) + (fast ? .16 : 0)) * (.35 + .65 * this.ef)) % 1; const u = this.ph * 2 % 1, kick = sm(.06, .4, u) * (1 - sm(.55, 1, u)), half = Math.floor(this.ph * 2); if (half !== this.last) { this.last = half; if (this.ef > .3 && Math.abs(B.v) > .5) bus('skate', B.v); }
    let a = I.go ? 2.5 * (fast ? 1.35 : 1) * clamp(1.07 - B.v / top, -.35, 1) * (.4 + 1.25 * kick) : 0; a -= Math.sign(B.v) * (.07 + B.v * B.v * .0045); B.brake = damp(B.brake, I.brake && B.v > .3 ? 1 : 0, 9, dt); if (I.brake && B.v > .05) a -= 5.2; if (I.brake && B.v > 4 && !this.scraped) { this.scraped = true; bus('skidice', B.v); } if (!I.brake) this.scraped = false; const was = B.v; B.v += a * dt; if (I.brake && B.v < .1 && !I.go) B.v = damp(B.v, I.brakeHeld > .7 ? -.9 : 0, 3, dt); else if (!I.go && Math.abs(B.v) < .02) B.v = 0; if (was > 0 && B.v < 0 && !I.brake) B.v = 0;
    B.steer = damp(B.steer, I.steer, 5, dt); const rate = B.steer * lerp(2.3, 1.05, clamp(Math.abs(B.v) / 8, 0, 1)); B.yaw += rate * dt; B.lean = damp(B.lean, clamp(Math.atan(B.v * rate / 9.81) * .9, -.5, .5), 6, dt);
    const [fx, fz] = B.fwd(); p.x += fx * B.v * dt; p.z += fz * B.v * dt; const h = this.keep(p, ox, oz); if (h) { const into = -(fx * h[0] + fz * h[1]) * Math.sign(B.v || 1); if (into > .6 && Math.abs(B.v) > 1.5) { if (B.v > 3) bus('bump', B.v * .6); B.v *= -.08; B.yaw += angleTo(B.yaw, Math.atan2(h[1], -h[0]) + (Math.cos(B.yaw - Math.atan2(h[1], -h[0])) < 0 ? Math.PI : 0)) * .3; /* turned off to one side, so that pushing on leads past it */ } else if (into > 0) { B.v *= 1 - into * dt * 1.2; B.yaw += angleTo(B.yaw, Math.atan2(h[1], -h[0]) + (Math.cos(B.yaw - Math.atan2(h[1], -h[0])) < 0 ? Math.PI : 0)) * dt * 6; } }
    B.dist += Math.hypot(p.x - ox, p.z - oz); p.up = 0; B.y = this.sheet.y; B.stand = 0; B.effort = this.ef; B.under.kind = 'ice'; B.under.rough = 0; if (!season.skating) return this.stop(null); this.pose(dt);
  }
  /** Stays on the ice: inside the banks of snow, off the walls, piers, stairs and huts. -> the way it was pushed, or null */
  keep(p, ox, oz) {
    const r = .34, R = this.sheet.ring; let n = null; const push = (a, b, c, d) => { const dx = c - a, dz = d - b, t = clamp(((p.x - a) * dx + (p.z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1), X = p.x - a - dx * t, Z = p.z - b - dz * t, L = Math.hypot(X, Z); if (L < r && L > 1e-5) { p.x += X / L * (r - L); p.z += Z / L * (r - L); n = [X / L, Z / L]; } };
    if (this.sheet.canal) { const h = this.B.s.resolve(p, r); if (h) n = [h.nx, h.nz]; } for (let k = 0; k < 2; k++) { for (const w of this.walls) push(...w); for (let i = 0, j = R.length - 1; i < R.length; j = i++) push(R[j][0], R[j][1], R[i][0], R[i][1]); }
    if (!inside(R, p.x, p.z) || (this.sheet.canal && (onStairs(p.x, p.z, -.05) || byHut(p.x, p.z, -1.9)))) { const L = Math.hypot(ox - p.x, oz - p.z) || 1; n = [(ox - p.x) / L, (oz - p.z) / L]; p.x = ox; p.z = oz; } return n;
  }
  /** The stride: a foot glides, is pushed out to the side and back, and comes home over the ice; the arms answer. */
  pose(dt) {
    const B = this.B, H = B.hero; if (!H) return; const e = this.ef, w = Math.sin(this.ph * TAU) * e, v = Math.abs(B.v), stop = B.brake, t = this.t, low = .035 + .085 * e + .03 * Math.abs(w) + .09 * stop, br = Math.sin(t * 1.6) * .006;
    const hip = V(-w * .085, .98 - low + BLADE, .02 + .05 * e + .05 * stop), chest = E(-(.1 + .34 * e + .12 * stop) + br, -w * .13 - B.look * .2, -B.lean * .25 + w * .03), P = { hip, hips: E(-(.06 + .16 * e + .1 * stop), w * .1 + stop * .5, w * .05), chest, head: E(-.02 - .05 * e, clamp(-B.look, -1.2, 1.2) * .9, B.lean * .5), face: { blink: Math.max(blink(t), .02), smile: .35, brow: 0, squint: .14, look: [.03 * Math.sin(t * .9), 0] } };
    for (const s of ['L', 'R']) { const m = s === 'L' ? -1 : 1, u = (this.ph + (m > 0 ? .5 : 0)) % 1, home = sm(.74, 1, u), push = sm(.42, .72, u) * (1 - home), up = u > .74 ? Math.sin(Math.PI * (u - .74) / .26) : 0, a = REST[INDEX['foot' + s]]; const x = m * lerp(.1, lerp(.075, .39, push), e) - w * .05, z = -lerp(m * .06, lerp(.07, -.29, push) - .1 * up, e), turn = -m * (.03 + .42 * push * e) + stop * .9;
      P['foot' + s] = { p: V(lerp(x, m * .13, stop), a.y + BLADE + .1 * up * e, a.z + lerp(z, m * .12, stop)), q: E(-.42 * up * e, turn, stop * -.16), toe: 0, pole: V(m * .12, .02, -1) };
      const f = .2 - m * w * .8 + .12 * e + stop * .3, sh = V(m * .17, .456, 0).applyQuaternion(chest).add(hip), out = .13 + .05 * e + stop * .12 - Math.max(0, f - .3) * .1; P['hand' + s] = { p: V(sh.x + m * out, sh.y - Math.cos(f) * .455 + e * .03, sh.z - Math.sin(f) * .43 - .06 - .05 * e), q: null, pole: V(m * .55, -.35, .85), grip: mixGrip(RELAX, FIST, .45), lift: 0 }; }
    const y = land(B.pos.x, B.pos.z, 0) + B.y; H.root.position.set(B.pos.x, y, B.pos.z); H.root.rotation.set(0, -B.yaw, -B.lean, 'YXZ'); const dv = dt > 0 ? (v - (this.v0 ?? v)) / dt : 0; this.v0 = v; H.t += dt; H.s.lean = B.lean; H.stir(dt, v, dv); solve(H.body, P); H.far();
  }
  camera(cam, dt, I) {
    const B = this.B, H = B.hero, p = B.pos; if (H) H.cam = cam; B.camYaw += angleTo(B.camYaw, B.yaw) * (1 - Math.exp(-dt * 8)); if (!I.looking) { B.look = damp(B.look, I.back ? 2.75 : 0, I.back ? 9 : 2.6, dt); B.camPitch = damp(B.camPitch, 0, 2.2, dt); } const v = Math.abs(B.v);
    if (B.view) { B.feel.chase(cam, dt); B.uphill(cam); cam.updateProjectionMatrix(); return; }
    LOOK.near = 1; const m = quiet.matches ? 0 : 1, w = Math.sin(this.ph * TAU) * this.ef, still = V(0, 1.6 + BLADE - .075 * this.ef, -.1 - .17 * this.ef).applyEuler(new THREE.Euler(0, -B.yaw, -B.lean, 'YXZ')).add(V(p.x, land(p.x, p.z, 0) + B.y, p.z)), eye = H ? H.eye(this.E ??= V()) : still; // most of the sway is taken out by the neck
    const at = still.clone().lerp(eye, .5 * m).add(V(Math.sin(B.camYaw + B.look) * .05, 0, -Math.cos(B.camYaw + B.look) * .05)); if (this.eye.lengthSq() < 1 || this.eye.distanceTo(at) > 2) this.eye.copy(at); this.eye.x = at.x; this.eye.z = at.z; this.eye.y = damp(this.eye.y, at.y, 9, dt); cam.position.copy(this.eye);
    cam.rotation.set(-.1 - .05 * this.ef + B.camPitch, -B.camYaw - B.look + w * .012 * m, -B.lean * .3 * m + w * .011 * m, 'YXZ'); B.feel.zoom(cam, (cam.aspect < .8 ? 74 : 66) + v * .6 * (m || .3), dt); cam.updateProjectionMatrix();
  }
}
