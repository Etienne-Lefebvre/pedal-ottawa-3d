// A drinking fountain in a park: a plain post with a bowl. Where one stands is mapped, its look is the usual one.
export const meta = { id: 'water_tap', name: 'Drinking fountain', kind: 'street' };
const GREEN = 0x2d4a3c, STEEL = 0xa9aeb0;
export function build(k, detail) { const n = detail ? 6 : 14; return { parts: { paint: [k.cyl(.1, .12, .84, GREEN, n, 0, .42, 0), k.cyl(.15, .16, .05, GREEN, n, 0, .025, 0), k.box(.2, .12, .3, GREEN, 0, .8, -.14)], metal: [k.cyl(.17, .1, .1, STEEL, n, 0, .9, -.1), k.rod([0, .93, .02], [0, 1.03, -.04], .013, STEEL, .011, 6)] } }; }
