// js/look.js — how the wall of one building is written down in js/seen-walls.js, in words and numbers a person can read off a photograph.
//
//   concrete:a79d8c L17 grid b3.1 w2.4x1.6 top5 skip4 g6 columns blank16
//
// First the surface and its colour: brick (red), buff (brown or yellow brick), stone, granite, concrete, render (smooth plaster), stucco, siding (boards), panel, metal, glass. Then, in any order:
//   L17              storeys, the ground floor included
//   punch            windows in a plain wall (when nothing is said) · grid: deep frames round every window · bands: windows in long rows · piers: upright ribs from bottom to top · curtain: a glass wall · plain: no windows
//   b3.1             metres from one window to the next · w2.4x1.6 a window's width and height · s.9 its sill above the floor · p2x1 panes across and up · d.3 how deep it lies
//   arch, lintel     round or flat stone heads over the windows
//   fr:hex           window frames · in:hex what fills the wall between two storeys' windows, as wide as they are, or between piers · trim:hex sills, bands and cornices · glass:hex the tint of a glass wall
//   top5             metres without windows under the roof · skip4 the same above the ground floor · cornice:hex, cap:hex a moulding or a thin edge at the roof · slab:hex floor slabs that show as lines
//   g6               height of the ground floor · columns, glazed, same, closed: what it is like · low1:stone-c0b8a8 another surface up to that storey · up3:siding-dddddd another one from that storey on
//   bal:.xx.         balconies: which windows have one, repeated along the wall · rail:bars, panel or glass · rc:hex its colour · bd1.5 how far they stand out · inset: they lie in the wall
//   mask:xx.         windows that are left out, repeated along the wall · blank9: walls narrower than this have no windows · blank:ne.sw nor have those that face these ways · ends:stucco-d8cfae their surface, where it is another one; when nothing says which walls have no windows, it is the surface of the two sides of the building, with their windows
//   balon:ne.sw      balconies only on the walls that face these ways: n ne e se s sw w nw
//   / ne.sw brick:… b3 …    the walls that face these ways are different: their own surface, windows and balconies. / ends …   the same for the two sides, seen from the street. Storeys, ground floor and roof edge stay those of the building
//   porch0, porch1, porch2   for houses: none, one storey, two storeys · wide: as wide as the house · peak: it has a small gable of its own · gable:hex   the wall under a pitched roof is boards of this colour · dormer:g, h, s, b or o   dormers in the front roof: gabled, hipped, shed, gambrel, another kind · crossgable: a gable of its own over part of the front · heads:arch, stone or plain   what lies over the windows of a house · paint:hex   its porch and window frames · porch, noporch · roof:hex the colour of the roof · house: only the surface and its colour are known, the rest is drawn like any other house (js/seen-houses.js)
export const SURFACES = { brick: 1, buff: 0, stucco: 2, stone: 3, glass: 7, concrete: 5, render: 6, metal: 7, panel: 8, granite: 9, siding: 12 };
/** The materials of the map (next/tools/build_map.py): what rooms and roofs go with a wall */
export const MATERIAL = { brick: 1, buff: 0, stucco: 2, stone: 3, glass: 4, concrete: 5, render: 2, metal: 5, panel: 5, granite: 3, siding: 2 };
const KINDS = new Set(['punch', 'grid', 'bands', 'piers', 'curtain', 'plain']), GROUND = new Set(['columns', 'glazed', 'same', 'closed']), FLAGS = new Set(['arch', 'lintel', 'inset', 'porch', 'noporch', 'house', 'wide', 'peak', 'crossgable']), COLOURS = new Set(['fr', 'in', 'trim', 'glass', 'cornice', 'cap', 'slab', 'rc', 'roof', 'paint', 'gable']);
/* A phone takes the warm tint of daylight out of its pictures, and the ride's sun puts it back in: so a colour read off a photo has to lose it first */
const hex = (s, t) => { if (!/^[0-9a-f]{6}$/.test(s)) throw new Error(`not a colour: ${s} in "${t}"`); const c = parseInt(s, 16), r = c >> 16, g = c >> 8 & 255, b = c & 255, l = r * .3 + g * .59 + b * .11, k = l < 100 ? .78 : l < 130 ? .78 + (l - 100) / 30 * .06 : .84 /* the ride's sun is brighter than a photo's, and dark walls gain most from it */; return Math.round(r * .96 * k) << 16 | Math.round(g * k) << 8 | Math.min(255, Math.round(b * 1.09 * k)); };
/* The ride's brown brick takes a third of the colour out of what it is painted with (bricks() in next/src/facade/shader.js): put it in beforehand */
const deep = (s, c) => { if (s !== 'buff') return c; const L = [c >> 16, c >> 8 & 255, c & 255].map(v => (v / 255) ** 2.2), m = L[0] * .3 + L[1] * .6 + L[2] * .1; return L.reduce((a, v) => a << 8 | Math.min(255, Math.round(255 * Math.max(.002, m + (v - m) * 1.42) ** (1 / 2.2))), 0); };
const WAYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'], ways = (s, t) => s.split('.').map(w => { const i = WAYS.indexOf(w); if (i < 0) throw new Error(`not a direction: ${w} in "${t}"`); return i * 45; });
/** Does a wall whose outside looks along (nx, nz) face one of these ways? */
export const faces = (list, nx, nz) => { const a = Math.atan2(nx, -nz) * 180 / Math.PI; return list.some(b => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180) < 36); };

const SHARED = ['levels', 'groundH', 'ground', 'skip', 'top', 'low', 'cornice', 'cap', 'roof'];
/** The words of one building as an object; throws at a word it doesn't know */
export function lookOf(text) {
  const [first, ...others] = text.split(' / '); if (others.length) { const o = lookOf(first); o.sides = others.map(t => { const k = t.indexOf(' '), a = lookOf(t.slice(k + 1)); for (const w of SHARED) if (a[w] === undefined && o[w] !== undefined) a[w] = o[w]; return [t.slice(0, k) === 'ends' ? null : ways(t.slice(0, k), text), a]; }); return o; }
  const words = text.trim().split(/\s+/), [surface, colour] = words.shift().split(':'), o = { surface, colour: deep(surface, hex(colour ?? '', text)), kind: surface === 'glass' ? 'curtain' : 'punch' }; if (!(surface in SURFACES)) throw new Error(`not a surface: ${surface} in "${text}"`);
  for (const w of words) { let m;
    if (KINDS.has(w)) o.kind = w; else if (GROUND.has(w)) o.ground = w; else if (FLAGS.has(w)) o[w] = true;
    else if ((m = /^L(\d+)$/.exec(w))) o.levels = +m[1]; else if ((m = /^w([\d.]+)x([\d.]+)$/.exec(w))) o.win = [+m[1], +m[2]]; else if ((m = /^p(\d)x(\d)$/.exec(w))) o.panes = [+m[1], +m[2]];
    else if ((m = /^(bd|b|s|d|top|skip|g|blank)([\d.]+)$/.exec(w))) o[{ b: 'bay', s: 'sill', d: 'depth', g: 'groundH' }[m[1]] ?? m[1]] = +m[2];
    else if ((m = /^(low|up)(\d+):(\w+)-([0-9a-f]{6})$/.exec(w)) && m[3] in SURFACES) o[m[1]] = [+m[2], m[3], deep(m[3], hex(m[4], text))]; else if ((m = /^ends:(\w+)-([0-9a-f]{6})$/.exec(w)) && m[1] in SURFACES) o.ends = [m[1], deep(m[1], hex(m[2], text))];
    else if ((m = /^(blank|balon):([a-z.]+)$/.exec(w))) o[m[1] === 'blank' ? 'shut' : 'balon'] = ways(m[2], text); else if ((m = /^(bal|mask):([x.]+)$/.exec(w))) o[m[1]] = m[2]; else if ((m = /^rail:(bars|panel|glass)$/.exec(w))) o.rail = m[1]; else if ((m = /^porch([012])$/.exec(w))) o.porches = +m[1]; else if ((m = /^dormer:([ghsbo])$/.exec(w))) o.dormer = m[1]; else if ((m = /^heads:(arch|stone|plain)$/.exec(w))) o.heads = m[1];
    else if ((m = /^(\w+):(\w+)$/.exec(w)) && COLOURS.has(m[1])) o[m[1]] = hex(m[2], text); else throw new Error(`not understood: ${w} in "${text}"`); }
  return o;
}
