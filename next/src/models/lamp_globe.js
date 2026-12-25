// The lamp beside the Rideau Canal: a tapered concrete post on a wide foot, a dark collar, one white globe (photos in tools/data/landmark-photos.md). 4 m tall.
export const meta = { id: 'lamp_globe', name: 'Canal lamp', kind: 'street' };
export const TOP = 3.78; // how high the light hangs
const GREY = 0xa9a69c, DARK = 0x24282b, GLOBE = 0xf6f2e6;
export function build(k, detail) {
  const n = detail ? 6 : 8, plain = [k.cyl(.078, .115, 2.75, GREY, n, 0, 2.02, 0), k.cyl(.12, .2, .65, GREY, n, 0, .325, 0)], paint = [k.cyl(.1, .07, .16, DARK, detail ? 6 : 12, 0, 3.48, 0)];
  return { parts: { plain, paint, glow: detail ? k.cyl(.17, .17, .36, GLOBE, 7, 0, TOP, 0) : k.ball(.225, GLOBE, 0, TOP, 0) } };
}
