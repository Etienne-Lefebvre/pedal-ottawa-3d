// Bike lanes. Where they are, how wide, and in which direction comes from OpenStreetMap: painted lanes and shared ones belong to a street, protected
// ones and pathways are ways of their own. A way that is drawn inside a street counts as a protected lane. What separates it from the traffic is known from the City of Ottawa's cycling network:
// precast curbs on the street (its "Segregated Bike Lane", as photos show them on Laurier Avenue), or a level of its own (its "Cycle Track"). Where the City doesn't say, a curb with white posts is a guess.
import * as THREE from 'three';
import { land, on } from '../land.js';
import { Shape, masonry } from '../deck-shapes.js';
import { WHITE, YELLOW } from './paint.js';
const GREEN = [20, 74, 38]; // the lane where cars cross it, on Laurier Avenue West and O'Connor Street
const LANE = 1.5, EVERY = 60, CURB = { w: .25, h: .15 }, POST = { every: 5, h: .8, w: .08 }, PIECE = { every: 2.4, gap: .35, w: .2, h: .16 }; // metres; the last: precast curbs with gaps, for the water

// a bicycle as someone riding up to it sees it: strokes in half widths across and lengths ahead
const WHEEL = .42, STROKES = [[-.55, .42, -.05, .42], [-.05, .42, -.2, 1], [-.2, 1, -.55, .42], [-.17, .9, .33, .93], [.33, .93, -.05, .42], [.3, 1.08, .55, .42], [.24, 1.12, .46, 1.12], [-.34, 1.03, -.08, 1.03]];
for (const c of [-.55, .55]) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; STROKES.push([c + Math.cos(a) * WHEEL, .42 + Math.sin(a) * WHEEL, c + Math.cos(b) * WHEEL, .42 + Math.sin(b) * WHEEL]); }
/** The bicycle at x, z for those who ride towards (fx, fz), with the diamond of a reserved lane beyond it, or the two arrows of a shared one. */
export function symbol(P, x, z, fx, fz, shared, wear) {
  const W = .52, L = 1.5, at = (u, v) => [x - fz * u + fx * v, z + fx * u + fz * v], bar = (a, b, c, d, w) => P.bar(...at(a, b), ...at(c, d), w, WHITE, wear); for (const [a, b, c, d] of STROKES) bar(a * W, b * L, c * W, d * L, .075);
  if (shared) for (const v of [2.5, 3.1]) { bar(-.5, v, 0, v + .45, .11); bar(.5, v, 0, v + .45, .11); } else for (const [u, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) bar(u * .36, 3.5, 0, 3.5 + v * .95, .11);
}
const walk = (p, f) => { let s = 0; for (let k = 2; k < p.length; k += 2) { const x = p[k - 2], z = p[k - 1], L = Math.hypot(p[k] - x, p[k + 1] - z); if (L > 1e-4) f(x, z, (p[k] - x) / L, (p[k + 1] - z) / L, L, s); s += L; } return s; };
const signs = (p, side, dir, shared, P, wear, first = 6, free) => { const len = walk(p, () => {}); if (len < 14) return; for (let s = dir > 0 ? first : len - first; s > 1 && s < len - 1 && (dir > 0 ? s < len - 6 : s > 6); s += EVERY * dir) walk(p, (x, z, dx, dz, L, s0) => { if (s < s0 || s >= s0 + L) return; const X = x + dx * (s - s0) - dz * side, Z = z + dz * (s - s0) + dx * side; if (!free || !free(X, Z)) symbol(P, X, Z, dx * dir, dz * dir, shared, wear); }); };

/** The lanes painted on street e, along the piece p of it between two crosswalks or corners. */
export function paintLanes(P, S, e, p, from, wear) {
  const w = S.w[e] / 2, [A, B] = S.span(e); for (const right of [0, 1]) { const c = S.bike[e * 4 + 2 + right], sign = right ? 1 : -1, dir = c & 1 ? 1 : -1; if (!c) continue;
    if (c < 3) { P.line(p, sign * (w - LANE - .1), .11, WHITE, wear); signs(p, sign * (w - LANE / 2 - .05), dir, false, P, wear); } else { const [n, lw] = S.ways(e), mid = (A + B) / 2; signs(p, S.one[e] ? mid + sign * (n - 1) / 2 * lw : mid + sign * Math.min((n - .5) * lw, (B - A) / 2 - 1.3), dir, true, P, wear); } }
}
/** Protected lanes, pathways with a line down the middle, and the squares beside the places where bikes cross a street. */
export function paintTracks(P, sp, busy, S) {
  const T = sp.lines('track'), q = sp.get('trackat'), dashes = (p, len, gap, off, wid, c, wear) => { const total = walk(p, () => {}); for (let s = gap / 2; s + len < total; s += len + gap) walk(p, (x, z, dx, dz, L, s0) => { const m = s + len / 2; if (m < s0 || m >= s0 + L) return; const u = m - s0; P.mark(x + dx * u - dz * off, z + dz * u + dx * off, dx, dz, len, wid, c, wear); }); };
  for (let i = 0; i < T.n; i++) { const [, one, centre, street, up, , plow] = q.subarray(i * 7, i * 7 + 7), p = T.of(i), m = p.length >> 2; P.up = up; P.lift = S.height((p[m * 2 - 2] + p[m * 2]) / 2, (p[m * 2 - 1] + p[m * 2 + 1]) / 2, up); if (centre && street) dashes(p, 1.5, 2.5, 0, .1, YELLOW, .25); else if (centre) P.line(p, 0, .1, YELLOW, plow === 2 ? .7 : .2); /* more than .6: under the snow in winter */ /* the NCC's pathways have a solid line (photos) */ if (!street) continue; if (one) signs(p, 0, 1, false, P, .24, 6, busy); else for (const d of [1, -1]) signs(p, d * .62, d, false, P, .24, 6, busy); }
  P.up = P.lift = 0; const X = sp.lines('ride'), a = sp.get('rideat'); for (let i = 0; i < X.n; i++) { const [w, dash, centre, green] = a.subarray(i * 4, i * 4 + 4), p = X.of(i); if (green) { P.line(p, 0, w / 10 - .1, GREEN, .3); const n = p.length, L = Math.hypot(p[n - 2] - p[0], p[n - 1] - p[1]); if (L > 6) { const dx = (p[n - 2] - p[0]) / L, dz = (p[n - 1] - p[1]) / L; symbol(P, p[0] + dx * (L / 2 - 1), p[1] + dz * (L / 2 - 1), dx, dz, true, .25); } } if (dash) for (const s of [-1, 1]) dashes(p, .4, .4, s * w / 20, .4, WHITE, .24); if (centre) dashes(p, 1.5, 2.5, 0, .1, YELLOW, .25); }
}
let MATS; const mats = noise => MATS ??= [masonry(noise), new THREE.MeshStandardMaterial({ color: 0xc9cac6, roughness: .55 }), new THREE.MeshStandardMaterial({ color: 0x8f9698, roughness: .3, metalness: .3 })];
/** The curbs with their posts, in one block of the city. */
export function buildCurbs(sp, noise, group) {
  const L = sp.lines('sep'), up = sp.get('sepup'), B = new Map(), out = [], M = mats(noise);
  for (let i = 0; i < L.n; i++) { const p = L.of(i), kind = up[i] >> 1, all = kind === 1 ? walk(p, () => {}) : 0; let next = 1.2; on(up[i] & 1, () => walk(p, (x, z, dx, dz, len, s0) => {
    const k = Math.floor(x / 200) + ',' + Math.floor(z / 200); let b = B.get(k); if (!b) B.set(k, b = [new Shape(), new Shape(), new Shape()]); const n = Math.ceil(len / 3), at = s => { const X = x + dx * s, Z = z + dz * s; return [X, land(X, Z) - .03, Z]; }; if (kind === 1) { const m = Math.max(1, Math.round(len / PIECE.every)); for (let j = 0; j < m; j++) b[0].bar(at(len * j / m + PIECE.gap / 2), at(len * (j + 1) / m - PIECE.gap / 2), PIECE.w, PIECE.h + .03); } else for (let j = 0; j < n; j++) b[0].bar(at(len * j / n), at(len * (j + 1) / n - (n > 1 ? .02 : 0)), CURB.w, CURB.h + .03);
    if (kind === 2) return;
    for (; next < s0 + len; next += POST.every) { if (kind === 1 && next > 3 && next < all - POST.every) continue; const [X, y, Z] = at(next - s0), Y = y + CURB.h; /* the precast curbs have posts at their ends only */ b[1].post(X, Z, Y, Y + POST.h, POST.w, dx, dz); for (const h of [.52, .68]) b[2].post(X, Z, Y + h, Y + h + .07, POST.w + .008, dx, dz); } })); }
  for (const b of B.values()) b.forEach((s, j) => { const m = s.mesh(M[j]); if (m) { m.geometry.computeBoundingSphere(); m.castShadow = j < 2; m.reach = j ? 160 : 320; group.add(m); out.push(m); } }); return out;
}
