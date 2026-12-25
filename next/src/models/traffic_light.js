// An Ontario traffic light, in three models because every arm has its own length: the pole with its pedestrian light and push button (this file), the arm
// (signal_arm.js, one metre long and stretched) and the yellow head (signal_head.js), one over the lanes and one on the pole. props.js lights the lenses.
export const meta = { id: 'traffic_light', name: 'Traffic light', about: 'The pole stands on the far side of the junction, with one light over the lanes and one beside them.', kind: 'street', far: 120 };
const STEEL = 0x9ca1a3, DARK = 0x1b1d1f, YELLOW = 0xe9a913;
export const TOP = 6.35, ARM = 6.05, WALK = 2.62; // metres above the sidewalk: the pole, its arm, the middle of the pedestrian light

export function build(k, detail) {
  const { box, cyl, lathe, put } = k, far = detail > 0, metal = [], matte = [], paint = [], extra = [];
  if (far) matte.push(cyl(.075, .11, TOP, STEEL, 6, 0, TOP / 2, 0));
  else {
    matte.push(k.shade(lathe([[.2, 0], [.2, .035], [.125, .05], [.115, .3], [.108, 1.2], [.075, TOP - .02], [.03, TOP + .03], [0, TOP + .03]], STEEL, 14), (x, y, z, c) => { if (y < .6) c.multiplyScalar(.72 + .28 * y / .6); }));
    for (const a of [0, 1, 2, 3]) metal.push(cyl(.016, .016, .07, 0x6f7476, 6, Math.cos(a * Math.PI / 2 + .78) * .165, .06, Math.sin(a * Math.PI / 2 + .78) * .165));
    matte.push(box(.1, .22, .012, 0x868b8d, 0, .62, .115));                                                             // the little door to the wires
    for (const y of [3.35, 4.05]) metal.push(box(.05, .05, .2, STEEL, 0, y, -.16));                                       // what holds the head on the pole
  }
  // the pedestrian light: a square yellow box with a hood, facing the people who walk the way the cars drive
  matte.push(box(.46, .46, .2, YELLOW, 0, WALK, -.3)); if (!far) { matte.push(box(.4, .4, .02, DARK, 0, WALK, -.402)); paint.push(box(.48, .02, .2, YELLOW, 0, WALK + .235, -.47), box(.02, .34, .17, YELLOW, .23, WALK + .07, -.46), box(.02, .34, .17, YELLOW, -.23, WALK + .07, -.46)); metal.push(box(.05, .05, .16, STEEL, 0, WALK + .16, -.14), box(.05, .05, .16, STEEL, 0, WALK - .16, -.14)); }
  // the push button, on the side of the sidewalk
  if (!far) { matte.push(box(.11, .2, .07, YELLOW, .15, 1.06, 0)); metal.push(cyl(.028, .028, .02, 0xd6d9da, 12, .213, 1.04, 0, 0, 0, Math.PI / 2)); extra.push(k.decal(put(k.card(.09, .13, 0, 0, 0), { at: [.207, 1.24, 0], rot: [0, Math.PI / 2, 0] }), 128, 184, (c, w, h) => {
    c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#15171a'; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#15171a'; c.beginPath(); c.arc(w / 2, 42, 11, 0, 7); c.fill(); c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2, 62); c.lineTo(w / 2 - 3, 92); c.lineTo(w / 2 - 18, 122); c.moveTo(w / 2 - 3, 92); c.lineTo(w / 2 + 16, 120); c.moveTo(w / 2 - 22, 84); c.lineTo(w / 2, 66); c.lineTo(w / 2 + 20, 84); c.stroke(); c.beginPath(); c.moveTo(24, 156); c.lineTo(100, 156); c.moveTo(84, 144); c.lineTo(102, 156); c.lineTo(84, 168); c.lineWidth = 7; c.stroke(); }, { key: 'walk-button', rough: .5 })); }
  return { parts: { metal, matte, paint }, extra };
}
