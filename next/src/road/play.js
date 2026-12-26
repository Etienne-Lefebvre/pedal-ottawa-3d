// Sports fields, playgrounds and open roofs (next/tools/fields.py places them). Where a field lies, its sport and its surface are OpenStreetMap's, its lines, nets, hoops and goals have the sizes the rules give.
// Assumed: what stands in a playground (nobody recorded it), the colours, which end of a small basketball court has the hoop, and how many posts carry a roof.
import * as THREE from 'three';
import { hash } from '../data.js';
import { land } from '../land.js';
import { season } from '../season.js';
import { Shape } from '../deck-shapes.js';
import { WHITE } from './paint.js';
import { pipe, veil } from './fences.js';
export const KINDS = ['', 'tennis', 'pickleball', 'basketball', 'halfcourt', 'soccer', 'football', 'baseball', 'volleyball', 'playground', 'roof', 'badminton', 'posts',
  'hydrant', 'flagpole', 'postbox', 'mailboxes', 'board', 'liftgate', 'charger', 'pool', 'splash', 'flowers', 'fountain', 'bleachers', 'figure', 'bust', 'cross', 'slab', 'boulder', 'hump', 'dock', 'boat', 'floodlight', 'mast', 'chimney']; // KINDS in next/tools/fields.py
const LIME = [158, 158, 150], TAU = Math.PI * 2;

/** A court's own axes: at(u, v) is u metres along from its middle and v across. */
function frame(p) { const dx = p[2] - p[0], dz = p[3] - p[1], L = Math.hypot(dx, dz) || 1, x = (p[0] + p[2]) / 2, z = (p[1] + p[3]) / 2, a = dx / L, b = dz / L; return { L, a, b, at: (u, v) => [x + a * u - b * v, z + b * u + a * v] }; }
/** Half the length and width of a soccer field, and how much smaller than a full one it is */
const pitch = (L, W) => { const l = L / 2 - .4, w = W / 2 - .4; return [l, w, Math.min(1, w / 32, l / 50)]; };

/** The lines of every field in a block. */
export function paintCourts(P, sp, S) {
  const C = sp.lines('court'), at = sp.get('courtat'); if (!C?.n) return; const was = P.lift; P.up = 0;
  for (let i = 0; i < C.n; i++) {
    const kind = KINDS[at[i * 3]], W = at[i * 3 + 1] / 10, more = at[i * 3 + 2], p = C.of(i); if (kind === 'playground' || kind === 'roof' || at[i * 3] > 11) continue; const { L, at: q } = frame(p), m = q(0, 0); P.lift = S.height(m[0], m[1], 0) + .006;
    // a line is cut into pieces of 6 m, which follow the ground
    const line = (u, v, U, V, w = .05, c = WHITE, wear = .22) => { const n = Math.max(1, Math.ceil(Math.hypot(U - u, V - v) / 6)); for (let k = 0; k < n; k++) P.bar(...q(u + (U - u) * k / n, v + (V - v) * k / n), ...q(u + (U - u) * (k + 1) / n, v + (V - v) * (k + 1) / n), w, c, wear); };
    const box = (u, v, U, V, w, c, wear) => { line(u, v, U, v, w, c, wear); line(U, v, U, V, w, c, wear); line(U, V, u, V, w, c, wear); line(u, V, u, v, w, c, wear); }, arc = (u, v, r, from, to, w, c, wear) => { const n = Math.max(4, Math.ceil(Math.abs(to - from) * Math.max(3, r) / 1.6)), f = []; for (let k = 0; k <= n; k++) { const t = from + (to - from) * k / n; f.push(...q(u + Math.cos(t) * r, v + Math.sin(t) * r)); } P.line(f, 0, w, c, wear); };
    if (kind === 'tennis') { const l = 11.885, w = 5.485, s = 4.115; box(-l, -w, l, w, .06); line(-l, -s, l, -s); line(-l, s, l, s); line(-6.4, -s, -6.4, s); line(6.4, -s, 6.4, s); line(-6.4, 0, 6.4, 0); line(-l, 0, -l + .2, 0); line(l, 0, l - .2, 0); }
    else if (kind === 'pickleball') { const l = 6.705, w = 3.05; box(-l, -w, l, w); for (const s of [-1, 1]) { line(s * 2.13, -w, s * 2.13, w); line(s * 2.13, 0, s * l, 0); } }
    else if (kind === 'badminton') { const l = 6.7, w = 3.05; box(-l, -w, l, w, .04); line(-l, -2.59, l, -2.59, .04); line(-l, 2.59, l, 2.59, .04); for (const s of [-1, 1]) { line(s * 1.98, -w, s * 1.98, w, .04); line(s * 1.98, 0, s * l, 0, .04); } }
    else if (kind === 'basketball' || kind === 'halfcourt') { const l = L / 2, w = W / 2, ends = kind === 'halfcourt' ? [1] : [-1, 1]; box(-l, -w, l, w); if (ends.length > 1) { line(0, -w, 0, w); if (w > 2.4) arc(0, 0, 1.8, 0, TAU, .05); }
      for (const s of ends) { const key = Math.min(2.45, w * .6), r = Math.min(6.75, w - .6), h = l - 1.575; line(s * l, -key, s * (l - 5.8), -key); line(s * l, key, s * (l - 5.8), key); line(s * (l - 5.8), -key, s * (l - 5.8), key); if (key > 1.8) arc(s * (l - 5.8), 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, .05); if (r > 4.5) { arc(s * h, 0, r, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, .05); line(s * h, -r, s * l, -r); line(s * h, r, s * l, r); } } }
    else if (kind === 'soccer') { const [l, w, k] = pitch(L, W), c = LIME, a = .3, d = .1; box(-l, -w, l, w, d, c, a); line(0, -w, 0, w, d, c, a); arc(0, 0, 9.15 * k, 0, TAU, d, c, a); for (const s of [-1, 1]) { const x = 16.5 * k, y = 20.16 * k, X = 5.5 * k, Y = 9.16 * k; line(s * l, -y, s * (l - x), -y, d, c, a); line(s * l, y, s * (l - x), y, d, c, a); line(s * (l - x), -y, s * (l - x), y, d, c, a); if (k > .6) { line(s * l, -Y, s * (l - X), -Y, d, c, a); line(s * l, Y, s * (l - X), Y, d, c, a); line(s * (l - X), -Y, s * (l - X), Y, d, c, a); const t = Math.acos(5.5 / 9.15); arc(s * (l - 11 * k), 0, 9.15 * k, (s > 0 ? Math.PI : 0) - t, (s > 0 ? Math.PI : 0) + t, d, c, a); } } }
    else if (kind === 'football') { const l = L / 2 - .4, w = W / 2 - .4, goal = Math.min(l - 6, 50.3), c = LIME; box(-l, -w, l, w, .15, c, .28); for (let u = -Math.floor(goal / 4.572) * 4.572; u <= goal + .1; u += 4.572) line(u, -w, u, w, .1, c, .3); for (const s of [-1, 1]) line(s * goal, -w, s * goal, w, .14, c, .25); }
    else if (kind === 'baseball') { const [hx, hz] = p, D = Math.hypot(p[2] - hx, p[3] - hz), a = (p[2] - hx) / D, b = (p[3] - hz) / D, h = Math.SQRT1_2, B = W; for (const s of [-1, 1]) { const x = (a - s * b) * h, z = (b + s * a) * h; P.bar(hx + x * .5, hz + z * .5, hx + x * B * 1.35, hz + z * B * 1.35, .09, LIME, .3); P.mark(hx + x * B, hz + z * B, x, z, .42, .42, WHITE, .1); } P.mark(p[2], p[3], a * h - b * h, b * h + a * h, .42, .42, WHITE, .1); P.mark(hx, hz, a, b, .45, .45, WHITE, .1); P.mark(hx + a * B * .665, hz + b * B * .665, -b, a, .6, .15, WHITE, .1); }
  }
  P.lift = was;
}

/** Shapes that carry a colour in every corner: one mesh for everything that stands on the fields of a block. */
export class Tinted extends Shape { constructor() { super(); this.c = []; this.tint = [1, 1, 1]; }
  tone(hex) { const c = new THREE.Color(hex); this.tint = [c.r, c.g, c.b]; return this; }
  fill() { while (this.c.length < this.p.length) this.c.push(...this.tint); return this; }
  mesh(m) { const o = super.mesh(m); if (o) o.geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.fill().c, 3)); return o; } }
let M; const mats = () => M ||= { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, side: THREE.DoubleSide }), net: veil(false), pane: new THREE.MeshStandardMaterial({ color: 0x9fb4ba, roughness: .06, metalness: .2, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }) };
const STEEL = 0xa9aeb0, DARK = 0x2b2f31, WHITEN = 0xe9e9e4, BRIGHT = [0x2f6db3, 0xc23b2c, 0xd9a21b, 0x3b8b4a, 0x7a4b9d], WOOD = 0x9a7a53;

/** Nets, hoops, goals, playground things and roofs of a block. */
export function* buildPlay(sp, noise, group, S, first) {
  const C = sp.lines('court'), at = sp.get('courtat'), out = []; if (!C?.n) return out; const T = new Tinted(), N = new Tinted(), net = new Shape(), nets = new Shape(), glass = new Shape(), y = (x, z) => land(x, z, 0) + S.height(x, z, 0); // T, net: always there; N, nets: taken down for the winter
  const rod = (s, hex, a, b, r) => { s.tone(hex); pipe(s, a, b, r, 6); s.fill(); }, post = (s, hex, x, z, a, b, w, dx, dz) => { s.tone(hex).post(x, z, a, b, w, dx, dz); s.fill(); }, beam = (s, hex, a, b, w, h) => { s.tone(hex).bar(a, b, w, h); s.fill(); };
  for (let i = 0; i < C.n; i++) {
    yield; const kind = KINDS[at[i * 3]], W = at[i * 3 + 1] / 10, more = at[i * 3 + 2], p = C.of(i);
    if (kind === 'roof') { roof(T, p, W, more === 1, y); if (more === 2) panes(p, W, { T, net: glass, y, beam, post, S, first }); continue; }
    if (kind === 'posts') { for (let k = 0; k < p.length; k += 2) { const g = y(p[k], p[k + 1]); post(T, more ? 0xc9c9c4 : 0x5c6163, p[k], p[k + 1], g - .3, g + W - .2, more ? .3 : .11); if (first) S.post(p[k], p[k + 1], more ? .3 : .12, 0); } if (more === 2) pumps(p, { T, y, beam, S, first }); continue; }
    if (kind === 'playground') { yard(T, net, p, i, y, { rod, post, beam }); continue; } if (at[i * 3] > 12) continue; /* the rest is in things.js */
    const { L, a, b, at: q } = frame(p);
    /** A net across the middle: half its length, its height, how far it hangs above the ground */
    const across = (half, h, foot, r = .04) => { const [ax, az] = q(0, -half), [bx, bz] = q(0, half), A = y(ax, az), B = y(bx, bz); rod(N, DARK, [ax, A, az], [ax, A + h + .05, az], r); rod(N, DARK, [bx, B, bz], [bx, B + h + .05, bz], r); nets.quad([ax, A + foot, az], [bx, B + foot, bz], [bx, B + h, bz], [ax, A + h, az], [a, 0, b]); beam(N, WHITEN, [ax, A + h - .05, az], [bx, B + h - .05, bz], .02, .06); };
    if (kind === 'tennis') across(6.4, 1.0, .03); else if (kind === 'pickleball') across(3.35, .9, .03, .03); else if (kind === 'badminton') across(3.05, 1.55, .8, .03); else if (kind === 'volleyball') across(5, 2.4, 1.4, .05);
    else if (kind === 'basketball' || kind === 'halfcourt') for (const s of kind === 'halfcourt' ? [1] : [-1, 1]) {
      const l = L / 2, [fx, fz] = q(s * (l + .35), 0), g = y(fx, fz), u = (d, v, h) => { const [x, z] = q(s * (l - d), v); return [x, g + h, z]; }; rod(T, STEEL, [fx, g - .2, fz], [fx, g + 3.1, fz], .07); rod(T, STEEL, [fx, g + 2.9, fz], u(1.2, 0, 3.35), .045); const c = [u(1.2, -.9, 2.9), u(1.2, .9, 2.9), u(1.2, .9, 3.95), u(1.2, -.9, 3.95)], d = c.map(([x, Y, z]) => [x + a * s * .04, Y, z + b * s * .04]); T.tone(WHITEN); T.quad(...c, [-a * s, 0, -b * s]); T.quad(...d, [a * s, 0, b * s]); T.fill();
      let was = null; for (let k = 0; k <= 10; k++) { const t = k / 10 * TAU, e = u(1.575 + Math.cos(t) * .23, Math.sin(t) * .23, 3.05); if (was) { rod(T, 0xc4481c, was, e, .012); net.quad([was[0], was[1] - .42, was[2]], [e[0], e[1] - .42, e[2]], e, was, [Math.cos(t), 0, Math.sin(t)]); } was = e; } }
    else if (kind === 'soccer') { const [l, , k] = pitch(L, W), w = Math.max(1.8, 3.66 * Math.min(1, k * 1.1)), h = w > 3 ? 2.44 : 2; for (const s of [-1, 1]) goal(N, nets, u => u, (u, v) => q(s * (l + u), v), w, h, y, rod); }
    else if (kind === 'football') { const goal = Math.min(L / 2 - 6.4, 50.3); for (const s of [-1, 1]) { const [fx, fz] = q(s * (goal + 1.8), 0), g = y(fx, fz), u = (v, h) => { const [x, z] = q(s * goal, v); return [x, g + h, z]; }; rod(T, 0xd8b21c, [fx, g - .3, fz], [fx, g + 2.6, fz], .09); rod(T, 0xd8b21c, [fx, g + 2.6, fz], u(0, 3.05), .08); rod(T, 0xd8b21c, u(-2.82, 3.05), u(2.82, 3.05), .06); for (const v of [-2.82, 2.82]) rod(T, 0xd8b21c, u(v, 3.05), u(v, 9.1), .05); } }
  }
  const m = mats(), put = (s, k, o = {}) => { const g = s.mesh(m[k]); if (!g) return; if (k === 'net') { g.castShadow = false; g.renderOrder = 2; } g.geometry.computeBoundingSphere(); g.reach = 420; Object.assign(g, o); group.add(g); out.push(g); }, summer = { when: () => season.snow < .15 };
  put(T, 'solid', { reach: 700 }); put(net, 'net'); put(N, 'solid', summer); put(nets, 'net', summer); put(glass, 'pane', { reach: 220 }); return out;
}

/** A soccer goal: two posts, the bar, and the net behind it. at(u, v): u behind the goal line, v along it */
function goal(s, nets, _, at, w, h, y, rod) {
  const [mx, mz] = at(0, 0), g = y(mx, mz), P = (u, v, k) => { const [x, z] = at(u, v); return [x, g + k, z]; }, deep = h * .75, top = .8; for (const v of [-w, w]) { rod(s, WHITEN, P(0, v, -.1), P(0, v, h), .06); rod(s, WHITEN, P(0, v, h), P(top, v, h), .025); rod(s, WHITEN, P(top, v, h), P(deep, v, 0), .025); nets.quad(P(0, v, 0), P(deep, v, 0), P(top, v, h), P(0, v, h), dirOf(P(0, 0, 0), P(0, v, 0))); }
  rod(s, WHITEN, P(0, -w, h), P(0, w, h), .06); const back = dirOf(P(0, 0, 0), P(1, 0, 0)); nets.quad(P(deep, -w, 0), P(deep, w, 0), P(top, w, h), P(top, -w, h), back); nets.quad(P(0, -w, h), P(0, w, h), P(top, w, h), P(top, -w, h), [0, 1, 0]);
}
const dirOf = (a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; };

/** A flat roof on its outline: its edge a band, white over gas pumps, dark grey elsewhere. */
function roof(T, p, H, fuel, y) {
  const n = p.length / 2, deep = fuel ? .9 : n && H < 3.4 ? .16 : .4; let g = 0; for (let k = 0; k < n; k++) g += y(p[k * 2], p[k * 2 + 1]) / n; const top = g + H, foot = top - deep; let turn = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; turn += p[k * 2] * p[j * 2 + 1] - p[j * 2] * p[k * 2 + 1]; } const w = Math.sign(turn) || 1;
  T.tone(fuel ? 0xe4e4df : 0x6d7274); for (let k = 0; k < n; k++) { const j = (k + 1) % n, ax = p[k * 2], az = p[k * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], l = Math.hypot(bx - ax, bz - az) || 1; T.quad([ax, foot, az], [bx, foot, bz], [bx, top, bz], [ax, top, az], [(bz - az) / l * w, 0, -(bx - ax) / l * w]); } T.fill();
  const flat = []; for (let k = 0; k < n; k++) flat.push(new THREE.Vector2(p[k * 2], p[k * 2 + 1])); const f = THREE.ShapeUtils.triangulateShape(flat, []); for (const [Y, ny, hex] of [[top, 1, 0x8d9091], [foot, -1, fuel ? 0xf0f0ea : 0x9b9d9c]]) { T.tone(hex); const o = T.p.length / 3; for (const v of flat) { T.p.push(v.x, Y, v.y); T.n.push(0, ny, 0); T.u.push(v.x, v.y); } for (const [a, b, c] of f) { const up = (flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[b].y - flat[a].y) * (flat[c].x - flat[a].x) < 0; if (up === ny > 0) T.i.push(o + a, o + b, o + c); else T.i.push(o + a, o + c, o + b); } T.fill(); }
}

/** What usually stands in a playground: a tower with a slide, swings, and where there's room a second tower and a climbing frame. */
function yard(T, net, p, seed, y, { rod, post, beam }) {
  const n = p.length / 2, inside = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; }, edge = (x, z) => { let d = 1e9; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[j * 2], az = p[j * 2 + 1], dx = p[i * 2] - ax, dz = p[i * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return inside(x, z) ? d : -d; };
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, long = 0, yaw = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); if (l > long) { long = l; yaw = Math.atan2(p[j * 2 + 1] - p[i * 2 + 1], p[j * 2] - p[i * 2]); } x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); z0 = Math.min(z0, p[i * 2 + 1]); z1 = Math.max(z1, p[i * 2 + 1]); }
  const spots = [], step = Math.max(1, Math.max(x1 - x0, z1 - z0) / 24), key = Math.round(p[0] * 7 + p[1] * 13), hue = k => BRIGHT[Math.floor(hash(key, 81 + k) * BRIGHT.length)], place = r => { let best = null, far = r; for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) { const d = Math.min(edge(x, z), ...spots.map(s => Math.hypot(s[0] - x, s[1] - z) - s[2])); if (d > far) { far = d; best = [x, z, r]; } } if (best) spots.push(best); return best; };
  const tools = (s, turn) => { const c = Math.cos(yaw + turn), k = Math.sin(yaw + turn), g = y(s[0], s[1]); return { c, k, g, at: (u, v, h = 0) => [s[0] + c * u - k * v, g + h, s[1] + k * u + c * v] }; };
  const tower = (s, turn, H) => { const { c, k, at } = tools(s, turn), a = hue(1), b = hue(2), r = .75; for (const [u, v] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { const q = at(u, v); post(T, a, q[0], q[2], q[1] - .2, q[1] + H + 1.9, .11, c, k); }
    beam(T, 0x6b6f70, at(-r, 0, H - .08), at(r, 0, H - .08), r * 2, .08); T.tone(b); const e = r + .35, A = [at(-e, -e, H + 1.9), at(e, -e, H + 1.9), at(e, e, H + 1.9), at(-e, e, H + 1.9)], tip = at(0, 0, H + 2.75); for (let i = 0; i < 4; i++) { const m = A[i], o = A[(i + 1) % 4], nx = (m[0] + o[0]) / 2 - s[0], nz = (m[2] + o[2]) / 2 - s[1], l = Math.hypot(nx, nz); T.quad(m, o, tip, tip, [nx / l * .6, .8, nz / l * .6]); } T.fill();
    for (const v of [-r, r]) beam(T, b, at(-r, v, H + .1), at(r, v, H + .1), .04, .6); // the slide goes down one way, a ladder the other
    T.tone(hue(3)); const S0 = [at(r, -.28, H), at(r, .28, H)], S1 = [at(r + H * 1.35, -.28, .28), at(r + H * 1.35, .28, .28)], S2 = [at(r + H * 1.35 + .5, -.28, .25), at(r + H * 1.35 + .5, .28, .25)]; T.quad(S0[0], S0[1], S1[1], S1[0], [c * .6, .8, k * .6]); T.quad(S1[0], S1[1], S2[1], S2[0], [0, 1, 0]); T.fill(); for (const v of [-.3, .3]) beam(T, hue(3), at(r, v, H - .02), at(r + H * 1.35, v, .26), .05, .2);
    for (const v of [-.3, .3]) rod(T, STEEL, at(-r - .5, v), at(-r, v, H + .7), .025); for (let h = .3; h < H; h += .3) rod(T, STEEL, at(-r - .5 + h / (H + .7) * .5, -.3, h), at(-r - .5 + h / (H + .7) * .5, .3, h), .018); };
  const swings = (s, turn) => { const { at } = tools(s, turn), H = 2.4, w = 2.3, hex = hue(4); rod(T, hex, at(-w, 0, H), at(w, 0, H), .045); for (const u of [-w, w]) for (const v of [-1.1, 1.1]) rod(T, hex, at(u, v, -.1), at(u, 0, H), .04); for (const u of [-1.35, -.45, .55, 1.45]) { for (const o of [-.22, .22]) rod(T, DARK, at(u + o, 0, H), at(u + o, .05, .55), .008); beam(T, DARK, at(u - .22, .05, .52), at(u + .22, .05, .52), .17, .035); } };
  const dome = s => { const { at } = tools(s, 0), r = 1.6, hex = hue(5); for (let k = 0; k < 6; k++) { const t = k / 6 * TAU, e = (k + 1) / 6 * TAU; let was = null; for (let j = 0; j <= 3; j++) { const f = j / 3 * Math.PI / 2, q = at(Math.cos(t) * Math.cos(f) * r, Math.sin(t) * Math.cos(f) * r, Math.sin(f) * r); if (was) rod(T, hex, was, q, .022); if (j < 3) rod(T, hex, q, at(Math.cos(e) * Math.cos(f) * r, Math.sin(e) * Math.cos(f) * r, Math.sin(f) * r), .022); was = q; } } };
  let s = place(2.1); if (!s) { s = place(1.2); if (s) dome([s[0], s[1], s[2]]); return; } tower(s, hash(key, 3) < .5 ? 0 : Math.PI, 1.3 + hash(key, 5) * .5); if (s = place(2.4)) swings(s, hash(key, 7) < .5 ? 0 : Math.PI / 2); if (s = place(2.9)) tower(s, Math.PI / 2, 1.1); if (s = place(1.9)) dome(s);
}

/** The islands with the pumps, between the posts of a gas station's roof. Nobody recorded them: that there is one between every two posts, and how they look, is assumed. */
function pumps(p, { T, y, beam, S, first }) {
  const L = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1, a = (p[2] - p[0]) / L, b = (p[3] - p[1]) / L;
  for (let k = 0; k + 3 < p.length; k += 2) {
    const l = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]); if (l < 3 || ((p[k + 2] - p[k]) * a + (p[k + 3] - p[k + 1]) * b) / l < .98) continue; // (on to the next row)
    const x = (p[k] + p[k + 2]) / 2, z = (p[k + 1] + p[k + 3]) / 2, g = y(x, z), at = (u, v, h) => [x + a * u - b * v, g + h, z + b * u + a * v], half = Math.min(2, l / 2 - .6);
    beam(T, 0xb7b6ae, at(-half, 0, -.1), at(half, 0, -.1), 1.1, .26);
    for (const u of half > 1.6 ? [-.9, .9] : [0]) {
      beam(T, 0xe3e4e1, at(u - .42, 0, .16), at(u + .42, 0, .16), .5, 1.25); beam(T, 0x2f3437, at(u - .42, 0, 1.41), at(u + .42, 0, 1.41), .52, .34); beam(T, 0xc33a2c, at(u - .42, 0, 1.75), at(u + .42, 0, 1.75), .54, .12);
      for (const v of [-.256, .256]) { beam(T, 0x1d2022, at(u - .3, v, .95), at(u + .3, v, .95), .02, .3); for (const e of [-.34, .34]) beam(T, 0x22262a, at(u + e - .03, v * 1.12, .45), at(u + e + .03, v * 1.12, .45), .05, .75); }
      if (first) S.post(...[at(u, 0, 0)].flatMap(q => [q[0], q[2]]), .45, 0);
    }
  }
}

/** The glass walls of a shelter at a stop, with a gap to walk in through in its longest side, and a bench. That side, the frames and the bench are assumed. */
function panes(p, H, { T, net, y, beam, post, S, first }) {
  const n = p.length / 2, at = k => [p[k % n * 2], p[k % n * 2 + 1]], L = Array.from({ length: n }, (_, k) => Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1])), door = L.indexOf(Math.max(...L)); let cx = 0, cz = 0, g = 0; for (let k = 0; k < n; k++) { cx += at(k)[0] / n; cz += at(k)[1] / n; g += y(...at(k)) / n; }
  const inner = ([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return [x - (x - cx) / l * .14, z - (z - cz) / l * .14]; };
  for (let k = 0; k < n; k++) {
    const a = inner(at(k)), b = inner(at(k + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, runs = k === door ? [[0, l / 2 - .8], [l / 2 + .8, l]] : [[0, l]]; post(T, 0x2c3133, ...a, g - .1, g + H - .1, .09, dx, dz);
    for (const [s0, s1] of runs) { if (s1 - s0 < .2) continue; const P = [a[0] + dx * s0, a[1] + dz * s0], Q = [a[0] + dx * s1, a[1] + dz * s1]; net.quad([P[0], g + .18, P[1]], [Q[0], g + .18, Q[1]], [Q[0], g + H - .25, Q[1]], [P[0], g + H - .25, P[1]], [-dz, 0, dx]); for (const h of [.12, H - .28]) beam(T, 0x2c3133, [P[0], g + h, P[1]], [Q[0], g + h, Q[1]], .06, .06); const m = Math.floor((s1 - s0) / 1.6); for (let i = 1; i <= m; i++) { const s = s0 + (s1 - s0) * i / (m + 1); post(T, 0x2c3133, a[0] + dx * s, a[1] + dz * s, g + .1, g + H - .25, .05, dx, dz); } for (const q of [P, Q]) if (k === door) post(T, 0x2c3133, ...q, g - .1, g + H - .1, .07, dx, dz); if (first) S.wall(...P, ...Q, 0); }
  }
  const o = (door + (n >> 1)) % n, a = inner(at(o)), b = inner(at(o + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1.6) { let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; } const e = .5 / l, q = t => [a[0] + (b[0] - a[0]) * t + nx * .4, g + .42, a[1] + (b[1] - a[1]) * t + nz * .4]; beam(T, 0x6b7275, q(e), q(1 - e), .38, .06); for (const t of [e + .06, 1 - e - .06]) { const [x, , z] = q(t); post(T, 0x2c3133, x, z, g - .05, g + .42, .07, 1, 0); } }
}
