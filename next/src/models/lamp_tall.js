// A street lamp as they stand along Ottawa's streets: a grey tapered steel pole with an arm over the road and a flat lamp head. 7.7 m tall, the road at -z.
export const meta = { id: 'lamp_tall', name: 'Street lamp', kind: 'street' };
export const HEAD = [1.75, 7.45]; // the light itself: metres out over the road, and up
const STEEL = 0x8f9497, DARK = 0x565a5d, HAT = 0x6d7275;
export function build(k, detail) {
  const n = detail ? 6 : 12, [out, up] = HEAD, arm = [[0, 6.5, 0], [0, 7.1, -.12], [0, 7.42, -.6], [0, up + .03, -out + .3]];
  const metal = [k.cyl(.055, .095, 6.6, STEEL, n, 0, 3.3, 0), detail ? k.rod(arm[1], arm[3], .035, STEEL, .03, 4) : k.tube(arm, .034, STEEL, 14, 7)];
  if (detail) metal.push(k.rod(arm[0], arm[1], .05, STEEL, .04, 5));
  const matte = [k.box(.3, .075, .62, HAT, 0, up + .035, -out)];
  if (!detail) { metal.push(k.cyl(.12, .12, .1, DARK, 12, 0, .05, 0), k.box(.3, .03, .3, DARK, 0, .015, 0)); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) metal.push(k.cyl(.014, .014, .07, DARK, 6, x * .11, .055, z * .11)); matte.push(k.box(.1, .2, .012, DARK, 0, .62, .088)); }
  return { parts: { metal, matte, glow: k.box(.22, .02, .46, 0xfff0d2, 0, up - .012, -out) } };
}
