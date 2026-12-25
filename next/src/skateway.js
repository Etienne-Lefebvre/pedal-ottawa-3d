// The Rideau Canal Skateway in its season, drawn: the swept ice between banks of snow, the wooden stairs down to it, the changing huts, the signs and the outdoor rinks.
// Where all of it lies is mapped (ice.js). How the huts, the stairs, the benches and the signs look is typical, not surveyed: the same as in the first ride (js/skateway.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drape, land, FROZEN } from './land.js';
import { KERB } from './ground.js';
import { materials } from './kit.js';
import { box } from './shapes.js';
import { patch } from './road/shade.js';
import { SHEETS, SKATEWAY, RINK, freeze, huts, iceHeight, onCanal, onStairs, byHut, readIce, stairs, things } from './ice.js';
const WOOD = 0x9a784f, DARK = 0x74593b, RED = 0x8e2320, WHITE = 0xe6e4de, STEEL = 0x767c80;

/** Swept ice: pale grey, darker where it is clear, white with frost, scored by blades. */
const ICE = `vec2 w = vP.xz; float far = length(vP - cameraPosition); vec4 n1 = texture2D(tN, w / 47.), n2 = texture2D(tN, w / 11.), n3 = texture2D(tN, w / 2.1);
  float clear = smoothstep(.42, .60, n1.r * .55 + n2.g * .45), frost = smoothstep(.50, .70, n2.b * .5 + n3.r * .5) * .5, near = smoothstep(46., 5., far), mk = 0.;
  for (int i = 0; i < 5; i++) { float a = float(i) * .62 + .35; vec2 d = vec2(cos(a), sin(a)); float bend = texture2D(tN, w / 71. + float(i) * .21).r * 5.; vec2 q = vec2(dot(w, d) / 17., (dot(w, vec2(-d.y, d.x)) + bend) / 1.3); mk = max(mk, smoothstep(.60, .70, texture2D(tN, q).g) * (.5 + .5 * texture2D(tN, w / 5. + float(i) * .3).r)); }
  float cr = smoothstep(.016, .0, abs(texture2D(tN, w / 23.).r - .5)) * .5; vec3 c = mix(vec3(.47, .555, .61), vec3(.235, .315, .365), clear * .85); c = mix(c, vec3(.78, .835, .89), clamp(frost + mk * .5 * near + cr * .6 + lSnow.w * .4 * n3.g, 0., .92));
  diffuseColor.rgb = c; gRough = mix(.40, .15, clear) + .4 * frost + .12 * mk * near; gN = normalize(vec3((n3.r - .5) * .05, 1., (n3.g - .5) * .05)); if (uWet > .01) gGloss = uWet * .6;`;
const iceMat = () => { const m = patch(new THREE.MeshStandardMaterial(), 'skate', { colour: ICE }); m.defines.NO_SNOW = ''; m.name = 'swept ice'; return m; };
const flat = (ring, y) => { const P = ring.map(p => new THREE.Vector2(p[0], p[1])), I = THREE.ShapeUtils.triangulateShape(P, []).flat(), g = new THREE.BufferGeometry(), p = new Float32Array(P.length * 3), n = new Float32Array(P.length * 3); P.forEach((q, i) => { p.set([q.x, y, q.y], i * 3); n[i * 3 + 1] = 1; });
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]]; if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(I); return g; };

/** The snow swept off the ice, heaped along its edge. ring: the ice on its inside; room(x, z, outwards) says how wide the heap can be and whether it ends at a wall. In lengths of some 300 m, so that only what is in sight gets drawn. */
function banks(ring, height, room, clear) {
  const n = ring.length, area = ring.reduce((s, [x, z], i) => { const [u, w] = ring[(i + 1) % n]; return s + x * w - u * z; }, 0), edge = i => { const [a, b] = ring[i % n], [c, d] = ring[(i + 1) % n], k = Math.sign(area) / (Math.hypot(c - a, d - b) || 1); return [(d - b) * k, -(c - a) * k]; };
  const pos = [], ACROSS = [0, .3, .75, 1.25, 1.9, 2.6], RISE = [0, .16, .4, .47, .38, .3], lump = (x, z) => Math.sin(x * .9 + z * .4) * .4 + Math.sin(x * .31 - z * .83) * .35 + Math.sin(x * 2.7 + z * 1.9) * .25;
  for (let i = 0; i < n; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.1)), n0 = edge(i + n - 1), n1 = edge(i), n2 = edge(i + 1);
    for (let k = 0; k < m; k++) { const t = k / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t, w0 = Math.max(0, .5 - t), w2 = Math.max(0, t - .5), nx = n1[0] * (1 - w0 - w2) + n0[0] * w0 + n2[0] * w2, nz = n1[1] * (1 - w0 - w2) + n0[1] * w0 + n2[1] * w2, L = Math.hypot(nx, nz) || 1, R = room(x, z, nx / L, nz / L);
      ACROSS.forEach((d, c) => { const out = Math.min(d, R.wide) + (c && c < 5 ? lump(z * 1.3, x) * .08 : 0), px = x + nx / L * out, pz = z + nz / L * out, last = c === ACROSS.length - 1, up = clear(px, pz) || (last && !R.wall) ? 0 : RISE[c] * (1 + .5 * lump(px, pz)) * Math.min(1, R.wide / 1.2); pos.push(px, height(px, pz) + up - .02, pz); }); } }
  const C = ACROSS.length, rows = pos.length / 3 / C, out = []; pos.push(...pos.slice(0, C * 3)); // round to the first row again
  for (let from = 0; from < rows; from += 320) { const m = Math.min(320, rows - from), ix = []; for (let r = 0; r < m; r++) for (let c = 0; c + 1 < C; c++) { const a = r * C + c, b = a + C; ix.push(...(area > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(from * C * 3, (from + m + 1) * C * 3), 3)); g.setIndex(ix); g.computeVertexNormals(); out.push(g); } return out;
}

/** Boxes in the axes of a stair or a hut: x to the right of whoever looks along yaw, y up, z ahead. */
class Boxes {
  constructor() { this.by = {}; }
  add(f, slot, hex, w, h, d, x, y, z, pitch = 0) { const g = box(w, h, d, hex); if (pitch) g.rotateX(pitch); g.translate(x, y, -z).rotateY(-f.yaw).translate(f.x, f.y, f.z); (this.by[slot] ??= []).push(g); }
  meshes(group) { const M = materials(); for (const k in this.by) { const m = new THREE.Mesh(mergeGeometries(this.by[k]), M[k]); m.castShadow = m.receiveShadow = true; m.name = 'skateway ' + k; group.add(m); } }
}
function buildStairs(B) {
  for (const s of stairs()) {
    const f = { x: s.x, y: 0, z: s.z, yaw: s.yaw }, w = s.half * 2, drop = s.top - s.foot, run = s.to - s.from, n = Math.max(2, Math.round(drop / .17)), pitch = -Math.atan2(drop, run), slope = Math.hypot(drop, run); B.add(f, 'timber', WOOD, w, .08, s.from + .4 - Math.max(0, s.wall - 1.6), 0, s.top - .04, (s.from + .4 + Math.max(0, s.wall - 1.6)) / 2 - .2);
    for (let i = 1; i < n; i++) B.add(f, 'timber', WOOD, w, .05, run / n + .03, 0, s.top - drop * i / n - .025, s.from + run * (i - .5) / n);
    for (const side of [-1, 1]) { const x = side * (s.half + .03), start = s.wall - .5; B.add(f, 'timber', DARK, .06, .26, slope, x, (s.top + s.foot) / 2 - .06, (s.from + s.to) / 2, pitch);
      for (const up of [.98, .52]) { B.add(f, 'timber', WOOD, .07, .07, s.from - start, x, s.top + up, (start + s.from) / 2); B.add(f, 'timber', WOOD, .07, .07, slope, x, (s.top + s.foot) / 2 + up, (s.from + s.to) / 2, pitch); }
      for (const [z, y] of [[start, s.top], [s.from, s.top], [(s.from + s.to) / 2, (s.top + s.foot) / 2], [s.to, s.foot]]) B.add(f, 'timber', DARK, .09, 1.08, .09, x, y + .5, z); B.add(f, 'timber', DARK, .12, drop, .12, side * (s.half - .1), s.foot + drop / 2 - .08, s.from - .1);
      const bench = side * (s.half + 1.9), z = s.to + 1.1; B.add(f, 'timber', WOOD, 2, .06, .42, bench, s.foot + .46, z); for (const e of [-.8, .8]) B.add(f, 'timber', DARK, .09, .44, .36, bench + e, s.foot + .22, z); } // to lace up one's skates
  }
}
const HUT = 2.9;
function buildHuts(B) {
  for (const h of huts()) { const f = { x: h.x, y: iceHeight(), z: h.z, yaw: h.yaw }, w = h.long, d = h.wide; B.add(f, 'paint', RED, w, HUT, d, 0, .25 + HUT / 2, 0); B.add(f, 'timber', DARK, w + .3, .25, d + 1.6, 0, .125, .65); B.add(f, 'paint', WHITE, w + .7, .22, d + 1, 0, HUT + .36, 0); for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) B.add(f, 'paint', WHITE, .18, HUT, .18, x, .25 + HUT / 2, z);
    const n = Math.max(3, Math.floor(w / 3)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n, door = i % 3 === 1; B.add(f, 'paint', WHITE, door ? 1.24 : 1.5, door ? 2.24 : 1.1, .08, x, door ? 1.37 : 1.85, d / 2); if (door) B.add(f, 'paint', 0x5b1715, 1.05, 2.12, .12, x, 1.31, d / 2); else B.add(f, 'glow', 0x6b5232, 1.3, .9, .12, x, 1.85, d / 2); /* lit from inside in the evening; the slot 'window' would light only parts of a pane this small */ } }
}
/** Signs at the top of the stairs and on the huts. The Skateway is open while anybody can see them. */
const SIGN = { w: 1.25, h: .84, px: 512, py: 344 };
function buildSigns(B, group) {
  const S = stairs(), H = huts(), cells = [...S.map(s => s.name), ...(H.length ? [null] : [])], c = document.createElement('canvas'), rows = Math.ceil(cells.length / 2), g = c.getContext('2d'), L = []; c.width = SIGN.px * 2; c.height = SIGN.py * rows; g.textAlign = 'center'; g.textBaseline = 'middle';
  cells.forEach((name, i) => { const x = i % 2 * SIGN.px, y = (i >> 1) * SIGN.py, line = (t, q, at, hex = '#fff', k = 700) => { g.fillStyle = hex; g.font = `${k} ${q}px Overpass, Arial, sans-serif`; g.fillText(t, x + SIGN.px / 2, y + at, SIGN.px - 28); }; g.fillStyle = '#17324d'; g.fillRect(x, y, SIGN.px, SIGN.py); if (name === null) { line('Change hut', 74, 118); line('Vestiaire', 74, 226); return; }
    line('Rideau Canal Skateway', 42, 48); line('Patinoire du canal Rideau', 38, 98); if (name) { line(name + ' Stairs', 34, 166, '#cfe0ee', 600); line('Escalier ' + name, 34, 208, '#cfe0ee', 600); } g.fillStyle = '#1f8a4c'; g.fillRect(x, y + 246, SIGN.px, SIGN.py - 246); line('OPEN · OUVERTE', 46, 299); });
  const put = (cell, f, x, y, z, turn) => { const p = new THREE.PlaneGeometry(SIGN.w, SIGN.h), uv = p.attributes.uv, u = cell % 2, v = cell >> 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + uv.getX(i)) / 2, 1 - (v + 1 - uv.getY(i)) / rows); if (turn) p.rotateY(Math.PI); p.translate(x, y, -z).rotateY(-f.yaw).translate(f.x, f.y, f.z); L.push(p); };
  S.forEach((s, i) => { const f = { x: s.x, y: s.top - .1, z: s.z, yaw: s.yaw }, x = s.half + .95, z = s.wall - .7; put(i, f, x, 1.75, z - .04, false); B.add(f, 'metal', STEEL, SIGN.w + .06, SIGN.h + .06, .05, x, 1.75, z); for (const p of [-.45, .45]) B.add(f, 'metal', STEEL, .07, 2.2, .07, x + p, 1.1, z + .05); }); for (const h of H) put(cells.length - 1, { x: h.x, y: iceHeight(), z: h.z, yaw: h.yaw }, 0, .25 + HUT - .36, h.wide / 2 + .09, true);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ map, roughness: .5 })); m.name = 'skateway signs'; m.receiveShadow = true; group.add(m);
}

export class Skateway {
  constructor(scene, gp) {
    readIce(gp); const was = FROZEN.at, G = this.group = new THREE.Group(); G.name = 'skateway'; const add = (g, m, cast) => { const q = new THREE.Mesh(g, m); q.castShadow = !!cast; q.receiveShadow = true; G.add(q); return q; }, rinks = SHEETS.filter(q => !q.canal), mat = iceMat();
    const wall = (x, z, a, b) => { let d = .3; while (d < 7 && onCanal(x + a * d, z + b * d)) d += .15; return d >= 7 ? { wide: 2.6, wall: false } : { wide: d + .05, wall: true }; }, S = () => iceHeight(), bare = (x, z) => onStairs(x, z, .5) || byHut(x, z);
    add(flat(SKATEWAY, iceHeight()), mat); for (const r of rinks) add(drape(flat(r.ring, RINK)), mat); FROZEN.at = null; const snow = new THREE.MeshStandardMaterial({ color: new THREE.Color(.80, .85, .905), roughness: .9, side: THREE.DoubleSide }); snow.name = 'snow bank'; snow.defines = { ...snow.defines, NO_SNOW: '' };
    for (const g of banks(SKATEWAY, S, wall, bare)) add(g, snow, true); for (const r of rinks) for (const g of banks(r.ring, (x, z) => land(x, z, 0) + KERB + .03, () => ({ wide: 1.7, wall: false }), () => false)) add(g, snow, true); FROZEN.at = was;
    const B = new Boxes(); buildStairs(B); buildHuts(B); buildSigns(B, G); B.meshes(G); scene.add(G); this.things = things();
  }
  /** Out of season there is nothing here. */
  show(on) { this.group.visible = on; freeze(on); }
}
