// A tractor with a sleeper cab and a 16.2 m (53 foot) trailer, 21 m in all, as most freight on Ontario's highways travels. The front faces -z. The lanes of the 417 bend so little that both move as one.
import { BLACK, GLASS, STEEL, WHITE, axle, heads, lit, tail } from './_truck.js';
export const meta = { id: 'semi', name: 'Semi-trailer truck', about: 'Freight for the city, or through it to Montréal.', kind: 'vehicle', demo: { brake: 0 } };
export function build(k, detail) {
  const far = detail > 0, P = { tint: [], matte: [], metal: [], glass: [], glow: [], rubber: [] };
  // the tractor: hood, cab, sleeper, and the fairing on its roof
  P.tint.push(k.rbox(1.7, 1.05, 1.9, .2, 0xffffff, 0, 1.62, -9.45), k.rbox(2.3, 1.95, 1.6, .16, 0xffffff, 0, 2.2, -7.95), k.rbox(2.42, 2.3, 1.5, .14, 0xffffff, 0, 2.36, -6.55), k.rbox(2.2, .75, 2.2, .22, 0xffffff, 0, 3.52, -6.95)); for (const s of [-1, 1]) P.tint.push(k.rbox(.5, .5, 1.5, .16, 0xffffff, s * .95, 1.18, -9.4));
  P.metal.push(k.box(2.36, .4, .16, STEEL, 0, .62, -10.42), k.box(1.1, .82, .05, STEEL, 0, 1.52, -10.4)); P.glass.push(k.box(2, .72, .05, GLASS, 0, 2.62, -8.74, -.16)); for (const s of [-1, 1]) P.glass.push(k.box(.03, .62, .84, GLASS, s * 1.155, 2.58, -8.05)); heads(k, P, -10.12, 1.32, .93);
  P.matte.push(k.box(.95, .28, 6.6, BLACK, 0, .82, -6.9)); if (!far) for (const s of [-1, 1]) { P.metal.push(k.cyl(.07, .07, 2.6, STEEL, 10, s * 1.24, 2.5, -5.7), k.cyl(.3, .3, 1.2, STEEL, 14, s * .95, .72, -7.2, Math.PI / 2)); P.matte.push(k.box(.07, .72, .22, BLACK, s * 1.45, 2.5, -8.75), k.box(.3, .04, .04, BLACK, s * 1.29, 2.75, -8.75)); }
  // the trailer
  P.matte.push(k.box(2.58, 2.86, 16.1, WHITE, 0, 2.62, 2.45), k.box(1.1, .22, 14, BLACK, 0, 1.05, 2.6)); P.metal.push(k.box(2.61, .12, 16.12, STEEL, 0, 1.22, 2.45), k.box(2.61, .08, 16.12, STEEL, 0, 4.03, 2.45), k.box(2.3, .12, .12, STEEL, 0, .56, 10.45)); for (const s of [-1, 1]) { P.metal.push(k.box(.12, 1, .12, STEEL, s * .8, .62, -2.2)); P.matte.push(k.box(.03, .75, 6.6, 0xc9ccca, s * 1.24, .78, 2.6)); }
  if (!far) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) P.matte.push(k.box(.012, 2.6, .03, 0xcfd1ce, s * 1.294, 2.62, -4.9 + i * 1.13));
  for (const [z, two] of [[-9.35, 0], [-6.1, 1], [-4.8, 1], [8, 1], [9.3, 1]]) { const a = axle(k, far, z, two); P.rubber.push(...a.rubber); P.metal.push(...a.metal); }
  return { parts: P, joints: { brake: tail(k, P, 10.52, .9) }, contact: [2.4, 10.1, .55, .95], animate(J, t, s) { lit(J, s); } };
}
