// A table on a patio with four chairs, and over most of them a parasol. Where a patio is, is mapped; the furniture is the usual kind: black steel, a round top, canvas in one colour.
export const meta = { id: 'patio_set', name: 'Patio table', kind: 'street' };
const STEEL = 0x22252a, SEAT = 0x33373d, TOP = 0x6f5a45, POLE = 0x9a9ea2, TAU = Math.PI * 2;
export function build(k, detail) {
  const metal = [], tint = [], seg = detail ? 6 : 12;
  metal.push(k.cyl(.38, .38, .03, TOP, detail ? 8 : 18, 0, .73, 0), k.cyl(.025, .025, .72, STEEL, 6, 0, .37, 0)); if (!detail) metal.push(k.cyl(.22, .24, .03, STEEL, 14, 0, .03, 0));
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, c = Math.cos(a), s = Math.sin(a), at = (r, w, y) => [c * r - s * w, y, s * r + c * w]; // the chairs stand at the corners, their backs away from the table
    metal.push(k.box(.4, .025, .4, SEAT, ...at(.74, 0, .45), 0, -a)); metal.push(k.box(.03, .3, .4, SEAT, ...at(.95, 0, .72), 0, -a)); if (detail) continue;
    for (const [r, w] of [[.57, .17], [.57, -.17], [.92, .17], [.92, -.17]]) metal.push(k.rod(at(r, w, 0), at(r === .92 ? .93 : r, w, r === .92 ? .84 : .45), .011, STEEL, .011, 4)); }
  metal.push(k.cyl(.02, .02, 2.5, POLE, 6, 0, 1.25, 0)); const R = 1.28, y0 = 2.08, y1 = 2.52; tint.push(k.lathe([[R, y0 - .13], [R, y0], [R * .5, y0 + (y1 - y0) * .56], [.02, y1]], 0xffffff, 8));
  return { parts: { metal, tint } };
}
