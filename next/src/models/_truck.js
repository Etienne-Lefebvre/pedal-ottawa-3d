// What the trucks on the highway share: wheels, lamps and mirrors. Our own shapes, without any maker's or carrier's name. Not a model of its own.
export const STEEL = 0x8d9396, BLACK = 0x15171a, WHITE = 0xe8e9e6, GLASS = 0x1a242b;
/** Two or four tyres on one axle at z. Round tyres look the same however far they have rolled, so they don't turn. */
export const axle = (k, far, z, two, r = .5, w = 1.02) => { const rubber = [], metal = [], n = far ? 10 : 22; for (const s of [-1, 1]) { rubber.push(k.cyl(r, r, two ? .56 : .29, 0x15161a, n, s * (two ? w - .14 : w), r, z, 0, 0, Math.PI / 2)); metal.push(k.cyl(r * .56, r * .56, .02, 0xb4b8ba, far ? 8 : 16, s * (w + .15), r, z, 0, 0, Math.PI / 2)); } return { rubber, metal }; };
/** The tail lamps at z, and the joint that lights up when it brakes. */
export const tail = (k, P, z, y, x = 1.02) => { for (const s of [-1, 1]) { P.glow.push(k.box(.3, .13, .02, 0x5a070b, s * x, y, z)); P.matte.push(k.box(.14, .13, .02, 0xc8701a, s * (x - .24), y, z)); } return { at: [0, y, z + .008], parts: { signal: [-1, 1].map(s => k.box(.28, .11, .012, 0xff1a14, s * x, 0, 0)) } }; };
export const heads = (k, P, z, y, x = .92) => { for (const s of [-1, 1]) { P.glow.push(k.box(.26, .17, .03, 0xf4f2e6, s * x, y, z)); P.matte.push(k.box(.1, .17, .03, 0xc8701a, s * (x + .19), y, z + .01)); } };
export const lit = (J, s) => { if (J.brake) J.brake.scale.setScalar((s.brake || 0) > .4 ? 1 : .001); };
