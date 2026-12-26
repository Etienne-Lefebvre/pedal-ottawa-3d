// Railings, fences, walls and hedges, where OpenStreetMap has them (next/tools/roadside.py puts them in their place). The Rideau Canal's railing follows photographs: square concrete posts with three black
// pipes, on the concrete edge of the canal's wall. What the others look like follows from their kind: wire mesh, wood, iron bars, a guard rail, concrete, stone. A fence whose kind nobody recorded is wire mesh.
import * as THREE from 'three';
import { phone } from '../lean.js';
import { U } from '../data.js';
import { land, drape } from '../land.js';
import { KERB } from '../ground.js';
import { season } from '../season.js';
import { stairs } from '../ice.js';
import { Shape, masonry } from '../deck-shapes.js';
export const KINDS = ['canal', 'rail', 'mesh', 'wood', 'guard', 'wall', 'stone', 'retaining', 'hedge', 'bars']; // KINDS in next/tools/roadside.py
const CANAL = { every: 2.5, post: .2, h: 1.08, pipes: [.3, .62, .95], r: .03 }, EDGE = [-.4, .2]; // metres; the concrete edge from the water to behind the posts
const SQUARE = 200, SIDES = phone ? 5 : 8;

/** Even points along a flat polyline, at most `step` metres apart and at every sharp corner: [x, z, dx, dz, metres so far]. */
export function posts(p, step) {
  const out = []; let from = 0, S = 0; const put = (a, b) => { let L = 0; for (let k = a + 1; k <= b; k++) L += Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]); if (L < .05) return; const n = Math.max(1, Math.round(L / step)); let k = a + 1, s0 = 0;
    for (let i = out.length ? 1 : 0; i <= n; i++) { const s = L * i / n; for (;;) { const l = Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]); if (s <= s0 + l + 1e-6 || k === b) { const t = l ? (s - s0) / l : 0, dx = l ? (p[k * 2] - p[k * 2 - 2]) / l : 1, dz = l ? (p[k * 2 + 1] - p[k * 2 - 1]) / l : 0; out.push([p[k * 2 - 2] + dx * l * t, p[k * 2 - 1] + dz * l * t, dx, dz, S + s]); break; } s0 += l; k++; } } S += L; };
  const n = p.length / 2; for (let k = 1; k < n - 1; k++) { const ax = p[k * 2] - p[k * 2 - 2], az = p[k * 2 + 1] - p[k * 2 - 1], bx = p[k * 2 + 2] - p[k * 2], bz = p[k * 2 + 3] - p[k * 2 + 1], l = Math.hypot(ax, az) * Math.hypot(bx, bz) || 1; if ((ax * bx + az * bz) / l < .94) { put(from, k); from = k; } } put(from, n - 1); return out;
}
/** A round pipe from a to b. */
export function pipe(s, a, b, r, n = SIDES) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if (L < 1e-3) return; const h = Math.hypot(dx, dz) || 1, ux = -dz / h, uz = dx / h, vx = -dx * dy / h / L, vy = h / L, vz = -dz * dy / h / L, o = s.p.length / 3;
  for (let i = 0; i < n; i++) { const t = i / n * 6.2832, c = Math.cos(t), k = Math.sin(t), X = ux * c + vx * k, Y = vy * k, Z = uz * c + vz * k; for (const [q, u] of [[a, 0], [b, L]]) { s.p.push(q[0] + X * r, q[1] + Y * r, q[2] + Z * r); s.n.push(X, Y, Z); s.u.push(u, i / n * r * 6); } } for (let i = 0; i < n; i++) { const p = o + i * 2, q = o + (i + 1) % n * 2; s.i.push(p, p + 1, q, q, p + 1, q + 1); }
}
/** A wall between two points of the ground: a and b are [x, z, foot, top]. */
export function slab(s, a, b, w, u = 0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, h = w / 2, at = (q, k, y) => [q[0] + nx * k * h, y, q[1] + nz * k * h]; for (const k of [-1, 1]) s.quad(at(a, k, a[2]), at(b, k, b[2]), at(b, k, b[3]), at(a, k, a[3]), [nx * k, 0, nz * k], u); s.quad(at(a, -1, a[3]), at(b, -1, b[3]), at(b, 1, b[3]), at(a, 1, a[3]), [0, 1, 0], u);
  for (const [q, k] of [[a, -1], [b, 1]]) s.quad(at(q, -1, q[2]), at(q, 1, q[2]), at(q, 1, q[3]), at(q, -1, q[3]), [dx / l * k, 0, dz / l * k], 1);
}
/** One concrete post of the canal's railing, its top edges cut off. */
function stone(s, x, z, dx, dz, y, w, H) {
  const c = (h, Y) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [x + dx * a - dz * b, Y, z + dz * a + dx * b]), A = c(w / 2, y - .25), B = c(w / 2, y + H - .035), C = c(w / 2 - .035, y + H);
  for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, a = (A[k][0] + A[q][0]) / 2 - x, b = (A[k][2] + A[q][2]) / 2 - z, l = Math.hypot(a, b); s.quad(A[k], A[q], B[q], B[k], [a / l, 0, b / l], .7); s.quad(B[k], B[q], C[q], C[k], [a / l * .7, .7, b / l * .7], .7); } s.quad(...C, [0, 1, 0], .7);
}
/** Wire mesh or iron bars on a flat sheet: uv is metres along and up. What is thinner than a pixel becomes a veil, so that it doesn't flicker far off. */
export function veil(bars) {
  const m = new THREE.MeshStandardMaterial({ color: bars ? 0x1d2022 : 0x8d9396, roughness: .5, metalness: bars ? .2 : .5, side: THREE.DoubleSide, transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; float thin(float x, float every, float w) { float d = abs(fract(x / every) - .5) * every, f = fwidth(x), b = max(w, f); return smoothstep(b * .5 + f * .6, b * .5 - f * .6, d) * w / b; }').replace('#include <color_fragment>', `#include <color_fragment>
      ${bars ? 'diffuseColor.a *= thin(vC.x, .125, .018);' : 'float g1 = thin(vC.x + vC.y, .078, .0062), g2 = thin(vC.x - vC.y, .078, .0062); diffuseColor.a *= 1. - (1. - g1) * (1. - g2);'} if (diffuseColor.a < .01) discard;`); }; m.customProgramCacheKey = () => 'veil' + !!bars; return m;
}
/** Upright boards, or the leaves of a clipped hedge. */
function grown(noise, hedge) {
  const m = new THREE.MeshStandardMaterial({ color: hedge ? 0x34492a : 0x7a634a, roughness: .95 }); m.onBeforeCompile = s => { s.uniforms.tNoise = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tNoise;').replace('#include <color_fragment>', `#include <color_fragment>
      ${hedge ? 'vec4 n = texture2D(tNoise, vC / 1.3), k = texture2D(tNoise, vC / .31 + .4); diffuseColor.rgb *= .45 + .75 * n.r + .55 * (k.g - .4);' : 'float b = vC.x / .14, f = fwidth(b), jo = smoothstep(.45 - f, .5, abs(fract(b) - .5)) * smoothstep(1.2, .3, f); diffuseColor.rgb *= (.8 + .35 * fract(sin(floor(b) * 41.7) * 437.5)) * (.75 + .4 * texture2D(tNoise, vC * vec2(1.4, .2)).r) * (1. - .6 * jo);'}`); }; m.customProgramCacheKey = () => 'grown' + !!hedge; return m;
}
/** Concrete with its pebbles showing, as the posts by the canal are made of. */
function pebbles(noise) {
  const m = new THREE.MeshStandardMaterial({ color: 0x9d9b94, roughness: .95 }); m.onBeforeCompile = s => { s.uniforms.tNoise = { value: noise }; s.uniforms.uWet = U.uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv; vO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 vO; uniform sampler2D tNoise; uniform float uWet; float peb(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 9., c = 0.; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { vec2 g = vec2(a, b), h = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5), r = g + h - f; float q = dot(r, r); if (q < d) { d = q; c = fract(h.x * 7.3 + h.y * 3.1); } } return (.8 + .34 * c) * mix(.72, 1., smoothstep(.8, .2, d)); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vec2(vC.x + floor(vO.x * 1.3) + vO.z * .37, vC.y) / .013; float f = max(fwidth(q.x), fwidth(q.y)); diffuseColor.rgb *= mix(peb(q), .9, smoothstep(.35, 1.1, f)) * (.85 + .3 * texture2D(tNoise, vO.xz / 7. + vC.yy * .3).r) * mix(1., .66, uWet);`); }; m.customProgramCacheKey = () => 'pebbles'; return m;
}
let MATS; const mats = noise => MATS ??= { post: pebbles(noise), hard: masonry(noise), rock: masonry(noise, true), black: new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: .42, metalness: .2 }), steel: new THREE.MeshStandardMaterial({ color: 0x969c9f, roughness: .4, metalness: .6 }), mesh: veil(false), bars: veil(true), wood: grown(noise, false), hedge: grown(noise, true), gate: new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: .42, metalness: .2 }) };
const FAR = { post: 700, hard: 700, rock: 420, black: 230, steel: 230, mesh: 260, bars: 220, wood: 420, hedge: 500, gate: 230 }, NO_SHADOW = { mesh: 1, bars: 1 };

/** Everything of that kind in one block of the city. S: the rules of the game; first: the block goes up for the first time, and its fences become walls there: nobody rides through one. */
export function* buildFences(sp, noise, group, S, first) {
  const L = sp.lines('fence'), at = sp.get('fenceat'), B = new Map(), M = mats(noise), out = []; if (!L.n) return out; let work = 0;
  const steps = stairs(), open = (x, z, r) => steps.some(s => { const dx = x - s.x, dz = z - s.z, l = dx * s.ux + dz * s.uz; return l > s.wall - 4 && l < s.wall + 3 && Math.abs(dz * s.ux - dx * s.uz) < s.half + r; });
  for (let i = 0; i < L.n; i++) {
    const kind = KINDS[at[i * 2]], H = at[i * 2 + 1] / 10, p = L.of(i); if (first) for (let k = 2; k < p.length; k += 2) S.wall(p[k - 2], p[k - 1], p[k], p[k + 1], 0);
    const on = (x, z) => { const k = Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE); let b = B.get(k); if (!b) { B.set(k, b = {}); for (const m in M) b[m] = new Shape(); } return b; };
    const T = posts(p, { canal: CANAL.every, rail: 2, mesh: 3, wood: 2.4, guard: 2, bars: 2.4 }[kind] || 2); let was = null;
    for (const [n, [x, z, dx, dz, s]] of T.entries()) {
      const b = on(x, z), y = land(x, z, 0) + S.height(x, z, 0), q = [x, y, z], up = (h, o = 0) => [q[0] - dz * o, q[1] + h, q[2] + dx * o], up0 = (h, o = 0) => [was[0] - was[4] * o, was[1] + h, was[2] + was[3] * o]; if (!(++work & 31)) yield;
      if (kind === 'canal') {
        const free = open(x, z, .5), thick = n % 12 === 6; if (!free) stone(b.post, x, z, dx, dz, y + .05, thick ? .3 : CANAL.post, CANAL.h + (thick ? .06 : 0)); if (was) { const mid = open((x + was[0]) / 2, (z + was[2]) / 2, 1) || free || was[5]; for (const h of CANAL.pipes) pipe(mid ? b.gate : b.black, up0(h + .05), up(h + .05), CANAL.r); }
        if (was) { const c = (o, h) => [up0(h, -o), up(h, -o)], [wa, wb] = c(EDGE[0], .05), [la, lb] = c(EDGE[1], .05), [wc, wd] = c(EDGE[0], -.4), [lc, ld] = c(EDGE[1], -.15); b.hard.quad(wa, wb, lb, la, [0, 1, 0], s); b.hard.quad(wc, wd, wb, wa, [-dz, 0, dx], s); b.hard.quad(lc, ld, lb, la, [dz, 0, -dx], s); } was = [x, y, z, dx, dz, free]; continue;
      }
      if (kind === 'rail') { b.black.post(x, z, y - .3, y + H, .05, dx, dz); if (was) for (const h of [H * .5, H - .02]) pipe(b.black, up0(h), up(h), .024, 6); }
      else if (kind === 'mesh') { b.steel.post(x, z, y - .2, y + H + .03, .055, dx, dz); if (was) { b.steel.bar(up0(H - .03), up(H - .03), .035, .035); b.mesh.quad([was[0], was[1] + .03, was[2]], [x, y + .03, z], up(H), up0(H), [-dz, 0, dx], s); } }
      else if (kind === 'bars') { b.black.post(x, z, y - .2, y + H + .06, .06, dx, dz); if (was) { for (const h of [.12, H - .1]) b.black.bar(up0(h), up(h), .035, .035); b.bars.quad(up0(.06), up(.06), up(H), up0(H), [-dz, 0, dx], s); } }
      else if (kind === 'wood') { b.wood.post(x, z, y - .2, y + H + .05, .1, dx, dz); if (was) slab(b.wood, [was[0], was[2], was[1] + .06, was[1] + H], [x, z, y + .06, y + H], .035, s); }
      else if (kind === 'guard') { b.steel.post(x, z, y - .2, y + H - .02, .1, dx, dz); if (was) for (const [h, w, t] of [[H - .3, .13, .11], [H - .19, .1, .05], [H - .11, .13, .11]]) b.steel.bar(up0(h, -.07), up(h, -.07), t, w); }
      else if (kind === 'hedge') { if (was) slab(b.hedge, [was[0], was[2], was[1] - .1, was[1] + H], [x, z, y - .1, y + H], .85, s); }
      else { // walls. One that holds back a slope reaches from its lower side to a hand above the upper one
        const w = kind === 'stone' ? .45 : kind === 'wall' ? .28 : .35, e = [y, land(x - dz * 1.3, z + dx * 1.3, 0) + .12, land(x + dz * 1.3, z - dx * 1.3, 0) + .12], top = kind === 'retaining' ? Math.max(Math.max(...e) + .15, H ? Math.min(...e) + H : -1e9, y + .3) : y + H, foot = Math.min(...e) - .3, me = [x, z, foot, top]; if (was) slab(kind === 'stone' ? b.rock : b.hard, was[6], me, w, s); was = [x, y, z, dx, dz, false, me]; continue;
      }
      was = [x, y, z, dx, dz, false];
    }
  }
  yield; for (const b of B.values()) for (const k in b) { const m = b[k].mesh(M[k]); if (!m) continue; m.geometry.computeBoundingSphere(); m.castShadow = !NO_SHADOW[k]; m.reach = FAR[k]; if (k === 'gate') m.when = () => !season.skating; if (NO_SHADOW[k]) m.renderOrder = 3; group.add(m); out.push(m); } return out; // the railing is open at the stairs while one can skate
}
/** Snow on the paths that nobody clears in winter: OpenStreetMap says which those are, about half of all. Only made when snow lies. */
export function buildSnow(sp, group) {
  const L = sp.lines('snowed'), B = new Map(), mat = SNOW ??= new THREE.MeshStandardMaterial({ color: 0xe3e8ec, roughness: .95 }); if (!L.n) return [];
  for (let i = 0; i < L.n; i++) { const p = L.of(i), n = p.length / 2 - 1, V = []; for (let k = 0; k < n; k++) V.push(new THREE.Vector2(p[k * 2], p[k * 2 + 1])); if (n < 3) continue; const key = Math.floor(p[0] / SQUARE) + ',' + Math.floor(p[1] / SQUARE); let b = B.get(key); if (!b) B.set(key, b = { P: [], I: [] }); const o = b.P.length / 3; for (const v of V) b.P.push(v.x, KERB + DEEP, v.y); for (const [a, c, d] of THREE.ShapeUtils.triangulateShape(V, [])) { const up = (V[c].x - V[a].x) * (V[d].y - V[a].y) - (V[c].y - V[a].y) * (V[d].x - V[a].x) < 0; b.I.push(o + a, o + (up ? c : d), o + (up ? d : c)); } }
  return [...B.values()].map(({ P, I }) => { const g = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(drape(g), mat); m.geometry.computeBoundingSphere(); m.receiveShadow = true; m.matrixAutoUpdate = false; m.reach = 500; m.when = () => season.snow > .15; group.add(m); return m; });
}
let SNOW; const DEEP = .04; // metres of it, trodden down
