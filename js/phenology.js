// js/phenology.js
// What the ride knows about the kinds of trees: their shapes and their year (pure data, for js/trees.js, js/seasons.js and
// tools/place-trees.mjs).

/** The shapes (js/tree-shapes.js). A tree in the data names its shape and its year by their places in these two lists */
export const TREE_SHAPES = ['maple', 'linden', 'locust', 'elm', 'oak', 'small', 'spruce', 'pine'];

// Days of the year, an estimate for Ottawa and not observations: leaves from early May on, colours at their best around
// Thanksgiving, bare by the middle of November.
//  out: [leaves appear, full leaf]   turn: [colour starts, full colour]   fall: [leaves start dropping, bare]
//  autumn: the turned colour, tint: the summer leaves' where it isn't the shape's own (sRGB)
//  bloom: [first flowers, last ones], flower: their colour
export const TREE_YEARS = [
  { name: 'other', out: [122, 147], turn: [273, 298], fall: [291, 321], autumn: 0xb08a2c },
  { name: 'evergreen', evergreen: true },
  { name: 'sugar maple', out: [122, 142], turn: [264, 286], fall: [285, 308], autumn: 0xd2621c },
  { name: 'red maple', out: [120, 141], turn: [260, 280], fall: [282, 304], autumn: 0xb5321c },
  { name: 'Norway maple', out: [120, 140], turn: [274, 296], fall: [294, 318], autumn: 0xd6a01e },
  { name: 'silver maple', out: [118, 138], turn: [266, 288], fall: [284, 306], autumn: 0xc8b03c },
  { name: 'linden', out: [127, 147], turn: [264, 287], fall: [280, 305], autumn: 0xc9a227 },
  { name: 'honey locust', out: [136, 156], turn: [265, 283], fall: [282, 302], autumn: 0xdcb421 },
  { name: 'ginkgo', out: [132, 152], turn: [276, 293], fall: [298, 310], autumn: 0xe8c422 },
  { name: 'elm', out: [126, 146], turn: [270, 292], fall: [287, 312], autumn: 0xc4a034 },
  { name: 'red oak', out: [134, 157], turn: [277, 299], fall: [304, 346], autumn: 0x9c4622 },
  { name: 'white oak', out: [134, 157], turn: [278, 302], fall: [300, 336], autumn: 0x8c6630 },
  { name: 'birch', out: [118, 138], turn: [268, 288], fall: [284, 308], autumn: 0xdcb62c },
  { name: 'serviceberry', out: [124, 144], turn: [262, 284], fall: [280, 302], autumn: 0xb9512a, bloom: [124, 142], flower: 0xf4f1ea },
  { name: 'crabapple', out: [124, 146], turn: [272, 294], fall: [288, 312], autumn: 0xa8822e, bloom: [131, 149], flower: 0xf0b8cc },
  { name: 'Japanese lilac', out: [120, 142], turn: [272, 294], fall: [288, 312], autumn: 0xa89a3c, bloom: [166, 188], flower: 0xefe8cc },
  { name: 'purple chokecherry', out: [122, 142], turn: [268, 290], fall: [284, 308], autumn: 0x8a3226, tint: 0x4a2a30, bloom: [131, 146], flower: 0xf4f1ea },
  { name: 'horse chestnut', out: [118, 138], turn: [258, 282], fall: [276, 300], autumn: 0x8a5a24, bloom: [138, 156], flower: 0xf4f1ea }
];
/** The colours of the flowers, each once: js/trees.js gives a tree the place of its own in here */
export const FLOWERS = [...new Set(TREE_YEARS.filter((y) => y.bloom).map((y) => y.flower))];

/** Day-of-year to { leaves 0..1, turned 0..1, bloom 0..1 } for a year above (what the shader does, for tests and tools) */
export function yearOf(id, day) {
  const p = TREE_YEARS[id] || TREE_YEARS[0];
  if (p.evergreen) return { leaves: 1, turned: 0, bloom: 0 };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return {
    leaves: ss(p.out[0], p.out[1], day) * (1 - ss(p.fall[0], p.fall[1], day)),
    turned: ss(p.turn[0], p.turn[1], day),
    bloom: p.bloom ? ss(p.bloom[0], p.bloom[0] + 6, day) * (1 - ss(p.bloom[1] - 6, p.bloom[1], day)) : 0
  };
}
