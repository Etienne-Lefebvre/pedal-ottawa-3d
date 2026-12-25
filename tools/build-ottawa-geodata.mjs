// tools/build-ottawa-geodata.mjs — writes js/ottawa-geodata.js for the engine's irregular-city data path (GEO.geneva)
// (the geneva-* names stay until Ottawa renders)
// Sources:
//   tools/data/cache/osm_geneva.json        OpenStreetMap, query tools/data/q_ottawa.overpassql (tools/overpass.sh)
//   tools/data/cache/osm_shops.json         OpenStreetMap's shops, query tools/data/q_shops.overpassql
//   tools/data/cache/osm_post.json          its letterboxes, query tools/data/q_post.overpassql
//   tools/data/cache/osm_winter.json        what it maps for the winter only, query tools/data/q_winter.overpassql
//   tools/data/cache/osm_parts.json         the buildings modelled in 3D there, query tools/data/q_parts.overpassql
//   tools/data/cache/ottawa_roofs.f32        heights above the ground, HRDEM 1 m survey (tools/fetch-ottawa-roofs.py)
//   tools/data/cache/ottawa_heights.json    City of Ottawa building heights (tools/fetch-ottawa-heights.py)
//   tools/data/cache/ottawa_trees.json      the City's trees (tools/fetch-ottawa-trees.py)
// Frame: js/ottawa-frame.js (UTM 18N offset: x = east, z = south, metres). Terrain heights live in
// data/ottawa-terrain.bin (tools/fetch-ottawa-terrain.py, then tools/build-ottawa-terrain.mjs).
// usage: node tools/build-ottawa-geodata.mjs [out.js]
// It builds the whole map of the new ride from tools/data/cache/wide/ into there. With OTTAWA_MAP=small it builds the first ride's map, the centre alone, from the files above (tools/sources.mjs).
import './wide.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { FRAME, WORLD_BOUNDS, lonLatToWorld, utmToWorld } from '../js/ottawa-frame.js';
import { parseTerrain, gridHeight } from '../js/terrain-grid.js';
import { placeTrees } from './place-trees.mjs';
import { findTrees, treeGround } from './find-trees.mjs';
import { toWorld, flat, geomPts, inFrame, ringArea, bbox, bboxInFrame, rdp, simplifyWay, closed, cleanRing, polygons, clipToFrame, cutAtFrame } from './osm-geometry.mjs';
import { measureWidths } from './street-widths.mjs';
import { placeSignals } from './traffic-signals.mjs';
import { placeStreetSigns } from './street-signs.mjs';
import { shapeBuildings } from './shape-buildings.mjs';
import { cityHeights, readHighest, readSurvey, roofLimit } from './survey-heights.mjs';
import { CITY_FILE, MARGIN, ROOT, Squares, TERRAIN_FILE, WIDE, beyondArea, byOutline, readJson, source } from './sources.mjs';
import { AREA } from '../js/ottawa-area.js';
import { roadBeside, joinPath, deckReach } from './bridge-decks.mjs';
import { GATE_WALK, LOCKS, fromLocks, gateDeck, gateOf } from '../js/ottawa-locks.js';
import { layBikeLanes, carLanes, streetClipper } from './bike-lanes.mjs';

const OUT = process.argv[2] || CITY_FILE;
const osm = readJson('osm_geneva.json');
const winterOnly = (t) => t?.seasonal === 'winter';
// Is (x, z) inside a flat ring [x, z, x, z, ...]?
const inRing = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) { if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) c = !c; } return c; };
const log = (...a) => console.log('[ottawa-geodata]', ...a);
const terrainFile = fs.readFileSync(TERRAIN_FILE);
const TERRAIN = parseTerrain(terrainFile.buffer.slice(terrainFile.byteOffset, terrainFile.byteOffset + terrainFile.byteLength));
const r2 = (v) => Math.round(v * 100) / 100;

// Is a thing too far outside the map's outline to be built? (never on the small map)
const beyond = (pts) => WIDE && pts.every(([x, z]) => beyondArea(x, z) > MARGIN);
const r1 = (v) => Math.round(v * 10) / 10;
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

// --- Buildings (OSM footprints; heights from the City's survey below) ------------------------------------------------------
const buildings = [];
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === 'node' || !t.building || winterOnly(t)) continue;
  if (t.building === 'roof' || t.building === 'no' || t.building === 'construction') continue;
  if (t.location === 'underground' || (num(t.layer) ?? 0) < 0) continue;
  for (const [i, p] of polygons(e).entries()) {
    const ring = cleanRing(p.ring);
    if (ring.length < 3 || Math.abs(ringArea(ring)) < 6 || !bboxInFrame(bbox(ring))) continue;
    const levels = num(t['building:levels']);
    let h = num(t.height), src = 'height';
    if (h == null && levels != null) { h = levels * 3.2 + (t['roof:shape'] && t['roof:shape'] !== 'flat' ? 3 : 1); src = 'building:levels'; }
    // Without a height (and before the survey below): small footprints are sheds, kiosks and garages; 14 m is Geneva's
    // default for the rest
    if (h == null) { const a = Math.abs(ringArea(ring)); h = a < 40 ? 3 : a < 120 ? 6 : 14; src = 'default'; }
    buildings.push({
      id: `${e.type[0]}${e.id}${i ? '_' + i : ''}`, ring: flat(ring), holes: p.holes.map((hh) => flat(cleanRing(hh))), h: r1(h),
      roofHeight: r1(num(t['roof:height']) ?? 0), roofShape: t['roof:shape'] || 'flat', levels: levels ?? 0,
      name: t.name || '', kind: t.building, heightSource: src,
      ...(src !== 'default' && { tagged: { h: r1(h), src } }),
      ...(t['building:material'] && { material: t['building:material'] }), ...(t['building:colour'] && { colour: t['building:colour'] }), ...(t['roof:material'] && { roofMaterial: t['roof:material'] })
    });
  }
}

// Buildings mapped only as 3D parts, without an outline around them
{
  const squares = byOutline(buildings), covered = ([x, z]) => squares.near(x, z).some((b) => inRing(b.ring, x, z));
  let alone = 0;
  for (const e of readJson('osm_parts.json').elements) for (const [i, p] of polygons(e).entries()) {
    const ring = cleanRing(p.ring), levels = num(e.tags['building:levels']), area = Math.abs(ringArea(ring)), box = bbox(ring), { x0, z0, x1, z1 } = box;
    if (e.tags['building:part'] === 'roof' || ring.length < 3 || area < 100 || levels == null || !bboxInFrame(box)) continue;
    const points = []; // (a dozen by a dozen over it)
    for (let k = 0; k < 144; k++) { const x = x0 + ((k % 12 + 0.5) / 12) * (x1 - x0), z = z0 + ((Math.floor(k / 12) + 0.5) / 12) * (z1 - z0); if (inRing(flat(ring), x, z)) points.push([x, z]); }
    if (points.filter(covered).length > points.length * 0.3) continue;
    const h = r1(levels * 3.2 + 1);
    buildings.push({ id: `${e.type[0]}${e.id}${i ? '_' + i : ''}`, ring: flat(ring), holes: p.holes.map((hh) => flat(cleanRing(hh))), h, roofHeight: 0, roofShape: 'flat', levels, name: '', kind: 'yes', heightSource: 'building:levels', tagged: { h, src: 'building:levels' } });
    squares.add(buildings[buildings.length - 1], x0, z0, x1, z1);
    alone++;
  }
  log(`${alone} buildings from 3D parts without an outline`);
}

// --- Real heights ---------------------------------------------------------------------------------------------------------
// 1. The federal 1 m survey (tools/fetch-ottawa-roofs.py): the height ROOF of the roof lies below. A typical roof rather
//    than the tip of a spire, and still the tower where one stands on a podium.
// 2. The City of Ottawa's 3D Buildings LOD1 (tools/fetch-ottawa-heights.py) where the survey has nothing, or bare ground
//    (built since). It records each shell's highest point, spires and masts included: the median over the footprint.
//    It also caps the survey, which sees the trees over a low roof (roofLimit in tools/survey-heights.mjs).
// 3. OSM's tags last: some are wrong (Centre Block is tagged 1 m).
{
  const ROOF = 0.7, MIN_COVER = 0.3, BARE = 2; // share of the roof, share of the footprint with data, metres
  const { step, points } = cityHeights();
  const CELL = 40, grid = new Map();
  for (let i = 0; i < points.length; i += 3) {
    const { x, z } = utmToWorld(points[i], points[i + 1]);
    const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([x, z, points[i + 2]]);
  }
  const [X0, Z0, X1, Z1] = WORLD_BOUNDS, W = X1 - X0, H = Z1 - Z0;
  const flatArea = (ring) => Math.abs(ringArea(Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]])));
  const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
  const survey = readSurvey(), roofs = survey.cells, highest = readHighest(), pairs = (list) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]);
  let bare = 0, capped = 0, newer = 0;
  for (const b of buildings) {
    const inside = (x, z) => inRing(b.ring, x, z) && !b.holes.some((hole) => inRing(hole, x, z));
    const area = flatArea(b.ring) - b.holes.reduce((a, hole) => a + flatArea(hole), 0);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.ring.length; i += 2) { x0 = Math.min(x0, b.ring[i]); x1 = Math.max(x1, b.ring[i]); z0 = Math.min(z0, b.ring[i + 1]); z1 = Math.max(z1, b.ring[i + 1]); }
    // the survey: the footprint's square metres, those along the walls left out when enough remain
    const all = [], core = [];
    for (let j = Math.max(0, Math.floor(z0 - Z0)); j < Math.min(H, z1 - Z0); j++) for (let i = Math.max(0, Math.floor(x0 - X0)); i < Math.min(W, x1 - X0); i++) {
      const h = roofs(j * W + i), x = X0 + i + 0.5, z = Z0 + j + 0.5;
      if (!Number.isFinite(h) || !inside(x, z)) continue;
      all.push(h);
      if (inside(x - 1, z) && inside(x + 1, z) && inside(x, z - 1) && inside(x, z + 1)) core.push(h);
    }
    const seen = (core.length >= 6 ? core : all).sort((p, q) => p - q);
    let roof = all.length >= Math.max(3, MIN_COVER * area) ? at(seen, ROOF) : null;
    // the City's shells
    const found = [];
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      for (const [x, z, h] of grid.get(`${i},${j}`) || []) if (inside(x, z)) found.push(h);
    }
    found.sort((p, q) => p - q);
    const city = found.length && found.length * step * step >= MIN_COVER * area ? at(found, 0.5) : null;
    if (roof != null && roof < BARE) { bare++; roof = null; }
    if (roof != null && city != null && roof > found[found.length - 1]) {
      if (roofLimit({ ring: pairs(b.ring), holes: b.holes.map(pairs), kind: b.kind }, survey.at, highest) === Infinity) newer++;
      else { capped++; roof = found[found.length - 1]; }
    }
    if (roof == null && city == null) continue;
    b.h = r1(Math.max(2.5, roof ?? city));
    b.heightSource = roof != null ? 'hrdem' : 'ottawa_lod1';
  }
  const tally = {};
  for (const b of buildings) tally[b.heightSource] = (tally[b.heightSource] || 0) + 1;
  log(`building heights, of ${buildings.length}: ${tally.hrdem || 0} from the federal survey, ${tally.ottawa_lod1 || 0} from the City, ${tally.height || 0} from OSM heights, ${tally['building:levels'] || 0} estimated from OSM storeys, ${tally.default || 0} without data (default by size)`);
  log(`  survey: ${bare} footprints on bare ground (built since, or gone), ${capped} capped to the City's highest point (trees), ${newer} higher than the City has them (built up since)`);
}

// The buildings beyond the map's outline: only the skyline sees them, as plain blocks
const far = [];
for (let i = buildings.length - 1; i >= 0; i--) {
  const { ring, h } = buildings[i], pts = Array.from({ length: ring.length / 2 }, (_, k) => [ring[k * 2], ring[k * 2 + 1]]);
  if (beyond(pts)) { far.push({ ring: flat(cleanRing(pts, 1)).map(r1), h }); buildings.splice(i, 1); }
}
if (WIDE) log(`${buildings.length} buildings on the map, ${far.length} beyond it`);

// --- Real shapes: gables, wings, towers and domes instead of one flat block ------------------------------------------------
{
  // (the landmarks somebody built by hand: js/landmark-models.js)
  const models = fs.readFileSync(path.join(ROOT, 'js', 'landmark-models.js'), 'utf8');
  await shapeBuildings(buildings, { plain: new Set(models.match(/\b[wr]\d{6,}\b/g)), log });
}

// --- Shops, for the shop fronts -------------------------------------------------------------------------------------------
// Each mapped shop, restaurant or bank with its building, as [x, z, kind, ...] (kind: an index into SHOP_KINDS): those
// on the ground floor and at most SHOP_DEPTH m behind a wall, so not the ones deep inside a mall.
const SHOP_KINDS = ['vacant', 'restaurant', 'cafe', 'pub', 'bakery', 'grocery', 'pharmacy', 'bank', 'hair', 'books', 'boutique', 'other'];
const SHOP_DEPTH = 15, SHOP_NEAR = 6;
{
  const kindOf = ({ shop, amenity }) => /vacant/.test(shop) ? 'vacant' : /^(restaurant|fast_food|ice_cream)$/.test(amenity) ? 'restaurant' : amenity === 'cafe' || /^(coffee|tea)$/.test(shop) ? 'cafe'
    : /^(bar|pub|nightclub)$/.test(amenity) ? 'pub' : amenity === 'pharmacy' || shop === 'chemist' ? 'pharmacy' : amenity === 'bank' ? 'bank'
    : /^(bakery|pastry|confectionery|chocolate)$/.test(shop) ? 'bakery' : /^(supermarket|convenience|greengrocer|butcher|deli|cheese|seafood|spices|health_food|food|alcohol)$/.test(shop) ? 'grocery'
    : /^(hairdresser|beauty|cosmetics|massage|perfumery)$/.test(shop) ? 'hair' : /^(books|newsagent|stationery|gift|toys|music|games|art)$/.test(shop) ? 'books'
    : /^(clothes|shoes|bag|jewelry|fashion_accessories|boutique|leather|watches|tailor|second_hand|department_store)$/.test(shop) ? 'boutique' : 'other';
  const wallDistance = (ring, x, z) => {
    let best = Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const k = (i + 2) % ring.length, dx = ring[k] - ring[i], dz = ring[k + 1] - ring[i + 1];
      const t = Math.max(0, Math.min(1, ((x - ring[i]) * dx + (z - ring[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(ring[i] + dx * t - x, ring[i + 1] + dz * t - z));
    }
    return best;
  };
  let placed = 0, indoors = 0, away = 0;
  const elements = readJson('osm_shops.json').elements, squares = byOutline(buildings);
  for (const e of elements) {
    const t = e.tags || {}, { x, z } = lonLatToWorld(e.lon ?? e.center.lon, e.lat ?? e.center.lat);
    if (t.indoor === 'yes' || (t.level && !String(t.level).split(';').includes('0'))) { indoors++; continue; }
    let home = squares.near(x, z).find((b) => inRing(b.ring, x, z)), distance = home ? wallDistance(home.ring, x, z) : SHOP_NEAR;
    if (!home) for (const b of squares.near(x, z, SHOP_NEAR)) { const d = wallDistance(b.ring, x, z); if (d < distance) { distance = d; home = b; } }
    if (!home) { away++; continue; }
    if (e.type === 'node' && distance > SHOP_DEPTH) { indoors++; continue; }
    (home.shops ||= []).push(r1(x), r1(z), SHOP_KINDS.indexOf(kindOf(t)));
    placed++;
  }
  log(`shops, of ${elements.length}: ${placed} in ${buildings.filter((b) => b.shops).length} buildings, ${indoors} inside or on another floor, ${away} away from any building`);
}

// --- Roads & railways ---------------------------------------------------------------------------------------------------
const WIDTH = { motorway: 14, trunk: 12, primary: 10, secondary: 8, tertiary: 7, residential: 6, unclassified: 6, living_street: 5, service: 3.5, pedestrian: 6, cycleway: 2.5, footway: 2, path: 1.5, steps: 2.5, track: 3 };
const LANES = { motorway: 4, trunk: 4, primary: 2, secondary: 2, tertiary: 2, residential: 2, unclassified: 2, living_street: 1, service: 1 };
const DRIVABLE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street']);
// Plazas mapped as an area, not as a line through them (also parks with a hard surface, such as Marion Dewar Plaza)
const HARD = /^(paving_stones|concrete|asphalt|sett|paved)$/;
const plazaWays = new Set(osm.elements.filter((e) => e.type === 'way' && /^(pedestrian|footway)$/.test(e.tags?.highway || '') && !e.tags.level &&
  (e.tags.area === 'yes' || e.tags.place === 'square' || e.tags['area:highway']) && closed(geomPts(e.geometry || []))).map((e) => e.id));
const RUES_BASSES_WIDTH = 18; // m, facade to facade (the footprints stand 8 to 12 m either side of the axis)
const zoneWays = [];
const RAIL = /^(rail|light_rail|tram|subway|funicular|narrow_gauge)$/;
function noteLevel(e, pts, kept, record, bridge, tunnel) {
  if (!e.nodes || e.nodes.length !== pts.length) return;
  const minor = MINOR.test(e.tags.highway || '');
  // The walkways across the Ottawa Locks lie on the gates, just above the walls (js/ottawa-locks.js)
  const gate = bridge && minor ? gateOf(record.pts) : -1;
  if (gate >= 0) { record.gate = gate; record.width = GATE_WALK; record.ys = kept.map(() => r2(gateDeck(gate))); return; }
  if (bridge) {
    const index = new Map(pts.map((p, i) => [p, i]));
    deckWays.push({ record, nodes: e.nodes, pts, kept: kept.map((p) => index.get(p)), minor });
  } else if (!tunnel) for (const id of e.nodes) (minor ? minorGroundNodes : groundNodes).add(id);
}
const crossrides = [], crosswalks = [];
const centred = (t) => t.centreline === 'yes' || t.centerline === 'yes';
const drivable = [];
const deckWays = []; // every rendered bridge way: { record, nodes, pts (full), kept (indices of the simplified points), minor }
// Nodes of rendered ways at ground level. Paths & steps often hang off a bridge's side (stairs down to the street or the
// platforms below), so they only anchor footbridges, never road or rail decks.
const groundNodes = new Set(), minorGroundNodes = new Set();
const MINOR = /^(footway|path|steps|cycleway|pedestrian|track|service|elevator)$/;
const roads = [];
const railways = [];
const signals = [];
const fountains = [];
const tramStops = [];
let trees = [];
// Ways end at the edge of the map: there is no ground beyond it
const cuts = new Map(); // the nodes made where a way is cut: id -> { a, b, t } between two nodes of the way
const elements = osm.elements.flatMap((e) => (e.type === 'way' && e.geometry && (e.tags?.highway || e.tags?.railway) ? (beyond(geomPts(e.geometry)) ? [] : cutAtFrame(e, cuts)) : [e]));
// Streets as wide as the City's sidewalks leave them; the others (and all of them without that file) by kind and lanes
const measuredWidth = new Map();
{
  if (fs.existsSync(source('ottawa_sidewalks.json'))) {
    const rings = readJson('ottawa_sidewalks.json').sidewalks.map((r) => r.map(([E, N]) => { const p = utmToWorld(E, N); return [p.x, p.z]; }));
    const streets = elements.filter((e) => e.type === 'way' && DRIVABLE.has(e.tags?.highway) && !(e.tags.tunnel && e.tags.tunnel !== 'no') && !((num(e.tags.layer) ?? 0) < 0))
      .map((e) => ({ id: e.id, name: e.tags.name || '', pts: e.pts, kind: e.tags.highway, lanes: num(e.tags.lanes) ?? LANES[e.tags.highway.replace(/_link$/, '')] ?? 1, oneway: /^(yes|1|-1)$/.test(e.tags.oneway || ''), bridge: !!e.tags.bridge && !/^(no|culvert)$/.test(e.tags.bridge) }));
    const n = measureWidths(streets, rings);
    for (const s of streets) if (s.width) measuredWidth.set(s.id, s.width);
    log(`street widths: ${n.measured} ways measured between sidewalks, ${n.usual} with the usual width of their kind, ${n.unknown} by lanes`);
  }
}
// Names: the English one, and the French one beside it (meta.french) where OpenStreetMap has both. A few are both at once
// ("Ottawa River / Rivière des Outaouais").
const french = {};
const nameOf = (t) => {
  const name = t['name:en'] || (t['name:fr'] && t.name?.endsWith(` / ${t['name:fr']}`) ? t.name.slice(0, -t['name:fr'].length - 3) : t.name) || '';
  if (name && t['name:fr'] && t['name:fr'] !== name) french[name] ??= t['name:fr'];
  return name;
};
for (const e of elements) {
  const t = e.tags || {};
  if (e.type === 'node') {
    const [x, z] = toWorld(e.lon, e.lat);
    if (!inFrame(x, z) || beyondArea(x, z) > MARGIN) continue;
    if (t.natural === 'tree') trees.push({ x, z, ref: t.ref, conifer: t.leaf_type === 'needleleaved' });
    else if (t.highway === 'traffic_signals') signals.push({ x: r1(x), z: r1(z) });
    else if (t.amenity === 'fountain') fountains.push({ x: r1(x), z: r1(z), name: t.name || '' });
    else if (t.railway === 'tram_stop') tramStops.push({ x: r1(x), z: r1(z), name: t.name || '' });
    continue;
  }
  if (e.type !== 'way' || !e.geometry || (t.highway === 'steps' && winterOnly(t))) continue;
  const pts = e.pts ?? geomPts(e.geometry);
  if (!bboxInFrame(bbox(pts))) continue;
  const bridge = !!t.bridge && t.bridge !== 'no' && t.bridge !== 'culvert';
  // Below ground counts as a tunnel: the engine has no underground, and the terrain tool fills the open cuts leading
  // there (the Bahnhofquai underpass, the ramps to the HB's underground stations)
  const tunnel = (!!t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage') || t.covered === 'yes' || t.location === 'underground' ||
    (!bridge && (num(t.layer) ?? 0) < 0);
  const layer = num(t.layer) ?? (bridge ? 1 : tunnel ? -1 : 0);
  if (t.railway && RAIL.test(t.railway)) {
    if (t.service === 'yard' || t.service === 'siding' || t.service === 'spur') {
      if (t.railway !== 'rail') continue;
    }
    const kept = simplifyWay(pts, 0.5);
    const record = { id: `w${e.id}`, pts: flat(kept), bridge, tunnel, layer, kind: t.railway, name: t.name || '' };
    railways.push(record);
    noteLevel(e, pts, kept, record, bridge, tunnel);
    continue;
  }
  if (!t.highway || /^(proposed|construction|platform|bus_stop|corridor|elevator|raceway|bridleway)$/.test(t.highway)) continue;
  const name = nameOf(t);
  // OSM maps crosswalks as footways across the carriageway: the engine paints its own (and would take them
  // for sidewalks in the middle of the street)
  if (t.footway === 'crossing' || t.cycleway === 'crossing' || t.path === 'crossing') {
    if (tunnel || bridge) continue;
    crosswalks.push({ pts: flat(pts), half: 2, style: { lines: 'lines', ladder: 'ladder', zebra: 'zebra' }[t['crossing:markings']] });
    // A bike crossing links two tracks; its markings, where they are mapped, are two dashed lines
    if (t.highway === 'cycleway') crossrides.push({ id: `w${e.id}`, pts: flat(simplifyWay(pts, 0.5)), width: num(t.width) ?? WIDTH.cycleway, dir: t.oneway === 'yes' ? 1 : t.oneway === '-1' ? -1 : 0, ...(t['crossing:markings'] === 'dashes' && { dashes: 1 }), ...(centred(t) && { centre: 1 }) });
    continue;
  }
  if (plazaWays.has(Number(String(e.id).split('-')[0]))) continue; // drawn as an area, with the parks
  // The Rues-Basses (Marché, Croix-d'Or, Rive, Confédération) are a pedestrian zone the trams cross, mapped as a
  // residential street open to public transport (psv): walked from facade to facade, with no cars
  const zone = /\(Rues-Basses\)/.test(t.name || '');
  const kind = zone ? 'pedestrian' : t.highway.replace(/_link$/, '') in WIDTH ? t.highway : 'service';
  const base = kind.replace(/_link$/, '');
  const lanes = num(t.lanes) ?? LANES[base] ?? 1;
  const width = zone ? RUES_BASSES_WIDTH : num(t.width) ?? measuredWidth.get(e.id) ?? Math.max(WIDTH[base] ?? 3, lanes * 3);
  const oneway = t.oneway === 'yes' || t.oneway === '-1' || t.oneway === '1' || t.junction === 'roundabout';
  // Geneva's tram streets: the tracks share the carriageway (OSM railway=tram ways run along them)
  const kept = simplifyWay(pts, 0.5);
  const record = { id: `w${e.id}`, pts: flat(kept), bridge, tunnel, layer, name, width: r1(width), lanes, oneway, reverse: t.oneway === '-1', kind, nodeIds: e.nodes || [] };
  if (/^(footway|path|cycleway)$/.test(kind) && t.surface === 'asphalt') record.asphalt = 1;
  if (kind === 'cycleway' && centred(t)) record.centre = 1; // a centre line between the two directions
  // Cycle lanes along a street (OSM cycleway, cycleway:both|left|right): [left, right] of the way's drawing direction,
  // 'L' a lane (solid line), 'A' an advisory lane (dashed), 'B' a shared bus lane, 'T' a track beside it; lowercase:
  // ridden against the way's direction (a contraflow lane on a one-way street)
  {
    const code = (v) => (/^lane$/.test(v || '') ? 'L' : /^opposite_lane$/.test(v || '') ? 'l' : /^share_busway$/.test(v || '') ? 'B' : /^track$/.test(v || '') ? 'T' : /^opposite_track$/.test(v || '') ? 't' : '');
    const side = (k) => {
      const v = t[`cycleway:${k}`] ?? t['cycleway:both'] ?? (k === 'right' || !oneway ? t.cycleway : undefined);
      let c = code(v);
      if (c === 'L' && /advisory/.test(t[`cycleway:${k}:lane`] || t['cycleway:both:lane'] || t['cycleway:lane'] || '')) c = 'A';
      if (c && t[`cycleway:${k}:oneway`] === '-1') c = c.toLowerCase();
      return c;
    };
    let left = side('left'), right = side('right');
    if (oneway && t.cycleway === 'opposite_lane' && !left) left = 'l';
    if (kind !== 'cycleway' && (left || right)) record.cyc = `${left || '-'}${right || '-'}`;
  }
  if (zone) zoneWays.push(record);
  roads.push(record);
  noteLevel(e, pts, kept, record, bridge, tunnel);
  if (DRIVABLE.has(kind) && !tunnel && t.access !== 'no' && t.motor_vehicle !== 'no' && e.nodes && e.nodes.length === e.geometry.length) {
    drivable.push({ name, width: r1(width), lanes, dir: !oneway ? 0 : t.oneway === '-1' ? -1 : 1, nodes: e.nodes, pts, bridge, record });
  }
}

// Where the tram runs across a pedestrian zone: rails = [lo, hi], the signed offsets of its tracks from the way's axis
// (positive to the left of its drawing direction), so walkers keep out of the tram's path
{
  const tracks = [];
  for (const r of railways) if (r.kind === 'tram' && !r.tunnel) for (let i = 0; i + 3 < r.pts.length; i += 2) tracks.push(r.pts.slice(i, i + 4));
  for (const r of zoneWays) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az);
      if (len < 1) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      for (const [px, pz, qx, qz] of tracks) {
        for (const [x, z] of [[px, pz], [qx, qz], [(px + qx) / 2, (pz + qz) / 2]]) {
          const s = (x - ax) * ux + (z - az) * uz;
          if (s < 0 || s > len) continue;
          const off = -(x - ax) * uz + (z - az) * ux;
          if (Math.abs(off) > r.width / 2) continue;
          lo = Math.min(lo, off); hi = Math.max(hi, off);
        }
      }
    }
    if (lo <= hi) r.rails = [r1(lo), r1(hi)];
  }
  log(`pedestrian zones: ${zoneWays.length} ways of the Rues-Basses, ${zoneWays.filter((r) => r.rails).length} with tram tracks`);
}

// --- Bike lanes in the streets (tools/bike-lanes.mjs) ---------------------------------------------------------------------
{
  const n = layBikeLanes(roads, crosswalks);
  log(`bike lanes: ${n.metres} m of tracks inside a street's curbs, ${n.separators} m of it with a curb and posts, ${n.streets} street pieces leave them room; ${crossrides.length} bike crossings`);
}

// Crosswalks whose markings are mapped: two lines, a ladder or a zebra, from curb to curb
const onStreets = streetClipper(roads);
const crossings = crosswalks.filter((c) => c.style).flatMap((c) => onStreets(c.pts).map((pts) => ({ pts, style: c.style })));
log(`crosswalks: ${crossings.length} with mapped markings`);

// --- Street centreline graph: ways cut at every node shared by two ways (and at their ends) ----------------------------
// links: [node a, node b, name index, width, lanes, direction (1: a -> b, -1: b -> a, 0: both), inner shape points [x, z, ...],
//         1 when on a bridge, else 0, where bikes have lanes of their own: the cars' lanes (tools/bike-lanes.mjs carLanes)]
const roadGraph = (() => {
  const uses = new Map();
  for (const w of drivable) for (const id of new Set(w.nodes)) uses.set(id, (uses.get(id) || 0) + 1);
  const ids = new Map();
  const nodes = [];
  const names = [];
  const nameIds = new Map();
  const nodeOf = (id, p) => { if (!ids.has(id)) { ids.set(id, nodes.length / 2); nodes.push(r1(p[0]), r1(p[1])); } return ids.get(id); };
  const nameOf = (n) => { if (!nameIds.has(n)) { nameIds.set(n, names.length); names.push(n); } return nameIds.get(n); };
  const links = [];
  for (const w of drivable) {
    let start = 0;
    for (let i = 1; i < w.nodes.length; i++) {
      const last = i === w.nodes.length - 1;
      if (!last && uses.get(w.nodes[i]) < 2 && w.nodes[i] !== w.nodes[0]) continue;
      if (w.nodes[i] === w.nodes[start]) { start = i; continue; }
      const seg = w.pts.slice(start, i + 1);
      const inner = rdp(seg, 0.4).slice(1, -1).flatMap(([x, z]) => [r1(x), r1(z)]);
      const link = [nodeOf(w.nodes[start], seg[0]), nodeOf(w.nodes[i], seg[seg.length - 1]), nameOf(w.name), w.width, w.lanes, w.dir, inner];
      if (w.bridge || w.record.bike) link.push(w.bridge ? 1 : 0); // on a bridge deck (heights: the matching roads[].ys)
      if (w.record.bike) link.push(carLanes({ width: w.width, lanes: w.lanes, dir: w.dir, bike: w.record.bike }));
      links.push(link);
      start = i;
    }
  }
  return { nodes, links, names };
})();

// --- Water, parks, woods & plazas ------------------------------------------------------------------------------------------------
const water = [];
const parks = [];
const beyondIsInside = (ring) => AREA.some(([x, z]) => inRing(flat(ring), x, z)); // (an area around the whole map has no corner near it)
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === 'node') continue;
  const isWater = t.natural === 'water' || /^(riverbank|dock)$/.test(t.waterway || '');
  const isWood = /^(wood|scrub)$/.test(t.natural || '') || t.landuse === 'forest';
  const isPark = isWood || /^(park|garden|playground|pitch)$/.test(t.leisure || '') ||
    /^(grass|recreation_ground|cemetery|village_green|meadow)$/.test(t.landuse || '') || t.natural === 'grassland';
  const paved = (e.type === 'way' && plazaWays.has(e.id)) || (isPark && HARD.test(t.surface || ''));
  if (!isWater && !isPark && !paved) continue;
  if (t.location === 'underground' || t.tunnel === 'culvert') continue;
  for (const p of polygons(e)) {
    const ring = clipToFrame(cleanRing(p.ring, 0.6));
    if (ring.length < 3 || Math.abs(ringArea(ring)) < 20 || (!isWater && beyond(ring) && !beyondIsInside(ring))) continue;
    const holes = p.holes.map((h) => clipToFrame(cleanRing(h, 0.6))).filter((h) => h.length >= 3).map(flat);
    if (isWater) water.push({ id: `water${water.length}`, ring: flat(ring), holes, name: nameOf(t), kind: t.water || t.waterway || 'water' });
    else parks.push({ id: `${e.type[0]}${e.id}`, ring: flat(ring), holes, name: nameOf(t), kind: paved ? 'plaza' : isWood ? 'wood' : t.leisure || t.landuse || t.natural });
  }
}

// A river's area often has no name of its own: the name of the line along it
for (const w of water) if (!w.name && w.kind === 'river') for (const e of osm.elements) {
  if (e.type !== 'way' || e.tags?.waterway !== 'river' || !e.tags.name || !geomPts(e.geometry).some(([x, z]) => inRing(w.ring, x, z))) continue;
  w.name = nameOf(e.tags);
  break;
}

// A lawn or playground inside a plaza is a hole in its paving
for (const plaza of parks) if (plaza.kind === 'plaza') for (const p of parks) {
  if (p.kind !== 'plaza' && p.ring.every((x, i) => i % 2 || inRing(plaza.ring, x, p.ring[i + 1]))) plaza.holes.push(p.ring);
}

const underpasses = []; // ways passing under a bridge, 25 m either side of it: the ground stays down there ([ax, az, bx, bz, half])
const terrainPatches = []; // bridgeheads where the terrain must rise to the surveyed road ({ x, z, h, r })
// --- Bridge decks ---------------------------------------------------------------------------------------------------------
// The terrain model is bare earth: under a bridge it holds the river or the tracks below. Nodes shared with a way at
// ground level are anchored to the terrain; the spans take the surface model sampled at their nodes
// (tools/fetch-ottawa-decks.py, HRDEM); nodes without a (credible) sample are solved on the graph of bridge
// ways, interpolated harmonically (inverse-length weights), i.e. linearly along each chain.
{
  const surveyed = fs.existsSync(source('bridge_decks.json')) ? readJson('bridge_decks.json').decks : {};
  for (const [id, { a, b, t }] of cuts) if (Number.isFinite(surveyed[a]) && Number.isFinite(surveyed[b])) surveyed[id] = surveyed[a] + (surveyed[b] - surveyed[a]) * t;
  const pos = new Map(), adj = new Map(), majorDeck = new Set();
  // Under a tree the surface model reads the crown, not the deck (the Schanzengrabenpromenade, a boardwalk along the
  // canal, measured 11-19 m up): samples more than 3 m up within a municipal tree's crown are ignored.
  const TREE_CELL = 32, crowns = new Map();
  const treeFile = source('geneva_trees.json');
  for (const t of fs.existsSync(treeFile) ? JSON.parse(fs.readFileSync(treeFile, 'utf8')).trees : []) {
    if (!t.crown) continue;
    const { x, z } = utmToWorld(t.E, t.N), k = `${Math.floor(x / TREE_CELL)}/${Math.floor(z / TREE_CELL)}`;
    if (!crowns.has(k)) crowns.set(k, []);
    crowns.get(k).push({ x, z, r: t.crown / 2 });
  }
  const underCrown = ([x, z]) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const t of crowns.get(`${Math.floor(x / TREE_CELL) + i}/${Math.floor(z / TREE_CELL) + j}`) || []) if (Math.hypot(t.x - x, t.z - z) < t.r) return true;
    }
    return false;
  };
  const link = (a, b, w) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push([b, w]); };
  for (const way of deckWays) {
    way.nodes.forEach((id, i) => { pos.set(id, way.pts[i]); if (!way.minor) majorDeck.add(id); });
    for (let i = 1; i < way.nodes.length; i++) {
      const w = 1 / Math.max(0.5, Math.hypot(way.pts[i][0] - way.pts[i - 1][0], way.pts[i][1] - way.pts[i - 1][1]));
      link(way.nodes[i - 1], way.nodes[i], w); link(way.nodes[i], way.nodes[i - 1], w);
    }
  }
  const ground = (id) => gridHeight(TERRAIN, pos.get(id)[0], pos.get(id)[1]);
  const pip = (ring, x, z) => { let inside = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) { if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside; } return inside; };
  const inWater = ([x, z]) => water.some((w) => pip(w.ring, x, z) && !w.holes.some((h) => pip(h, x, z)));
  // A footbridge the survey saw only the ground of (3 m or more under the line between its ends) was built since: it runs
  // straight between them
  let unseen = 0;
  for (const way of deckWays) {
    if (!way.minor || way.nodes.length < 3) continue;
    const at = [0];
    for (let i = 1; i < way.pts.length; i++) at.push(at[i - 1] + Math.hypot(way.pts[i][0] - way.pts[i - 1][0], way.pts[i][1] - way.pts[i - 1][1]));
    const a = ground(way.nodes[0]), b = ground(way.nodes[way.nodes.length - 1]), end = at[at.length - 1] || 1;
    if (!way.nodes.some((id, i) => surveyed[id] - FRAME.H0 < a + (b - a) * at[i] / end - 3)) continue;
    for (const id of way.nodes) if (!majorDeck.has(id)) delete surveyed[id];
    unseen++;
  }
  const h = new Map(), anchored = new Set();
  let measured = 0, canopy = 0;
  for (const [id] of adj) if (Number.isFinite(surveyed[id]) && surveyed[id] - FRAME.H0 - ground(id) > 3 && underCrown(pos.get(id))) { delete surveyed[id]; canopy++; }
  for (const [id, edges] of adj) {
    // Abutments: where a bridge meets a way at ground level (on land: tram tracks mapped across a bridge without the
    // bridge tag don't count), and the loose ends of bridge chains. They sit at ground level, except that
    // swissALTI3D removes bridges and interpolates the ground beneath them, which also pulls the bridgeheads down
    // towards the river: there the survey, when credible, sets the abutment, and the terrain is raised to meet it.
    const loose = new Set(edges.map(([b]) => b)).size < 2;
    const onLand = !inWater(pos.get(id));
    const junction = onLand && (groundNodes.has(id) || (!majorDeck.has(id) && minorGroundNodes.has(id)));
    // (a bridge cut at the edge of the map carries on there at its surveyed height)
    if ((junction || loose) && !(cuts.has(id) && Number.isFinite(surveyed[id]))) {
      anchored.add(id);
      const g = ground(id), survey = surveyed[id] - FRAME.H0;
      // (a path's sample more than 4 m up may be a tree; a road's is the lowest of a 6 m square)
      if (survey - g > 0.4 && survey - g < (majorDeck.has(id) ? 9 : 4)) {
        h.set(id, survey);
        if (onLand) terrainPatches.push({ x: r1(pos.get(id)[0]), z: r1(pos.get(id)[1]), h: r2(survey), r: 15 });
      } else h.set(id, g);
    } else if (Number.isFinite(surveyed[id])) { anchored.add(id); h.set(id, Math.max(surveyed[id] - FRAME.H0, ground(id))); measured++; }
  }
  // Components without any anchor (e.g. a footbridge mapped on its own) start from their highest ground point
  const seen = new Set();
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const comp = [], stack = [start];
    seen.add(start);
    while (stack.length) { const id = stack.pop(); comp.push(id); for (const [b] of adj.get(id)) if (!seen.has(b)) { seen.add(b); stack.push(b); } }
    const top = Math.max(...comp.map(ground));
    for (const id of comp) if (!h.has(id)) h.set(id, comp.some((c) => anchored.has(c)) ? ground(id) : top);
  }
  const solve = () => {
    for (let iter = 0; iter < 4000; iter++) {
      let change = 0;
      for (const [id, edges] of adj) {
        if (anchored.has(id)) continue;
        let sw = 0, sh = 0;
        for (const [b, w] of edges) { sw += w; sh += w * h.get(b); }
        const v = sh / sw;
        change = Math.max(change, Math.abs(v - h.get(id)));
        h.set(id, v);
      }
      if (change < 0.001) break;
    }
  };
  // Samples that disagree with their neighbours (a bus, a branch, a gap in the surface model) by more than a bridge's
  // possible gradient are dropped and re-solved from the rest.
  let rejected = 0;
  for (let pass = 0; pass < 3; pass++) {
    solve();
    for (const [id, edges] of adj) {
      if (!anchored.has(id) || !Number.isFinite(surveyed[id])) continue;
      let sw = 0, sh = 0, len = 0;
      for (const [b, w] of edges) { sw += w; sh += w * h.get(b); len += 1 / w; }
      if (Math.abs(h.get(id) - sh / sw) > 1.5 + 0.12 * (len / edges.length)) { anchored.delete(id); rejected++; }
    }
  }
  solve();
  const deckAt = (id) => Math.max(h.get(id), ground(id));
  const setHeights = (way) => { way.record.ys = way.kept.map((i) => r2(deckAt(way.nodes[i]))); }; // (never below the terrain)
  // Sidewalks and bike paths beside a carriageway, on the same bridge, lie on its deck (tools/bridge-decks.mjs). Not the
  // ones the survey sees well below it: those pass under it, or beside it on a bridge of their own
  for (const way of deckWays) if (!way.minor) setHeights(way);
  const decks = deckWays.filter((way) => !way.minor && way.record.width).map((way) => way.record);
  const besideNode = (way, i) => {
    const j = i ? i - 1 : 1, [x, z] = way.pts[i], dx = x - way.pts[j][0], dz = z - way.pts[j][1], L = Math.hypot(dx, dz) || 1;
    return roadBeside(x, z, dx / L, dz / L, way.record.width, decks);
  };
  const paths = deckWays.filter((way) => way.minor && way.nodes.length > 1 && way.record.width && way.record.kind !== 'steps');
  const joinedPaths = [];
  for (const way of paths) {
    const found = way.nodes.map((id, i) => besideNode(way, i));
    const below = way.nodes.map((id, i) => (found[i] && Number.isFinite(surveyed[id]) ? found[i].y - (surveyed[id] - FRAME.H0) : NaN)).filter(Number.isFinite).sort((p, q) => p - q);
    if (!found.some(Boolean) || below[below.length >> 1] > 1.5) continue;
    joinedPaths.push(way);
    way.nodes.forEach((id, i) => {
      if (!found[i] || majorDeck.has(id)) return;
      h.set(id, Math.max(found[i].y, ground(id)));
      anchored.add(id);
      const p = terrainPatches.findIndex((q) => q.x === r1(pos.get(id)[0]) && q.z === r1(pos.get(id)[1]));
      if (p >= 0) terrainPatches.splice(p, 1);
    });
  }
  solve();
  for (const way of deckWays) setHeights(way);
  const joined = joinedPaths.flatMap((way) => joinPath(way.record, decks, (x, z) => gridHeight(TERRAIN, x, z)));
  for (const road of decks) { const reach = deckReach(road, joined); if (reach) road.deck = reach; }
  // The ground rises to a bridge's end across the whole width of the deck
  for (const way of deckWays) [0, way.nodes.length - 1].forEach((i) => {
    const id = way.nodes[i], [x, z] = way.pts[i], j = i ? i - 1 : 1, L = Math.hypot(x - way.pts[j][0], z - way.pts[j][1]) || 1;
    const patch = terrainPatches.find((q) => q.x === r1(x) && q.z === r1(z)), beside = joinedPaths.includes(way);
    const dx = Math.round(1000 * (x - way.pts[j][0]) / L) / 1000, dz = Math.round(1000 * (z - way.pts[j][1]) / L) / 1000;
    if (patch) patch.h = r2(deckAt(id)); // (its sample may have been rejected since)
    if (!way.minor && patch && way.record.width) {
      const reach = way.record.deck?.[i ? way.record.deck.length - 1 : 0];
      Object.assign(patch, { dx, dz, half: r1(reach ? Math.max(...reach) : way.record.width / 2 + 1) });
    }
    if (!(beside || (patch && !way.minor)) || inWater(pos.get(id)) || deckWays.some((other) => other !== way && other.nodes.includes(id))) return;
    if (beside && deckAt(id) - ground(id) > 0.3) {
      const own = patch || {};
      if (!patch) terrainPatches.push(own);
      Object.assign(own, { x: r1(x), z: r1(z), h: r2(deckAt(id)), r: 15, dx, dz, half: r1(way.record.width / 2 + 0.6) });
    }
    // and along the street or sidewalk that goes on from there, down to the ground it meets 24 m on: the bare-ground model
    // starts to dip well before the bridge
    for (const r of roads) {
      if (r.bridge || r.tunnel || MINOR.test(r.kind) !== !!way.minor || (r.nodeIds[0] !== id && r.nodeIds[r.nodeIds.length - 1] !== id)) continue;
      const line = r.nodeIds[0] === id ? r.pts : r.pts.reduce((out, v, k) => (k % 2 ? out : [v, r.pts[k + 1], ...out]), []);
      const at = [];
      let s0 = 0;
      for (let k = 2; k < line.length && s0 < 24; k += 2) {
        const [ax, az, bx, bz] = line.slice(k - 2, k + 2), l = Math.hypot(bx - ax, bz - az) || 1e-6;
        for (let s = (Math.floor(s0 / 6) + 1) * 6; s <= Math.min(24, s0 + l); s += 6) at.push([s, ax + (bx - ax) * (s - s0) / l, az + (bz - az) * (s - s0) / l, (bx - ax) / l, (bz - az) / l]);
        s0 += l;
      }
      if (!at.length) continue;
      const [end, ex, ez] = at[at.length - 1], foot = gridHeight(TERRAIN, ex, ez);
      for (const [s, px, pz, ux, uz] of at) {
        const want = deckAt(id) + (foot - deckAt(id)) * s / end;
        if (want - gridHeight(TERRAIN, px, pz) > 0.3) terrainPatches.push({ x: r1(px), z: r1(pz), h: r2(want), r: 9, dx: Math.round(ux * 1000) / 1000, dz: Math.round(uz * 1000) / 1000, half: r1(r.width / 2 + (way.minor ? 0.6 : 3)) });
      }
    }
  });
  {
    const spans = [];
    for (const way of deckWays) for (let i = 1; i < way.pts.length; i++) spans.push({ a: way.pts[i - 1], b: way.pts[i], ya: deckAt(way.nodes[i - 1]), yb: deckAt(way.nodes[i]), half: (way.record.width || 4) / 2 });
    // A path tagged as a tunnel that only runs under a wide bridge (Canal Lane under the Plaza Bridge) is open to the sky
    // on both sides, at the level of the ground: a path like any other
    const covered = (x, z) => spans.some(({ a, b, ya, yb, half }) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1);
      return t >= 0 && t <= 1 && Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < half + 4 && ya + (yb - ya) * t - gridHeight(TERRAIN, x, z) > 2.5;
    });
    for (const r of roads) {
      if (!r.tunnel || !MINOR.test(r.kind)) continue;
      let n = 0, under = 0;
      for (let i = 2; i < r.pts.length; i += 2) {
        const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
        for (let j = 0; j <= k; j++) { n++; if (covered(ax + (bx - ax) * j / k, az + (bz - az) * j / k)) under++; }
      }
      if (under < n * 0.9) continue;
      r.tunnel = false; r.layer = 0;
      log(`  ${r.id} ${r.name}: a tunnel only in name, under a bridge`);
    }
    for (const r of [...roads, ...railways]) {
      if (r.bridge || r.tunnel) continue;
      const half = (r.width || 4) / 2;
      const under = [];
      let s0 = 0;
      for (let i = 2; i < r.pts.length; i += 2) {
        const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        for (const { a, b, ya, yb } of spans) {
          const ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex;
          if (Math.abs(d) < 1e-6) continue;
          const t = ((a[0] - ax) * ez - (a[1] - az) * ex) / d, u = ((a[0] - ax) * dz - (a[1] - az) * dx) / d;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          if (ya + (yb - ya) * u - gridHeight(TERRAIN, ax + dx * t, az + dz * t) > 1.8) under.push(s0 + L * t);
        }
        s0 += L;
      }
      if (!under.length) continue;
      s0 = 0;
      for (let i = 2; i < r.pts.length; i += 2) {
        const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), L = Math.hypot(bx - ax, bz - az) || 1e-6;
        for (const s of under) {
          const t0 = Math.max(0, (s - 25 - s0) / L), t1 = Math.min(1, (s + 25 - s0) / L);
          if (t1 > t0) underpasses.push([r1(ax + (bx - ax) * t0), r1(az + (bz - az) * t0), r1(ax + (bx - ax) * t1), r1(az + (bz - az) * t1), r1(half)]);
        }
        s0 += L;
      }
    }
  }
  log(`bridge decks: ${deckWays.length} ways, ${adj.size} nodes (${measured - rejected} surveyed, ${rejected} rejected samples, ${canopy} under trees), ${unseen} footbridges the survey does not show, ${terrainPatches.length} spots raised at their ends, ${joinedPaths.length} sidewalks and paths on their carriageway's deck`);
}

// --- Quarters (Quartiere, OSM admin_level 10) -----------------------------------------------------------------------------
const areas = [];
// (optional: no neighbourhood names without the file)
for (const e of fs.existsSync(source('osm_geneva_areas.json')) ? readJson('osm_geneva_areas.json').elements : []) {
  const name = e.tags?.name;
  if (!name) continue;
  const polys = polygons(e).map((p) => ({ ring: flat(cleanRing(p.ring, 2)), holes: p.holes.map((h) => flat(cleanRing(h, 2))) }));
  if (polys.length) areas.push({ id: name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '_'), name, polygons: polys });
}

// --- Landmarks: footprints of named buildings (by OSM name, or by id when unnamed) ------------------------------------------------------------------------------
const LANDMARKS = { 'Centre Block': ['w68588665'], 'Château Laurier': ['w68588409'], 'National Arts Centre': ['w68588621'], 'Ottawa City Hall': ['w68588664'] };
const landmarks = {};
{
  // The Ottawa Locks are no building: the flight's outline (js/ottawa-locks.js)
  const pts = [[LOCKS.from, -1], [LOCKS.to, -1], [LOCKS.to, 1], [LOCKS.from, 1]].map(([s, side]) => fromLocks(s, side * LOCKS.half)), bb = bbox(pts);
  landmarks['Ottawa Locks'] = { x: r1((bb.x0 + bb.x1) / 2), z: r1((bb.z0 + bb.z1) / 2), w: r1(bb.x1 - bb.x0), d: r1(bb.z1 - bb.z0), h: 1, area: Math.round(Math.abs(ringArea(pts))), ring: pts.flat().map(r1) };
}
for (const b of buildings) {
  const key = Object.keys(LANDMARKS).find((k) => LANDMARKS[k].includes(b.name) || LANDMARKS[k].includes(b.id));
  if (!key) continue;
  const pts = [];
  for (let i = 0; i < b.ring.length; i += 2) pts.push([b.ring[i], b.ring[i + 1]]);
  const bb = bbox(pts);
  const area = Math.abs(ringArea(pts));
  if (landmarks[key] && landmarks[key].area >= area) continue;
  landmarks[key] = { x: r1((bb.x0 + bb.x1) / 2), z: r1((bb.z0 + bb.z1) / 2), w: r1(bb.x1 - bb.x0), d: r1(bb.z1 - bb.z0), h: b.h, area: Math.round(area), ring: b.ring };
}

// --- Trees: the City's list and OpenStreetMap's others, as tall and wide as the survey shows them (tools/place-trees.mjs) ----
{
  if (!fs.existsSync(source('ottawa_trees.json'))) throw new Error('tools/data/cache/ottawa_trees.json is missing: run tools/fetch-ottawa-trees.py');
  const city = readJson('ottawa_trees.json').trees.map(([E, N, species, trunk]) => ({ ...utmToWorld(E, N), species, trunk })).filter((t) => inFrame(t.x, t.z) && beyondArea(t.x, t.z) < MARGIN);
  const survey = readSurvey(), [X0, Z0, X1, Z1] = WORLD_BOUNDS, size = { X0, Z0, W: X1 - X0, H: Z1 - Z0 };
  const found = WIDE ? findTrees({ at: survey.cells, ...size, wanted: treeGround({ buildings, roads, railways, water, ...size }) }).filter(([x, z]) => beyondArea(x, z) < MARGIN) : []; // (the first ride keeps the trees it was approved with)
  trees = placeTrees({ city, others: trees, found, buildings, at: survey.at, log }).map(([x, z, h, w, ...kind]) => [r1(x), r1(z), r1(h), r1(w), ...kind]);
}

// --- Traffic lights: poles on the corners of the junctions OpenStreetMap marks (tools/traffic-signals.mjs) -----------------
// signalPoles: [x, z, arm x, arm z] per pole (the arm reaching over the lanes, else 0, 0);
// signalHeads: [pole index, facing (radians, the yaw of a +z face), kind] with kind 0 vehicle, 1 pedestrian.
// streetSigns: [x, z, 1 on a traffic light's pole, name index (roadGraph.names), yaw, name index, yaw] (tools/street-signs.mjs)
const signalPoles = [], signalHeads = [], streetSigns = [];
{
  const width = new Map(roads.map((r) => [r.id, r.width]));
  const ways = elements.filter((e) => e.type === 'way' && DRIVABLE.has(e.tags?.highway) && width.has(`w${e.id}`)).map((e) => ({
    nodes: e.nodes, pts: e.pts ?? geomPts(e.geometry), width: width.get(`w${e.id}`) || 6,
    oneway: e.tags.oneway === '-1' ? -1 : /^(yes|1)$/.test(e.tags.oneway || '') || e.tags.junction === 'roundabout' ? 1 : 0
  }));
  // [ax, az, bx, bz, how far the poles stay from its axis] of each segment: 0.6 m beside a carriageway, 0.4 m beside a bike path
  const streets = [];
  for (const r of roads) if ((DRIVABLE.has(r.kind) || r.kind === 'cycleway') && !r.tunnel) for (let i = 0; i + 3 < r.pts.length; i += 2) streets.push([...r.pts.slice(i, i + 4), r.kind === 'cycleway' ? (r.width || 2.5) / 2 + 0.4 : (r.width || 6) / 2 + 0.6]);
  const lines = new Squares(24);
  for (const s of streets) lines.add(s, Math.min(s[0], s[2]) - s[4], Math.min(s[1], s[3]) - s[4], Math.max(s[0], s[2]) + s[4], Math.max(s[1], s[3]) + s[4]);
  const onRoad = (x, z) => !inFrame(x, z) || lines.near(x, z).some(([ax, az, bx, bz, h]) => {
    const dx = bx - ax, dz = bz - az, q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * q - x, az + dz * q - z) < h;
  });
  const mapped = elements.filter((e) => e.type === 'node' && e.tags?.highway === 'traffic_signals').map((e) => { const [x, z] = toWorld(e.lon, e.lat); return { id: e.id, x, z }; });
  const { poles, left, junctions } = placeSignals({ signals: mapped, ways, onRoad });
  poles.forEach((p, i) => {
    signalPoles.push(r2(p.x), r2(p.z), r2(p.arm[0]), r2(p.arm[1]));
    signalHeads.push(i, r2(p.yaw), 0, i, r2(p.yaw), 1);
  });
  const named = new Map(drivable.map((w) => [w.record.id, w])), index = new Map(roadGraph.names.map((n, i) => [n, i]));
  const corners = placeStreetSigns({ ways: [...named.values()].filter((w) => !/^(motorway|trunk)|_link$/.test(w.record.kind)), poles: poles.map((p) => [p.x, p.z]), onRoad });
  for (const s of corners) streetSigns.push([r2(s.x), r2(s.z), s.pole ? 1 : 0, ...s.blades.flatMap((b) => [index.get(b.name), r2(b.yaw)])]);
  log(`street name signs: ${corners.length}, ${corners.filter((s) => s.pole).length} on traffic light poles`);
  log(`traffic lights: ${poles.length} poles at ${junctions} junctions (${mapped.length} mapped lights), ${left} approaches without room for one`);
}

// --- Winter: the Rideau Canal Skateway's ice, its stairs and changing huts, the outdoor rinks (js/skateway.js) --------------
const winter = { skateway: [], stairs: [], huts: [], rinks: [] };
for (const e of readJson('osm_winter.json').elements) {
  const t = e.tags || {};
  if (e.type !== 'way' || !e.geometry) continue;
  if (t.highway === 'steps') {
    const pts = e.geometry.flatMap((g) => toWorld(g.lon, g.lat).map(r2));
    if (inFrame(pts[0], pts[1])) winter.stairs.push({ name: (t.name || '').replace(/ Stairs$/, ''), pts });
    continue;
  }
  const kind = t['piste:type'] === 'ice_skate' ? 'skateway' : t.amenity === 'dressing_room' ? 'huts' : t.leisure === 'ice_rink' || t['ice_rink:type'] ? 'rinks' : null;
  if (kind) for (const p of polygons(e)) {
    const ring = kind === 'skateway' ? clipToFrame(cleanRing(p.ring)) : cleanRing(p.ring);
    if (ring.length > 2 && bboxInFrame(bbox(ring))) winter[kind].push(flat(ring));
  }
}
log('winter:', Object.entries(winter).map(([k, v]) => `${v.length} ${k}`).join(', '));

// --- Canada Post's letterboxes on the streets (js/street-details.js) --------------------------------------------------------
const postBoxes = [];
{
  const elements = readJson('osm_post.json').elements, indoors = [], squares = byOutline(buildings);
  for (const e of elements) {
    const [x, z] = toWorld(e.lon ?? e.center.lon, e.lat ?? e.center.lat).map(r1);
    if (!inFrame(x, z) || beyondArea(x, z) > MARGIN) continue;
    if (e.tags.indoor === 'yes' || squares.near(x, z).some((b) => inRing(b.ring, x, z))) indoors.push(e.id);
    else postBoxes.push({ x, z });
  }
  log(`letterboxes: ${postBoxes.length} of ${elements.length}, ${indoors.length} inside a building`);
}

const data = {
  meta: {
    name: FRAME.name, city: 'Ottawa',
    bounds: WORLD_BOUNDS,
    utm: WIDE ? FRAME.wide : FRAME.utm,
    frame: `x = UTM 18N east - ${FRAME.E0}, z = ${FRAME.N0} - UTM 18N north, metres; y = height - ${FRAME.H0} m (CGVD2013)`,
    coordinateSystem: 'x east, z south, metres (UTM zone 18N, EPSG:32618)',
    origin: { E: FRAME.E0, N: FRAME.N0, H: FRAME.H0 },
    sources: [
      { name: 'OpenStreetMap contributors', license: 'ODbL 1.0', attribution: '© OpenStreetMap contributors' },
      { name: 'City of Ottawa: 3D Buildings LOD1 (building heights where the survey has none)', license: 'Open Government Licence – City of Ottawa', url: 'https://open.ottawa.ca/datasets/3c737857fb174e748b51669cde5e5906_0' },
      { name: 'City of Ottawa: Tree Inventory (its trees and their species)', license: 'Open Government Licence – City of Ottawa', url: 'https://ottawa.ca/en/canopy-cover-and-tree-inventory' },
      { name: 'Natural Resources Canada: HRDEM Mosaic, 1 m (terrain, building heights)', license: 'Open Government Licence – Canada', url: 'https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b' }
    ],
    areas, shopKinds: SHOP_KINDS, french,
    counts: { buildings: buildings.length, roads: roads.length, water: water.length, parks: parks.length, railways: railways.length, trees: trees.length, signals: signals.length, fountains: fountains.length, tramStops: tramStops.length }
  },
  buildings, roads, water, parks, railways, trees, signals, fountains, tramStops, landmarks, crossrides, crossings, roadGraph, terrainPatches, underpasses, signalPoles, signalHeads, streetSigns, winter, postBoxes, ...(WIDE && { far })
};
fs.writeFileSync(OUT, `// js/ottawa-geodata.js — GENERATED by tools/build-ottawa-geodata.mjs, do not edit by hand.\n// Central Ottawa in the UTM 18N world frame of js/ottawa-frame.js. © OpenStreetMap contributors (ODbL), City of Ottawa, Natural Resources Canada.\nexport const CITY_DATA = ${JSON.stringify(data)};\n`);
log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB)`, JSON.stringify(data.meta.counts));
log('landmarks:', Object.keys(landmarks).join(', '), '| missing:', Object.keys(LANDMARKS).filter((k) => !landmarks[k]).join(', '));
log('areas:', areas.map((a) => a.name).join(', '));
