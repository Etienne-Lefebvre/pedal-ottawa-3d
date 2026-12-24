// A lower lamp for paths, squares and parks: a black post with a round hat over the light. 4.3 m tall.
export const meta = { id: 'lamp_post', name: 'Path lamp', kind: 'street' };
const BLACK = 0x1d1f21, HAT = 0x26292b;
export function build(k, detail) {
  const n = detail ? 6 : 14, paint = [k.cyl(.038, .058, 3.75, BLACK, n, 0, 1.875, 0), k.cyl(.05, .27, .16, HAT, n, 0, 4.24, 0), k.cyl(.27, .27, .03, HAT, n, 0, 4.145, 0)];
  if (!detail) paint.push(k.cyl(.075, .1, .5, BLACK, n, 0, .25, 0), k.cyl(.1, .115, .05, BLACK, n, 0, .025, 0), k.cyl(.062, .062, .05, BLACK, n, 0, 3.74, 0), ...[0, 1, 2, 3].map(i => k.rod([Math.sin(i * 1.571) * .055, 3.74, Math.cos(i * 1.571) * .055], [Math.sin(i * 1.571) * .2, 4.14, Math.cos(i * 1.571) * .2], .009, BLACK, .009, 5)));
  return { parts: { paint, glow: k.cyl(.105, .08, .3, 0xffecc8, detail ? 6 : 12, 0, 3.94, 0) } };
}
