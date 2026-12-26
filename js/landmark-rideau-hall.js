import { LandmarkModel, WINDOW } from './landmark-kit.js';

// The front of Rideau Hall, the Governor General's residence (the Mappin block, David Ewart, 1914): four rows of windows between
// pilasters, the royal arms in the wide pediment, and a porch of three arches for carriages. It stands before the plain building, whose
// own shape comes from OpenStreetMap.
//
// Outline, porch and heights: OpenStreetMap and the federal 1 m surface survey. The rest follows openly licensed photographs
// (tools/data/landmark-photos.md).
//
// Own axes: x along the front (to the right when facing it), z out of it, y in world heights.

export const RIDEAU_FRAME = { ox: 572.81, oz: -2598.54, ux: -0.2965, uz: 0.955 };
const G = 25.9, FOOT = 24.4, H = 14.75, EAVE = G + 13.95, PEAK = G + 19.1, { RECT } = WINDOW, STONE = { color: [0.335, 0.325, 0.295], data: [0.42, 1.25, 0.15, 0.3] }, CUT = [0.36, 0.35, 0.32], TRIM = { color: CUT, data: [1.4, 0.6, 0.15, 0.5] }, DARK = { color: [0.23, 0.225, 0.205], data: [0.48, 1.2, 0.3, 0.6] }, CARVED = { color: [0.3, 0.29, 0.262], data: [40, 0.3, 0.4, 0.8] }, WOOD = [0.2, 0.09, 0.035], SASH = [0.62, 0.62, 0.58];

export function buildRideauHall() {
  const m = new LandmarkModel('Rideau Hall', RIDEAU_FRAME); m.style.stone = { ...STONE }; m.style.trim = CUT; const F = 0.3; // how far the front stands before the plain building's wall
  // --- The wall, its dark foot and its two cornices ---
  m.box(0, F / 2 - 0.4, H, F / 2 + 0.4, FOOT, EAVE, {}); for (const s of [-1, 1]) { const from = 2.4, to = H + 0.14, x = s * (from + to) / 2, w = (to - from) / 2; m.box(x, F / 2 - 0.35, w, F / 2 + 0.49, FOOT, G + 1.85, DARK); m.box(x, F / 2 - 0.3, w + 0.06, F / 2 + 0.52, G + 1.85, G + 2.05, TRIM); } // (the door is between them)
  for (const [y, h, d] of [[9.2, 0.5, 0.12], [9.7, 0.28, 0.32], [9.98, 0.24, 0.55], [13.1, 0.35, 0.12], [13.45, 0.25, 0.35], [13.7, 0.3, 0.7]]) m.box(0, F / 2 - 0.3, H + d, F / 2 + 0.3 + d, G + y, G + y + h, { ...TRIM, bottom: true });
  // --- The pediment with the royal arms ---
  const T = F + 0.24; /* in front of the plain building's cornice */ m.tri('stone', [-H, EAVE, T], [H, EAVE, T], [0, PEAK - 0.3, T], CARVED); for (const s of [-1, 1]) { m.beam([s * (H + 0.75), EAVE - 0.02, F + 0.25], [0, PEAK - 0.05, F + 0.25], 1.1, 0.42, { kind: 'stone', ...TRIM }); m.beam([s * (H + 0.95), EAVE + 0.2, F + 0.22], [0, PEAK + 0.2, F + 0.22], 1.35, 0.13, { kind: 'copper', color: [0.2, 0.205, 0.21], data: [0.6, 0, 0, 0] }); }
  const Z = T + 0.12, arm = (pts, r) => m.tube(pts.map(([x, y, z = 0]) => [x, EAVE + y, Z + z]), r, 6, { kind: 'stone', ...CARVED, color: CUT });
  m.lathe(0, Z - 0.1, [[0.75, EAVE + 0.75], [1.05, EAVE + 1.35], [1.05, EAVE + 2.35], [0.8, EAVE + 2.7]], 12, { ...CARVED, color: CUT, smooth: true }); m.lathe(0, Z, [[0.55, EAVE + 2.75], [0.7, EAVE + 3.1], [0.4, EAVE + 3.55], [0.08, EAVE + 3.8]], 8, { ...CARVED, color: CUT });
  for (const s of [-1, 1]) { // the lion and the unicorn, and the scrolls that fill the corners
    arm([[s * 2.55, 0.35], [s * 2.35, 0.95, 0.08], [s * 2.05, 1.75, 0.12], [s * 1.95, 2.35, 0.14], [s * 1.75, 2.65, 0.2]], [0.3, 0.42, 0.42, 0.3, 0.24]); arm([[s * 2.05, 1.95, 0.16], [s * 1.5, 2.15, 0.25], [s * 1.12, 1.95, 0.25]], [0.17, 0.14, 0.1]); arm([[s * 2.4, 0.8, 0.12], [s * 1.8, 0.75, 0.2], [s * 1.25, 0.45, 0.2]], [0.2, 0.16, 0.12]); arm([[s * 2.55, 0.6], [s * 3.1, 0.9], [s * 3.15, 1.6], [s * 2.8, 2]], [0.1, 0.1, 0.12, 0.06]);
    arm([[s * 1.2, 0.3], [s * 3.2, 0.25], [s * 4.6, 0.65], [s * 5.4, 1.3], [s * 6.2, 1.2], [s * 6.4, 0.7], [s * 5.9, 0.45]], [0.16, 0.22, 0.28, 0.26, 0.22, 0.18, 0.1]); arm([[s * 5, 0.35], [s * 6.8, 0.35], [s * 8.2, 0.75], [s * 8.9, 0.6], [s * 9.8, 0.35]], [0.14, 0.24, 0.22, 0.18, 0.08]); m.lathe(s * 7.35, Z, [[0, EAVE + 0.55], [0.34, EAVE + 0.8], [0, EAVE + 1.1]], 7, { ...CARVED, color: CUT }); }
  // --- Pilasters, quoins and windows ---
  for (const x of [-12.7, -8.1, -3.55, 3.55, 8.1, 12.7]) { m.box(x, F + 0.06, 0.52, 0.09, G + 2.05, G + 9.2, TRIM); m.box(x, F + 0.1, 0.64, 0.15, G + 8.8, G + 9.2, TRIM); m.box(x, F + 0.1, 0.62, 0.13, G + 2.05, G + 2.45, TRIM); m.box(x, F + 0.03, 0.55, 0.06, G + 10.25, G + 13.1, TRIM); }
  for (const s of [-1, 1]) for (let y = 2.1, k = 0; y < 13; y += 0.62, k++) if (y < 9 || y > 10.2) m.box(s * (H - 0.35), F / 2, k % 2 ? 0.42 : 0.62, F / 2 + 0.09, G + y, G + y + 0.55, TRIM);
  const opening = (x, y, w, h) => { m.box(x, F + 0.05, w / 2 + 0.2, 0.06, G + y - 0.05, G + y + h + 0.2, TRIM); m.box(x, F + 0.1, w / 2 + 0.28, 0.14, G + y - 0.24, G + y - 0.05, { ...TRIM, bottom: true }); m.window(x, F + 0.13, 0, 1, G + y, w, h, RECT, { lights: 1, color: SASH }); m.box(x, F + 0.16, w / 2, 0.03, G + y + h * 0.48, G + y + h * 0.53, { kind: 'plain', color: SASH, data: [0.5, 0, 0, 0] }); };
  for (const x of [-10.45, -5.8, 5.8, 10.45]) { opening(x, 2.6, 1.25, 2.05); for (const s of [-1, 1]) m.beam([x + s * 1.12, G + 4.95, F + 0.22], [x, G + 5.62, F + 0.22], 0.34, 0.17, { kind: 'stone', ...TRIM }); m.tri('stone', [x - 1, G + 4.98, F + 0.12], [x + 1, G + 4.98, F + 0.12], [x, G + 5.55, F + 0.12], TRIM); m.box(x, F + 0.2, 1.1, 0.2, G + 4.86, G + 5, { ...TRIM, bottom: true }); opening(x, 6.55, 1.25, 1.65); opening(x, 11.05, 1.2, 1.45); m.window(x, F + 0.32, 0, 1, G + 0.55, 1.1, 0.6, RECT, { lights: 2, color: SASH }); }
  for (const x of [-1.05, 1.05]) { opening(x, 6.75, 1.1, 1.45); opening(x, 11.05, 1.1, 1.45); }
  // --- The porch: an arch on each side, with the arms over the one in front ---
  const w = 3.45, d = 6.1, top = G + 6.45, hole = (L) => [{ at: L / 2, w: 3.1, spring: G + 3.05, rise: 1.5 }], sides = [[[-w, d], [w, d]], [[w, d], [w, F]], [[-w, F], [-w, d]]];
  for (const [A, B] of sides) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); m.arcade(A, B, G - 0.6, top - 0.75, hole(L), { t: 0.75 }); }
  for (const [y, h, o] of [[5.7, 0.4, 0.1], [6.1, 0.2, 0.3], [6.3, 0.2, 0.5]]) m.box(0, d / 2 + o / 2, w + o, d / 2 + o / 2, G + y, G + y + h, { ...TRIM, bottom: true }); m.box(0, d / 2 + 0.2, w + 0.55, d / 2 + 0.35, G + 6.5, G + 6.6, { kind: 'copper', color: [0.16, 0.165, 0.17], data: [0.6, 0, 0, 0] });
  for (const x of [-1, 1]) for (const z of [0.55, d - 0.1]) m.box(x * (w - 0.32), z, 0.5, 0.2, G - 0.6, G + 1.05, TRIM); for (const x of [-1, 1]) m.box(x * (w - 0.35), d + 0.03, 0.36, 0.09, G + 1.05, G + 5.7, TRIM); for (const x of [-1.85, 1.85]) m.box(x, d + 0.03, 0.22, 0.07, G + 2.85, G + 3.08, TRIM);
  m.lathe(0, d + 0.05, [[0.12, G + 4.75], [0.5, G + 5.2], [0.62, G + 6], [0.55, G + 6.35]], 10, { ...CARVED, color: CUT }); m.window(0, F + 0.05, 0, 1, G + 0.15, 2, 3.4, WINDOW.DOOR, { lights: 2, color: WOOD });
  // --- The flagpole on the ridge ---
  m.lathe(0, -1.2, [[0.09, PEAK - 0.5], [0.05, PEAK + 9.4]], 8, { kind: 'plain', color: [0.7, 0.7, 0.68], data: [0.4, 0.2, 0, 0] }); m.lathe(0, -1.2, [[0, PEAK + 9.35], [0.12, PEAK + 9.47], [0, PEAK + 9.6]], 8, { kind: 'plain', color: [0.6, 0.45, 0.15], data: [0.3, 0.8, 0, 0] });
  m.flag = { x: 0, z: -1.2, y: PEAK + 9.2, w: 2.4, h: 1.2 };
  for (const s of [-1, 1]) { const A = m.world(s * (w - 0.35), d - 0.35); m.solidWall(A[0] - 0.4, A[1], A[0] + 0.4, A[1], FOOT, top); }
  return m;
}
