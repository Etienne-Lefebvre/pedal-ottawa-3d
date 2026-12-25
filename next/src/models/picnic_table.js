// A picnic table of planks with its two benches. Where one stands is mapped, its look is the usual one.
export const meta = { id: 'picnic_table', name: 'Picnic table', kind: 'street' };
const WOOD = 0x8a6f52, LEG = 0x5f4d3b;
export function build(k, detail) {
  const timber = []; for (let i = 0; i < (detail ? 1 : 5); i++) timber.push(detail ? k.box(1.8, .04, .74, WOOD, 0, .74, 0) : k.box(1.8, .04, .14, WOOD, 0, .74, -.3 + i * .15)); for (const s of [-1, 1]) { timber.push(k.box(1.8, .04, .26, WOOD, 0, .44, s * .66)); for (const x of [-.65, .65]) timber.push(k.rod([x, 0, s * .6], [x, .72, s * .22], .035, LEG, .035, 4)); } for (const x of [-.65, .65]) timber.push(k.box(.045, .09, 1.5, LEG, x, .38, 0), k.box(.045, .09, .7, LEG, x, .68, 0));
  return { parts: { timber } };
}
