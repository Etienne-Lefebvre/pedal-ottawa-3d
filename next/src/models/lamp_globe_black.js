// The lamp along Gatineau's paths by the river: a fluted black iron post on a round concrete foot, with one white globe (photos in tools/data/landmark-photos.md). 4 m tall.
export const meta = { id: 'lamp_globe_black', name: 'Path lamp with a globe', kind: 'street' };
export const TOP = 3.76;
const BLACK = 0x17191b, GREY = 0x98948a, GLOBE = 0xf6f2e6;
export function build(k, detail) {
  const n = detail ? 6 : 14, paint = [k.cyl(.062, .078, 2.6, BLACK, n, 0, 2.1, 0), k.cyl(.17, .07, .13, BLACK, n, 0, 3.48, 0)]; if (!detail) { paint.push(k.lathe([[.21, .1], [.21, .16], [.13, .36], [.1, .44], [.11, .48], [.1, .54], [.1, .82], [.112, .86], [.08, .9]], BLACK, 16)); for (let i = 0; i < 8; i++) { const a = i * .7854; paint.push(k.rod([Math.cos(a) * .076, .9, Math.sin(a) * .076], [Math.cos(a) * .06, 3.4, Math.sin(a) * .06], .012, BLACK, .01, 4)); } } else paint.push(k.cyl(.1, .2, .8, BLACK, n, 0, .5, 0));
  return { parts: { paint, plain: k.cyl(.24, .25, .14, GREY, n, 0, .05, 0), glow: detail ? k.cyl(.17, .17, .36, GLOBE, 7, 0, TOP, 0) : k.ball(.225, GLOBE, 0, TOP, 0) } };
}
