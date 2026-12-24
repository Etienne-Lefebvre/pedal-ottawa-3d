// A bus shelter: glass on three sides, a flat roof and a bench. 3.6 m long, open towards the road at -z.
import { build as pole } from './stop_pole.js';
export const meta = { id: 'stop_shelter', name: 'Bus shelter', kind: 'street' };
const FRAME = 0x34393c, L = 1.8, D = .75, H = 2.35;
export function build(k, detail) {
  const at = (x, z) => k.box(.06, H, .06, FRAME, x, H / 2, z), paint = [at(-L, D), at(L, D), at(-L, -D + .1), at(L, -D + .1), at(0, D), k.box(L * 2 + .3, .09, D * 2 + .25, FRAME, 0, H + .045, 0), k.box(L * 2, .05, .05, FRAME, 0, .2, D), k.box(L * 2, .05, .05, FRAME, 0, 1.15, D)];
  for (const s of [-1, 1]) paint.push(k.box(.05, .05, D * 2 - .1, FRAME, s * L, .2, .05), k.box(.05, .05, D * 2 - .1, FRAME, s * L, H - .1, .05));
  const pane = (w, h, x, y, z, turn) => k.box(turn ? .012 : w, h, turn ? w : .012, 0xb9c6c8, x, y, z), clear = [pane(L - .06, H - .3, -L / 2, H / 2 + .06, D), pane(L - .06, H - .3, L / 2, H / 2 + .06, D), pane(D * 2 - .16, H - .3, -L, H / 2 + .06, .05, 1), pane(D * 2 - .16, H - .3, L, H / 2 + .06, .05, 1)];
  const timber = detail ? [k.box(2, .04, .34, 0x8b6a48, .5, .47, .42)] : [0, 1, 2].map(i => k.box(2, .035, .1, 0x8b6a48, .5, .47, .3 + i * .12)), metal = [-.4, 1.4].map(x => k.box(.05, .46, .3, 0x7d8386, x, .23, .42));
  const p = pole(k, detail), move = g => k.put(g, { at: [L + .55, 0, -.25] });
  return { parts: { paint, clear, timber, metal: [...metal, ...p.parts.metal.map(move)], matte: p.parts.matte.map(move) }, extra: p.extra.map(e => ({ ...e, geo: move(e.geo) })) };
}
