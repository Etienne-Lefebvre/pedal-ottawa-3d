// Docks on the canal and the rivers with the boats at the two marinas, and what stands high above everything: floodlights of sports fields, masts and chimneys. Where they are is OpenStreetMap's, how high they are the survey's.
// The level of the water comes with the map. Assumed: the boards and posts of the docks, that they lie half a metre over the water and are 2 m wide where nobody says, the boats themselves (canoes at Dow's Lake, motorboats in Hull, a third of the places empty),
// 15 m for a floodlight the survey missed, and the shape of masts.
import * as THREE from 'three';
const HULL = [0xf1f1ec, 0xe9e6da, 0x27405f, 0xf4f4f0, 0x7b1f22], CANOE = [0xa32a22, 0x2f6a3c, 0xd9a92a, 0x2b5f8f];

/** Weathered boards: uv is metres along the dock and across it. Seams finer than a pixel fade out. */
export function boardMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x857b6d, roughness: .92 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; float dh(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.1))) * 43758.5); }').replace('#include <color_fragment>', `#include <color_fragment>
      float b = vD.x / .19, f = fwidth(b), near = smoothstep(.9, .25, f), id = floor(b); float seam = smoothstep(.44 - f, .5, abs(fract(b) - .5)) * near; diffuseColor.rgb *= mix(1., (.8 + .36 * dh(vec2(id, 3.))) * (.9 + .2 * dh(vec2(id, floor(vD.y * 7.)))), near) * (1. - .62 * seam) * (.9 + .2 * dh(vec2(floor(vD.x / 3.1), 9.)));`); }; m.customProgramCacheKey = () => 'boards'; return m;
}

/** p: the outline; lake: how high the water is */
export function buildDock(p, lake, { T, deck, box, wall }) {
  const n = p.length / 2, top = lake + .5;
  const at = (i, y) => [p[(i % n) * 2], y, p[(i % n) * 2 + 1]]; let long = 0, most = 0; for (let i = 0; i < n; i++) { const [a, b] = [at(i, 0), at(i + 1, 0)], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .05) continue; if (L > most) { most = L; long = i; }
    const nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L; T.tone(0x6d6252); T.quad(at(i, top - .32), at(i + 1, top - .32), at(i + 1, top), at(i, top), [nx, 0, nz]); T.fill();
    if (wall && L > 1.5) { const ux = (b[0] - a[0]) / L * .4, uz = (b[2] - a[2]) / L * .4, ix = nx * .4, iz = nz * .4; wall(a[0] + ux - ix, a[2] + uz - iz, b[0] - ux - ix, b[2] - uz - iz, 0); } /* a hand's width inside the edge: a path may end at the dock */ const m = Math.max(1, Math.round(L / 5)); for (let k = 0; k < m; k++) { const t = k / m; box(T, 0x5d5344, a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, lake - 1, top + .28, .17, 1, 0); } }
  // the boards lie across the longest side
  const P = [], A = at(long, top), B = at(long + 1, top), ux = (B[0] - A[0]) / most, uz = (B[2] - A[2]) / most, o = deck.p.length / 3; for (let i = 0; i < n; i++) { const [x, , z] = at(i, top); P.push(new THREE.Vector2(x, z)); deck.p.push(x, top, z); deck.n.push(0, 1, 0); deck.u.push((x - A[0]) * ux + (z - A[2]) * uz, (z - A[2]) * ux - (x - A[0]) * uz); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P, [])) (P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[b].y - P[a].y) * (P[c].x - P[a].x) < 0 ? deck.i.push(o + a, o + b, o + c) : deck.i.push(o + a, o + c, o + b);
}

/** p: from the stern to the bow; more: 0 to 4 a motorboat, 8 to 12 a canoe, each its colour. Five ribs from end to end. */
export function buildBoat(p, lake, more, s) {
  const len = Math.hypot(p[2] - p[0], p[3] - p[1]), dx = (p[2] - p[0]) / len, dz = (p[3] - p[1]) / len, x = (p[0] + p[2]) / 2, z = (p[1] + p[3]) / 2, motor = more < 8, wide = motor ? 2.1 : .88, hex = motor ? HULL[more % 5] : CANOE[more % 4];
  const R = motor ? [[-.5, .46, .62], [-.2, .5, .62], [.12, .48, .68], [.34, .32, .76], [.5, .02, .86]] : [[-.5, .02, .52], [-.3, .4, .36], [0, .5, .32], [.3, .4, .36], [.5, .02, .52]], P = (u, v, h) => [x + dx * u - dz * v, lake + h, z + dz * u + dx * v], in_ = motor ? 0xd8d4c6 : 0xb49a6c;
  for (let i = 1; i < R.length; i++) { const [a, w0, h0] = R[i - 1], [b, w1, h1] = R[i]; for (const k of [-1, 1]) { const q = [-dz * k, 0, dx * k]; s.tone(hex); s.quad(P(a * len, w0 * wide * k, h0), P(b * len, w1 * wide * k, h1), P(b * len, w1 * wide * k * .7, -.15), P(a * len, w0 * wide * k * .7, -.15), [q[0] * .9, -.3, q[2] * .9]); s.fill(); }
    const deep = motor ? (i > 2 ? -.04 : -.3) : -.2; s.tone(in_); s.quad(P(a * len, -w0 * wide * .94, h0 + deep), P(a * len, w0 * wide * .94, h0 + deep), P(b * len, w1 * wide * .94, h1 + deep), P(b * len, -w1 * wide * .94, h1 + deep), [0, 1, 0]); s.fill(); }
  if (motor) { s.tone(hex); s.quad(P(-.5 * len, -.46 * wide, .62), P(-.5 * len, .46 * wide, .62), P(-.5 * len, .3 * wide, -.15), P(-.5 * len, -.3 * wide, -.15), [-dx, 0, -dz]); s.fill(); s.tone(0x9fb2b8); s.quad(P(.1 * len, -.42 * wide, .66), P(.1 * len, .42 * wide, .66), P(.02 * len, .38 * wide, 1.08), P(.02 * len, -.38 * wide, 1.08), [dx * .8, .6, dz * .8]); s.fill(); s.tone(0x23272a).bar(P(-.56 * len, -.16, .3), P(-.56 * len, .16, .3), .34, .62); s.fill(); for (const u of [-.3, -.06]) { s.tone(0x5b6a70).bar(P(u * len, -.3 * wide, .3), P(u * len, .3 * wide, .3), .42, .3); s.fill(); } }
  else for (const u of [-.24, .22]) { s.tone(0x8a6d43).bar(P(u * len, -.4 * wide, .27), P(u * len, .4 * wide, .27), .2, .03); s.fill(); }
}

/** H: how high; r: half its width */
export function buildTall(kind, H, r, { s, o, g, x, z, turned, rod, beam }) {
  if (kind === 'chimney') { const R = Math.max(.6, r); turned(s, 0xa9a095, o, [[R, -.5], [R * .82, H]], 14); turned(s, 0x5d5751, o, [[R * .84, H - 1.6], [R * .84, H + .05], [R * .6, H + .05], [R * .6, H - .8]], 14); return; }
  if (kind === 'floodlight') { const S = 0x8f9698; turned(s, S, o, [[.17, -.2], [.09, H]], 8); for (const [h, n] of [[H - .1, 4], [H - .95, 4]]) { rod(s, S, o.at(.05, -1.5, h), o.at(.05, 1.5, h), .05, 5); for (let k = 0; k < n; k++) { const v = (k - (n - 1) / 2) * .8; beam(s, 0x3a3f42, o.at(.1, v - .24, h - .22), o.at(.1, v + .24, h - .22), .22, .44); beam(s, 0xe8ebe6, o.at(.22, v - .2, h - .18), o.at(.22, v + .2, h - .18), .02, .36); } } return; }
  const S = 0xa7acad, w = h => Math.max(.28, Math.min(1.9, H * .045)) * (1 - .72 * h / H), legs = [0, 1, 2].map(k => [Math.cos(k * 2.0944), Math.sin(k * 2.0944)]), P = (k, h) => o.at(legs[k % 3][0] * w(h), legs[k % 3][1] * w(h), h), n = Math.max(4, Math.round(H / 2.4)); // three legs with bars between them
  for (let k = 0; k < 3; k++) { rod(s, S, P(k, -.3), P(k, H), .055, 5); for (let i = 0; i < n; i++) { const a = H * i / n, b = H * (i + 1) / n; rod(s, S, P(k + i % 2, a), P(k + 1 - i % 2, b), .024, 4); rod(s, S, P(k, b), P(k + 1, b), .024, 4); } }
  for (let k = 0; k < 3; k++) for (const h of [H - 1.6, H - 5]) { const [a, b] = legs[k], q = (v, e) => o.at(a * (w(h) + .35) - b * v, b * (w(h) + .35) + a * v, h + e); beam(s, 0xdadcd8, q(-.16, -.9), q(.16, -.9), .14, 1.8); } rod(s, S, o.at(0, 0, H), o.at(0, 0, H + 1.8), .03, 4);
}
