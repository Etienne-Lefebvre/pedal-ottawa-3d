// What Ottawa's ordinary buildings are made of. OpenStreetMap has the material of 53 buildings and the colour of 44; those
// are used as mapped. For the others this is an assumption, not data: houses and small old buildings in Centretown,
// Sandy Hill and Lowertown are mostly red brick, so four in five get one of a few reds.

export const STONE = 0, BRICK = 1, GRANITE = 2, GLASS = 3;

const REDS = [0x7c453a, 0x8a4f42, 0x6f3f36, 0x935a48, 0x643c33, 0x82524a];
const OTHERS = [0xb59a72, 0x876648, 0xd6d1c4, 0x9c9a92]; // buff, brown, and painted white or grey
const TALL = [0xc4ad8c, 0xa07a5a, 0x875045, 0xb7ae9e]; // the brick of the apartment towers: more buff and brown
const NAMED = { red: 0x7c453a, brown: 0x6b4733, beige: 0xcbb592, gray: 0x8e8d88, grey: 0x8e8d88, lightgrey: 0xbdbcb6, lightgray: 0xbdbcb6, white: 0xe2dfd6, black: 0x33322f };

const HOMES = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'residential', 'residence', 'apartments', 'garage', 'garages', 'shed']);
const SMALL = new Set(['yes', 'commercial', 'retail', 'office']);
const BUSINESS = new Set(['office', 'commercial', 'hotel', 'retail']);
const MATERIALS = { stone: STONE, sandstone: STONE, limestone: STONE, brick: BRICK, wood: BRICK, granite: GRANITE, glass: GLASS };

/**
 * { style, colour } of a building's walls: STONE, BRICK, GRANITE or GLASS, and the colour (sRGB hex) or null for the
 * style's own. `random()`: the building's own random numbers.
 */
export function wallsOf({ kind, material, colour }, height, area, random) {
  const name = colour?.trim().toLowerCase() ?? '';
  const mapped = NAMED[name] ?? (/^#[0-9a-f]{6}$/.test(name) ? parseInt(name.slice(1), 16) : null);
  const choice = random(), shade = random();
  const pick = (list) => list[Math.floor(shade * list.length)];
  const given = MATERIALS[material];
  if (given !== undefined) return { style: given, colour: given === GLASS || material === 'sandstone' ? null : mapped ?? (material === 'wood' ? pick(OTHERS) : given === BRICK ? pick(height > 15 ? TALL : REDS) : null) };
  if (BUSINESS.has(kind) && mapped === null && (height > 30 || choice > 0.8)) return { style: GLASS, colour: null };
  if (mapped !== null) return { style: name === 'red' || name === 'brown' ? BRICK : STONE, colour: mapped };
  const old = height <= 15 && (HOMES.has(kind) ? area < 900 : SMALL.has(kind) && area < 600);
  if (old) return { style: BRICK, colour: pick(choice < 0.64 || HOMES.has(kind) && choice < 0.8 ? REDS : OTHERS) };
  const style = Math.floor(choice * 3 / 0.81) % 3; // (the rest: stone, brick or concrete)
  return { style, colour: style === BRICK ? pick(TALL) : null };
}
