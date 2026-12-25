// The lamps of Confederation Boulevard: a bronze-green post with a globe on each of its curved arms, and on the taller kind one more on top. How many globes a lamp has is mapped; the shape follows photos (tools/data/landmark-photos.md).
const BRONZE = 0x2c3a34, GLOBE = 0xf6f2e6;
export function globes(k, detail, top) {
  const n = detail ? 6 : 12, H = 3.35, paint = [k.cyl(.055, .085, H - .5, BRONZE, n, 0, H / 2 + .25, 0), k.cyl(.12, .19, .5, BRONZE, n, 0, .25, 0)], glow = [];
  if (!detail) paint.push(k.cyl(.21, .23, .1, BRONZE, n, 0, .05, 0), k.cyl(.105, .105, .06, BRONZE, n, 0, .56, 0), k.cyl(.09, .09, .08, BRONZE, n, 0, H - .35, 0)); if (top) paint.push(k.cyl(.04, .055, .62, BRONZE, n, 0, H + .3, 0), k.cyl(.1, .05, .08, BRONZE, n, 0, H + .62, 0)); else paint.push(k.ball(.075, BRONZE, 0, H + .04, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), at = (r, y) => [c * r, y, s * r]; if (detail) paint.push(k.rod(at(.05, H - .3), at(.46, H - .12), .025, BRONZE, .025, 4)); else paint.push(k.tube([at(.05, H - .3), at(.25, H - .42), at(.44, H - .34), at(.46, H - .1)], .022, BRONZE, 12, 6), k.cyl(.09, .045, .07, BRONZE, 10, ...at(.46, H - .08))); glow.push(detail ? k.cyl(.13, .13, .27, GLOBE, 6, ...at(.46, H + .12)) : k.ball(.17, GLOBE, ...at(.46, H + .12))); }
  if (top) glow.push(detail ? k.cyl(.14, .14, .3, GLOBE, 6, 0, H + .85, 0) : k.ball(.19, GLOBE, 0, H + .85, 0)); return { parts: { paint, glow } };
}
