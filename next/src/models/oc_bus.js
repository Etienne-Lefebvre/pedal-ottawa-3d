// A city bus in OC Transpo's colours: white, a red front, a red tail that sweeps up to the roof, a grey skirt. 12.2 m long, low floor, two doors on the curb side
// (+x; the front faces -z). Without the operator's logo. The boards above the windshield, beside the front door and at the back show line and destination: one
// picture with a row for each, and every bus says by its colour which row is its own (see signRow and next/src/buses.js).
import { plates } from './_car.js';
export const meta = { id: 'oc_bus', name: 'City bus', about: 'It keeps to the timetable of OC Transpo: line, destination, stops and times.', kind: 'vehicle', demo: { speed: 1, brake: 0 } };
export const H = 6.1, W = 1.295, DOOR = 4.9; // half its length and width, how far the front door is ahead of the middle
const RED = 0xa81118, WHITE = 0xe9eae6, GREY = 0x565c60, BLACK = 0x101214, FZ = -3.45, RZ = 2.75, AR = .58, AY = .49, RF = .36, RR = .26, LOW = .32, SK = .52, EDGE = 2.62, TOP = 3.04;

const ROWS = 48; let sheet, pen, tex; const rows = new Map();
function board(i, ref, to) {
  const g = pen, y = i * 64; g.fillStyle = '#07080a'; g.fillRect(0, y, 384, 64); g.fillStyle = '#fff1d0'; g.textBaseline = 'middle'; let x = 12; if (ref) { g.font = '700 46px Arial, sans-serif'; g.fillText(ref, x, y + 34); x += g.measureText(ref).width + 18; }
  let z = 36; do g.font = `600 ${z}px Arial, sans-serif`; while (g.measureText(to).width > 372 - x && --z > 18); g.fillText(to, x, y + 34, 372 - x); tex.needsUpdate = true;
}
function atlas(T) { if (tex) return tex; sheet = document.createElement('canvas'); sheet.width = 384; sheet.height = 64 * ROWS; pen = sheet.getContext('2d'); tex = new T.CanvasTexture(sheet); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; board(0, '', 'Not in service'); rows.set('|', 0); return tex; }
/** The colour that makes a bus show this line and destination. */
export function signRow(ref, to) { const k = ref + '|' + to; if (!pen) return 2; let i = rows.get(k); if (i === undefined) { i = rows.size < ROWS ? rows.size : 1 + rows.size % (ROWS - 1); for (const [q, r] of rows) if (r === i) rows.delete(q); rows.set(k, i); board(i, ref, to); } return i * 4 + 2; }
let sign; function signs(k) {
  if (sign) return sign; const T = k.THREE, m = sign = new T.MeshBasicMaterial({ map: atlas(T), toneMapped: false }); m.name = 'bus sign'; m.userData.noShadow = true;
  m.onBeforeCompile = s => { s.uniforms.uNight = k.U.uNight; s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nfloat rw = 0.;\n#ifdef USE_INSTANCING_COLOR\n{ float b = instanceColor.b; b = b <= .0031308 ? b * 12.92 : 1.055 * pow(b, 1. / 2.4) - .055; rw = floor(b * 255. / 4. + .01); }\n#endif\nvMapUv.y = 1. - (rw + 1. - vMapUv.y) / ${ROWS}.;`).replace('#include <color_vertex>', ''); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(1., 1.5, uNight);'); }; m.customProgramCacheKey = () => 'bussign'; return m;
}
/** What one sees through the windows: seats, poles, a few passengers under a lit ceiling, and the driver. One strip from the front to the back, 0.3 to 2.7 m above the street, and below it what the windshield shows. */
const DROP = 1.14, TALL = 2.7 + DROP, SHIELD = .36; // metres of picture below the strip, its height in all, the share of its width that the windshield takes
function inside(g, w, h) {
  const X = z => (z + H) / (2 * H) * w, Y = y => (2.7 - y) / TALL * h, R = (z0, z1, y0, y1, c) => { g.fillStyle = c; g.fillRect(X(z0), Y(y1), X(z1) - X(z0), Y(y0) - Y(y1)); }; const a = g.createLinearGradient(0, 0, 0, Y(.3)); a.addColorStop(0, '#6d6c62'); a.addColorStop(.12, '#4a4d4c'); a.addColorStop(.5, '#2b3032'); a.addColorStop(1, '#181b1d'); g.fillStyle = a; g.fillRect(0, 0, w, Y(.27));
  R(-5.6, 5, 2.36, 2.42, '#e8e2c8'); for (let z = -4; z < 4.6; z += .82) { const low = z < 1.4, y = low ? .95 : 1.3; R(z, z + .1, y, y + .62, '#7a1a22'); R(z, z + .42, y - .06, y + .02, '#5c1118'); } for (let z = -4.6; z < 4.5; z += 1.36) R(z, z + .035, .4, 2.4, '#c2a63a');
  const coats = ['#1c2430', '#3b2d28', '#26382f', '#4c4a46', '#52202a', '#2a2f55'], skin = ['#8d6248', '#5a3b2b', '#a87c62', '#6e4a36']; for (const [i, z] of [-3.3, -2.45, -1.7, -.6, .2, 1.95, 2.8, 3.6].entries()) { const y = z < 1.4 ? 1.36 : 1.7; g.fillStyle = coats[i % 6]; g.beginPath(); g.roundRect(X(z) - 15, Y(y + .02), 33, Y(y - .5) - Y(y), 10); g.fill(); g.fillStyle = skin[i % 4]; g.beginPath(); g.ellipse(X(z), Y(y + .14), 10, 14, 0, 0, 7); g.fill(); g.fillStyle = '#15110f'; g.beginPath(); g.ellipse(X(z) + 1, Y(y + .2), 11, 9, 0, 0, 7); g.fill(); }
  // the driver from the side, at the wheel, with the wall behind the seat
  const blob = (x, y, a, b, c, t = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); }, limb = (c, q, ...p) => { g.strokeStyle = c; g.lineWidth = q; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  R(-4.5, -4.44, .4, 2.3, '#17191b'); R(-4.76, -4.64, 1.02, 1.78, '#26292c'); limb('#0d0f11', 7, [X(-5.42), Y(1.42)], [X(-5.24), Y(1.16)]); limb('#1b2742', 34, [X(-4.86), Y(1.1)], [X(-4.88), Y(1.5)]); limb('#22304f', 15, [X(-4.9), Y(1.54)], [X(-5.06), Y(1.26)], [X(-5.28), Y(1.3)]); blob(X(-5.3), Y(1.3), 7, 6, '#8d6248');
  limb('#8d6248', 12, [X(-4.89), Y(1.62)], [X(-4.9), Y(1.72)]); blob(X(-4.92), Y(1.82), 13, 19, '#8d6248'); blob(X(-4.88), Y(1.88), 13, 14, '#1c1512');
  // through the windshield: the dark aisle with its poles, the driver on the left as they see it (-x), the dashboard
  g.save(); g.translate(0, Y(.22)); g.beginPath(); const Wd = w * SHIELD, Hd = Y(-DROP) - Y(.22); g.rect(0, 0, Wd, Hd); g.clip(); const x = m => (m + 1.3) / 2.6 * Wd, y = m => (2.42 - m) / 1.34 * Hd, b = g.createLinearGradient(0, 0, 0, Hd); b.addColorStop(0, '#3a3c39'); b.addColorStop(.18, '#24282a'); b.addColorStop(1, '#101315'); g.fillStyle = b; g.fillRect(0, 0, Wd, Hd);
  g.fillStyle = '#8f8b7a'; g.fillRect(x(-.5), y(2.33), x(.5) - x(-.5), 5); for (const [m, t] of [[.18, 1.62], [.5, 1.66], [.82, 1.58]]) { g.fillStyle = '#4c1219'; g.fillRect(x(m) - 24, y(t), 48, 60); } for (const m of [.02, .34, 1]) { g.fillStyle = '#8a7429'; g.fillRect(x(m), y(2.4), 5, Hd); }
  g.fillStyle = '#1f2224'; g.beginPath(); g.roundRect(x(-.8), y(1.86), x(-.3) - x(-.8), Hd, 22); g.fill(); g.fillStyle = '#1b2742'; g.beginPath(); g.roundRect(x(-.8), y(1.6), x(-.3) - x(-.8), Hd, [40, 40, 0, 0]); g.fill(); for (const s of [-1, 1]) limb('#22304f', 30, [x(-.55 + s * .22), y(1.5)], [x(-.55 + s * .3), y(1.24)], [x(-.55 + s * .19), y(1.2)]);
  limb('#8d6248', 34, [x(-.55), y(1.58)], [x(-.55), y(1.68)]); blob(x(-.55), y(1.79), 27, 24, '#8d6248'); blob(x(-.55), y(1.87), 29, 14, '#1c1512'); g.strokeStyle = '#08090a'; g.lineWidth = 9; g.beginPath(); g.ellipse(x(-.55), y(1.2), x(.24) - x(0), 26, 0, Math.PI, 2 * Math.PI); g.stroke(); for (const s of [-1, 1]) blob(x(-.55 + s * .19), y(1.24), 13, 9, '#8d6248');
  g.fillStyle = '#0b0d0e'; g.fillRect(0, y(1.17), Wd, Hd); g.restore();
}

export function build(k, detail) {
  const T = k.THREE, far = detail > 0, P = { paint: [], matte: [], metal: [], glass: [], glow: [], chrome: [] }, extra = [];
  const arch = z => { let y = LOW; for (const c of [FZ, RZ]) { const d = Math.abs(z - c); if (d < AR) y = Math.max(y, AY + Math.sqrt(AR * AR - d * d)); } return y; };
  const lean = y => y <= EDGE ? 0 : .34 * (1 - Math.sqrt(Math.max(0, 1 - ((y - EDGE) / (TOP - EDGE)) ** 2))), rake = (z, y) => { const f = Math.max(0, Math.min(1, (-H + 1 - z) / 1)); return .17 * f * f * Math.max(0, (y - 1) / 1.7) ** 1.3; };
  // the outline from above, one half, from the middle of the front to the middle of the back: [x, z(y), out x, out z]
  const at = z => typeof z === 'function' ? z : () => z, col = (x, z, nx, nz) => ({ x, z: at(z), nx, nz }), cor = (n, r, s) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2, u = s < 0 ? a : Math.PI / 2 - a; return col(W - r + Math.sin(u) * r, s * (H - r + Math.cos(u) * r), Math.sin(u), s * Math.cos(u)); });
  const n = far ? 2 : 6, slantF = y => Math.max(-H + RF + .02, -H + .7 + (y - 1.3) * .3), slantR = y => Math.max(RZ + AR + .03, H - 2.7 + (y - .5) * .62), arcs = c => (far ? [1, .7, 0, -.7, -1] : [1, .985, .94, .85, .72, .55, .35, .12, -.12, -.35, -.55, -.72, -.85, -.94, -.985, -1]).map(q => col(W, c - q * AR, 1, 0));
  const nose = [col(0, -H, 0, -1), col(.5, -H, 0, -1), ...cor(n, RF, -1), col(W, slantF, 1, 0)], mid = [col(W, slantF, 1, 0), col(W, -4.4, 1, 0), ...arcs(FZ), col(W, 0, 1, 0), ...arcs(RZ), col(W, slantR, 1, 0)], tail = [col(W, slantR, 1, 0), col(W, 5.2, 1, 0), ...cor(n, RR, 1), col(0, H, 0, 1)];
  const pt = (c, y, off, s) => { const d = lean(y) - off, z = c.z(y), Z = z - c.nz * d; return [s * Math.max(0, c.x - c.nx * d), y, Z + rake(z, y)]; };
  /** A piece of the skin on both sides: columns by heights (numbers, or functions of a column). */
  const strip = (cols, ys, hex, off = 0) => [1, -1].map(s => { const L = s > 0 ? cols : [...cols].reverse(); return k.skin(ys.map(y => L.map(c => pt(c, typeof y === 'function' ? y(c) : y, off, s))).reverse(), hex); });
  const foot = c => arch(c.z(LOW)), skirt = c => Math.max(foot(c), SK), up = far ? [skirt, 1.2, EDGE] : [skirt, 1.2, 2, EDGE], curve = far ? [EDGE, 2.88, TOP] : [EDGE, 2.76, 2.88, 2.97, 3.02, TOP], dirt = g => k.shade(g, (x, y, z, c) => c.multiplyScalar(1 - .34 * Math.max(0, Math.min(1, (1 - y) / .7))));
  for (const [cols, hex] of [[nose, RED], [mid, WHITE], [tail, RED]]) { P.paint.push(...strip(cols, up, hex).map(dirt), ...strip(cols, curve, hex)); P.paint.push(...strip(cols, [foot, skirt], GREY).map(dirt)); }
  { const ring = [...nose, ...mid, ...tail].map(c => pt(c, TOP, 0, 1)).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[2] - a[i - 1][2]) > .02).map(p => [p[0], p[2]]); P.matte.push(k.prism([...ring, ...ring.slice(1, -1).reverse().map(([x, z]) => [-x, z])], TOP - .03, TOP, 0xd2d4d1)); }
  P.matte.push(k.box(2.2, .08, 11.6, BLACK, 0, LOW + .06, 0)); for (const z of [FZ, RZ]) P.matte.push(k.box(2.5, .03, 1.2, 0x08090a, 0, 1.1, z), k.box(1.5, .8, 1.2, 0x08090a, 0, .72, z));
  // what stands on the roof
  P.matte.push(k.rbox(1.9, .26, 2.6, .1, 0xdcdedb, 0, TOP + .12, 3.4), k.rbox(1.6, .2, 3.2, .08, 0xdcdedb, 0, TOP + .09, -1.2)); if (!far) for (const x of [-.45, .45]) P.matte.push(k.cyl(.3, .3, .02, 0x3a3d3f, 18, x, TOP + .262, 3.4));

  // ---- glass. Side windows in a black band; the doors on the curb side
  const right = [[-4.2, -3], [-2.9, -1.4], [-1.3, .32], [1.82, 3.1], [3.2, 4.3]], left = [[-4.4, -3], [-2.9, -1.5], [-1.4, 0], [.1, 1.5], [1.6, 3], [3.1, 4.3]], pane = (s, z0, z1, y0, y1, off) => { const g = new T.PlaneGeometry(z1 - z0, y1 - y0); g.rotateY(s * Math.PI / 2); g.translate(s * (W + off), (y0 + y1) / 2, (z0 + z1) / 2); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getZ(i) + H) / (2 * H), (p.getY(i) + DROP) / TALL); return k.paint(g, 0xffffff); };
  const seen = [], band = (s, z0, z1, y0, y1) => P.matte.push(k.paint(new T.PlaneGeometry(z1 - z0, y1 - y0).rotateY(s * Math.PI / 2), BLACK, s * (W + .003), (y0 + y1) / 2, (z0 + z1) / 2));
  band(1, -4.27, .37, 1.16, 2.5); band(1, 1.76, 4.38, 1.16, 2.5); band(-1, -5.5, 4.38, 1.16, 2.5); for (const [a, b] of right) seen.push(pane(1, a, b, 1.22, 2.44, .007)); for (const [a, b] of left) seen.push(pane(-1, a, b, 1.22, 2.44, .007)); seen.push(pane(-1, -5.42, -4.5, 1.22, 2.44, .007));
  for (const [a, b] of [[-5.5, -4.34], [.46, 1.68]]) { band(1, a, b, .4, 2.5); const m = (a + b) / 2; seen.push(pane(1, a + .07, m - .035, .5, 2.42, .007), pane(1, m + .035, b - .07, .5, 2.42, .007)); if (!far) for (const z of [m - .09, m + .09]) P.metal.push(k.box(.03, .9, .03, 0xc9a52c, W + .035, 1.35, z)); }
  const face = nose.slice(0, -1).filter(c => c.nx < .97);
  for (const g of strip(face, far ? [1.08, 2.42] : [1.08, 1.5, 2, 2.42], 0xffffff, .007)) { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = (p.getX(i) + 1.3) / 2.6 * SHIELD; u[i * 2 + 1] = (p.getY(i) - 2.2 + DROP) / TALL; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); seen.push(g); }
  { const d = k.decal(k.merge(seen.map(g => g.index ? g.toNonIndexed() : g)), 2048, 656, inside, { glow: .9, key: 'oc-bus-inside', rough: .06 }); if (!d.mat.userData.street) { d.mat.userData.street = 1; d.mat.userData.noShadow = true; k.reflective(d.mat); } extra.push(d); }
  // windshield, the board above it, wipers; the window and the louvres at the back
  P.matte.push(...strip(face, [1, 1.9, 2.5], BLACK, .003)); if (!far) { P.matte.push(k.box(.03, 1.36, .02, BLACK, 0, 1.75, -H + .06, -.14)); for (const s of [-1, 1]) P.matte.push(k.box(.7, .018, .02, BLACK, s * .5, 1.16, -H - .02, 0, 0, s * .12)); }
  P.matte.push(k.box(1.84, .8, .02, BLACK, 0, 2.05, H)); P.glass.push(k.box(1.76, .72, .022, 0x1a242b, 0, 2.05, H + .003)); if (!far) for (let i = 0; i < 7; i++) P.matte.push(k.box(1.5, .035, .02, 0x24282b, 0, .86 + i * .09, H + .006, .5));
  { const board = (w, h, f) => { const g = new T.PlaneGeometry(w, h); f(g); return g.toNonIndexed(); }, all = [board(1.75, .27, g => g.rotateY(Math.PI).rotateX(.13).translate(0, 2.62, -H + rake(-H, 2.62) - .018)), board(1.1, .18, g => g.rotateY(Math.PI / 2).translate(W + .009, 2.34, -3.62)), board(.95, .16, g => g.translate(0, 2.56, H + .012))]; extra.push({ geo: k.merge(all), mat: signs(k), tint: true }); }
  P.matte.push(k.box(1.86, .32, .012, 0x07080a, 0, 2.62, -H + rake(-H, 2.62) - .004, .13));

  // ---- lamps, bumpers, plates, mirrors, the folded bike rack
  for (const s of [-1, 1]) { P.matte.push(k.rbox(.5, .19, .05, .06, BLACK, s * .84, .82, -H + .02)); P.glow.push(k.cyl(.072, .072, .02, 0xf4f2e6, 14, s * .74, .82, -H - .012, Math.PI / 2), k.cyl(.072, .072, .02, 0xf4f2e6, 14, s * .93, .82, -H - .012, Math.PI / 2)); P.matte.push(k.cyl(.045, .045, .02, 0xc8701a, 10, s * 1.05, .82, -H - .004, Math.PI / 2)); P.glow.push(k.box(.11, .3, .02, 0x5a070b, s * 1.02, 1.05, H + .008)); P.matte.push(k.box(.11, .12, .02, 0xc8701a, s * 1.02, .82, H + .008)); }
  P.matte.push(k.rbox(2.4, .22, .14, .05, 0x23272a, 0, .5, -H - .02), k.rbox(2.4, .22, .12, .05, 0x23272a, 0, .5, H + .02));
  if (!far) { for (const s of [-1, 1]) { P.matte.push(k.rod([s * 1.1, 2.6, -H + .25], [s * 1.36, 2.42, -H - .16], .018, BLACK), k.rbox(.2, .4, .09, .04, BLACK, s * 1.4, 2.16, -H - .16)); } for (const x of [-.7, .7]) P.metal.push(k.box(.035, .62, .035, 0x9a9fa2, x, .86, -H - .13)); for (const y of [.62, .86, 1.14]) P.metal.push(k.box(1.44, .03, .035, 0x9a9fa2, 0, y, -H - .13)); }
  { const g = new T.PlaneGeometry(.305, .1525).toNonIndexed(); g.translate(0, .68, H + .02); const h = new T.PlaneGeometry(.305, .1525).toNonIndexed(); h.rotateY(Math.PI).translate(.0, .5, -H - .1); extra.push({ geo: k.merge([g, h]), mat: plates(k), tint: true }); }

  // ---- wheels
  const wheel = (s, two) => { const g = two ? 14 : 24, o = { rubber: [k.cyl(.49, .49, .29, 0x15161a, far ? 10 : g + 6, s * 1.09, 0, 0, 0, 0, Math.PI / 2)], metal: [k.cyl(.3, .3, .02, 0xb9bdbf, far ? 8 : 18, s * 1.24, 0, 0, 0, 0, Math.PI / 2)] }; if (!far) { o.metal.push(k.cyl(.11, .13, .09, 0xa4a9ab, 12, s * 1.26, 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; o.metal.push(k.cyl(.02, .02, .04, 0x8b9092, 6, s * 1.255, Math.sin(a) * .21, Math.cos(a) * .21, 0, 0, Math.PI / 2)); } } return o; };
  const pair = two => { const a = wheel(1, two), b = wheel(-1, two); return { rubber: [...a.rubber, ...b.rubber], metal: [...a.metal, ...b.metal] }; };
  const joints = { front: { at: [0, .49, FZ], parts: pair() }, back: { at: [0, .49, RZ], parts: pair(1) }, brake: { at: [0, 1.05, H + .014], parts: { signal: [-1, 1].map(s => k.box(.1, .28, .012, 0xff1a14, s * 1.02, 0, 0)) } } };
  return { parts: P, extra, joints, contact: [W * 1.86, H * .97, .55, .97], animate(J, t, s) { const r = -(s.roll !== undefined ? s.roll : t * (s.speed || 0) / .49); J.front.rotation.x = r; J.back.rotation.x = r; if (J.brake) J.brake.scale.setScalar((s.brake || 0) > .4 ? 1 : .001); } };
}
