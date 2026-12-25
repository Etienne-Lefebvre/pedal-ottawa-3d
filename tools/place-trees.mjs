// tools/place-trees.mjs — which trees stand where, how tall and wide and of which kind, for tools/build-ottawa-geodata.mjs.
//
// - The City's list (tools/fetch-ottawa-trees.py) has its own trees with their species and trunk. OpenStreetMap has the same
//   list as it was in 2013 (those trees carry a `ref`), which is left out, and others, such as those on federal land.
// - Height and width of the crown are measured in the federal 1 m survey (tools/fetch-ottawa-roofs.py). Beside a building or
//   under a bigger tree it shows those, and it doesn't know a tree planted since: the trunk tells whether to believe it.
// - Trees in neither list, most of them along the canal and the rivers and in Gatineau, come from that survey alone (tools/find-trees.mjs).
// - Assumption: a tree without a species gets that of a City tree of about its height.
import { TREE_SHAPES, TREE_YEARS } from '../js/phenology.js';
import { inRings, pairs, toRings } from '../js/building-shapes.js';

const year = (name) => TREE_YEARS.findIndex((y) => y.name === name), shape = (name) => TREE_SHAPES.indexOf(name);

// The City's names ("Maple Norway") to [shape, year]; the first that fits
const SPECIES = [
  [/^maple (sugar|freeman)/i, 'maple', 'sugar maple'],
  [/^maple red/i, 'maple', 'red maple'],
  [/^maple (amur|japanese)/i, 'small', 'red maple'],
  [/^maple (silver|manitoba)/i, 'maple', 'silver maple'],
  [/^maple/i, 'maple', 'Norway maple'],
  [/^(linden|basswood)/i, 'linden', 'linden'],
  [/^ginkgo/i, 'linden', 'ginkgo'],
  [/^locust|^coffeetree/i, 'locust', 'honey locust'],
  [/^(elm|hackberry)/i, 'elm', 'elm'],
  [/^oak (red|pin)/i, 'oak', 'red oak'],
  [/^(oak|beech|hickory|walnut)/i, 'oak', 'white oak'],
  [/^(horsechestnut|buckeye)/i, 'oak', 'horse chestnut'],
  [/^cherry choke schubert/i, 'small', 'purple chokecherry'],
  [/^(serviceberry|mountain ash|cherry|pear|ornamental pear|hawthorn|thornless hawthorn|nannyberry|magnolia)/i, 'small', 'serviceberry'],
  [/^(crabapple|apple)/i, 'small', 'crabapple'],
  [/^lilac/i, 'small', 'Japanese lilac'],
  [/^(amur maakia|olive|hazel|ironwood)/i, 'small', 'other'],
  [/^(birch|poplar|cottonwood|ash|katsura|tulip|catalpa)/i, 'linden', 'birch'],
  [/^larch/i, 'pine', 'birch'],
  [/^pine/i, 'pine', 'evergreen'],
  [/^(spruce|fir|cedar|juniper|yew)/i, 'spruce', 'evergreen']
];

/** [shape, year] of a species in the City's list, by their places in js/phenology.js, or null for one it can't tell */
export function kindOf(species) {
  const row = SPECIES.find(([name]) => name.test(species || ''));
  return row ? [shape(row[1]), year(row[2])] : null;
}

// Trunk (cm, at breast height) and height (m): between the quarter and the half of what the survey shows for the City's trees
const BY_TRUNK = [[0, 3], [3, 4], [9, 5.6], [16, 7.2], [25, 9.6], [37, 11.7], [57, 14.2], [80, 17], [120, 19.5]];
/** The height one expects of a trunk of `cm`; `small`: of the kinds that stay small */
export function heightByTrunk(cm, small = false) {
  let k = 1;
  while (k < BY_TRUNK.length - 1 && cm > BY_TRUNK[k][0]) k++;
  const [a, b] = [BY_TRUNK[k - 1], BY_TRUNK[k]], t = Math.min(1, (cm - a[0]) / (b[0] - a[0])), h = a[1] + (b[1] - a[1]) * t;
  return small ? Math.min(9, h * 0.85) : h;
}

// Width of the crown over its height, per shape: the usual one, the least and the most that are believed
const SPREAD = { maple: [0.85, 0.5, 1.2], linden: [0.65, 0.42, 0.95], locust: [0.95, 0.55, 1.35], elm: [0.8, 0.5, 1.15], oak: [0.9, 0.55, 1.25], small: [0.85, 0.55, 1.3], spruce: [0.42, 0.28, 0.6], pine: [0.6, 0.4, 0.9] };

/** What the survey `at(x, z)` shows of a tree: { top, width }, both NaN where there is nothing to see. `built(x, z)`: in a building */
export function measureTree(x, z, at, built) {
  let top = NaN;
  for (let a = -2; a <= 2; a += 0.5) for (let b = -2; b <= 2; b += 0.5) {
    if (a * a + b * b > 4.1 || built(x + a, z + b)) continue;
    const h = at(x + a, z + b);
    if (h > (Number.isNaN(top) ? 0 : top)) top = h;
  }
  // Out in 16 directions until the crown ends, or the next one begins
  const reach = [];
  for (let k = 0; top > 2 && k < 16; k++) {
    const c = Math.cos(k * Math.PI / 8), s = Math.sin(k * Math.PI / 8);
    let low = top, r = 0.5;
    for (; r < 12; r += 0.5) {
      if (built(x + c * r, z + s * r)) { r = NaN; break; }
      const h = at(x + c * r, z + s * r);
      if (!(h > top * 0.35) || (h > low + 1.5 && r > 1.5)) break;
      low = Math.min(low, h);
    }
    if (!Number.isNaN(r)) reach.push(r);
  }
  reach.sort((p, q) => p - q);
  return { top, width: reach.length >= 8 ? 2 * reach[reach.length >> 1] : NaN };
}

/** Height and width of a tree of shape `kind` whose trunk is `trunk` cm (0: unknown), from what the survey shows of it */
export function sizeOf({ top, width }, trunk, kind) {
  const name = TREE_SHAPES[kind], expected = trunk > 0 ? heightByTrunk(trunk, name === 'small') : 0;
  let h = top;
  if (expected) { if (!(top > expected * 0.6 - 1 && top < expected * 1.45 + 1)) h = expected; }
  else if (!(top > 2.5 && top < 28)) h = 5; // (planted since, or under something else)
  h = Math.max(2.5, Math.min(name === 'small' ? 10 : 26, h));
  const [usual, least, most] = SPREAD[name], believed = h === top && width > 0;
  return { h, w: h * (believed ? Math.max(least, Math.min(most, width / h)) : usual), measured: h === top };
}

/**
 * The ride's trees: [x, z, height, width of the crown, shape, year], the last two by their places in js/phenology.js.
 * city: [{ x, z, species, trunk }], others: OpenStreetMap's [{ x, z, ref, conifer }], found: the survey's [[x, z, height]], buildings: the data's, at: the survey
 */
export function placeTrees({ city, others, found = [], buildings, at, log = () => {} }) {
  // Buildings by squares of 16 m
  const CELL = 16, squares = new Map();
  for (const b of buildings) {
    const outline = pairs(b.ring), rings = toRings(outline, (b.holes || []).map(pairs)), xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]);
    const entry = { rings, h: b.h ?? 10 };
    for (let i = Math.floor((Math.min(...xs) - 8) / CELL); i <= (Math.max(...xs) + 8) / CELL; i++) for (let j = Math.floor((Math.min(...zs) - 8) / CELL); j <= (Math.max(...zs) + 8) / CELL; j++) {
      const key = `${i}/${j}`;
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push(entry);
    }
  }
  const about = (x, z) => squares.get(`${Math.floor(x / CELL)}/${Math.floor(z / CELL)}`) || [];
  const built = (x, z) => about(x, z).some((b) => inRings(b.rings, x, z));
  // Metres to the nearest wall that reaches up to the crown, at most 8
  const wall = (x, z, from) => {
    let least = 8;
    for (const b of about(x, z)) if (b.h > from) for (const ring of b.rings) for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
      least = Math.min(least, Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z));
    }
    return least;
  };
  /** The nearest spot at least 0.8 m from every building, within 5 m, or null */
  const outside = (x, z) => {
    const free = (p, q) => !built(p, q) && wall(p, q, 0) >= 0.8;
    if (free(x, z)) return [x, z];
    for (let r = 0.5; r <= 5; r += 0.5) for (let k = 0; k < 24; k++) {
      const p = x + r * Math.cos(k * Math.PI / 12), q = z + r * Math.sin(k * Math.PI / 12);
      if (free(p, q)) return [p, q];
    }
    return null;
  };

  // (the survey is blurred by a metre along a roof's edge)
  const roofed = (x, z) => built(x, z) || wall(x, z, 0) < 1;

  const placed = [], count = { city: 0, others: 0, found: 0, old: 0, twice: 0, moved: 0, indoors: 0, measured: 0 };
  const near = new Map(), spot = (x, z) => `${Math.floor(x / 4)}/${Math.floor(z / 4)}`;
  const taken = (x, z, r) => {
    const n = Math.ceil(r / 4);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if ((near.get(spot(x + i * 4, z + j * 4)) || []).some((t) => Math.hypot(t.x - x, t.z - z) < r)) return true;
    return false;
  };
  const add = (t, from) => {
    const out = outside(t.x, t.z);
    if (!out) { count.indoors++; return; }
    if (out[0] !== t.x || out[1] !== t.z) count.moved++;
    const tree = { ...t, x: out[0], z: out[1], seen: measureTree(t.x, t.z, at, roofed) };
    placed.push(tree);
    const key = spot(tree.x, tree.z);
    if (!near.has(key)) near.set(key, []);
    near.get(key).push(tree);
    count[from]++;
  };
  for (const t of city) if (!taken(t.x, t.z, 0.8)) add({ ...t, kind: kindOf(t.species) }, 'city'); else count.twice++;
  const known = placed.filter((t) => t.kind && t.kind[1] !== 1).map((t) => ({ kind: t.kind, h: sizeOf(t.seen, t.trunk, t.kind[0]).h })).sort((a, b) => a.h - b.h);
  for (const t of others) {
    if (t.ref) { count.old++; continue; }
    if (taken(t.x, t.z, 3)) { count.twice++; continue; }
    add({ ...t, trunk: 0, kind: t.conifer ? [shape('spruce'), year('evergreen')] : null }, 'others');
  }
  // (the top of a crown isn't right above its trunk: a crown this close to a known tree is that tree's)
  const listed = placed.length, free = found.filter(([x, z, h]) => !taken(x, z, Math.max(3, Math.min(6, h * 0.35))));
  for (const [x, z] of free) add({ x, z, trunk: 0, kind: null }, 'found');
  const trees = placed.map((t) => {
    let kind = t.kind;
    if (!kind) {
      // One of the City's trees of about its height, always the same one
      const h = sizeOf(t.seen, t.trunk, 0).h, n = Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453, pick = known.findIndex((k) => k.h >= h);
      kind = known.length ? known[Math.max(0, Math.min(known.length - 1, (pick < 0 ? known.length - 1 : pick) + Math.round((n - Math.floor(n) - 0.5) * 240)))].kind : [0, 0];
    }
    const { h, w, measured } = sizeOf(t.seen, t.trunk, kind[0]);
    if (measured) count.measured++;
    // (a crown keeps off the walls beside it)
    return [t.x, t.z, h, Math.min(w, Math.max(2, 2 * (wall(t.x, t.z, h * 0.35) + 0.5))), ...kind];
  });
  log(`trees: ${trees.length}: ${count.city} of the City's, ${count.others} others and ${count.found} that only the survey shows (${found.length - free.length} crowns there belong to the ${listed} listed ones), ${count.measured} with a measured height; left out ${count.old} of the City's in 2013, ${count.twice} mapped twice, ${count.indoors} inside a building; ${count.moved} moved out of a wall`);
  return trees;
}
