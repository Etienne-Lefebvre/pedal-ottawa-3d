// Ottawa's trees, in the eight shapes of the ride's data (TREE_SHAPES in js/phenology.js), each young and grown: variant = shape * 2 + grown.
// The engine's own tool grows them (green/grow.js); its leaf pictures have maple-like, heart-shaped, small and pointed leaves, and tufts that serve as needles.
import { hash, clamp, lerp } from '../data.js';
import { tree, stand, Green, TILE } from '../green/grow.js';
export const meta = { id: 'ottawa_tree', name: 'Tree', kind: 'tree' };
const TAU = Math.PI * 2, maple = { tiles: ['planeA', 'planeB', 'planeA'], bark: 'ridged', barkTile: 1.5, limbs: 5, low: 1.7 };
// [young, grown] of: maple, linden, locust, elm, oak, small (crabapple, lilac, cherry ...); then spruce and pine, which have their own way to grow
const KINDS = [
  { ...maple, seed: 5, h: 8, girth: .11, stem: [2, 3], crown: { y: 5, r: 2.3, up: 3, down: 2.7 }, boughs: 15, clumps: 4, spread: 1.15, cards: 11, size: .72, gap: .24, clear: 1.9, limbs: 4, tint: [1.02, 1.04, .9] },
  { ...maple, seed: 9, h: 14, girth: .27, stem: [2.4, 4.4], crown: { y: 8.2, r: 4.9, up: 5.8, down: 5.4 }, boughs: 24, clumps: 6, spread: 1.9, cards: 14, size: .95, gap: .2, clear: 2.3, tint: [1, 1.02, .9] },
  { tiles: ['lime'], bark: 'ridged', barkTile: 1.6, seed: 41, h: 8, girth: .1, stem: [1.9, 3], pole: 1, crown: { y: 4.9, r: 1.9, up: 3.1, down: 2.9 }, boughs: 14, clumps: 4, spread: 1, cards: 11, size: .72, gap: .2, clear: 1.7, up: .8, droop: .4, tint: [1.04, 1.02, .9] },
  { tiles: ['lime'], bark: 'ridged', barkTile: 1.6, seed: 24, h: 14, girth: .25, stem: [2.4, 5], pole: 1, crown: { y: 8.1, r: 3.9, up: 5.9, down: 5.6 }, boughs: 22, clumps: 5, spread: 1.7, cards: 14, size: .95, gap: .2, clear: 2.2, up: .8, droop: .5, low: 1.6, tint: [1.04, 1.02, .9] },
  { tiles: ['birch', 'cherry'], bark: 'ridged', seed: 71, h: 8, girth: .09, stem: [2.2, 3.4], crown: { y: 5.3, r: 2.5, up: 2.7, down: 2.6 }, boughs: 14, clumps: 4, spread: 1.2, cards: 9, size: .7, gap: .36, clear: 2.1, limbs: 4, lush: .3, tint: [1.12, 1.1, .82] },
  { tiles: ['birch', 'cherry'], bark: 'ridged', seed: 76, h: 13, girth: .22, stem: [3, 4.8], crown: { y: 8.3, r: 5.1, up: 4.7, down: 4.6 }, boughs: 21, clumps: 6, spread: 2, cards: 11, size: .92, gap: .36, clear: 3, limbs: 5, lush: .3, tint: [1.12, 1.1, .82] },
  { tiles: ['lime', 'birch'], bark: 'ridged', seed: 81, h: 8, girth: .1, stem: [1.9, 2.8], crown: { y: 5.4, r: 2.2, up: 2.6, down: 2.9 }, boughs: 14, clumps: 4, spread: 1.2, cards: 10, size: .7, gap: .28, clear: 1.9, up: .9, limbs: 4, tint: [.96, 1, .92] },
  { tiles: ['lime', 'birch'], bark: 'ridged', seed: 86, h: 16, girth: .32, stem: [3, 5], crown: { y: 10.4, r: 5.6, up: 5.6, down: 5.8 }, boughs: 24, clumps: 6, spread: 2.2, cards: 13, size: 1, gap: .28, clear: 3.4, up: .95, droop: .6, limbs: 6, tint: [.96, 1, .92] },
  { tiles: ['chestnut', 'planeB'], bark: 'ridged', barkTile: 1.2, seed: 91, h: 8, girth: .11, stem: [1.9, 2.8], crown: { y: 4.9, r: 2.3, up: 3, down: 2.7 }, boughs: 14, clumps: 4, spread: 1.1, cards: 10, size: .72, gap: .26, clear: 1.7, limbs: 4, tint: [.96, .98, .84] },
  { tiles: ['chestnut', 'planeB'], bark: 'ridged', barkTile: 1.2, seed: 33, h: 14, girth: .31, stem: [2.4, 4.2], crown: { y: 8, r: 5.7, up: 5.9, down: 5.2 }, boughs: 25, clumps: 6, spread: 2.1, cards: 13, size: 1, gap: .26, clear: 2.4, limbs: 6, low: 1.68, tint: [.96, .98, .84] },
  { tiles: ['cherry', 'birch'], bark: 'cherry', seed: 61, h: 4.4, girth: .06, stem: [.9, 1.6], crown: { y: 2.8, r: 1.5, up: 1.6, down: 1.7 }, boughs: 12, clumps: 4, spread: .8, cards: 9, size: .52, gap: .24, clear: .9, limbs: 4, tint: [1, 1, .9] },
  { tiles: ['cherry', 'birch'], bark: 'cherry', seed: 67, h: 7.4, girth: .13, stem: [1.2, 2.3], crown: { y: 4.5, r: 3.1, up: 2.9, down: 2.8 }, boughs: 18, clumps: 5, spread: 1.3, cards: 12, size: .7, gap: .24, clear: 1.3, limbs: 5, tint: [1, 1, .9] },
];
/** A conifer: a straight trunk and whorls of boughs. R: h, r (crown radius), foot (height of its lowest boughs), rows, arms, needles (cards a bough), size, tint, shape(t) = how wide at t of the crown, rise = how the boughs point */
function conifer(R) {
  const b = new Green(R.seed), { h, r, foot, girth } = R, trunk = Array.from({ length: 9 }, (_, i) => [b.r(-.04, .04), lerp(-.2, h * .985, i / 8), b.r(-.04, .04)]), bark = p => { const d = lerp(.5, .95, clamp(Math.hypot(p[0], p[2]) / r + (p[1] < foot ? .5 : 0), 0, 1)); return [d * 1.05, d * .92, d * .82, d]; }, o = { bark: 'scaly', tile: 1.1, tint: bark }, sway = p => clamp(p[1] / h, 0, 1) * .45;
  b.tube(trunk, trunk.map((_, i) => girth * lerp(1.15, .06, i / 8)), { ...o, seg: 8 }).tube([trunk[0], trunk[4], trunk[8]], [girth * 1.15, girth * .6, .01], { ...o, seg: 5, far: 1 });
  for (let i = 0; i < R.rows; i++) for (let a = 0; a < R.arms; a++) {
    const t = (i + b.r(-.3, .3) + .5) / R.rows, y = lerp(foot, h * .96, t), w = Math.max(.12, r * R.shape(t) * b.r(.82, 1.08)), g = (a + (i % 2) * .5 + b.r(-.25, .25)) / R.arms * TAU, d = [Math.cos(g), 0, Math.sin(g)], q = s => [d[0] * w * s, y + w * (R.rise(t) * s - R.sag * Math.sin(Math.min(1, s) * 2.4) * .5), d[2] * w * s];
    b.tube([q(0), q(.5), q(1)], [Math.max(.012, w * .016), w * .01, .004], { ...o, seg: 4, sway });
    const n = Math.max(2, Math.round(R.needles * Math.sqrt(w / r))); for (let j = 0; j < n; j++) {
      const s = lerp(R.bare, 1, (j + b.r()) / n), p = q(s), side = (j & 1 ? 1 : -1) * b.r(.15, 1.15) * (1 - s * .55), z = R.size * b.r(.7, 1.2) * lerp(1, .72, t), dir = [d[0] * Math.cos(side) - d[2] * Math.sin(side), b.r(-.12, .3) + R.lift, d[2] * Math.cos(side) + d[0] * Math.sin(side)], deep = lerp(.2, 1, s ** 1.4), k = b.r(.86, 1.12);
      b.card([p[0] - dir[0] * z * .25, p[1], p[2] - dir[2] * z * .25], dir, [b.r(-.35, .35), 1, b.r(-.35, .35)], z, { tile: TILE.tall, wide: R.wide, n: [d[0] * .75, .55, d[2] * .75], tint: R.tint.map(c => c * k), sky: deep * lerp(.7, 1, t), sway: sway(p), flutter: .35 });
    } }
  b.card([0, h * .93, 0], [0, 1, 0], [1, 0, 0], h * .07, { tile: TILE.tall, wide: .5, n: [0, 1, 0], tint: R.tint, sky: 1, rank: 0 }); b.card([0, h * .93, 0], [0, 1, 0], [0, 0, 1], h * .07, { tile: TILE.tall, wide: .5, n: [0, 1, 0], tint: R.tint, sky: 1, rank: 0 });
  return b.done({ h, crown: { y: (h + foot) / 2, r, up: (h - foot) / 2, down: (h - foot) / 2 }, mid: [0, (h + foot) / 2, 0], girth });
}
const spruce = { shape: t => (1 - t) ** .85 * (t < .06 ? .8 + t * 3.3 : 1), rise: t => lerp(-.28, .5, t), sag: .3, lift: 0, bare: .18, wide: .95, tint: [.5, .74, .66] }, pine = { shape: t => Math.sin(Math.PI * clamp(.14 + t * .86, 0, 1)) ** .7 * .9 + .1, rise: t => lerp(.05, .7, t), sag: .16, lift: .3, bare: .42, wide: 1.1, tint: [.66, .9, .66] };
const NEEDLES = [
  { ...spruce, seed: 15, h: 6, r: 1.7, foot: .35, girth: .085, rows: 13, arms: 7, needles: 9, size: .5 }, { ...spruce, seed: 18, h: 14, r: 3, foot: .7, girth: .2, rows: 22, arms: 9, needles: 13, size: .74 },
  { ...pine, seed: 25, h: 7, r: 2, foot: 1.2, girth: .09, rows: 8, arms: 6, needles: 13, size: .56 }, { ...pine, seed: 28, h: 14, r: 3.9, foot: 3.2, girth: .24, rows: 11, arms: 7, needles: 22, size: .8 },
];
const make = v => v < KINDS.length ? tree(KINDS[v]) : conifer(NEEDLES[v - KINDS.length]);
/** Height and crown radius of a variant at scale 1. */
export const sizeOf = v => { const R = KINDS[v] || NEEDLES[v - KINDS.length]; return [R.h, KINDS[v] ? R.crown.r + .35 : R.r]; };
/** The variant for a tree of this shape and height. */
export const variantOf = (shape, h, id) => { const v = shape * 2, m = Math.sqrt(sizeOf(v)[0] * sizeOf(v + 1)[0]); return v + (h > m * (.94 + hash(id, 31) * .12) ? 1 : 0); };
export const green = { variants: KINDS.length + NEEDLES.length, make, pic: true, evergreen: v => v >= KINDS.length };
export const build = (k, detail) => stand(green, detail);
