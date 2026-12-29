// What stands beside and above the lanes of Highway 417: concrete barriers, guide rails, noise walls, the frames across the lanes and the signs on them (next/data/highway.z,
// from next/tools/highway.py and highway.mjs). Its light masts stand among the street lamps (props.js), its cars are in freeway.js.
// Data: where the barriers, walls, masts and frames stand and how high they are (the survey of 2020), the exits with their numbers, names and highways (OpenStreetMap). After photographs
// (tools/data/landmark-photos.md): what barriers, frames and signs look like. Assumed: how the signs are set out, the small ones beside the ramps, and where the guide rails stand.
import * as THREE from 'three';
import { openPack } from './data.js';
import { land } from './land.js';
import { Shape, masonry } from './deck-shapes.js';
import { Tinted } from './road/play.js';
import { by } from './gentle.js';
import { setLanes } from './pavement.js';

const SIZE = 512, STEEL = 0x7d8386, ZINC = 0x989e9f, BACK = 0x6d7376, key = (x, z) => Math.floor(x / SIZE) + '_' + Math.floor(z / SIZE);
let D = null, cells = null;
/** The middle of the lanes towards the east, for the city map: [x, z, …] */
export const course = () => D?.main.east.p;
export const openHighway = () => openPack('./data/highway.z').then(p => { D = p.head; setLanes(D); sortOut(); }).catch(e => console.warn('no highway', e));
/** The lanes and the ramps, for the cars: null without the highway. */
export const lanes = () => D;

/** What belongs to which block. A long wall is told in pieces of a few metres, each with the way it runs at both ends. */
function sortOut() {
  cells = new Map(); const at = (x, z) => { const k = key(x, z); let c = cells.get(k); if (!c) cells.set(k, c = { solids: [], frames: [], posts: [], limit: [] }); return c; };
  for (const [kind, up, ...q] of D.solids) {
    const P = []; let s = 0; for (let i = 0; i < q.length; i += 3) { if (i) s += Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2]); P.push([q[i], q[i + 1], q[i + 2], s, 0, 0]); }
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p[4] = (b[0] - a[0]) / l; p[5] = (b[1] - a[1]) / l; });
    for (let i = 1; i < P.length; i++) at((P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2).solids.push([kind, up, P[i - 1], P[i], (i === 1 ? 1 : 0) + (i === P.length - 1 ? 2 : 0), i]);
  }
  for (const f of D.frames) at((f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2).frames.push(f); for (const p of D.posts) at(p[0], p[1]).posts.push(p);
  for (const p of D.limit) for (let i = 2; i < p.length; i += 2) at((p[i] + p[i - 2]) / 2, (p[i + 1] + p[i - 1]) / 2).limit.push([p[i - 2], p[i - 1], p[i], p[i + 1]]);
}
/** Is x, z right at the line beyond which nobody rides? */
export function atLimit(x, z, r = 1.1) { if (!cells) return false; const seen = new Set(); for (const a of [-r, r]) for (const b of [-r, r]) { const k = key(x + a, z + b); if (seen.has(k)) continue; seen.add(k); for (const [ax, az, bx, bz] of cells.get(k)?.limit || []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r) return true; } } return false; }

// ---------- the signs: one picture for a block, M pixels a metre
const GREEN = '#006747', PAPER = '#f6f7f4', AMBER = '#f5c518', INK = '#111314', FONT = '"Overpass", "Arial Narrow", Arial, sans-serif', far = m => m >= 1000 ? String(m / 1000).replace('.', ',') + ' km' : m + ' m';
/** A crown over a shield: the marker of Ontario's highways, simplified. */
function shield(g, x, y, h, n) { const w = h * .86; g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-w / 2, -h * .28); g.lineTo(w / 2, -h * .28); g.lineTo(w / 2, h * .1); g.quadraticCurveTo(w / 2, h * .38, 0, h * .5); g.quadraticCurveTo(-w / 2, h * .38, -w / 2, h * .1); g.closePath(); g.fillStyle = PAPER; g.fill(); g.lineWidth = h * .035; g.strokeStyle = INK; g.stroke(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-w * .3, -h * .31); for (const [a, b] of [[-.36, -.46], [-.17, -.39], [0, -.52], [.17, -.39], [.36, -.46], [.3, -.31]]) g.lineTo(w * a, h * b); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * (n.length > 2 ? .4 : .5)}px ${FONT}`; g.fillText(n, 0, h * .06); g.restore(); }
function arrow(g, x, y, s, turn, colour) { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = colour; g.beginPath(); for (const [a, b] of [[0, -.5], [.38, -.08], [.13, -.08], [.13, .5], [-.13, .5], [-.13, -.08], [-.38, -.08]]) g.lineTo(a * s, b * s); g.closePath(); g.fill(); g.restore(); }
function plate(g, w, h, c = GREEN, line = PAPER) { g.fillStyle = c; g.fillRect(0, 0, w, h); const r = Math.min(w, h) * .07; g.strokeStyle = line; g.lineWidth = Math.max(1.5, Math.min(w, h) * .022); g.beginPath(); g.roundRect(r * .55, r * .55, w - r * 1.1, h - r * 1.1, r); g.stroke(); }
const fit = (g, text, x, y, size, room, weight = 700) => { let z = size; do g.font = `${weight} ${z}px ${FONT}`; while (g.measureText(text).width > room && --z > 6); g.fillText(text, x, y); };
/** Draws one sign in a field of w by h pixels; m: pixels a metre. */
const PAINT = {
  exit(g, w, h, m, [here, ref, names, d, to]) { // over the lanes: number, streets, and how far
    const tab = .55 * m, foot = .8 * m; plate(g, w, h); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, `EXIT ${ref} SORTIE`, w / 2, tab * .72, tab * .62, w - .5 * m); g.fillRect(w * .04, tab * 1.18, w * .92, m * .035); const top = tab * 1.3, room = h - foot - top, n = Math.max(1, names.length + (to.length ? 1 : 0)), row = room / n;
    names.forEach((t, i) => fit(g, t, w / 2, top + row * (i + .55), Math.min(row * .74, .56 * m), w - .5 * m)); if (to.length) shield(g, w / 2, top + row * (names.length + .5), row * .92, to[0]);
    if (here) { g.fillStyle = AMBER; g.fillRect(.12 * m, h - foot + .04 * m, w - .24 * m, foot - .18 * m); g.fillStyle = INK; fit(g, 'EXIT SORTIE', w / 2 - .3 * m, h - foot * .52, .46 * m, w - 1.6 * m, 800); arrow(g, w - .62 * m, h - foot * .54, .56 * m, Math.PI / 4, INK); } else { g.fillStyle = PAPER; fit(g, far(d), w / 2, h - foot * .5, .5 * m, w - .5 * m); } },
  gore(g, w, h, m, [ref]) { plate(g, w, h); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'EXIT SORTIE', w / 2, h * .2, .2 * m, w - .2 * m); fit(g, ref, w / 2 - .22 * m, h * .62, .56 * m, w - .85 * m, 800); arrow(g, w - .36 * m, h * .6, .5 * m, Math.PI / 4, PAPER); },
  on(g, w, h, m, [way]) { plate(g, w, h); shield(g, w / 2, h * .34, h * .56, '417'); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, way === 'east' ? 'EAST EST' : 'WEST OUEST', w / 2, h * .79, .27 * m, w - .2 * m); },
  nobody(g, w, h, m) { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; for (const k of [0, 1]) { const x = w / 2, y = h * (.26 + .48 * k), r = w * .39; g.save(); g.translate(x, y); g.lineWidth = r * .11; if (k) { g.beginPath(); g.arc(0, -r * .56, r * .13, 0, 7); g.fillStyle = INK; g.fill(); for (const p of [[0, -.34, 0, .12], [0, .12, -.24, .62], [0, .12, .24, .62], [0, -.28, -.26, .06], [0, -.28, .26, .06]]) { g.beginPath(); g.moveTo(p[0] * r, p[1] * r); g.lineTo(p[2] * r, p[3] * r); g.stroke(); } } else { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * .38, r * .2, r * .27, 0, 7); g.stroke(); } g.beginPath(); for (const [a, b] of [[-.38, .2], [-.16, -.22], [.2, -.22], [.38, .2]]) g.lineTo(a * r, b * r); g.moveTo(-.16 * r, -.22 * r); g.lineTo(0, .2 * r); g.lineTo(.2 * r, -.22 * r); g.stroke(); } g.strokeStyle = '#c8102e'; g.lineWidth = r * .16; g.beginPath(); g.arc(0, 0, r, 0, 7); g.moveTo(-r * .7, -r * .7); g.lineTo(r * .7, r * .7); g.stroke(); g.restore(); } },
  noway(g, w, h) { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(w / 2, h / 2, w * .46, 0, 7); g.fill(); g.fillStyle = PAPER; g.fillRect(w * .16, h * .42, w * .68, h * .16); },
};
const SMALL = [['gore', 1.9, 1.35, 1.5], ['on', 1.5, 1.5, 1.9], ['nobody', .6, 1.05, 1.7], ['noway', .75, .75, 1.7]]; // by the kind of post: what, how wide, how high, and metres from the ground

let mats; const materials = noise => mats ||= { hard: masonry(noise), wall: masonry(noise, 'pale'), steel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, side: THREE.DoubleSide }) };
/** Everything beside the lanes in one block. first: whether what is solid has to be told. Gives the meshes, and what has to go with the block. */
export function* buildHighway(b, noise, group, S, first) {
  const out = [], c = cells?.get(b.k); if (!c) return out; const hard = new Shape(), pale = new Shape(), T = new Tinted(), M = materials(noise), signs = [];
  const side = (p, u) => [p[0] - p[5] * u, p[1] + p[4] * u], ground = (p, up) => land(p[0], p[1], up), TALL = [1.07, .9, .78]; let n = 0; // (their tops come with the data and follow the road, not the ground beside it)
  if (first) for (const l of c.limit) S.wall(...l, 0);
  for (const [kind, up, a, e, ends, i] of c.solids) {
    if (++n % 40 === 0) yield; const ga = ground(a, up), ge = ground(e, up), h0 = TALL[kind], ya = Math.max(a[2] - h0, ga - .1), ye = Math.max(e[2] - h0, ge - .1), at = (p, u, y) => { const [x, z] = side(p, u); return [x, y, z]; }, nx = -(a[5] + e[5]) / 2, nz = (a[4] + e[4]) / 2;
    if (first && !up && kind) S.wall(a[0], a[1], e[0], e[1], 0);
    if (kind < 2) { // the profile of a concrete barrier: a foot, a slope that lifts a wheel, and the upper wall
      const da = Math.max(0, ya - ga), de = Math.max(0, ye - ge), L = kind ? [[.24, -.4], [.24, .08], [.14, .33], [.09, h0]] : [[.33, -.4], [.33, .08], [.19, .33], [.11, h0]];
      for (const s of [-1, 1]) for (let k = 1; k < 4; k++) { const [w0, y0] = L[k - 1], [w1, y1] = L[k], l = Math.hypot(w0 - w1, y1 - y0); hard.quad(at(a, s * w0, ya + y0 - (k === 1 ? da : 0)), at(e, s * w0, ye + y0 - (k === 1 ? de : 0)), at(e, s * w1, ye + y1), at(a, s * w1, ya + y1), [nx * s * (y1 - y0) / l, (w0 - w1) / l, nz * s * (y1 - y0) / l], a[3]); }
      const w = L[3][0]; hard.quad(at(a, -w, ya + h0), at(e, -w, ye + h0), at(e, w, ye + h0), at(a, w, ya + h0), [0, 1, 0], a[3]);
      for (const [on, p, y, d] of [[ends & 1, a, ya, -1], [ends & 2, e, ye, 1]]) if (on) for (let k = 1; k < 4; k++) hard.quad(at(p, -L[k - 1][0], y + L[k - 1][1]), at(p, L[k - 1][0], y + L[k - 1][1]), at(p, L[k][0], y + L[k][1]), at(p, -L[k][0], y + L[k][1]), [p[4] * d, 0, p[5] * d]);
    } else if (kind === 2) { // a steel rail with two ridges on posts
      T.tone(ZINC); for (const [y, w, h] of [[h0 - .29, .05, .27], [h0 - .28, .1, .09], [h0 - .12, .1, .09]]) T.bar(at(a, 0, ya + y), at(e, 0, ye + y), w, h); T.fill(); T.tone(STEEL); T.post(...side(a, .1), Math.min(ya, ga) - .3, ya + h0 - .02, .13, a[4], a[5]); if (ends & 2) T.post(...side(e, .1), Math.min(ye, ge) - .3, ye + h0 - .02, .13, e[4], e[5]); T.fill();
    } else { // a noise wall: panels between posts, under a cap
      for (const s of [-1, 1]) pale.quad(at(a, s * .08, ga - .5), at(e, s * .08, ge - .5), at(e, s * .08, e[2]), at(a, s * .08, a[2]), [nx * s, 0, nz * s], a[3]); pale.bar(at(a, 0, a[2] - .03), at(e, 0, e[2] - .03), .26, .1); if (i % 2 || ends & 1) pale.post(a[0], a[1], ga - .5, a[2] + .1, .3, a[4], a[5]); if (ends & 2) pale.post(e[0], e[1], ge - .5, e[2] + .1, .3, e[4], e[5]);
    }
  }
  yield; const rod = (hex, a, e, w) => { // a thin bar in any direction
    const d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], l = Math.hypot(...d) || 1, u = Math.abs(d[1]) / l > .9 ? [1, 0, 0] : [0, 1, 0], p = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], m = Math.hypot(...p) || 1, i = p.map(v => v / m * w / 2), f = [(d[1] * i[2] - d[2] * i[1]) / l, (d[2] * i[0] - d[0] * i[2]) / l, (d[0] * i[1] - d[1] * i[0]) / l], q = (o, j, k) => [0, 1, 2].map(v => o[v] + i[v] * j + f[v] * k); T.tone(hex); for (const [r, s, R, Z] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) T.quad(q(a, r, s), q(e, r, s), q(e, R, Z), q(a, R, Z), [0, 1, 2].map(v => (i[v] * (r + R) + f[v] * (s + Z)) / w)); T.fill(); };
  for (const f of c.frames) {
    const [ax, az] = f.a, [bx, bz] = f.b, L = Math.hypot(bx - ax, bz - az), rx = (bx - ax) / L, rz = (bz - az) / L, [ux, uz] = f.u, y0 = Math.max(land(ax, az, f.up), land(bx, bz, f.up)), list = f.signs.length ? f.signs.map(([o, w, h, ...more]) => [o, w, h, 'exit', more]) : [[0, 2.6, 2.6, 'on', [f.way]]], high = Math.max(...list.map(q => q[2])), top = Math.max(f.top, 5.1 + high), mid = top - high / 2, at = (s, v, y) => [ax + rx * s + ux * v, y0 + y, az + rz * s + uz * v];
    for (const v of [-.45, .45]) for (const y of [mid - .5, mid + .5]) rod(STEEL, at(0, v, y), at(L, v, y), .13); const N = Math.max(4, Math.round(L / 1.6)); for (let k = 0; k < N; k++) { const s = L * k / N, e = L * (k + 1) / N, z = k % 2 ? 1 : -1; for (const v of [-.45, .45]) rod(STEEL, at(s, v, mid - .5 * z), at(e, v, mid + .5 * z), .06); rod(STEEL, at(s, -.45, mid + .5), at(e, .45, mid + .5), .05); rod(STEEL, at(s, -.45, mid - .5), at(s, .45, mid - .5), .05); }
    for (const s of [0, L]) { const [x, , z] = at(s, 0, 0), g = land(x, z, f.up) - y0; for (const v of [-.45, .45]) rod(STEEL, at(s, v, g - .5), at(s, v, mid + .75), .26); for (let y = g + .8; y < mid - .8; y += 1.5) rod(STEEL, at(s, -.45, y), at(s, .45, y + 1.2), .08); if (first && !f.up) S.post(x, z, .5, 0); }
    for (const [o, w, h, what, more] of list) { signs.push({ what, w, h, more, o: at(L / 2 + o, -.62, mid - h / 2), rx, rz, nx: -ux, nz: -uz }); for (const s of [-.3, .3]) rod(STEEL, at(L / 2 + o + s * w, -.55, mid - h / 2), at(L / 2 + o + s * w, -.55, mid + h / 2), .1); } yield;
  }
  for (const [x, z, fx, fz, kind, up, text] of c.posts) { const [what, w, h, low] = SMALL[kind], y = land(x, z, up), rx = fz, rz = -fx; for (const s of w > 1 ? [-.32, .32] : [0]) T.tone(STEEL).post(x + rx * s * w - fx * .06, z + rz * s * w - fz * .06, y - .4, y + low + h - .06, .08, fx, fz); T.fill(); if (first && !up) S.post(x, z, .1, 0); signs.push({ what, w, h, more: [text], o: [x, y + low, z], rx, rz, nx: fx, nz: fz }); }
  yield; const put = (m, name, more) => { if (!m) return null; m.geometry.computeBoundingSphere(); m.name = name; Object.assign(m, more); group.add(m); out.push(m); return m; };
  put(hard.mesh(M.hard), 'highway barriers', { reach: 700, castShadow: false }); put(pale.mesh(M.wall), 'noise walls', { reach: 1100 }); if (signs.length) out.sheet = sheet(signs, T, put); put(T.mesh(M.steel), 'highway steel', { reach: 520 }); return out;
}
/** Paints the signs of a block on one picture and hangs them up. */
function sheet(signs, T, put) {
  const m = by(56, 40, 28), gap = 4, W = Math.max(256, ...signs.map(s => Math.ceil(s.w * m) + gap * 2)) > 512 ? 1024 : 512, L = signs.map(s => ({ ...s, pw: Math.ceil(s.w * m), ph: Math.ceil(s.h * m) })).sort((a, b) => b.ph - a.ph); let x = gap, y = gap, row = 0; for (const s of L) { if (x + s.pw + gap > W) { x = gap; y += row + gap; row = 0; } s.x = x; s.y = y; x += s.pw + gap; row = Math.max(row, s.ph); } const H = Math.ceil((y + row + gap) / 4) * 4, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const p = [], n = [], uv = [], ix = []; for (const s of L) { g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.pw, s.ph); g.clip(); PAINT[s.what](g, s.pw, s.ph, m, s.more); g.restore(); const [ox, oy, oz] = s.o, k = p.length / 3, at = (a, y, back = 0) => [ox + s.rx * a * s.w / 2 - s.nx * back, oy + y, oz + s.rz * a * s.w / 2 - s.nz * back]; p.push(...at(-1, 0), ...at(1, 0), ...at(1, s.h), ...at(-1, s.h)); for (let i = 0; i < 4; i++) n.push(s.nx, 0, s.nz); const u0 = s.x / W, u1 = (s.x + s.pw) / W, v0 = 1 - (s.y + s.ph) / H, v1 = 1 - s.y / H; uv.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); T.tone(BACK).quad(at(-1, 0, .03), at(1, 0, .03), at(1, s.h, .03), at(-1, s.h, .03), [-s.nx, 0, -s.nz]); T.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.onUpdate = () => { c.width = c.height = 1; map.onUpdate = null; }; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); const mat = new THREE.MeshStandardMaterial({ map, roughness: .55 }), o = new THREE.Mesh(q, mat); o.receiveShadow = true; o.matrixAutoUpdate = false; put(o, 'highway signs', { reach: 520, castShadow: false }); return { dispose() { map.dispose(); mat.dispose(); } };
}
