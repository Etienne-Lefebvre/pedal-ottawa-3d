import { KNOWN_WALLS, KNOWN_FARTHER } from './known-walls.js';

// What Ottawa's ordinary buildings are made of. The walls of some 180 were looked up (js/known-walls.js), and OpenStreetMap has
// the material of 51 buildings and the colour of 43. For the others this is an assumption, not data. Houses and small old
// buildings in Centretown, Sandy Hill and Lowertown are mostly red brick, so four in five get one of a few reds. Office towers
// are a mix of glass and concrete, and apartment towers are concrete or brick with balconies.

// (places in the list of walls in js/buildings.js; glass has three)
export const STONE = 0, BRICK = 1, GRANITE = 2, GLASS = 3, RIBBON = 6, GRID = 7, PIERS = 8, HOMES = 9, CONDO = 10, WIDE = 11, STRIPS = 12, BLANK = 13;

const REDS = [0x7c453a, 0x8a4f42, 0x6f3f36, 0x935a48, 0x643c33, 0x82524a];
const OTHERS = [0xb59a72, 0x876648, 0xd6d1c4, 0x9c9a92]; // buff, brown, and painted white or grey
const TALL = [0xc4ad8c, 0xa07a5a, 0x875045, 0xb7ae9e]; // the brick of the apartment towers: more buff and brown
const NAMED = { red: 0x7c453a, brown: 0x6b4733, beige: 0xcbb592, gray: 0x8e8d88, grey: 0x8e8d88, lightgrey: 0xbdbcb6, lightgray: 0xbdbcb6, white: 0xe2dfd6, black: 0x33322f };

const DWELLINGS = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'residential', 'residence', 'apartments', 'garage', 'garages', 'shed']);
const SMALL = new Set(['yes', 'commercial', 'retail', 'office']);
const BUSINESS = new Set(['office', 'commercial', 'hotel', 'retail']);
const CAMPUS = new Set(['university', 'school', 'public', 'civic', 'hospital', 'service']);
const MATERIALS = { stone: STONE, sandstone: STONE, limestone: STONE, brick: BRICK, wood: BRICK, granite: GRANITE, glass: GLASS };
const STYLES = { stone: STONE, brick: BRICK, granite: GRANITE, glass: GLASS, ribbon: RIBBON, grid: GRID, piers: PIERS, homes: HOMES, condo: CONDO, wide: WIDE, strips: STRIPS, blank: BLANK };
const SANDSTONE = 0x928775; // (the stone of Centre Block, js/landmark-parliament.js)
const PRECAST = [0xc9bfae, 0xb8ab97, 0xa8927a, 0xcfcac0, 0x9a8f84, 0xb5a79a];
const TOWERS = [0xbdb4a5, 0xa58a6e, 0x8c5f4a, 0xcdc6b9, 0x9b9489, 0xb89b78]; // concrete, and buff, brown and red brick
const NEW = [0xd6d6d2, 0x8f9499, 0x5f6266, 0xb9b2a6];

/**
 * { style, colour } of a building's walls: one of the styles above, and the colour (sRGB hex) or null for the style's own.
 * What js/known-walls.js has comes along too (`glass`, `roof`, `railing`, `shops`, `levels`). `random()`: the building's own random numbers.
 */
export function wallsOf({ id, osmId, kind, material, colour, heightSource, levels }, height, area, random) {
  const known = KNOWN_WALLS.get(id) ?? KNOWN_WALLS.get(osmId) ?? KNOWN_FARTHER.get(id);
  if (known) return { ...known, style: STYLES[known.style], colour: known.colour ?? null };
  const name = colour?.trim().toLowerCase() ?? '';
  const mapped = NAMED[name] ?? (/^#[0-9a-f]{6}$/.test(name) ? parseInt(name.slice(1), 16) : null);
  const choice = random(), shade = random();
  const pick = (list) => list[Math.floor(shade * list.length)];
  const given = MATERIALS[material];
  if (given !== undefined) return { style: given, colour: given === GLASS ? null : material === 'sandstone' ? SANDSTONE : mapped ?? (material === 'wood' ? pick(OTHERS) : given === BRICK ? pick(height > 15 ? TALL : REDS) : null) };
  if (mapped !== null) return { style: name === 'red' || name === 'brown' ? BRICK : STONE, colour: mapped };
  const old = height <= 15 && (DWELLINGS.has(kind) ? area < 900 : SMALL.has(kind) && area < 600);
  if (old) return { style: BRICK, colour: pick(choice < 0.64 || DWELLINGS.has(kind) && choice < 0.8 ? REDS : OTHERS) };
  // (a height counted from storeys belongs to a building newer than the survey)
  const recent = heightSource === 'building:levels' || heightSource === 'height';
  const from = (list, among) => ({ style: list[Math.min(list.length - 1, Math.floor(choice * list.length))], colour: pick(among) });
  if (DWELLINGS.has(kind) && height > 12) {
    if (recent && levels >= 6 || height > 18 && choice > 0.68) return { style: CONDO, colour: pick(NEW) };
    if (height > 18 || choice > 0.7) return { style: HOMES, colour: pick(TOWERS) };
    return { style: BRICK, colour: pick(TALL) };
  }
  if (height > 30) {
    const wall = kind === 'yes' ? from([GLASS, RIBBON, PIERS, GRID, HOMES, HOMES], PRECAST) : CAMPUS.has(kind) ? from([RIBBON, GRID, GRID, PIERS], PRECAST) : from([GLASS, GLASS, RIBBON, PIERS, GRID], PRECAST);
    return wall.style === GLASS ? { style: GLASS, colour: null } : wall;
  }
  if (height > 15 && (CAMPUS.has(kind) || BUSINESS.has(kind) || kind === 'yes')) {
    const wall = from([RIBBON, GRID, BRICK, BUSINESS.has(kind) ? GLASS : BRICK], PRECAST);
    return wall.style === GLASS ? { style: GLASS, colour: null } : wall.style === BRICK ? { style: BRICK, colour: pick(TALL) } : wall;
  }
  if (BUSINESS.has(kind) && choice > 0.8) return { style: GLASS, colour: null };
  const style = Math.floor(choice * 3 / 0.81) % 3; // (the rest: stone, brick or concrete)
  return { style, colour: style === BRICK ? pick(TALL) : null };
}
