// The O-Train: lines 1 and 2 with their tracks, bridges, platforms and overhead line (next/data/trains.z, from tools/fetch-ottawa-trains.py), and the trains of OC Transpo's timetable. A train is where the timetable
// has it at this minute, between two stations it speeds up and brakes as such trains do. Trains are seen, not met: their tracks are fenced off.
// Data: the tracks, platforms and stops, which track has an overhead line, the times. Assumed: where the masts and the piers of the bridges stand, how thick those bridges are, the roofs on the platforms, that line 1 always
// runs two coupled trains, and 24 seconds at a station, which the timetable doesn't tell.
import * as THREE from 'three';
import { openPack, hash } from './data.js';
import { land } from './land.js';
import { deckAt, ground, onClosed, rise } from './deck.js';
const OWN = new Set(['uOttawa', 'Pimisi', 'Bayview', "Tunney's Pasture", 'Lees', 'Hurdman', 'Tremblay', "Dow's Lake / Lac Dow", 'Carleton', 'Corso Italia']); // stations with a model of their own, which brings the roofs (js/landmark-models.js)
const covered = (x, z) => deckAt(x, z) && rise(x, z) < 9 && ground(x, z) < land(x, z, 1) - .01; // under a bridge
import { city } from './clock.js';
import { U } from './kit.js';
import { MAP } from './map.js';
import { Tinted } from './road/play.js';
import { KIND, lengthOf, makeTrain, glow } from './train-cars.js';

const TOP = .37, SLOPE = .035, STEP = 4, STAY = 12, PULL = .95; // metres from the ground to the top of the rails; how fast a track may climb to a bridge; metres between heights; half the seconds at a station; m/s²
const CONCRETE = 0xb4b1a8, STEEL = 0x8f9698, DARK = 0x33383b, YELLOW = 0xd8a513, AREA = MAP.head.g?.area;
const inside = (x, z) => { if (!AREA) return true; let c = false; for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) { const [x0, z0] = AREA[j], [x1, z1] = AREA[i]; if (z1 > z !== z0 > z && x < (x0 - x1) * (z - z1) / (z0 - z1) + x1) c = !c; } return c; };
let D = null; export const openTrains = () => openPack('./data/trains.z').then(p => { D = p.head; }).catch(e => console.warn('no trains', e));

/** A line of points as a way with a height: at(s, out) gives [x, y, z, dx, dz]. kinds: for each piece 0 on the ground, 1 on a bridge, 2 in a tunnel. */
class Track {
  constructor(p, kinds) {
    const n = p.length / 2, S = this.S = [0]; this.p = p; this.kinds = kinds; for (let k = 1; k < n; k++) S.push(S[k - 1] + Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1])); const L = this.L = S[n - 1], m = Math.max(1, Math.ceil(L / STEP)); this.step = L / m; const o = [], Y = [], K = [];
    for (let i = 0; i <= m; i++) { this.on(i * this.step, o); Y.push(ground(o[0], o[2]) + TOP); K.push(this.kindAt(i * this.step)); }
    // what isn't on the ground runs straight from bank to bank. The ground falls before a bridge begins, so its height is the highest of the last metres before it, and the track climbs to it
    const bank = (i, d) => { let y = -1e9; for (let k = 1; k <= 4; k++) { const j = i + d * k; if (j < 0 || j > m || K[j] !== 0) break; y = Math.max(y, Y[j]); } return y; };
    for (let i = 0; i <= m;) { if (!K[i]) { i++; continue; } let j = i; while (j < m && K[j + 1]) j++; let a = bank(i, -1), b = bank(j, 1); if (a < -1e8) a = b; if (b < -1e8) b = a; if (a > -1e8) { for (let k = i; k <= j; k++) Y[k] = a + (b - a) * (j > i ? (k - i) / (j - i) : 0); for (const [from, d, y] of [[i, -1, a], [j, 1, b]]) for (let k = 1; k < 40; k++) { const q = from + d * k; if (q < 0 || q > m || K[q]) break; const v = y - SLOPE * STEP * Math.max(0, k - 4); if (v > Y[q]) Y[q] = v; else if (k > 4) break; } } i = j + 1; }
    this.Y = Y.map((y, i) => { if (K[i]) return y; let s = 0, w = 0; for (let k = -2; k <= 2; k++) if (Y[i + k] !== undefined) { s += Y[i + k] * (3 - Math.abs(k)); w += 3 - Math.abs(k); } return s / w; });
  }
  kindAt(s) { let k = 0; while (k < this.kinds.length - 1 && this.S[k + 1] < s) k++; return this.kinds[k]; }
  on(s, o) { const { S, p } = this, n = S.length; s = Math.max(0, Math.min(this.L, s)); let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, t = (s - S[a]) / l, dx = (p[b * 2] - p[a * 2]) / l, dz = (p[b * 2 + 1] - p[a * 2 + 1]) / l; o[0] = p[a * 2] + dx * l * t; o[2] = p[a * 2 + 1] + dz * l * t; o[3] = dx; o[4] = dz; return o; }
  at(s, o) { this.on(s, o); const v = Math.max(0, Math.min(this.Y.length - 1, s / this.step)), i = Math.min(this.Y.length - 2, Math.floor(v)); o[1] = this.Y[i] + (this.Y[i + 1] - this.Y[i]) * (v - i); return o; }
  /** Metres along it nearest to a point, and how far that is */
  near(x, z) { let best = [1e9, 0]; const { S, p } = this; for (let k = 1; k < S.length; k++) { const ax = p[k * 2 - 2], az = p[k * 2 - 1], dx = p[k * 2] - ax, dz = p[k * 2 + 1] - az, l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best[0]) best = [d, S[k - 1] + Math.sqrt(l) * t]; } return best; }
}
let lines = null, routes = null;
const allTracks = () => lines ??= (D?.tracks || []).map((p, i) => Object.assign(new Track(p, Array(p.length / 2 - 1).fill(D.bridge[i])), { bridge: D.bridge[i], wire: D.wire[i] }));
/** The lines as the trains run. A track on its own doesn't know how its neighbour climbs to a bridge, so every track takes its height from the line that runs on it. */
const allRoutes = () => { if (routes) return routes; routes = (D?.routes || []).map(r => Object.assign(new Track(r.p, r.kind), r)); for (const t of allTracks()) for (let i = 0, o = []; i < t.Y.length; i++) { t.on(i * t.step, o); for (const r of routes) { const [d, s] = r.near(o[0], o[2]); if (d < 1) { t.Y[i] = r.at(s, [])[1]; break; } } } return routes; };

// ---------------------------------------------------------------- along the line, block by block
const box = (s, hex, a, b, w, h) => { s.tone(hex).bar(a, b, w, h); s.fill(); }, post = (s, hex, x, z, a, b, w, dx, dz) => { s.tone(hex).post(x, z, a, b, w, dx, dz); s.fill(); };
let MAT; const mat = () => MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .08, side: THREE.DoubleSide });
let PANE; const pane = () => PANE ??= new THREE.MeshStandardMaterial({ color: 0x9fb4ba, roughness: .06, metalness: .2, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false });
const names = new Map(); function sign(name) { if (names.has(name)) return names.get(name); const c = document.createElement('canvas'); c.width = 512; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#15171a'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#f2f2ee'; g.textBaseline = 'middle'; g.textAlign = 'center'; let z = 50; do g.font = `600 ${z}px Arial, sans-serif`; while (g.measureText(name).width > 480 && --z > 18); g.fillText(name, 256, 43); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25, roughness: .5 }); names.set(name, m); return m; }
/** Is there room for something r metres wide, clear of streets and paths? */
const free = (S, x, z, r) => { for (const g of S.grid.near(x, z, r + 14)) { const [e, ax, az, bx, bz] = S.segs[g]; if (ax === undefined) return true; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < S.w[e] / 2 + r) return false; } return true; };

/** The runs of track in one block for buildRails in road/ways.js: lists of [x, z, dx, dz, height of the rails], and whether they lie on a bridge */
export function railsIn(b) {
  if (!D) return []; allRoutes(); const [x0, z0, x1, z1] = b.box, out = []; for (const t of allTracks()) { const n = Math.max(1, Math.ceil(t.L / 2)); let run = null; for (let i = 0; i < n; i++) { const a = t.at(t.L * i / n, []), c = t.at(t.L * (i + 1) / n, []), mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2; if (mx < x0 || mx >= x1 || mz < z0 || mz >= z1) { run = null; continue; } if (!run) out.push(run = Object.assign([[a[0], a[2], a[3], a[4], a[1]]], { bridge: t.bridge })); run.push([c[0], c[2], c[3], c[4], c[1]]); } } return out; }

/** Bridges, masts and wires, platforms and tunnel mouths in one block. first: whether what is solid has to be told. */
export function* buildLine(b, group, S, first) {
  const out = []; if (!D) return out; const R = allRoutes(), [x0, z0, x1, z1] = b.box, here = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1, T = new Tinted(), W = new Tinted(), G = new Tinted(), boards = [], o = [], q = [];
  for (const t of allTracks()) {
    if (!t.bridge || t.L < 6) continue; yield; const n = Math.max(1, Math.round(t.L / 4)), side = [1, -1].map(k => { t.at(t.L / 2, o); return !allTracks().some(v => v !== t && v.bridge && v.near(o[0] - o[4] * 4 * k, o[2] + o[3] * 4 * k)[0] < 2.4); });
    for (let i = 0; i < n; i++) {
      const a = t.at(t.L * i / n, []), c = t.at(t.L * (i + 1) / n, []); if (!here((a[0] + c[0]) / 2, (a[2] + c[2]) / 2)) continue; const lay = (u, h) => [a, c].map(v => [v[0] - v[4] * u, v[1] + h, v[2] + v[3] * u]), deep = t.L > 40 ? 1.7 : 1.1;
      box(T, CONCRETE, ...lay(0, -.62), 4.3, .3); for (const u of [-1.25, 1.25]) box(T, 0x9c998f, ...lay(u, -.62 - deep), .8, deep);
      [1, -1].forEach((k, j) => { if (!side[j]) return; box(T, CONCRETE, ...lay(k * 2.25, -.7), .3, .75); box(T, STEEL, ...lay(k * 2.25, 1.02), .06, .06); box(T, STEEL, ...lay(k * 2.25, .55), .04, .04); const [p] = lay(k * 2.25, .05); post(T, STEEL, p[0], p[2], p[1], p[1] + 1, .07, a[3], a[4]); });
    }
    const spans = Math.round(t.L / 32); for (let i = 1; i < spans; i++) for (const d of [0, 3, -3, 6, -6, 9, -9, 12, -12]) { t.at(t.L * i / spans + d, o); const y = land(o[0], o[2], 0); if (o[1] - y < 3.2 || deckAt(o[0], o[2])) break; if (!free(S, o[0], o[2], 1.6)) continue; if (here(o[0], o[2])) { const l = [[o[0] + o[4] * 1.7, y - 2, o[2] - o[3] * 1.7], [o[0] - o[4] * 1.7, y - 2, o[2] + o[3] * 1.7]]; box(T, 0xa5a298, ...l, 1.1, o[1] - 2.3 - y + 2); if (first) S.wall(l[0][0], l[0][2], l[1][0], l[1][2], 0); } break; }
  }
  // the overhead line of line 1: a mast between the two tracks every 42 m or so, or one beside each where they part
  const [A, B] = [R.find(r => r.line === '1' && r.p[0] > r.p.at(-2)), R.find(r => r.line === '1' && r.p[0] < r.p.at(-2))];
  if (A && B) {
    yield; const n = Math.round(A.L / 42), over = (x, z, y) => covered(x, z) ? Math.min(y, land(x, z, 1) - 1.5) : y, wire = (V, s0, s1) => { const N = 5; let was = null; for (let k = 0; k <= N; k++) { V.at(s0 + (s1 - s0) * k / N, q); const e = k / N * 2 - 1, p = [over(q[0], q[2], q[1] + 4.88), over(q[0], q[2], q[1] + 5.45 + .75 * e * e)].map(y => [q[0], y, q[2]]); if (was) { box(W, 0x1e2224, was[0], p[0], .028, .028); box(W, 0x1e2224, was[1], p[1], .028, .028); } if (k && k < N) { W.tone(0x1e2224).post(q[0], q[2], p[0][1], p[1][1], .018, q[3], q[4]); W.fill(); } was = p; } };
    for (let i = 0; i < n; i++) {
      const s = A.L * i / n, e = A.L * (i + 1) / n; A.at(s, o); const k = A.kindAt(s), shut = k === 2, [d, sb] = B.near(o[0], o[2]), later = A.kindAt(e) === 2; if (!here(o[0], o[2])) continue; if (!shut && !later) { wire(A, s, e); A.at(e, q); wire(B, sb, B.near(q[0], q[2])[1]); }
      if (shut || !inside(o[0], o[2]) || covered(o[0], o[2])) continue; A.at(s, o); const c = B.at(sb, []), put = (x, z, y, arms) => { post(T, STEEL, x, z, y - 1.2, y + 7.2, .28, o[3], o[4]); for (const [p, yy] of arms) { box(T, STEEL, [x, y + 6.25, z], [p[0], yy + 6.2, p[2]], .07, .07); box(T, STEEL, [x, y + 5.3, z], [p[0], yy + 4.95, p[2]], .06, .06); box(T, STEEL, [x, y + 6.9, z], [(x + p[0]) / 2, y + 6.3, (z + p[2]) / 2], .04, .04); } };
      if (d > 3.2 && d < 6.4) put((o[0] + c[0]) / 2, (o[2] + c[2]) / 2, (o[1] + c[1]) / 2, [[o, o[1]], [c, c[1]]]); else for (const [v, f] of [[o, c], [c, o]]) { let ux = v[0] - f[0], uz = v[2] - f[2]; const l = Math.hypot(ux, uz) || 1, x = v[0] + ux / l * 2.7, z = v[2] + uz / l * 2.7; if (l > 2 && free(S, x, z, .6)) put(x, z, v[1], [[v, v[1]]]); }
    }
  }
  // platforms, as high as the floor of the trains
  for (const [ring, name, , via] of D.platforms) {
    const n = ring.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += ring[k * 2] / n; cz += ring[k * 2 + 1] / n; } if (!here(cx, cz)) continue; yield; let best = null; for (const r of via ? allTracks() : R) { const [d, s] = r.near(cx, cz); if (!best || d < best.d) best = { d, s, r }; } if (!best || best.d > 14) continue;
    const V = best.r, top = V.at(best.s, o)[1] + (via ? .2 : KIND[V.line].floor), f = [o[3], o[4]], P = Array.from({ length: n }, (_, k) => [ring[k * 2], ring[k * 2 + 1]]), turn = P.reduce((s, [x, z], k) => { const [X, Z] = P[(k + 1) % n]; return s + x * Z - X * z; }, 0); if (turn < 0) P.reverse(); const low = Math.min(...P.map(([x, z]) => ground(x, z))), up = top - low > 2.6, foot = up ? top - .7 : low - .4;
    const F = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []); T.tone(0xa9a8a2); for (const t of F) { const at = T.p.length / 3; for (const k of t) { T.p.push(P[k][0], top, P[k][1]); T.n.push(0, 1, 0); T.u.push(P[k][0], P[k][1]); } T.i.push(at, at + 1, at + 2); } T.fill();
    P.forEach(([ax, az], k) => { const [bx, bz] = P[(k + 1) % n], l = Math.hypot(bx - ax, bz - az); if (l < .1) return; const nx = (bz - az) / l, nz = -(bx - ax) / l; for (let m = Math.max(1, Math.round(l / 3)), i = 0; i < m; i++) { const [px, pz, qx, qz] = [i, i + 1].flatMap(j => [ax + (bx - ax) * j / m, az + (bz - az) * j / m]), open = top - ground((px + qx) / 2, (pz + qz) / 2) > 2.4, h = up ? foot : open ? top - .7 : foot /* a path may pass below a platform, as at Pimisi */; T.tone(0x9b9992).quad([px, h, pz], [qx, h, qz], [qx, top, qz], [px, top, pz], [nx, 0, nz]); T.fill(); if (first && !up && !open) S.wall(px, pz, qx, qz, onClosed(px, pz, qx, qz) ? 1 : 0); }
      const d = Math.min(...(via ? allTracks() : R).map(r => r.near((ax + bx) / 2, (az + bz) / 2)[0])); if (l > 6 && d < 2.7) { T.tone(YELLOW).quad([ax - nx * .08, top + .012, az - nz * .08], [bx - nx * .08, top + .012, bz - nz * .08], [bx - nx * .68, top + .012, bz - nz * .68], [ax - nx * .68, top + .012, az - nz * .68], [0, 1, 0]); T.fill(); } });
    if (up) for (let s = -45; s <= 45; s += 15) { const x = cx + f[0] * s, z = cz + f[1] * s; if (P.length && within(P, x, z) && free(S, x, z, 1)) post(T, CONCRETE, x, z, land(x, z, 0) - .3, foot, .9, ...f); }
    // a roof over the middle, on two rows of posts, with panes behind it and the name of the station
    const U1 = P.map(([x, z]) => (x - cx) * f[0] + (z - cz) * f[1]), V1 = P.map(([x, z]) => -(x - cx) * f[1] + (z - cz) * f[0]), u0 = Math.min(...U1), u1 = Math.max(...U1), v0 = Math.min(...V1), v1 = Math.max(...V1), w = Math.min(3.4, v1 - v0 - .9), len = Math.min(34, (u1 - u0) * .5), vm = (v0 + v1) / 2, um = (u0 + u1) / 2, at = (u, v, h) => [cx + f[0] * u - f[1] * v, top + h, cz + f[1] * u + f[0] * v]; if (u1 - u0 < 28 || w < 1.6 || !within(P, ...[at(um, vm, 0)].flatMap(p => [p[0], p[2]]))) continue;
    if (!OWN.has(name)) { const a = um - len / 2, c = um + len / 2; box(T, DARK, at(a - .5, vm, 2.95), at(c + .5, vm, 2.95), w, .2); box(T, 0xc9cccb, at(a - .5, vm, 3.15), at(c + .5, vm, 3.15), w - .3, .05); const m = Math.max(2, Math.round(len / 5.5)); for (let k = 0; k <= m; k++) { const p = at(a + len * k / m, vm, 0); post(T, DARK, p[0], p[2], top, top + 2.95, .2, ...f); } for (let k = 0; k < m; k += 2) { const a1 = a + len * (k + .08) / m, c1 = a + len * (k + .92) / m, P0 = at(a1, vm, .15), P1 = at(c1, vm, .15), P2 = at(c1, vm, 2.4), P3 = at(a1, vm, 2.4); G.quad(P0, P1, P2, P3, [-f[1], 0, f[0]]); box(T, DARK, at(a1, vm, 2.4), at(c1, vm, 2.4), .06, .06); box(T, 0x5d6467, at(a1 + .5, vm + .45, .42), at(c1 - .5, vm + .45, .42), .42, .06); } }
    if (name) for (const u of [um - len / 2 + 2, um + len / 2 - 2]) for (const k of [1, -1]) { const p = at(u, vm + k * .06, 2.68), g = new THREE.PlaneGeometry(2.4, .375); g.rotateY(Math.atan2(-f[1] * k, f[0] * k)); g.translate(...p); boards.push(new THREE.Mesh(g, sign(name.split(' / ')[0]))); }
  }
  // the red ring on its grey pole, beside the entrances
  for (const [x, z] of D.signs || []) {
    if (!here(x, z)) continue; const y = ground(x, z), h = y + 4.15; post(T, 0x9aa1a5, x, z, y - .1, y + 3.75, .13, 1, 0); if (first) S.post(x, z, .12); const N = 24, at = (r, k, d) => [x + Math.cos(k * Math.PI * 2 / N) * r, h + Math.sin(k * Math.PI * 2 / N) * r, z + d];
    for (let k = 0; k < N; k++) { const c = Math.cos((k + .5) * Math.PI * 2 / N), s = Math.sin((k + .5) * Math.PI * 2 / N), R1 = .46, R0 = .17; T.tone(0xc4161c); T.quad(at(R1, k, .13), at(R1, k + 1, .13), at(R0, k + 1, .13), at(R0, k, .13), [0, 0, 1]); T.quad(at(R1, k + 1, -.13), at(R1, k, -.13), at(R0, k, -.13), at(R0, k + 1, -.13), [0, 0, -1]); T.quad(at(R1, k + 1, .05), at(R1, k + 1, .13), at(R1, k, .13), at(R1, k, .05), [c, s, 0]); T.quad(at(R1, k + 1, -.13), at(R1, k + 1, -.05), at(R1, k, -.05), at(R1, k, -.13), [c, s, 0]); T.fill(); T.tone(0xe9e9e6); T.quad(at(R1, k + 1, -.05), at(R1, k + 1, .05), at(R1, k, .05), at(R1, k, -.05), [c, s, 0]); T.quad(at(R0, k, .13), at(R0, k + 1, .13), at(R0, k + 1, -.13), at(R0, k, -.13), [-c, -s, 0]); T.fill(); }
  }
  // where a line goes underground
  for (const r of R) { let s = 0; for (let k = 1; k < r.kind.length; k++) { s = r.S[k]; if ((r.kind[k - 1] === 2) === (r.kind[k] === 2)) continue; r.at(s, o); if (!here(o[0], o[2]) || !inside(o[0], o[2])) continue; const d = r.kind[k] === 2 ? 1 : -1, y = o[1], lay = (u, v, h) => [o[0] + o[3] * d * u - o[4] * v, y + h, o[2] + o[4] * d * u + o[3] * v]; box(T, 0x050606, lay(1.4, -2.2, -.4), lay(1.4, 2.2, -.4), .1, 6.2); box(T, CONCRETE, lay(.6, -2.6, 5.7), lay(.6, 2.6, 5.7), 1.4, 1.1); for (const v of [-2.4, 2.4]) box(T, CONCRETE, lay(0, v, -.6), lay(1.4, v, -.6), .4, 6.4); } }
  const put = (s, m, more) => { const e = s.mesh(m); if (!e) return; e.geometry.computeBoundingSphere(); Object.assign(e, more); group.add(e); out.push(e); }; put(T, mat(), { reach: 900 }); put(W, mat(), { reach: 260, castShadow: false }); put(G, pane(), { reach: 200, castShadow: false, renderOrder: 2 }); for (const m of boards) { m.geometry.computeBoundingSphere(); m.matrixAutoUpdate = false; m.reach = 140; group.add(m); out.push(m); } return out;
}
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

/** Where people may wait on the platforms of a block, for src/people.js: { x, z, yaw, lift: how far the platform is above the ground there }. How many there are is a guess */
export function waiting(b) {
  const out = []; if (!D) return out; const R = allRoutes(), [x0, z0, x1, z1] = b.box, o = [];
  for (const [ring, name, , via] of D.platforms) {
    const n = ring.length / 2, P = Array.from({ length: n }, (_, k) => [ring[k * 2], ring[k * 2 + 1]]), cx = P.reduce((s, q) => s + q[0], 0) / n, cz = P.reduce((s, q) => s + q[1], 0) / n; if (via || cx < x0 || cx >= x1 || cz < z0 || cz >= z1) continue; let best = null; for (const r of R) { const [d, s] = r.near(cx, cz); if (!best || d < best.d) best = { d, s, r }; } if (!best || best.d > 14) continue;
    const top = best.r.at(best.s, o)[1] + KIND[best.r.line].floor, f = [o[3], o[4]]; for (let i = 0; i < 26; i++) { const u = (i - 12.5) * 2.4 + (hash(cx, i) - .5) * 1.6, v = (hash(cz, i) - .5) * 9, x = cx + f[0] * u - f[1] * v, z = cz + f[1] * u + f[0] * v; if (!within(P, x, z)) continue; let d = 1e9, yaw = 0; for (const r of R) { const [e, s] = r.near(x, z); if (e < d) { d = e; r.on(s, o); yaw = Math.atan2(o[0] - x, -(o[2] - z)); } } if (d < 2.5) continue; out.push({ x, z, yaw: yaw + (hash(i, cx) - .5) * .9, lift: top - land(x, z, 0) }); }
  }
  return out;
}
// ---------------------------------------------------------------- the trains
export class Trains {
  constructor(scene) {
    this.scene = scene; this.out = new Map(); this.spare = {}; this.t = 0; this.list = []; if (!D) return; // one of each kind stands far below the ground while the ride loads, so that the graphics card knows its materials
    this.first = [1, 2].map(k => { const cars = makeTrain(k, ''); for (const c of cars) { c.mesh.matrix.setPosition(0, -400, 0); c.mesh.updateMatrixWorld(true); scene.add(c.mesh); } return cars; });
    for (const r of allRoutes()) { r.len = lengthOf(r.line); r.sign = r.to.replace(/ O-Train.*$/, ''); for (const [times, starts] of r.days) { // [arrives, leaves, ...] in seconds after the first station
      const T = r.stops.map(([, s], i) => ({ s: Math.min(r.L - .5, s + r.len / 2), a: times[i * 2] - STAY, d: times[i * 2 + 1] + STAY })), end = T.at(-1).d; for (const from of starts) this.list.push({ r, T, from, end, id: this.list.length }); } }
  }
  /** Metres along its line for the front of a train t seconds after its first station; null before and after */
  where(T, t) { if (t < T[0].a - 20 || t > T.at(-1).d + 20) return null; let i = 0; while (i < T.length - 1 && T[i + 1].a <= t) i++; const a = T[i], b = T[i + 1]; if (t <= a.d || !b) return a.s; const time = b.a - a.d, D = b.s - a.s, k = time * time - 4 * D / PULL, u = t - a.d; if (time < 1) return b.s; if (k <= 0) { const e = u / time; return a.s + D * e * e * (3 - 2 * e); } const v = PULL * (time - Math.sqrt(k)) / 2, r = v / PULL; return a.s + (u < r ? PULL * u * u / 2 : u > time - r ? D - PULL * (time - u) ** 2 / 2 : v * (u - r / 2)); }
  update(dt, eye) {
    if (!this.list.length) return; const now = city.now; if (this.first) { for (const cars of this.first) for (const c of cars) this.scene.remove(c.mesh); this.first = null; }
    if ((this.t -= dt) <= 0) { this.t = .5; const o = []; for (const q of this.list) { let at = null; for (const t of [now - q.from, now + 86400 - q.from]) if (t > -40 && t < q.end + 40) at = this.where(q.T, t); let near = false; if (at !== null) for (const b of [0, q.r.len / 2, q.r.len]) { q.r.at(at - b, o); if (Math.hypot(o[0] - eye.x, o[2] - eye.z) < 1100) near = true; } const v = this.out.get(q.id); if (near && !v) this.show(q); else if (!near && v) this.hide(q, v); } glow(U.uNight.value); }
    const a = [], b = []; for (const v of this.out.values()) { const { q } = v; let t = now - q.from; if (t < -60) t += 86400; const s = this.where(q.T, t); if (s === null) continue; v.s = s;
      for (const c of v.cars) { const f = s - c.from, e = s - c.to; if (e < 0 || q.r.kindAt(f) === 2 && q.r.kindAt(e) === 2) { c.mesh.visible = false; continue; } q.r.at(f, a); q.r.at(e, b); if (!inside(a[0], a[2]) && !inside(b[0], b[2])) { c.mesh.visible = false; continue; } c.mesh.visible = true; const [p, d] = c.turned ? [a, b] : [b, a], x = d[0] - p[0], y = d[1] - p[1], z = d[2] - p[2], l = Math.hypot(x, y, z) || 1, h = Math.hypot(x, z) || 1, L = c.to - c.from, m = c.mesh.matrix.elements; m[0] = z / h; m[1] = 0; m[2] = -x / h; m[4] = -x * y / h / l; m[5] = h / l; m[6] = -z * y / h / l; m[8] = x / L; m[9] = y / L; m[10] = z / L; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; c.mesh.updateMatrixWorld(true); } }
  }
  /** For src/sound/ears.js: of each train near by the place closest to the listener, and its speed */
  heard(x, z) { const o = []; for (const v of this.out.values()) { if (v.s === undefined) continue; const e = v.ear ??= { x: 0, z: 0, v: 0 }, t = performance.now() / 1000; let d = 1e9; for (const c of v.cars) if (c.mesh.visible) { const m = c.mesh.matrix.elements, u = Math.hypot(m[12] - x, m[14] - z); if (u < d) { d = u; e.x = m[12]; e.z = m[14]; } } if (v.heardAt !== undefined && t > v.heardAt) { const s = Math.abs(v.s - v.heardS) / (t - v.heardAt); e.v += (Math.min(s, 30) - e.v) * .6; } v.heardAt = t; v.heardS = v.s; if (d < 200) o.push(e); } return o; }
  show(q) { const key = q.r.line + q.r.sign, cars = (this.spare[key] ??= []).pop() || makeTrain(+q.r.line, q.r.sign); for (const c of cars) { c.mesh.visible = false; this.scene.add(c.mesh); } this.out.set(q.id, { q, cars, key }); }
  hide(q, v) { for (const c of v.cars) this.scene.remove(c.mesh); this.spare[v.key].push(v.cars); this.out.delete(q.id); }
}
