// What a bridge looks like: its underside, its edges with a railing or a stone wall, the walls it stands on at both ends, and its piers. Where the bridges are is in deck.js.
import * as THREE from 'three';
import { U } from './data.js';
import { land, lean, on } from './land.js';
import { alongRims, midway, opening, allDecks, footLines, need, passes, isBare, piers, rise, deckAt, within, RAIL, STEP } from './deck.js'; import { across } from './pavement.js';
const FOOT = .32, WIDE = .3; // the concrete curb under a railing: how high above the deck, how wide

/** Keeps the part of a shape where f(x, z) > 0, with everything attached to its corners. */
export function clip(g, f, ox = 0, oz = 0) {
  const P = g.attributes.position.array, A = Object.entries(g.attributes), I = g.index.array, m = P.length / 3, h = new Float32Array(m), more = A.map(() => []), keep = []; for (let i = 0; i < m; i++) h[i] = f(P[i * 3] + ox, P[i * 3 + 2] + oz); let n = m, hit = false;
  for (let i = 0; i < I.length; i += 3) { const T = [I[i], I[i + 1], I[i + 2]]; if (T.every(k => h[k] > 0)) { keep.push(...T); continue; } hit = true; if (T.every(k => h[k] <= 0)) continue; const out = [];
    for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if (h[a] > 0) out.push(a); if (h[a] > 0 !== h[b] > 0) { const t = h[a] / (h[a] - h[b]); A.forEach(([, q], j) => { const w = q.itemSize; for (let c = 0; c < w; c++) { const v = q.array[a * w + c] * (1 - t) + q.array[b * w + c] * t; more[j].push(q.array instanceof Float32Array ? v : Math.round(v)); } }); out.push(n++); } } for (let k = 1; k + 1 < out.length; k++) keep.push(out[0], out[k], out[k + 1]); }
  if (!hit) return g; if (!keep.length) return null; const o = new THREE.BufferGeometry(); A.forEach(([k, q], j) => { const d = new q.array.constructor(n * q.itemSize); d.set(q.array); d.set(more[j], m * q.itemSize); o.setAttribute(k, new THREE.BufferAttribute(d, q.itemSize, q.normalized)); }); o.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1)); return o;
}
/** The ground under the bridges, without what lies behind the walls they stand on. */
export const clear = (g, ox = 0, oz = 0) => clip(g, (x, z) => { const n = deckAt(x, z) || deckAt(x + .05, z) || deckAt(x - .05, z) || deckAt(x, z + .05) || deckAt(x, z - .05); return n ? rise(x, z) - need(n - 1) + .3 : 1; }, ox, oz);

class Shape { constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  /** Four corners, seen from the side n points to. u: metres along and up, for the look of the material. */
  quad(a, b, c, d, n, u = 0) { const o = this.p.length / 3, L = Math.hypot(b[0] - a[0], b[2] - a[2]); this.p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) this.n.push(...n); this.u.push(u, a[1], u + L, b[1], u + L, c[1], u, d[1]); const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (x * n[0] + y * n[1] + z * n[2] > 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  /** A bar from a to b, w thick and h high, a and b at its foot. */
  bar(a, b, w, h) { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, at = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k]; for (const k of [-1, 1]) this.quad(at(a, k, 0), at(b, k, 0), at(b, k, h), at(a, k, h), [nx * k * 2 / w, 0, nz * k * 2 / w]); this.quad(at(a, -1, h), at(b, -1, h), at(b, 1, h), at(a, 1, h), [0, 1, 0]); this.quad(at(a, -1, 0), at(b, -1, 0), at(b, 1, 0), at(a, 1, 0), [0, -1, 0]); }
  /** An upright post of w by w from y to Y. */
  post(x, z, y, Y, w, dx = 1, dz = 0) { const h = w / 2, c = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [x + dx * a - dz * b, z + dz * a + dx * b]); for (let k = 0; k < 4; k++) { const [a, b] = [c[k], c[(k + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]], [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]); } this.quad(...c.map(([a, b]) => [a, Y, b]), [0, 1, 0]); }
  mesh(m) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; return o; } }
export { Shape };

/** Poured concrete, or limestone in courses: uv is metres along and up. */
export function masonry(noise, stone) {
  const m = new THREE.MeshStandardMaterial({ color: stone === 'pale' ? 0xc6c3ba : stone ? 0xb9ae98 : 0xa39e93, roughness: .9 }); if (stone === 'pale') stone = false; m.onBeforeCompile = s => { s.uniforms.tNoise = { value: noise }; s.uniforms.uWet = U.uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tNoise; uniform float uWet; float mh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec4 c1 = texture2D(tNoise, vC / vec2(9., 6.)), c2 = texture2D(tNoise, vec2(vC.x / 1.7, vC.y / 24.)); vec2 mp = fwidth(vC) + .012;
      ${stone ? 'vec2 sb = vec2(vC.x / 1.1, vC.y / .42); sb.x += .5 * mod(floor(sb.y), 2.); vec2 sf = abs(fract(sb) - .5), id = floor(sb); float jo = max(smoothstep(.5 - mp.x / 1.1, .5, sf.x), smoothstep(.5 - mp.y / .42, .5, sf.y)) * smoothstep(.5, .1, max(mp.x, mp.y)); diffuseColor.rgb *= .88 + .2 * mh(id) * smoothstep(.5, .1, mp.y);' : 'float jo = smoothstep(mp.x, 0., abs(fract(vC.x / 3. + .5) - .5) * 3.);'}
      diffuseColor.rgb *= (.66 + .5 * c1.r) * (1. - .3 * smoothstep(.5, .75, c2.r)) * (1. - .38 * jo) * mix(1., .62, uWet);`); }; m.customProgramCacheKey = () => 'masonry' + !!stone; return m;
}

/** Draws the parts of the bridges that lie in one block. tops: the finished pieces of the decks' surfaces, [shape, x, z of its zero]; the undersides follow them. */
export const deckKit = (gp, noise) => { const concrete = masonry(noise), stone = masonry(noise, true), pale = masonry(noise, 'pale'), zinc = new THREE.MeshStandardMaterial({ color: 0x9ca1a2, roughness: .45, metalness: .5 }), steel = new THREE.MeshStandardMaterial({ color: 0x23282a, roughness: .5, metalness: .35 }); return function* (group, tops, box) {
  const L = allDecks().map(d => ({ d, hard: new Shape(), iron: new Shape() })), add = o => { if (o) { o.geometry.computeBoundingSphere(); group.add(o); } return o; };
  // undersides
  for (const [g, ox, oz] of tops) { const P = g.attributes.position, I = g.index.array, c = clip(g, (x, z) => { const n = deckAt(x, z) || deckAt(x + .05, z) || deckAt(x - .05, z) || deckAt(x, z + .05) || deckAt(x, z - .05); return n ? rise(x, z) - need(n - 1) + .4 : -1; }, ox, oz); if (!c) continue; const p = c.attributes.position.array, ix = c.index.array; for (let i = 0; i < ix.length; i += 3) { const n = Math.max(1, deckAt((p[ix[i] * 3] + p[ix[i + 1] * 3] + p[ix[i + 2] * 3]) / 3 + ox, (p[ix[i] * 3 + 2] + p[ix[i + 1] * 3 + 2] + p[ix[i + 2] * 3 + 2]) / 3 + oz)) - 1, S = L[n].hard, o = S.p.length / 3; for (const k of [ix[i], ix[i + 2], ix[i + 1]]) { const x = p[k * 3] + ox, z = p[k * 3 + 2] + oz; S.p.push(x, land(x, z, 1) - L[n].d.slab, z); S.n.push(0, -1, 0); S.u.push(x * .8 + z * .6, z * .8 - x * .6); } S.i.push(o, o + 1, o + 2); } yield; }
  // edges
  alongRims((d, a, b, o, ra, rb, s, len) => {
    const r = Math.max(ra, rb), { hard, iron } = L[d.n], ya = land(...a, 1), yb = land(...b, 1), n = [o[0], 0, o[1]], m = [-o[0], 0, -o[1]], low = Math.min(ra, rb), at = (p, y, i) => [p[0] - o[0] * i, y, p[1] - o[1] * i]; if (r < .02) return;
    const open = passes(d, a, b, low), foot = open ? [ya - d.slab, yb - d.slab] : [ya - Math.max(ra, 0) - .3, yb - Math.max(rb, 0) - .3]; if (r <= STEP || r < 1 && !d.highway && opening(a, b) || d.highway && (midway(a, b) || opening(a, b) && across(a, b))) { const up = r <= STEP && !(d.highway && opening(a, b)) ? .11 : 0; hard.quad(at(a, foot[0], 0), at(b, foot[1], 0), at(b, yb + up, 0), at(a, ya + up, 0), n, s); return; }
    if (isBare(d, a, b)) { hard.quad(at(a, foot[0], 0), at(b, foot[1], 0), at(b, yb + .12, 0), at(a, ya + .12, 0), n, s); hard.quad(at(a, ya + .12, 0), at(b, yb + .12, 0), at(b, yb + .12, WIDE), at(a, ya + .12, WIDE), [0, 1, 0], s); return; }
    const top = d.plaza ? RAIL : d.highway ? 1.07 : d.closed ? .8 : FOOT; hard.quad(at(a, foot[0], 0), at(b, foot[1], 0), at(b, yb + top, 0), at(a, ya + top, 0), n, s); hard.quad(at(a, ya + top, 0), at(b, yb + top, 0), at(b, yb + top, WIDE), at(a, ya + top, WIDE), [0, 1, 0], s); hard.quad(at(a, ya - .02, WIDE), at(b, yb - .02, WIDE), at(b, yb + top, WIDE), at(a, ya + top, WIDE), m, s);
    if (d.plaza) { hard.bar([a[0] - o[0] * .15, ya + top, a[1] - o[1] * .15], [b[0] - o[0] * .15, yb + top, b[1] - o[1] * .15], .42, .1); return; } if (d.closed || d.highway) return;
    const mid = p => [p[0] - o[0] * .15, p[1] - o[1] * .15], [ax, az] = mid(a), [bx, bz] = mid(b), dx = (bx - ax) / len, dz = (bz - az) / len; iron.bar([ax, ya + RAIL - .05, az], [bx, yb + RAIL - .05, bz], .07, .06); iron.bar([ax, ya + top + .08, az], [bx, yb + top + .08, bz], .04, .04);
    if (Math.floor(s / 2) !== Math.floor((s + len) / 2) || !s) iron.post(ax, az, ya + top, ya + RAIL, .07, dx, dz); const c = Math.max(1, Math.round(len / .14)); for (let k = 0; k < c; k++) { const t = (k + .5) / c, y = ya + (yb - ya) * t; iron.post(ax + (bx - ax) * t, az + (bz - az) * t, y + top + .1, y + RAIL - .04, .018, dx, dz); }
  }, box); yield;
  // the walls at both ends of the open space below
  for (const { n, a, b } of footLines()) { if (!within(box, ...a)) continue; const S = L[n].hard, d = L[n].d, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-3) continue; const w = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], y = p => land(...p, 1) - d.slab + .05; S.quad([a[0], land(...a, 0) - .4, a[1]], [b[0], land(...b, 0) - .4, b[1]], [b[0], y(b), b[1]], [a[0], y(a), a[1]], w, a[0] * Math.abs(w[2]) + a[1] * Math.abs(w[0])); }
  for (const { n, ring, x, z } of piers(gp)) { if (!within(box, x, z)) continue; const S = L[n].hard, d = L[n].d, y0 = Math.min(...ring.map(p => land(...p, 0))) - 2; for (let k = 0; k < 4; k++) { const [a, b] = [ring[k], ring[(k + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], land(...b, 1) - d.slab, b[1]], [a[0], land(...a, 1) - d.slab, a[1]], [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], 0); } }
  for (const { d, hard, iron } of L) { const m = add(hard.mesh(d.plaza ? stone : d.pit || d.own ? pale : concrete)); if (m) m.name = 'bridge ' + d.name; const r = add(iron.mesh(d.pit ? zinc : steel)); if (r) r.name = 'railing ' + d.name; }
}; };
