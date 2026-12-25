// The game round the ride: finding the way, deliveries, the sights and the camera's album. Written anew for Ottawa after the errands and the camera of Boris Bikes.
import * as THREE from 'three';
import { clamp } from './data.js';
import { land } from './land.js';
import { JOBS, medal, par } from './jobs.js';
import { SIGHTS, THINGS } from './sightlist.js';
import { goods } from './goods.js';
import { clock, named, tr } from './lang.js';
export { JOBS, SIGHTS, THINGS };
export const ALBUM = SIGHTS.length + THINGS.length;
const CELL = 6, MEDALS = () => [tr('Delivered', 'Livré'), tr('Bronze', 'Bronze'), tr('Silver', 'Argent'), tr('Gold', 'Or')], KINDS = new Map(THINGS.map(t => [t.id, t]));

export class Game {
  constructor(o) { Object.assign(this, o); this.job = null; this.route = null; this.lens = 1; this.look = 0; this.V = new THREE.Vector3(); this.beam = this.makeBeam(); this.heights(); }
  /** A pillar of light over the place to go to. */
  makeBeam() {
    const g = new THREE.CylinderGeometry(1.1, 1.1, 60, 24, 1, true).translate(0, 30, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; uniform float t; void main() { float a = exp(-p.y * .07) * (.55 + .2 * sin(p.y * 1.7 - t * 4.)); gl_FragColor = vec4(vec3(1., .72, .12) * 1.6, a * .6); }' });
    const b = new THREE.Mesh(g, m); b.visible = false; b.frustumCulled = false; b.renderOrder = 8; b.name = 'goal'; this.scene.add(b); return b;
  }

  // ---- finding the way
  /** The shortest ride along the streets, with the one-way streets as they run. -> { pts: [[x, z]..], len } or null */
  path(ax, az, bx, bz) {
    const S = this.streets, A = S.nearest(ax, az, 200, 6), B = S.nearest(bx, bz, 200, 6); if (!A || !B) return null;
    const n = S.adj.length, D = new Float64Array(n).fill(1e18), from = new Int32Array(n).fill(-1), H = [];
    const push = (d, v) => { let i = H.length; H.push([d, v]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= d) break; H[i] = H[p]; i = p; } H[i] = [d, v]; };
    const pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
    /* against a one-way street one may walk the bike: four times as long, so it is only done for the last few metres */
    const cost = (e, back) => S.one[e] && back ? 4 : 1, start = (v, d) => { if (d < D[v]) { D[v] = d; push(d, v); } };
    if (A.e === B.e && !(S.one[A.e] && B.s < A.s)) return { pts: [[A.x, A.z], ...this.between(A.e, A.s, B.s), [B.x, B.z]], len: Math.abs(A.s - B.s) };
    start(S.a[A.e], A.s * cost(A.e, true)); start(S.b[A.e], S.len[A.e] - A.s);
    const ea = B.s, eb = (S.len[B.e] - B.s) * cost(B.e, true);
    while (H.length) { const [d, v] = pop(); if (d > D[v]) continue; if (d > D[S.a[B.e]] + ea && d > D[S.b[B.e]] + eb) break; for (const e of S.adj[v]) { if (S.rank[e] > 6) continue; const w = S.a[e] === v ? S.b[e] : S.a[e], q = d + S.len[e] * cost(e, S.b[e] === v); if (q < D[w]) { D[w] = q; from[w] = e; push(q, w); } } }
    const da = D[S.a[B.e]] + ea, db = D[S.b[B.e]] + eb; if (Math.min(da, db) > 1e17) return null; let v = da < db ? S.a[B.e] : S.b[B.e]; const out = [[B.x, B.z], ...this.between(B.e, B.s, da < db ? 0 : S.len[B.e])];
    const line = (e, end) => { const p = S.pts.of(e), L = []; for (let i = 0; i < p.length; i += 2) L.push([p[i], p[i + 1]]); return S.b[e] === end ? L.reverse() : L; };
    for (let k = 0; from[v] >= 0 && k < 5000; k++) { const e = from[v]; out.push(...line(e, v)); v = S.a[e] === v ? S.b[e] : S.a[e]; }
    out.push(...this.between(A.e, v === S.a[A.e] ? 0 : S.len[A.e], A.s), [A.x, A.z]); out.reverse(); let L = 0; for (let i = 1; i < out.length; i++) L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); return { pts: out, len: L };
  }
  /** The corners of street e between two places on it, from s0 on. */
  between(e, s0, s1) { const p = this.streets.pts.of(e), L = []; let s = 0; for (let i = 0; i < p.length; i += 2) { if (i) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (s > Math.min(s0, s1) && s < Math.max(s0, s1)) L.push([p[i], p[i + 1]]); } return s0 > s1 ? L.reverse() : L; }
  offRoute(p) { let b = 1e9; const L = this.route?.pts || []; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, q = clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(ax + dx * q - p.x, az + dz * q - p.z)); } return b; }

  // ---- deliveries
  /** -> where the ride begins and the next point of its route, or null */
  start(id) {
    const j = JOBS.find(q => q.id === id); if (!j) return null; this.stop(); const S = this.streets, [, , ax, az] = j.from, [, , bx, bz] = j.to, A = S.nearest(ax, az, 160, 6), B = S.nearest(bx, bz, 160, 6); if (!A || !B) return null;
    const r = this.path(A.x, A.z, B.x, B.z), len = r?.len || Math.hypot(A.x - B.x, A.z - B.z) * 1.3; this.job = { j, t: 0, on: false, x: B.x, z: B.z, par: par(len), len, up: S.up[B.e] }; this.route = r;
    this.beam.position.set(B.x, land(B.x, B.z, S.up[B.e]), B.z); this.beam.visible = true; this.look = 8; /* first its story, then the sights on the way */ this.tray = goods(j.item); this.bike.carry(this.tray);
    let to = null, d = 0; for (const q of r?.pts || []) { d = Math.hypot(q[0] - A.x, q[1] - A.z); if (d > 6) { to = q; break; } } return { x: A.x, z: A.z, e: A.e, to };
  }
  stop() { this.job = null; this.route = null; this.beam.visible = false; if (this.tray) { this.tray.removeFromParent(); for (const m of this.tray.children) m.geometry.dispose(); this.tray = null; } this.ui.goal(null); }
  finish() {
    const J = this.job, m = medal(J.t, J.par), S = this.ui.saved, id = J.j.id; S.medals[id] = Math.max(S.medals[id] || 0, m, 1); S.best[id] = Math.min(S.best[id] || 1e9, Math.round(J.t)); this.ui.save(); this.sound.found(); this.stop(); this.look = 6;
    return { title: named(J.j), text: tr(J.j.end, J.j.fin), note: `${MEDALS()[Math.max(m, 1)]}${tr(' in ', ' en ')}${clock(J.t)}. ${tr('Gold is', 'L’or :')} ${clock(J.par)}.`, medal: m };
  }

  // ---- the camera
  /** A coarse map of how high the houses stand, to tell what hides a sight. */
  heights() {
    const [x0, z0, x1, z1] = this.bounds, W = this.W = Math.ceil((x1 - x0) / CELL) + 1, H = Math.ceil((z1 - z0) / CELL) + 1; this.high = new Float32Array(W * H).fill(-1e3);
  }
  /** The houses of one block go into it. */
  houses(P) {
    const [x0, z0] = this.bounds, W = this.W, a = this.high, H = a.length / W, R = P.lines('ring'), rs = P.get('rings'), h = P.get('h');
    for (let i = 0; i < P.head.own; i++) { const p = R.of(rs[i]), n = p.length / 2; for (let j = 0; j < n; j++) { const q = (j + 1) % n, dx = p[q * 2] - p[j * 2], dz = p[q * 2 + 1] - p[j * 2 + 1], c = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4)); for (let u = 0; u < c; u++) { const X = Math.floor((p[j * 2] + dx * u / c - x0) / CELL), Z = Math.floor((p[j * 2 + 1] + dz * u / c - z0) / CELL); if (X >= 0 && Z >= 0 && X < W && Z < H) a[Z * W + X] = Math.max(a[Z * W + X], h[i]); } } }
  }
  /** Is the line from the camera to x, y, z free of houses and hills, up to `stop` metres before it? */
  free(C, x, y, z, stop) { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), [x0, z0] = this.bounds; for (let s = 9; s < d - stop; s += 4) { const k = s / d, X = Math.floor((C.x + dx * k - x0) / CELL), Z = Math.floor((C.z + dz * k - z0) / CELL); const Y = C.y + (y - C.y) * k; if (this.high[Z * this.W + X] > Y || (s & 7) === 1 && land(C.x + dx * k, C.z + dz * k, 0) > Y + .5) return false; } return true; }
  /** What the camera sees that has a name: [{ id, name, size, x, y, z }], the biggest first. */
  subjects(cam) {
    const out = [], V = this.V, C = cam.position, tan = Math.tan(cam.fov * Math.PI / 360), see = (x, y, z) => { V.set(x, y, z).project(cam); return V.z < 1 && Math.abs(V.x) < .9 && Math.abs(V.y) < .86; };
    const add = (o, size, x, y, z) => { const p = out.find(q => q.id === o.id); if (!p) out.push({ id: o.id, name: named(o), size, x, y, z }); else if (size > p.size) Object.assign(p, { size, x, y, z }); };
    for (const s of SIGHTS) {
      const d = Math.hypot(s.x - C.x, s.z - C.z), size = Math.max(s.h, s.w) / (2 * d * tan); if (size < .1 || d > 1200 || (s.id === 'canal' && !this.season.skating)) continue; const y0 = land(s.x, s.z);
      for (const k of [.45, .75, .2, .95]) { const y = y0 + s.h * k; if (see(s.x, y, s.z) && this.free(C, s.x, y, s.z, s.w + 6)) { add(s, Math.min(size, 1), s.x, y, s.z); break; } }
    }
    const things = [...this.world.fleets, ...this.life.live, ...this.traffic.types.map(t => t.fleet), ...(this.traffic.walkers || [])];
    const one = (k, x, z, y, up) => { const o = KINDS.get(k), h = this.tall[k] || 1.7, dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), size = h / (2 * d * tan); if (d < .8 || d > Math.max(70, h * 24) || size < .045) return; const Y = land(x, z, up) + y + h * .5; if (see(x, Y, z) && this.streets.clear(C.x, C.z, x - dx / d * .8, z - dz / d * .8)) add(o, Math.min(size, 1), x, Y, z); };
    for (const f of things) if (f?.a && KINDS.has(f.id)) for (const L of [f.a.items, f.b?.items || []]) for (const o of L) one(f.id, o.x, o.z, o.y ?? 0, o.up);
    for (const p of this.traffic.people?.p || []) if (p.mode === 'skate') one('skater', p.x, p.z, 0, 0);
    return out.sort((a, b) => b.size - a.size).slice(0, 6);
  }
  /** Takes the picture that is on the screen. */
  snap(cam, canvas) {
    const L = this.subjects(cam), U = this.ui, S = U.saved, fresh = L.filter(s => !S.album[s.id]), c = document.createElement('canvas'); c.width = 280; c.height = 210; const w = canvas.width, h = canvas.height, k = Math.min(w / 4, h / 3), sw = k * 4, sh = k * 3;
    c.getContext('2d').drawImage(canvas, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 280, 210); const url = c.toDataURL('image/jpeg', .72);
    for (const s of fresh) { S.album[s.id] = 1; U.shots[s.id] ||= url; } if (L[0]) { U.shots[L[0].id] = url; U.saveShots(); } U.save(); this.sound.shutter(); return { all: L, fresh, url };
  }

  /** Every moment of the ride. -> something to tell, or null */
  update(dt, t, riding) {
    const p = this.bike.pos, J = this.job; this.beam.material.uniforms.t.value = t; if (!riding) return null;
    if (J) {
      if (!J.on && Math.abs(this.bike.v) > .8) J.on = true; if (J.on) J.t += dt; const d = Math.hypot(J.x - p.x, J.z - p.z); this.ui.goal(J, d, Math.atan2(J.x - p.x, -(J.z - p.z)) - this.bike.camYaw);
      if (!this.bike.skates && (d < 6 || (d < 11 && this.bike.v < 5))) return this.finish();
      if ((J.far = (J.far || 0) + dt) > 4) { J.far = 0; if (this.offRoute(p) > 45) this.route = this.path(p.x, p.z, J.x, J.z) || this.route; }
    }
    if ((this.look -= dt) > 0) return null; this.look = .4; const S = this.ui.saved;
    let s = null, near = 1; for (const q of SIGHTS) { const k = Math.hypot(q.x - p.x, q.z - p.z) / q.r; if (k < near && !S.found.includes(q.id)) { near = k; s = q; } } /* one at a time, so that each can be read */ if (s) { this.look = 7; S.found.push(s.id); this.ui.save(); this.ui.marks(); this.sound.found(); return { title: named(s), text: tr(s.text, s.texte), note: `${S.found.length}${tr(' of ', ' sur ')}${SIGHTS.length} ${tr('sights', 'attraits')}`, long: true }; }
    return null;
  }
  tall = { oc_bus: 3.1, cyclist: 1.7, squirrel: .24, pigeon: .26, gull: .36, traffic_light: 3.6, skater: 1.75 };
}
