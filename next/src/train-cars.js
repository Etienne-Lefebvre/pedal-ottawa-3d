// The two trains of the O-Train as shapes, after photographs (tools/data/landmark-photos.md): Alstom's Citadis Spirit on line 1, white with a red and black front, and Stadler's FLIRT on line 2, light grey with a red nose.
// Their lengths and heights are the makers', the places of doors and windows are read off the photographs, and what is on the roofs is simplified. Without the operator's logo and the names of the trains.
// A section lies along z: its back at 0, its front at its length. x is across, y the height above the rails.
import * as THREE from 'three';
import { Tinted } from './road/play.js';

const WHITE = 0xe9ebea, RED = 0xb81419, BLACK = 0x0c0e10, GREY = 0x8d9395, DARK = 0x25292b, FRAME = 0x33383a;
/** sections: metres each, first the one with the cab in front; units: how many such trains are coupled; half: [height, half the width] from the skirt to the ridge of the roof; back(x, y): how far the nose falls back there */
export const KIND = {
  1: { sections: [14.2, 10, 10, 14.2], units: 2, gap: .7, top: 3.47, half: [[.3, 1.2], [.42, 1.3], [.95, 1.325], [1.5, 1.325], [2.1, 1.325], [2.6, 1.325], [2.95, 1.27], [3.22, 1.06], [3.4, .66], [3.47, 0]],
    back: (x, y) => 1.15 * Math.abs(x / 1.325) ** 2.6 + (y < .95 ? .35 * ((.95 - y) / .65) ** 1.5 : 2.05 * ((y - .95) / 2.52) ** 1.35), cab: 3.6, lamp: [.86, .86], sign: [2.72, 2.98, .62], floor: .35 },
  2: { sections: [20.6, 16.2, 6.6, 16.2, 20.6], units: 1, gap: 0, top: 4.12, half: [[.22, 1.2], [.5, 1.36], [1.1, 1.41], [1.7, 1.41], [2.4, 1.41], [3.0, 1.41], [3.45, 1.32], [3.8, 1.04], [4.03, .6], [4.12, 0]],
    back: (x, y) => .8 * Math.abs(x / 1.41) ** 2.4 + (y < 1.5 ? .12 * (1.5 - y) : 2.1 * ((y - 1.5) / 2.62) ** 1.3), cab: 4.7, lamp: [1.02, 1.42], sign: [3.3, 3.52, .5], floor: .58 },
};
export const lengthOf = k => { const s = KIND[k].sections.reduce((a, b) => a + b, 0); return s * KIND[k].units + KIND[k].gap * (KIND[k].units - 1); };

/** Four corners with a direction each */
const quad = (s, P, N, hex) => { s.tone(hex); const o = s.p.length / 3, [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = N[0]; P.forEach((p, k) => { s.p.push(...p); s.n.push(...N[k]); s.u.push(p[2], p[1]); }); if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0) s.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else s.i.push(o, o + 2, o + 1, o, o + 3, o + 2); s.fill(); };
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

function section(line, L, cab, i) {
  const K = KIND[line], H = K.half, n = H.length, body = new Tinted(), glass = new Tinted(), dark = new Tinted();
  const slope = j => { const a = H[Math.max(0, j - 1)], b = H[Math.min(n - 1, j + 1)]; return unit([b[0] - a[0], a[1] - b[1]]); }, front = (x, y) => cab ? L - K.back(x, y) : L - .22;
  // the sides and the roof, from the back to where the nose begins
  for (const side of [-1, 1]) for (let j = 0; j + 1 < n; j++) {
    const [y0, x0] = H[j], [y1, x1] = H[j + 1], a = slope(j), b = slope(j + 1), z0 = front(x0, y0), z1 = front(x1, y1), cut = L - K.cab, y = (y0 + y1) / 2, N = [a, a, b, b].map(q => [q[0] * side, q[1], 0]);
    const roof = y > (line === 1 ? 3 : 3.6), low = line === 1 ? (y < .42 ? DARK : WHITE) : y < .5 ? DARK : 0xdcdfdf, hex = roof ? line === 1 ? 0xd9dcdb : 0xb9bfc0 : low, red = line === 2 ? RED : y < .95 ? RED : y > 2.9 ? WHITE : BLACK;
    if (cab) { quad(body, [[x0 * side, y0, cut], [x0 * side, y0, z0], [x1 * side, y1, z1], [x1 * side, y1, cut]], N, red); quad(body, [[x0 * side, y0, .22], [x0 * side, y0, cut], [x1 * side, y1, cut], [x1 * side, y1, .22]], N, hex); }
    else quad(body, [[x0 * side, y0, .22], [x0 * side, y0, z0], [x1 * side, y1, z1], [x1 * side, y1, .22]], N, hex);
  }
  // the ends towards the next section, and the bellows between them
  for (const [z, d] of cab ? [[.22, -1]] : [[.22, -1], [L - .22, 1]]) for (let j = 0; j + 1 < n; j++) quad(body, [[-H[j][1], H[j][0], z], [H[j][1], H[j][0], z], [H[j + 1][1], H[j + 1][0], z], [-H[j + 1][1], H[j + 1][0], z]], Array(4).fill([0, 0, d]), GREY);
  for (const [z0, z1] of cab ? [[-.24, .24]] : [[-.24, .24], [L - .24, L + .24]]) for (const side of [-1, 1]) for (let j = 0; j + 1 < n; j++) { const a = slope(j), b = slope(j + 1); quad(dark, [[H[j][1] * .88 * side, H[j][0] * .96 + .06, z0], [H[j][1] * .88 * side, H[j][0] * .96 + .06, z1], [H[j + 1][1] * .88 * side, H[j + 1][0] * .96 + .06, z1], [H[j + 1][1] * .88 * side, H[j + 1][0] * .96 + .06, z0]], [a, a, b, b].map(q => [q[0] * side, q[1], 0]), 0x1b1d1e); }
  // the nose
  if (cab) {
    const rows = []; for (let j = 0; j + 1 < n; j++) for (let k = 0; k < 3; k++) rows.push([H[j][0] + (H[j + 1][0] - H[j][0]) * k / 3, H[j][1] + (H[j + 1][1] - H[j][1]) * k / 3]); rows.push(H.at(-1)); const C = 12, e = .02;
    const at = (c, [y, w]) => { const x = (c / C * 2 - 1) * w; return [x, y, L - K.back(x, y)]; }, dir = ([x, y]) => unit([(K.back(x + e, y) - K.back(x - e, y)) / e / 2, (K.back(x, y + e) - K.back(x, y - e)) / e / 2, 1]);
    for (let j = 0; j + 1 < rows.length; j++) for (let c = 0; c < C; c++) {
      const P = [at(c, rows[j]), at(c + 1, rows[j]), at(c + 1, rows[j + 1]), at(c, rows[j + 1])], x = Math.abs((P[0][0] + P[1][0]) / 2), y = (P[0][1] + P[2][1]) / 2, pane = line === 1 ? y > 1.02 && y < 3.02 : y > 1.98 && y < 3.72 && x < 1.24 - (y < 2.2 ? .25 : 0);
      if (pane) quad(dark, P, P.map(dir), BLACK); else quad(body, P, P.map(dir), line === 1 ? y < .42 ? 0x5e1012 : y > 3 ? WHITE : y > .74 ? BLACK : RED : y < .5 ? DARK : RED);
    }
    const [lx, ly] = K.lamp; for (const s of [-1, 1]) { const c = [[-.2, -.09], [.2, -.09], [.2, .09], [-.2, .09]].map(([a, b]) => { const x = s * lx + a, y = ly + b; return [x, y, L - K.back(x, y) + .012]; }); quad(dark, c, c.map(dir), 0x3b4043); }
    // the coupler under the nose
    if (line === 2) { box(dark, 0, .72, L - .1, .55, .5, .8, 0x2a2d2f); for (const s of [-1, 1]) box(dark, s * .95, .72, L - .42, .42, .5, .5, 0x1b1d1e); } else box(dark, 0, .42, L - .3, .3, .22, .5, 0x2a2d2f);
  }
  // windows and doors, on both sides alike
  const from = .55, to = cab ? L - K.cab - (line === 1 ? .1 : .5) : L - .55, X = (line === 1 ? 1.325 : 1.41) + .006, panel = (s, z0, z1, y0, y1, hex, d = 0) => { for (const side of [-1, 1]) quad(s, [[side * (X + d), y0, z0], [side * (X + d), y0, z1], [side * (X + d), y1, z1], [side * (X + d), y1, z0]], Array(4).fill([side, 0, 0]), hex); };
  const run = to - from, power = line === 2 && L < 8;
  if (power) { for (let k = 0; k < 3; k++) panel(dark, from + .3 + k * 1.85, from + 1.75 + k * 1.85, 1.2, 3.1, 0x6f7678); }
  else if (line === 1) {
    // one dark band with the doors in it, white below and above
    const doors = cab ? [run * .3, run * .82] : i === 1 ? [run * .3] : [run * .7]; panel(dark, from, to, 1.12, 2.66, BLACK);
    for (const d of doors) { const z = from + d; panel(dark, z - .78, z + .78, .4, 2.66, 0x15181a, .004); for (const s of [-1, 1]) panel(glass, z + s * .38 - .3, z + s * .38 + .3, .75, 2.45, 0x1c2225, .01); panel(body, z - .03, z + .03, .4, 2.6, FRAME, .012); }
    let z = from + .12; for (const d of [...doors.map(d => from + d - .86), to - .1]) { const w = d - z, k = Math.max(1, Math.round(w / 1.55)); for (let q = 0; q < k && w > .5; q++) panel(glass, z + w * q / k + .05, z + w * (q + 1) / k - .05, 1.22, 2.55, 0x1c2225, .008); z = d + 1.72; }
    for (let k = 0; k < 14; k++) { const f = u => { const e = Math.min(1, u * (to - from) / 6.5); return .5 + .5 * (1 - (1 - e) ** 2) * (cab ? 1 : 0) + (cab ? 0 : .5); }, u0 = k / 14, u1 = (k + 1) / 14, za = to - (to - from) * u0 + (cab && !k ? .1 : 0), zb = to - (to - from) * u1, w0 = .2 - .14 * Math.min(1, u0 * 2), w1 = .2 - .14 * Math.min(1, u1 * 2); for (const side of [-1, 1]) quad(body, [[side * (X + .002), f(u0) - (cab ? w0 : .06), za], [side * (X + .002), f(u1) - (cab ? w1 : .06), zb], [side * (X + .002), f(u1), zb], [side * (X + .002), f(u0), za]], Array(4).fill([side, 0, 0]), RED); }
  } else {
    const doors = cab ? [run * .28, run * .74] : [run * .3, run * .7]; for (const d of doors) { const z = from + d; panel(body, z - .86, z + .86, .55, 2.98, 0xa9afb0, .003); for (const s of [-1, 1]) panel(glass, z + s * .42 - .27, z + s * .42 + .27, 1.25, 2.72, 0x1b2124, .008); panel(dark, z - .02, z + .02, .55, 2.98, DARK, .01); }
    let z = from + .25; for (const d of [...doors.map(d => from + d - 1.05), to - .15]) { const w = d - z, k = Math.max(1, Math.round(w / 1.75)); for (let q = 0; q < k && w > .7; q++) panel(glass, z + w * q / k + .12, z + w * (q + 1) / k - .12, 1.55, 2.72, 0x1b2124, .004); z = d + 2.1; }
    panel(body, from, to, .74, .8, RED, .002);
    // the edge between red and grey is that of a maple leaf
    if (cab) for (const side of [-1, 1]) for (const [y0, y1, d] of [[.5, 1.25, .75], [1.1, 1.75, 1.15], [1.65, 2.35, .6], [2.25, 3.1, .95]]) { const c = L - K.cab, y = (y0 + y1) / 2; quad(body, [[side * (X + .003), y0, c], [side * (X + .003), y, c - d], [side * (X + .003), y, c - d], [side * (X + .003), y1, c]], Array(4).fill([side, 0, 0]), RED); }
    if (cab) panel(dark, L - 3.3, L - 2.15, 1.95, 2.95, BLACK, .004);
  }
  // roof and running gear
  if (line === 1) { for (let z = 1.2; z < (cab ? L - 4.5 : L - 1.6); z += 2.9) box(body, 0, 3.42, z + 1.2, 1.5, .26, 2.4, 0xc9cdcc); } else for (let z = 1; z < (cab ? L - 6 : L - 1.4); z += 4.2) box(body, 0, 4.06, z + 1.7, 1.5, .3, 3.2, 0xa2a9ab);
  for (const z of cab ? [L - (line === 1 ? 4.6 : 5.2)] : line === 1 ? [L / 2] : [.2]) { box(dark, 0, .02, z, 1.9, .5, 2.7, 0x1c1e1f); } if (line === 2 && cab) box(dark, 0, .02, 1, 1.9, .5, 2.7, 0x1c1e1f); box(dark, 0, .2, L / 2, 1.9, .3, L - 5, 0x17191a);
  if (line === 1 && i === 1) { const g = 0x6c7376, y = 3.6; for (const s of [-1, 1]) { bar(dark, [s * .5, y, 2.2], [s * .35, y + .75, 3.5], .05, g); bar(dark, [s * .35, y + .75, 3.5], [s * .55, 4.86, 2.5], .04, g); } bar(dark, [-.85, 4.88, 2.5], [.85, 4.88, 2.5], .09, g); }
  return { body, glass, dark };
}
/** A block, y at its foot */
function box(s, x, y, z, w, h, l, hex) { s.tone(hex); s.bar([x, y, z - l / 2], [x, y, z + l / 2], w, h); for (const d of [-1, 1]) s.quad([x - w / 2, y, z + d * l / 2], [x + w / 2, y, z + d * l / 2], [x + w / 2, y + h, z + d * l / 2], [x - w / 2, y + h, z + d * l / 2], [0, 0, d]); s.fill(); }
function bar(s, a, b, w, hex) { s.tone(hex); if (Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2])) s.bar(a, b, w, w); else s.bar(a, b, w, w); s.fill(); }

const MAT = {}; const mats = () => MAT.body ? MAT : Object.assign(MAT, {
  body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .12, side: THREE.DoubleSide }), dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .3, side: THREE.DoubleSide }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .3, emissive: 0xffe6bd, emissiveIntensity: 0, side: THREE.DoubleSide }), white: new THREE.MeshBasicMaterial({ color: 0xfff6e2, toneMapped: false }), red: new THREE.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }) });
/** How bright the windows are: 0 by day, 1 at night */
export const glow = v => { mats().glass.emissiveIntensity = .04 + v * .85; };

const shapes = new Map(); function shape(line, i) {
  const K = KIND[line], n = K.sections.length, end = i === 0 || i === n - 1, key = line + ':' + (end ? 'cab' : K.sections[i] + (i === 1 ? 'p' : '')); if (shapes.has(key)) return shapes.get(key);
  const s = section(line, K.sections[i], end, i), M = mats(), g = {}; for (const k of ['body', 'glass', 'dark']) { const m = s[k].mesh(M[k]); if (m) g[k] = m.geometry; } if (end) { const l = new Tinted(), [lx, ly] = K.lamp, L = K.sections[i]; for (const e of [-1, 1]) { const c = [[-.13, -.05], [.13, -.05], [.13, .05], [-.13, .05]].map(([a, b]) => { const x = e * lx + a, y = ly + b; return [x, y, L - K.back(x, y) + .03]; }); quad(l, c, Array(4).fill([0, 0, 1]), 0xffffff); } g.lamp = l.mesh(M.white).geometry; }
  shapes.set(key, g); return g;
}
const boards = new Map(); function board(line, to) {
  const key = line + to; if (boards.has(key)) return boards.get(key); const K = KIND[line], c = document.createElement('canvas'); c.width = 384; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#050607'; g.fillRect(0, 0, 384, 64); g.fillStyle = '#ffb13b'; g.textBaseline = 'middle'; g.textAlign = 'center'; let z = 46; do g.font = `600 ${z}px Arial, sans-serif`; while (g.measureText(line + ' ' + to).width > 370 && --z > 16); g.fillText(line + ' ' + to, 192, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const [y0, y1, w] = K.sign, L = K.sections[0], P = [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([x, y]) => [x, y, L - K.back(w * .7, y) + .05]), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, 1, 1, 1], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); G.computeVertexNormals();
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide })); boards.set(key, m); return m;
}
/** A train to be moved: sections from its front to its back, each { mesh, from, to, turned } with metres behind the front */
export function makeTrain(line, to) {
  const K = KIND[line], M = mats(), n = K.sections.length, out = []; let s = 0; for (let u = 0; u < K.units; u++) { for (let i = 0; i < n; i++) {
    const g = shape(line, i), L = K.sections[i], o = new THREE.Group(), last = i === n - 1; for (const k of ['body', 'glass', 'dark']) if (g[k]) { const m = new THREE.Mesh(g[k], M[k]); m.castShadow = k === 'body'; m.receiveShadow = true; o.add(m); }
    if (g.lamp && (!i && !u || last && u === K.units - 1)) o.add(new THREE.Mesh(g.lamp, i ? M.red : M.white)); if (!i && !u) o.add(board(line, to).clone()); for (const m of o.children) m.matrixAutoUpdate = false; o.matrixAutoUpdate = false; out.push({ mesh: o, from: s, to: s + L, turned: last }); s += L; } s += K.gap; }
  return out;
}
