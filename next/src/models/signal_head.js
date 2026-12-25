// A yellow Ontario head on its yellow board: three lenses of 300 mm, red on top, each under a hood. Facing -z, the middle lens at 0. props.js draws the light.
export const meta = { id: 'signal_head', name: 'Traffic light head', kind: 'street' };
export const STEP = .355, LENS = .148, GLASS = -.135; // between two lenses, a lens's radius, how far in front of the middle the glass is
export function build(k, detail) {
  const { box, paint, skin, THREE: T } = k, far = detail > 0, YELLOW = 0xe9a913, DARK = 0x141618, matte = [], coat = [];
  const back = (w, h, z, hex) => box(w, h, .012, hex, 0, 0, z); coat.push(back(.66, 1.38, .07, YELLOW)); matte.push(back(.6, 1.32, .078, 0x55504a));
  coat.push(box(.37, 1.09, .2, YELLOW, 0, 0, -.02)); if (!far) for (const y of [STEP, 0, -STEP]) coat.push(box(.385, .012, .205, 0xb78410, 0, y - STEP / 2, -.02));
  for (const y of [STEP, 0, -STEP]) {
    matte.push(paint(new T.CircleGeometry(LENS + .008, far ? 8 : 18).rotateY(Math.PI), DARK, 0, y, -.123));
    // the hood: longest above, cut away below
    const n = far ? 5 : 14, A = 2.35, line = (r, f) => Array.from({ length: n + 1 }, (_, i) => { const a = A - i / n * A * 2, c = Math.max(0, (Math.abs(a) - 1.1) / (A - 1.1)); return [-Math.sin(a) * r, y + Math.cos(a) * r, -.12 - (f ? .24 - .19 * c * c : 0)]; });
    coat.push(skin([line(LENS + .022, 1), line(LENS + .022, 0)], YELLOW)); matte.push(skin([line(LENS + .016, 0), line(LENS + .016, 1)], DARK));
  }
  return { parts: { matte, paint: coat } };
}
