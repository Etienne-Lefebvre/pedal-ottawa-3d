// A bicycle repair station as cities put them up: a steel post with a hook to hang the bike on, tools on wires, and a pump beside it. Where they stand is mapped (the City of Ottawa and OpenStreetMap); the look is the usual one, not surveyed.
export const meta = { id: 'repair_stand', name: 'Bicycle repair station', kind: 'street' };
const BLUE = 0x1f5d8c, DARK = 0x202326, STEEL = 0x9aa0a3;
export function build(k, detail) {
  const paint = [k.box(.17, 1.28, .1, BLUE, 0, .66, 0), k.box(.3, .03, .26, BLUE, 0, .015, 0)], metal = [k.rod([-.06, 1.27, 0], [-.06, 1.34, -.34], .017, STEEL, .017, 6), k.rod([.06, 1.27, 0], [.06, 1.34, -.34], .017, STEEL, .017, 6), k.cyl(.028, .034, .85, STEEL, detail ? 6 : 10, .42, .48, 0)], matte = [k.box(.24, .028, .034, DARK, .42, .95, 0), k.box(.16, .03, .22, DARK, .42, .035, 0)];
  if (!detail) { matte.push(k.box(.13, .5, .012, DARK, 0, .78, -.054)); for (let i = 0; i < 5; i++) metal.push(k.rod([-.05 + i * .025, .98, -.066], [-.05 + i * .025, .7 + (i % 2) * .05, -.07], .006, STEEL, .006, 5)); matte.push(k.rod([.42, .25, .03], [.3, .12, .16], .011, DARK, .011, 5), k.rod([.3, .12, .16], [.36, .7, .05], .011, DARK, .011, 5)); }
  return { parts: { paint, metal, matte } };
}
