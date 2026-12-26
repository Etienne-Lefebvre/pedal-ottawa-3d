import { LandmarkModel, WINDOW, ngon } from './landmark-kit.js';

// The Dominion Observatory on the Experimental Farm (David Ewart, 1902–1905): the drum with its clocks, the copper dome over it, the round
// stair tower behind and the door. They stand on the plain building, whose own shape comes from OpenStreetMap and the federal survey.
//
// Place, heights and widths of dome and stair tower: the federal 1 m surface survey. The rest follows openly licensed photographs
// (tools/data/landmark-photos.md).
//
// Own axes: the origin under the dome, x along the front (to the right when facing it), z out of it, y in world heights.

export const OBSERVATORY_FRAME = { ox: -1686.4, oz: 3039.5, ux: 0.966, uz: -0.26 };
const G = 41.9, { RECT, ROUND, CLOCK } = WINDOW, ROUGH = { color: [0.33, 0.24, 0.17], data: [0.34, 0.9, 0.2, 0] }, RED = [0.19, 0.095, 0.07], TRIM = { color: RED, data: [0.9, 0.5, 0.05, 0.2] }, COPPER = { kind: 'copper', color: [0.13, 0.25, 0.18] }, IRON = [0.05, 0.07, 0.06];

export function buildObservatory() {
  const m = new LandmarkModel('Dominion Observatory', OBSERVATORY_FRAME), n = 36; m.style.stone = { ...ROUGH }; m.style.trim = RED;
  const round = (k, off = 0) => Array.from({ length: k }, (_, i) => { const a = Math.PI / 2 + (i + off) / k * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }); // the first one faces the front
  // the round bay's cornice, with the iron railing on it
  m.lathe(0, 0, [[5.8, G + 10.2], [5.95, G + 10.3], [5.95, G + 10.7], [6.35, G + 11.3], [6.35, G + 11.7], [6.6, G + 11.9], [6.6, G + 12.15], [4.6, G + 12.2]], n, TRIM);
  for (const [c, s] of round(32)) m.box(c * 6.12, s * 6.12, 0.16, 0.12, G + 10.75, G + 11.3, { rot: Math.atan2(s, c) + Math.PI / 2, bottom: true, ...TRIM });
  m.cresting(ngon(0, 0, 6.4, 24), G + 12.15, 1, { color: IRON, posts: 1.08 });
  // the drum: pairs of windows between flat pillars, and a clock over the door and on either side
  m.lathe(0, 0, [[4.7, G + 11.9], [4.7, G + 15.5]], n, { smooth: true, ...TRIM }); m.lathe(0, 0, [[4.7, G + 15.1], [5, G + 15.25], [5, G + 15.5], [5.25, G + 15.6], [5.25, G + 15.85], [5, G + 15.9]], n, TRIM);
  round(8).forEach(([c, s], i) => {
    const t = [-s, c]; for (const k of [-0.62, 0.62]) { const a = Math.atan2(s, c) + k / 4.7 * 1.55; m.box(Math.cos(a) * 4.75, Math.sin(a) * 4.75, 0.17, 0.12, G + 12.2, G + 15.2, { rot: a + Math.PI / 2, ...TRIM }); }
    if (i % 2 === 0) m.window(c * 4.78, s * 4.78, c, s, G + 13.05, 1.5, 1.5, CLOCK, { lights: 1 }); else for (const k of [-0.42, 0.42]) m.window(c * 4.7 + t[0] * k, s * 4.7 + t[1] * k, c, s, G + 13, 0.6, 1.7, RECT, { lights: 1 });
  });
  // the dome, straight for a metre and then round, with the rails of its shutter
  m.lathe(0, 0, [[5.15, G + 15.85], [5.3, G + 16], [5.3, G + 16.3], [5.15, G + 16.4], [5.15, G + 17.1], ...[12, 24, 36, 48, 60, 72, 82, 89.5].map((d) => [5.15 * Math.cos(d * Math.PI / 180), G + 17.1 + 5.15 * Math.sin(d * Math.PI / 180)])], n, { smooth: true, ...COPPER });
  for (const x of [-0.85, 0.85]) m.tube([30, 45, 60, 75, 90, 105].map((d) => [x, G + 17.1 + 5.15 * Math.sin(d * Math.PI / 180), 5.15 * Math.cos(d * Math.PI / 180)]), Array(6).fill(0.07), 5, COPPER);
  m.box(0, -0.4, 1.9, 0.09, G + 22.25, G + 22.42, { ...COPPER, bottom: true });
  // the stair tower behind it
  const [sx, sz] = m.local(-1689.6, 3029.2); m.lathe(sx, sz, [[2.35, G + 9], [2.35, G + 16.4], [2.6, G + 16.6], [2.6, G + 16.95], [2.3, G + 17], [0.02, G + 17.7]], 20, { smooth: false }); m.box(sx / 2, sz / 2, 1.7, Math.hypot(sx, sz) / 2 - 1, G + 10, G + 15.4, { rot: Math.atan2(sx, sz) });
  // the door under its arch, the arms above it, and the steps
  m.box(0, 5.9, 2.1, 0.6, G - 0.6, G + 6.1, TRIM); m.box(0, 5.95, 2.35, 0.7, G + 6.1, G + 6.5, { ...TRIM, bottom: true }); m.window(0, 6.51, 0, 1, G + 1.5, 1.9, 3.9, ROUND, { lights: 2 });
  for (const s of [-1, 1]) { m.lathe(s * 1.45, 6.75, [[0.26, G + 1.2], [0.26, G + 1.5], [0.19, G + 1.6], [0.19, G + 4], [0.28, G + 4.3], [0.28, G + 4.5]], 10, TRIM); }
  m.box(0, 5.7, 1.75, 0.45, G + 7.2, G + 9.4, { ...TRIM, bottom: true }); m.box(0, 6.16, 1.5, 0.06, G + 7.4, G + 9.2, { ...TRIM, bottom: true }); m.lathe(0, 6.2, [[0.05, G + 7.6], [0.5, G + 8.1], [0.5, G + 8.7], [0.3, G + 8.8], [0.36, G + 9.1], [0.05, G + 9.2]], 10, TRIM);
  for (let i = 0; i < 5; i++) m.box(0, 6.4 + (5 - i) * 0.33, 2.2, (5 - i) * 0.33 + 0.1, G - 0.6, G + 0.3 * (i + 1) - 0.1, { color: [0.4, 0.38, 0.33], data: [0.5, 0.6, 0, 0] });
  return m;
}
