// The street lamp of lamp_tall.js with two arms, as they stand on a median: the map says which lamps have two lights.
import { HEAD } from './lamp_tall.js';
export const meta = { id: 'lamp_double', name: 'Street lamp with two arms', kind: 'street' };
const STEEL = 0x8f9497, DARK = 0x565a5d, HAT = 0x6d7275;
export function build(k, detail) {
  const n = detail ? 6 : 12, [out, up] = HEAD, metal = [k.cyl(.055, .1, 6.9, STEEL, n, 0, 3.45, 0)], matte = [], glow = []; if (!detail) metal.push(k.cyl(.13, .13, .1, DARK, 12, 0, .05, 0), k.box(.3, .03, .3, DARK, 0, .015, 0));
  for (const s of [-1, 1]) { metal.push(detail ? k.rod([0, 6.7, 0], [0, up + .03, s * (out - .3)], .035, STEEL, .03, 4) : k.tube([[0, 6.6, 0], [0, 7.1, s * .12], [0, 7.42, s * .6], [0, up + .03, s * (out - .3)]], .034, STEEL, 14, 7)); matte.push(k.box(.3, .075, .62, HAT, 0, up + .035, s * out)); glow.push(k.box(.22, .02, .46, 0xfff0d2, 0, up - .012, s * out)); }
  return { parts: { metal, matte, glow } };
}
