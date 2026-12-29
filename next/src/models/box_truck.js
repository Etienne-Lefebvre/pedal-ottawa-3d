// A delivery truck of 7.6 m: a coloured cab and a plain white box. The front faces -z.
import { BLACK, GLASS, STEEL, WHITE, axle, heads, lit, tail } from './_truck.js';
export const meta = { id: 'box_truck', name: 'Delivery truck', about: 'A plain white box on the way to the next stop.', kind: 'vehicle', demo: { brake: 0 } };
export function build(k, detail) {
  const far = detail > 0, P = { tint: [], matte: [], metal: [], glass: [], glow: [], rubber: [] };
  P.tint.push(k.rbox(2.1, 1.05, 1.75, .12, 0xffffff, 0, 1.22, -2.9), k.rbox(1.98, .85, 1.35, .14, 0xffffff, 0, 2.05, -2.65)); P.matte.push(k.box(2.02, .3, .1, BLACK, 0, .72, -3.79), k.box(1.5, .34, .03, 0x24282b, 0, 1.2, -3.785));
  P.glass.push(k.box(1.76, .66, .04, GLASS, 0, 2.08, -3.33, -.06)); for (const s of [-1, 1]) P.glass.push(k.box(.03, .56, .86, GLASS, s * .985, 2.06, -2.68)); heads(k, P, -3.8, 1.12, .82);
  P.matte.push(k.box(2.36, 2.45, 5.5, WHITE, 0, 2.28, 1.0), k.box(1, .22, 5.4, BLACK, 0, .82, .9)); P.metal.push(k.box(2.4, .1, 5.52, STEEL, 0, 1.06, 1), k.box(2.4, .07, 5.52, STEEL, 0, 3.5, 1), k.box(2.2, .12, .1, STEEL, 0, .55, 3.72));
  if (!far) { for (const s of [-1, 1]) { P.matte.push(k.box(.06, .42, .24, BLACK, s * 1.26, 2.05, -3.3), k.box(.22, .04, .04, BLACK, s * 1.13, 2.2, -3.3)); for (const z of [-1.7, 3.7]) P.metal.push(k.box(.06, 2.4, .06, STEEL, s * 1.18, 2.28, z)); } for (let i = 0; i < 6; i++) P.matte.push(k.box(2.16, .012, .012, 0xb9bbb8, 0, 1.4 + i * .36, 3.756)); }
  for (const [z, two] of [[-2.75, 0], [1.9, 1]]) { const a = axle(k, far, z, two, .43, .96); P.rubber.push(...a.rubber); P.metal.push(...a.metal); }
  return { parts: P, joints: { brake: tail(k, P, 3.77, .82, .9) }, contact: [2.2, 3.65, .55, .95], animate(J, t, s) { lit(J, s); } };
}
