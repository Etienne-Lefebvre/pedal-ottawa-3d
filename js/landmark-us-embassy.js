import { LandmarkModel, WINDOW, rect } from './landmark-kit.js';
import { ledge } from './landmark-classic.js';

// The Embassy of the United States between Sussex Drive and Mackenzie Avenue (David Childs of Skidmore, Owings & Merrill, 1999):
// pale stone with square windows towards the market, a wall of glass towards the park, and over the middle a dark metal lantern.
//
// Outline: OpenStreetMap. Heights: the federal 1 m surface survey. Windows, the glass prow over the entrance and the shape of
// the lantern follow openly licensed photographs (tools/data/landmark-photos.md).
//
// Own axes: x along the Sussex front (to the right when facing it), z out of it, y in world heights.

export const EMBASSY_FRAME = { ox: -198.1, oz: -769.6, ux: -0.51, uz: -0.8602 };
const G = 22, FOOT = 20.5, W = G + 20.6, { RECT } = WINDOW;
const STONE = { color: [0.46, 0.415, 0.355], data: [1.35, 0.68, 0.03, 0.85] }, TRIM = [0.48, 0.44, 0.38], GREY = [0.27, 0.25, 0.23], GRANITE = { color: [0.245, 0.205, 0.185], data: [1.9, 0.95, 0.05, 0.8] };
const LEAD = { kind: 'copper', color: [0.105, 0.1, 0.1], data: [1.2, 0, 0, 0] }, ROOF = { kind: 'copper', color: [0.13, 0.13, 0.135], data: [1.4, 0, 0, 0] }, FRAME = [0.42, 0.42, 0.4], PANE = { color: [0.05, 0.085, 0.09], data: [1.5, 1.28, 0, 0.9] };

/** Storeys of square windows with a cross in each, grey stones between those of the two top rows */
function front(m, A, B, n, { rows = 4, y0 = G + 2.1, margin = 0.8 } = {}) {
  for (const v of m.bays(A, B, { n, margin })) for (let k = 0; k < rows; k++) {
    m.window(v.x, v.z, v.nx, v.nz, y0 + k * 4.55, 1.45, 2.25, RECT, { lights: 2, color: FRAME }); if (k === rows - 1) { const s = v.width / 2, h = (v.width - 2) / 2; if (h > 0.3) m.quad('stone', ...[[-s - h + 0.0, 0.5], [-s + h, 0.5], [-s + h, 1.3], [-s - h, 1.3]].map(([u, y]) => [v.x + v.nz * u + v.nx * 0.03, y0 + k * 4.55 + y, v.z - v.nx * u + v.nz * 0.03]), { color: GREY, data: STONE.data }); }
  }
}
const crown = (m, A, B, y, d = 0.9) => { ledge(m, A, B, y - 0.45, 0.45, d * 0.5); ledge(m, A, B, y, 0.28, d); };

export function buildUsEmbassy() {
  const m = new LandmarkModel('Embassy of the United States', EMBASSY_FRAME); m.style.stone = { ...STONE }; m.style.trim = TRIM;
  // --- The long stone front, and the pavilions at its ends ---
  m.prism(rect(-49.4, -13, 45.3, 0), FOOT, W, { top: { ...ROOF } }); for (const [a, b, n] of [[-49.4, -7.8, 11], [7.8, 45.3, 10]]) { front(m, [a, 0], [b, 0], n); crown(m, [a, 0], [b, 0], W); ledge(m, [a, 0], [b, 0], G + 1.1, 0.3, 0.12); }
  m.prism(rect(45.3, -12.5, 60.4, 0), FOOT, W + 0.6, { top: { ...ROOF } }); front(m, [45.3, 0], [60.4, 0], 3, { margin: 1.6 }); front(m, [60.4, 0], [60.4, -12.5], 3); m.wall([49.4, -12.5], [60.4, -12.5], FOOT, W, {});
  for (const [A, B] of [[[45.3, 0], [60.4, 0]], [[60.4, 0], [60.4, -12.5]], [[60.4, -12.5], [45.3, -12.5]]]) crown(m, A, B, W + 0.6, 1.1);
  { const p = rect(47, -11, 58.8, -1.6); p.forEach((A, i) => { const B = p[(i + 1) % 4], n = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 2); for (let k = 0; k < n; k++) { const at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], [x, z] = at(k / n), [u, w] = at((k + 1) / n), o = { color: FRAME }; m.beam([x, W + 0.6, z], [x, W + 3, z], 0.12, 0.12, o); m.beam([x, W + 3, z], [u, W + 3, w], 0.14, 0.14, o); m.beam([x, W + 1.8, z], [u, W + 1.8, w], 0.08, 0.08, o); m.beam([x, W + 1.8, z], [u, W + 3, w], 0.06, 0.06, o); } }); }
  m.prism(rect(-60.3, -12.5, -49.4, -5), FOOT, W + 0.4, { top: { ...ROOF } }); front(m, [-60.3, -5], [-49.4, -5], 2, { margin: 1.4 }); front(m, [-60.3, -12.5], [-60.3, -5], 2); crown(m, [-60.3, -5], [-49.4, -5], W + 0.4); crown(m, [-60.3, -12.5], [-60.3, -5], W + 0.4);
  // --- Behind it: the bent metal roof that comes down to the glass wall on Mackenzie Avenue ---
  const X0 = -44.6, X1 = 45.2, bend = [[0.1, W + 0.3], [-4, W + 1.6], [-9, W + 3.6], [-13.5, W + 4.4], [-18, W + 3.9], [-22, W + 2.4], [-25, W + 0.6], [-27.6, W - 1.4]];
  for (let i = 0; i + 1 < bend.length; i++) { const [z0, y0] = bend[i], [z1, y1] = bend[i + 1]; m.quad('copper', [X0, y0, z0], [X1, y0, z0], [X1, y1, z1], [X0, y1, z1], ROOF); }
  for (const [x, s] of [[X1, 1], [X0, -1]]) for (let i = 0; i + 1 < bend.length; i++) { const [z0, y0] = bend[i], [z1, y1] = bend[i + 1], q = [[x, FOOT, z0], [x, FOOT, z1], [x, y1, z1], [x, y0, z0]]; m.quad('stone', ...(s > 0 ? q : q.reverse()), {}); }
  const A = [X1, -27], B = [X0, -26.8]; m.wall(A, B, FOOT, W - 1.4, { kind: 'glass', ...PANE }); for (let i = 0; i <= 15; i++) { const t = i / 15, x = A[0] + (B[0] - A[0]) * t; m.box(x, -27.1, 0.16, 0.22, FOOT, W - 1.4, { kind: 'plain', color: FRAME, data: [0.5, 0.3, 0, 0] }); } ledge(m, A, B, W - 1.7, 0.4, 0.8, { kind: 'plain', color: FRAME, data: [0.5, 0.3, 0, 0] });
  // the metal corner with its stair of glass at the north end
  m.prism([[45.3, -12.4], [50, -12.5], [50.1, -16.8], [45.3, -18.3]], FOOT, W + 1.5, { ...LEAD, top: LEAD }); m.wall([50.12, -13], [50.12, -16.4], FOOT + 1, W + 1, { kind: 'glass', ...PANE });
  m.prism([[-44.4, -18], [-49.4, -16.9], [-49.4, -12.6], [-44.4, -12.6]], FOOT, W + 1, { ...LEAD, top: LEAD });

  // --- The middle: two higher blocks of stone, the metal bay with its glass prow, the granite porch ---
  for (const s of [-1, 1]) { const r = s > 0 ? rect(2.6, -8, 7.8, 0.7) : rect(-7.8, -8, -2.6, 0.7); m.prism(r, FOOT, W + 2, { top: { ...ROOF } }); front(m, r[0], r[1], 1); for (const i of [0, 1, 3]) crown(m, r[i], r[(i + 1) % 4], W + 2, 1.2); }
  m.prism(rect(-2.6, -8, 2.6, 1), FOOT, W + 3.6, { ...LEAD, top: LEAD }); { const top = W + 3.2, y0 = G + 5.5; for (const s of [-1, 1]) { const a = [s * 1.9, 1.05], b = [0, 2.1], [P, Q] = s < 0 ? [a, b] : [b, a]; m.wall(P, Q, y0, top, { kind: 'glass', color: PANE.color, data: [1.1, 0.92, 0, 1.1] }); for (let y = y0; y < top; y += 0.92) m.beam([a[0], y, a[1] + 0.05], [b[0], y, b[1] + 0.08], 0.1, 0.12, { color: FRAME }); } m.tri('copper', [-1.9, top, 1.05], [0, top, 2.1], [1.9, top, 1.05], LEAD); m.beam([0, y0, 2.15], [0, top, 2.15], 0.16, 0.16, { color: FRAME }); }
  m.prism(rect(-8, -0.5, 7.6, 5.5), FOOT, G + 5.3, { ...GRANITE, top: { ...GRANITE } }); for (const [P, Q] of [[[-8, 5.5], [7.6, 5.5]], [[7.6, 5.5], [7.6, 0]], [[-8, 0], [-8, 5.5]]]) { ledge(m, P, Q, G + 4.9, 0.4, 0.3, GRANITE); ledge(m, P, Q, FOOT, 2, 0.08, { color: [0.05, 0.05, 0.052], data: GRANITE.data }); }
  m.box(-0.2, 5.6, 2.9, 0.12, G, G + 3.7, { kind: 'plain', color: [0.5, 0.5, 0.49], data: [0.35, 0.6, 0, 0] }); for (let i = 0; i < 4; i++) { const x = -2.15 + i * 1.3; m.window(x, 5.73, 0, 1, G + 0.15, 1.1, 2.4, RECT, { lights: 1, color: [0.5, 0.5, 0.49], lit: true }); m.window(x, 5.73, 0, 1, G + 2.75, 1.1, 0.6, RECT, { lights: 1, color: [0.5, 0.5, 0.49], lit: true }); } m.box(-0.2, 6.1, 3, 0.55, G + 3.65, G + 3.85, { kind: 'plain', color: [0.5, 0.5, 0.49], data: [0.35, 0.6, 0, 0], bottom: true });
  for (const x of [-4.3, 3.9]) m.box(x, 5.75, 0.2, 0.2, G + 1.9, G + 3.9, { kind: 'plain', color: [0.75, 0.78, 0.74], data: [0.6, 0, 0.9, 0], bottom: true });

  // --- The lantern ---
  const cx = 0.5, cz = -14.2, eight = (r, c) => [[-r, c], [-c, r], [c, r], [r, c], [r, -c], [c, -r], [-c, -r], [-r, -c]].map(([x, z]) => [cx + x, cz + z]), T = W + 4;
  for (const [r, y0, y1] of [[8.6, T - 3, T], [8.1, T, T + 0.8], [7.6, T + 0.8, T + 1.5]]) m.prism(eight(r, r * 0.62), y0, y1, { ...LEAD, top: LEAD });
  m.slope(eight(7.2, 4.6), T + 1.5, eight(4.3, 2.7), T + 10.6, LEAD); m.slope(eight(4.3, 2.7), T + 10.6, eight(5.7, 3.5), T + 11.3, { ...LEAD, color: [0.07, 0.068, 0.07] }); m.prism(eight(5.7, 3.5), T + 11.3, T + 11.7, { ...LEAD, top: LEAD }); m.prism(eight(4.2, 2.6), T + 11.7, T + 12.8, { ...LEAD, top: LEAD });
  // the strip of glass that runs on up its side
  const at = (t, w, d) => { const z = cz + 7.2 + (4.3 - 7.2) * t + d, y = T + 1.5 + 9.1 * t; return [cx + w, y, z]; }; m.quad('glass', at(0, -0.95, 0.12), at(0, 0.95, 0.12), at(0.97, 0.75, 0.12), at(0.97, -0.75, 0.12), { color: PANE.color, data: [0.95, 0.92, 0, 1.6] }); for (const s of [-1, 1]) m.beam(at(0, s * 1.05, 0.15), at(0.97, s * 0.85, 0.15), 0.2, 0.25, { color: FRAME });
  return m;
}
