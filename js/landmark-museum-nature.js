import { LandmarkModel, WINDOW, inset, ngon, outward, rect } from './landmark-kit.js';

// The Canadian Museum of Nature, 240 McLeod Street (David Ewart, 1905-1911): a Scottish baronial castle of rough sandstone,
// four storeys under battlements, with a tower at every outer corner and a round hall at the back. Over the entrance stands
// the lantern of glass that took the place of the lost tower in 2010.
//
// Outlines are OpenStreetMap's; heights are the federal 1 m surface survey's. The walls follow openly licensed photographs
// (tools/data/landmark-photos.md), which show the front, the west end and the round hall: the rest of the back is assumed
// to be like them, and so is the number of the windows.
//
// Its own axes: x along the front, z towards McLeod Street.

export const NATURE_FRAME = { ox: 331, oz: 910, ux: -69, uz: 39 };
const G = 30, FOOT = 27, SAND = { color: [0.335, 0.27, 0.185], data: [0.36, 0.7, 0.16, -0.45] }, TRIM = [0.4, 0.335, 0.24], ROOF = { kind: 'stone', color: [0.13, 0.13, 0.125], data: [3, 3, 0, 0.95] };
const GREY = { kind: 'copper', color: [0.3, 0.31, 0.31], data: [0.5, 0, 0, 0] }, GLASS = { kind: 'glass', color: [0.12, 0.165, 0.175], data: [1.55, 3.1, 0, 1.15] }, STEEL = { kind: 'plain', color: [0.5, 0.52, 0.52], data: [0.4, 0.2, 0, 0] };
const { RECT, POINTED, LANCETS, PORTAL, ROUND } = WINDOW;
/** The four storeys, low windows at the foot, and the bands of cut stone between them */
const ROWS = [{ y: G + 0.8, h: 1.5, w: 1.6, style: RECT, lights: 2 }, { y: G + 5, h: 4.4, w: 2, style: RECT, lights: 2 }, { y: G + 11.9, h: 4, w: 2, style: RECT, lights: 2 }, { y: G + 18.2, h: 3.7, w: 2, style: RECT, lights: 2 }, { y: G + 24, h: 2.9, w: 2.1, style: LANCETS, lights: 3 }];
const BANDS = [[G + 3.2, 0.45, 0.22], [G + 10.6, 0.35, 0.14], [G + 17, 0.35, 0.14], [G + 23, 0.4, 0.18]];

/** A parapet with battlements along the top of a wall from A to B */
function battlement(m, A, B, y, { d = 0.35, corbels = true } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.8) return; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = -uz, nz = ux, rot = Math.atan2(uz, ux), n = Math.max(1, Math.round(L / 2.3));
  if (corbels) m.corbels(A, B, y - 1.3, { h: 1.3, d, pitch: 0.75 });
  const at = (s) => [A[0] + ux * s + nx * (d - 0.25), A[1] + uz * s + nz * (d - 0.25)], mid = at(L / 2); m.box(...mid, L / 2 + d, 0.25, y, y + 0.75, { rot, top: { color: TRIM } });
  for (let i = 0; i < n; i++) { const [x, z] = at((L * (i + 0.5)) / n); m.box(x, z, (L / n) * 0.31, 0.25, y + 0.75, y + 1.6, { rot, top: { color: TRIM } }); }
}

/** An eight-sided corner tower: a window to every side and storey, battlements standing out on little arches */
function tower(m, x, z, top) {
  const r = 3.35, p = ngon(x, z, r, 8, Math.PI / 8); m.prism(p, FOOT, top, { top: ROOF }); const o = outward(p);
  o.forEach((A, i) => { const B = o[(i + 1) % 8], cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L; if (i % 2) for (const q of ROWS.slice(1)) m.window(cx, cz, nx, nz, q.y, 1.15, q.h, q.h < 3 ? ROUND : RECT, { lights: 1 }); battlement(m, A, B, top); });
  for (const [y, h, d] of BANDS) m.prism(ngon(x, z, r + d + 0.05, 8, Math.PI / 8), y, y + h, { color: TRIM });
}

/** A block of the building, its walls between the named corners only */
function block(m, poly, top, edges, { pitch = 4.3, roof = 1.9 } = {}) {
  const p = outward(poly);
  p.forEach((A, i) => { const B = p[(i + 1) % p.length]; if (!edges || edges.includes(i)) { m.facade(A, B, FOOT, top, { rows: ROWS, strings: BANDS, pitch, margin: 0.9 }); battlement(m, A, B, top); } else m.wall(A, B, FOOT, top); });
  if (roof) { const q = inset(p, 0.5); m.slope(q, top + 0.1, inset(p, 5.5), top + roof, { ...ROOF, cap: ROOF }); }
}

export function buildNatureMuseum() {
  const m = new LandmarkModel('Canadian Museum of Nature', NATURE_FRAME); m.style.stone = { ...SAND }; m.style.trim = TRIM;

  // --- The long middle and the two wings across its ends ---
  // (rect() goes round from the front left: front, right side, back, left side)
  block(m, rect(-41, -23.4, 40.2, -6.9), 60.2, [0, 2]); block(m, rect(-57.3, -33.9, -40.7, 3.9), 59.4); block(m, rect(40.1, -34.6, 56.7, 3.1), 59.4);
  for (const [x, z] of [[-56.5, 3.9], [-57.1, -33.1], [56, -34.6], [56.3, 2.4]]) tower(m, x, z, 61.6);
  // gabled bays in the middle of each wing's outer side, over a porch of one storey
  for (const [x0, x1, z0, z1, s] of [[-64.7, -57.2, -18.6, -10.9, -1], [56.6, 63.9, -20.2, -12.3, 1]]) {
    const p = rect(x0, z0, x1, z1); m.prism(p, FOOT, G + 7, { top: ROOF }); const o = outward(p), x = s < 0 ? x0 : x1, z = (z0 + z1) / 2; o.forEach((A, i) => { battlement(m, A, o[(i + 1) % 4], G + 7, { d: 0.25 }); });
    m.window(x, z, s, 0, G + 0.9, 2.6, 4.4, PORTAL); for (const t of [-2.7, 2.7]) m.window(x, z + t, s, 0, G + 2.2, 1.1, 2.2, RECT, { lights: 1 });
    for (const [zz, n] of [[z1, 1], [z0, -1]]) m.window((x0 + x1) / 2, zz, 0, n, G + 2.2, 2.2, 2.4, RECT, { lights: 3 });
    for (const t of [z0 - 0.4, z1 + 0.4]) { m.box(s * 57, t, 1.1, 0.7, FOOT, 62.4, { top: { color: TRIM } }); }
    m.box(s * 57, z, 0.6, (z1 - z0) / 2, 59.4, 62, { top: { color: TRIM } });
  }
  // --- The round hall at the back, with a stair turret on either side ---
  const back = [[11.9, -23], [11.7, -36.3], [10.4, -40.1], [8, -43.3], [4.7, -45.6], [0.9, -46.8], [-3.2, -46.7], [-6.9, -45.3], [-10.1, -42.8], [-12.3, -39.5], [-13.3, -35.6], [-13.1, -23]], b = outward(back);
  m.prism(b, FOOT, 60, { top: ROOF });
  b.forEach((A, i) => { const B = b[(i + 1) % b.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (A[1] > -24 && B[1] > -24) return; for (const w of m.bays(A, B, { n: L > 8 ? 2 : 1 })) for (const q of ROWS) m.window(w.x, w.z, w.nx, w.nz, q.y, q.w, q.h, q.style, q); battlement(m, A, B, 60); });
  for (const [y, h, d] of BANDS) m.prism(b.map(([x, z]) => [-0.7 + (x + 0.7) * (1 + d / 12), -30 + (z + 30) * (1 + d / 15)]), y, y + h, { color: TRIM });
  for (const x of [12.7, -14]) { m.lathe(x, -29.5, [[1.5, FOOT], [1.5, 63.4]], 10, { smooth: true }); m.lathe(x, -29.5, [[1.5, 62], [1.85, 62.6], [1.85, 64.2], [1.2, 64.2], [1.2, 63.6], [0, 63.6]], 10, { color: TRIM }); }
  // what stands on the roof: grey rooms, and the glass over the hall in the middle
  for (const [x0, z0, x1, z1, y] of [[-9, -31.2, 7.7, -22.3, 64.4], [-5.2, -9.9, 4.2, -7, 66.2], [-16.7, -14.6, -9.3, -7.6, 65], [8.2, -15.1, 15.8, -7.7, 65]]) m.prism(rect(x0, z0, x1, z1), 59, y, { ...GREY, top: ROOF });
  m.roof(rect(-9.3, -22.3, 8.2, -9.8), 61.4, [-9.3, -16], [8.2, -16], 64.4, { ...GLASS, data: [1.5, 1.5, 0, 0.6] });

  // --- The entrance: the stump of the old tower, and the lantern on it ---
  const T = rect(-8.8, -7, 8.3, 8.9), stump = 47;
  m.prism(T, FOOT, stump, { top: ROOF }); for (const [y, h, d] of [[G + 7.3, 0.4, 0.25], [G + 9.1, 0.4, 0.25], [stump - 0.6, 0.6, 0.35]]) m.box(-0.25, 0.95, 8.55 + d, 7.95 + d, y, y + h, { bottom: true, color: TRIM });
  for (const x of [-8.7, 8.2]) for (const [z, top] of [[8.9, stump + 1.6]]) { for (const [dx, dz] of [[0, 0.3], [Math.sign(x) * 0.8, -0.8]]) { m.box(x + dx, z + dz, 0.95, 0.95, FOOT, top - 5, { top: { color: TRIM } }); m.box(x + dx, z + dz, 0.72, 0.72, top - 5, top, { top: { color: TRIM } }); } }
  for (const x of [-5.1, -0.25, 4.6]) m.window(x, 8.9, 0, 1, G + 0.7, 3.7, 6.2, PORTAL); m.window(-0.25, 8.9, 0, 1, G + 7.8, 13.2, 1.2, LANCETS, { lights: 18, color: TRIM, lit: false });
  m.window(-0.25, 8.9, 0, 1, G + 10.6, 9.2, 4.4, RECT, { lights: 8, color: TRIM, lit: true });
  for (const [x, nx] of [[-8.8, -1], [8.3, 1]]) { m.window(x, 1.5, nx, 0, G + 10.4, 3, 4, RECT, { lights: 3 }); m.window(x, 1.5, nx, 0, G + 2.4, 2.4, 4, POINTED, { lights: 2 }); }
  m.box(-0.25, 11.6, 9.6, 2.7, FOOT, G + 0.65, { top: { color: TRIM } }); for (let i = 0; i < 4; i++) m.box(-0.25, 14.5 + i * 0.4, 8.6, 0.25, FOOT, G + 0.5 - i * 0.14, { top: { color: TRIM } });
  const L = rect(-7.5, -5.6, 7, 8.2); m.prism(L, stump, 66.2, { ...GLASS, top: { ...GLASS, data: [2.4, 2.4, 0, 0.7] } });
  outward(L).forEach((A, i) => { const B = outward(L)[(i + 1) % 4]; m.beam([A[0], stump, A[1]], [A[0], 66.3, A[1]], 0.2, 0.2, STEEL); m.beam([A[0], 66.2, A[1]], [B[0], 66.2, B[1]], 0.2, 0.24, STEEL); for (const y of [51.8, 56.6, 61.4]) m.beam([A[0], y, A[1]], [B[0], y, B[1]], 0.12, 0.12, STEEL); });
  return m;
}
