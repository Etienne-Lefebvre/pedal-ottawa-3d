// tools/build-ottawa-geodata.mjs — writes js/ottawa-geodata.js for the engine's irregular-city data path (GEO.geneva)
// (the geneva-* names stay until Ottawa renders)
// Sources:
//   tools/data/cache/osm_geneva.json        OpenStreetMap, query tools/data/q_ottawa.overpassql (tools/overpass.sh)
//   tools/data/cache/osm_shops.json         OpenStreetMap's shops, query tools/data/q_shops.overpassql
//   tools/data/cache/ottawa_roofs.f32        heights above the ground, HRDEM 1 m survey (tools/fetch-ottawa-roofs.py)
//   tools/data/cache/ottawa_heights.json    City of Ottawa building heights (tools/fetch-ottawa-heights.py)
//   tools/data/cache/geneva_trees.json      optional tree inventory; OSM's trees otherwise
// Frame: js/ottawa-frame.js (UTM 18N offset: x = east, z = south, metres). Terrain heights live in
// data/ottawa-terrain.bin (tools/fetch-ottawa-terrain.py, then tools/build-ottawa-terrain.mjs).
// usage: node tools/build-ottawa-geodata.mjs [out.js]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAME, WORLD_BOUNDS, lonLatToWorld, utmToWorld } from '../js/ottawa-frame.js';
import { parseTerrain, gridHeight } from '../js/terrain-grid.js';
import { phenoClass } from '../js/phenology.js';
import { ROADWAY } from '../js/roadway.js';
import { toWorld, flat, geomPts, inFrame, ringArea, bbox, bboxInFrame, rdp, simplifyWay, closed, cleanRing, polygons, clipToFrame, cutAtFrame } from './osm-geometry.mjs';
import { measureWidths } from './street-widths.mjs';
import { roadBeside, joinPath, deckReach } from './bridge-decks.mjs';
import { GATE_WALK, LOCKS, fromLocks, gateDeck, gateOf } from '../js/ottawa-locks.js';
import { layBikeLanes, carLanes, streetClipper } from './bike-lanes.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || path.join(DIR, '..', 'js', 'ottawa-geodata.js');
const CACHE = path.join(DIR, 'data', 'cache');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(CACHE, name), 'utf8'));
const osm = readJson('osm_geneva.json');
// Is (x, z) inside a flat ring [x, z, x, z, ...]?
const inRing = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) { if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) c = !c; } return c; };
const log = (...a) => console.log('[ottawa-geodata]', ...a);
const terrainFile = fs.readFileSync(path.join(DIR, '..', 'data', 'ottawa-terrain.bin'));
const TERRAIN = parseTerrain(terrainFile.buffer.slice(terrainFile.byteOffset, terrainFile.byteOffset + terrainFile.byteLength));
const r2 = (v) => Math.round(v * 100) / 100;

const r1 = (v) => Math.round(v * 10) / 10;
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

// --- Buildings (OSM footprints; heights from the City's survey below) ------------------------------------------------------
const buildings = [];
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === 'node' || !t.building) continue;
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
      ...(t['building:material'] && { material: t['building:material'] }), ...(t['roof:material'] && { roofMaterial: t['roof:material'] })
    });
  }
}

// --- Real heights ---------------------------------------------------------------------------------------------------------
// 1. The federal 1 m survey (tools/fetch-ottawa-roofs.py): the height ROOF of the roof lies below. A typical roof rather
//    than the tip of a spire, and still the tower where one stands on a podium.
// 2. The City of Ottawa's 3D Buildings LOD1 (tools/fetch-ottawa-heights.py) where the survey has nothing, or bare ground
//    (built since). It records each shell's highest point, spires and masts included: the median over the footprint.
//    It also caps the survey, which sees the trees over a low roof.
// 3. OSM's tags last: some are wrong (Centre Block is tagged 1 m).
{
  const ROOF = 0.7, MIN_COVER = 0.3, BARE = 2; // share of the roof, share of the footprint with data, metres
  const { step, points } = readJson('ottawa_heights.json');
  const CELL = 40, grid = new Map();
  for (let i = 0; i < points.length; i += 3) {
    const { x, z } = utmToWorld(points[i], points[i + 1]);
    const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([x, z, points[i + 2]]);
  }
  const [X0, Z0, X1, Z1] = WORLD_BOUNDS, W = X1 - X0, H = Z1 - Z0;
  const raw = fs.readFileSync(path.join(CACHE, 'ottawa_roofs.f32'));
  if (raw.length !== W * H * 4) throw new Error(`ottawa_roofs.f32: expected ${W} x ${H} values`);
  const roofs = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const flatArea = (ring) => Math.abs(ringArea(Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]])));
  const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
  let bare = 0, capped = 0;
  for (const b of buildings) {
    const inside = (x, z) => inRing(b.ring, x, z) && !b.holes.some((hole) => inRing(hole, x, z));
    const area = flatArea(b.ring) - b.holes.reduce((a, hole) => a + flatArea(hole), 0);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.ring.length; i += 2) { x0 = Math.min(x0, b.ring[i]); x1 = Math.max(x1, b.ring[i]); z0 = Math.min(z0, b.ring[i + 1]); z1 = Math.max(z1, b.ring[i + 1]); }
    // the survey: the footprint's square metres, those along the walls left out when enough remain
    const all = [], core = [];
    for (let j = Math.max(0, Math.floor(z0 - Z0)); j < Math.min(H, z1 - Z0); j++) for (let i = Math.max(0, Math.floor(x0 - X0)); i < Math.min(W, x1 - X0); i++) {
      const h = roofs[j * W + i], x = X0 + i + 0.5, z = Z0 + j + 0.5;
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
    if (roof != null && city != null && roof > found[found.length - 1]) { capped++; roof = found[found.length - 1]; }
    if (roof == null && city == null) continue;
    b.h = r1(Math.max(2.5, roof ?? city));
    b.heightSource = roof != null ? 'hrdem' : 'ottawa_lod1';
  }
  const tally = {};
  for (const b of buildings) tally[b.heightSource] = (tally[b.heightSource] || 0) + 1;
  log(`building heights, of ${buildings.length}: ${tally.hrdem || 0} from the federal survey, ${tally.ottawa_lod1 || 0} from the City, ${tally.height || 0} from OSM heights, ${tally['building:levels'] || 0} estimated from OSM storeys, ${tally.default || 0} without data (default by size)`);
  log(`  survey: ${bare} footprints on bare ground (built since, or gone), ${capped} capped to the City's highest point (trees)`);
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
  const elements = readJson('osm_shops.json').elements;
  for (const e of elements) {
    const t = e.tags || {}, { x, z } = lonLatToWorld(e.lon ?? e.center.lon, e.lat ?? e.center.lat);
    if (t.indoor === 'yes' || (t.level && !String(t.level).split(';').includes('0'))) { indoors++; continue; }
    let home = buildings.find((b) => inRing(b.ring, x, z)), distance = home ? wallDistance(home.ring, x, z) : SHOP_NEAR;
    if (!home) for (const b of buildings) { const d = wallDistance(b.ring, x, z); if (d < distance) { distance = d; home = b; } }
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
const elements = osm.elements.flatMap((e) => (e.type === 'way' && e.geometry && (e.tags?.highway || e.tags?.railway) ? cutAtFrame(e, cuts) : [e]));
// Streets as wide as the City's sidewalks leave them; the others (and all of them without that file) by kind and lanes
const measuredWidth = new Map();
{
  const SIDEWALKS = path.join(CACHE, 'ottawa_sidewalks.json');
  if (fs.existsSync(SIDEWALKS)) {
    const rings = JSON.parse(fs.readFileSync(SIDEWALKS, 'utf8')).sidewalks.map((r) => r.map(([E, N]) => { const p = utmToWorld(E, N); return [p.x, p.z]; }));
    const streets = elements.filter((e) => e.type === 'way' && DRIVABLE.has(e.tags?.highway) && !(e.tags.tunnel && e.tags.tunnel !== 'no') && !((num(e.tags.layer) ?? 0) < 0))
      .map((e) => ({ id: e.id, name: e.tags.name || '', pts: e.pts, kind: e.tags.highway, lanes: num(e.tags.lanes) ?? LANES[e.tags.highway.replace(/_link$/, '')] ?? 1, oneway: /^(yes|1|-1)$/.test(e.tags.oneway || ''), bridge: !!e.tags.bridge && !/^(no|culvert)$/.test(e.tags.bridge) }));
    const n = measureWidths(streets, rings);
    for (const s of streets) if (s.width) measuredWidth.set(s.id, s.width);
    log(`street widths: ${n.measured} ways measured between sidewalks, ${n.usual} with the usual width of their kind, ${n.unknown} by lanes`);
  }
}
for (const e of elements) {
  const t = e.tags || {};
  if (e.type === 'node') {
    const [x, z] = toWorld(e.lon, e.lat);
    if (!inFrame(x, z)) continue;
    if (t.natural === 'tree') trees.push({ x: r1(x), z: r1(z), h: r1(num(t.height) ?? 10) });
    else if (t.highway === 'traffic_signals') signals.push({ x: r1(x), z: r1(z) });
    else if (t.amenity === 'fountain') fountains.push({ x: r1(x), z: r1(z), name: t.name || '' });
    else if (t.railway === 'tram_stop') tramStops.push({ x: r1(x), z: r1(z), name: t.name || '' });
    continue;
  }
  if (e.type !== 'way' || !e.geometry) continue;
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
  const record = { id: `w${e.id}`, pts: flat(kept), bridge, tunnel, layer, name: t.name || '', width: r1(width), lanes, oneway, reverse: t.oneway === '-1', kind, nodeIds: e.nodes || [] };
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
    drivable.push({ name: t.name || '', width: r1(width), lanes, dir: !oneway ? 0 : t.oneway === '-1' ? -1 : 1, nodes: e.nodes, pts, bridge, record });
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
    if (ring.length < 3 || Math.abs(ringArea(ring)) < 20) continue;
    const holes = p.holes.map((h) => clipToFrame(cleanRing(h, 0.6))).filter((h) => h.length >= 3).map(flat);
    if (isWater) water.push({ id: `water${water.length}`, ring: flat(ring), holes, name: t.name || '', kind: t.water || t.waterway || 'water' });
    else parks.push({ id: `${e.type[0]}${e.id}`, ring: flat(ring), holes, name: t.name || '', kind: paved ? 'plaza' : isWood ? 'wood' : t.leisure || t.landuse || t.natural });
  }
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
  const DECKS = path.join(CACHE, 'bridge_decks.json');
  const surveyed = fs.existsSync(DECKS) ? JSON.parse(fs.readFileSync(DECKS, 'utf8')).decks : {};
  for (const [id, { a, b, t }] of cuts) if (Number.isFinite(surveyed[a]) && Number.isFinite(surveyed[b])) surveyed[id] = surveyed[a] + (surveyed[b] - surveyed[a]) * t;
  const pos = new Map(), adj = new Map(), majorDeck = new Set();
  // Under a tree the surface model reads the crown, not the deck (the Schanzengrabenpromenade, a boardwalk along the
  // canal, measured 11-19 m up): samples more than 3 m up within a municipal tree's crown are ignored.
  const TREE_CELL = 32, crowns = new Map();
  const treeFile = path.join(CACHE, 'geneva_trees.json');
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
for (const e of fs.existsSync(path.join(CACHE, 'osm_geneva_areas.json')) ? readJson('osm_geneva_areas.json').elements : []) {
  const name = e.tags?.name;
  if (!name) continue;
  const polys = polygons(e).map((p) => ({ ring: flat(cleanRing(p.ring, 2)), holes: p.holes.map((h) => flat(cleanRing(h, 2))) }));
  if (polys.length) areas.push({ id: name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '_'), name, polygons: polys });
}

// --- Landmarks: footprints of named buildings (by OSM name, or by id when unnamed) ------------------------------------------------------------------------------
const LANDMARKS = { 'Centre Block': ['w68588665'], 'Château Laurier': ['w68588409'], 'National Arts Centre': ['w68588621'] };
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

// --- Cantonal tree inventory (ICA, SITG) replaces the sparser OSM trees ----------------------------------------------------
// The inventory surveys each tree's total height and crown; when the height is missing it is estimated from the crown
// (broad urban limes, planes & chestnuts: roughly 1.3x the crown + trunk), else from the planting year.
const TREES = path.join(CACHE, 'geneva_trees.json');
const STREET = /^(Bords de voie|Trottoir\/Zone piétonnière|Place|Parking)$/;
if (fs.existsSync(TREES)) {
  const year = new Date().getFullYear();
  const { trees: city } = JSON.parse(fs.readFileSync(TREES, 'utf8'));
  trees = city.map((g) => {
    const { x, z } = utmToWorld(g.E, g.N);
    const h = g.height ? Math.min(40, Math.max(3, g.height)) : g.crown ? Math.min(30, 3 + g.crown * 1.3) : g.planted ? Math.min(24, 4 + (year - g.planted) * 0.4) : 10;
    return { x: r1(x), z: r1(z), h: r1(h), crown: g.crown ?? null, street: STREET.test(g.situation || ''), g: phenoClass(g.genus) };
  }).filter((t) => inFrame(t.x, t.z));
  log(`using ${trees.length} trees from the cantonal inventory`);
}

// --- Traffic signals as surveyed (SITG, Office cantonal des transports: tools/fetch-sitg-roadway.mjs) -------------------
// The survey draws each signal head as a plan symbol a few metres off the pole that carries it (1.4 m to 10 m, half
// within 3.6 m), turned by its bearing (degrees clockwise from grid north) in the direction of the traffic it controls.
// Each head goes on the nearest surveyed pole within POLE_REACH (or a pole of its own), facing back up that traffic.
// signalPoles: [x, z, arm x, arm z] per pole (the arm of a cantilever pole reaching over the carriageway, else 0, 0);
// signalHeads: [pole index, facing (radians, the yaw of a +z face), kind] with kind 0 vehicle, 1 pedestrian,
// 2 cyclist, 3 flashing amber.
const signalPoles = [], signalHeads = [];
{
  const read = (name) => { const f = path.join(CACHE, `sitg_${name}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).features : null; };
  const boxes = read('otc_sl_equipement_boitefeux'), masts = read('otc_sl_reseau_mat');
  if (boxes && masts) {
    const POLE_REACH = 6;
    const kindOf = (t) => (/^3x(100|200|300)/.test(t) ? 0 : /^piéton/.test(t) ? 1 : /^vélo/.test(t) ? 2 : /^clign(-droite|-gauche|-supplémentaire)?$/.test(t) ? 3 : -1);
    const poles = masts.map((m) => ({ ...utmToWorld(m.E, m.N), cantilever: /Porte a faux/.test(m.TYPE_DE_MAT || ''), heads: [] }));
    const cell = (x, z) => `${Math.floor(x / 8)}/${Math.floor(z / 8)}`;
    const grid = new Map();
    const index = (p) => { const k = cell(p.x, p.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); };
    poles.forEach(index);
    const nearestPole = (x, z, reach) => {
      let best = null, bd = reach;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        for (const p of grid.get(`${Math.floor(x / 8) + i}/${Math.floor(z / 8) + j}`) || []) {
          const d = Math.hypot(p.x - x, p.z - z);
          if (d < bd) { bd = d; best = p; }
        }
      }
      return best;
    };
    for (const b of boxes) {
      const kind = kindOf(b.TYPE_FEUX || '');
      if (kind < 0 || b.ANGLE == null) continue;
      const { x, z } = utmToWorld(b.E, b.N);
      if (!inFrame(x, z)) continue;
      let pole = nearestPole(x, z, POLE_REACH);
      if (!pole) { pole = nearestPole(x, z, 0.8) || { x, z, cantilever: false, heads: [] }; if (!pole.heads.length) { poles.push(pole); index(pole); } }
      // bearing a clockwise from north: the traffic flows along (sin a, cos a) east-north, i.e. (sin a, -cos a) in x-z;
      // the head faces the other way, -flow, which a yaw of -a turns +z onto
      const a = (b.ANGLE * Math.PI) / 180;
      pole.heads.push([r2(Math.atan2(-Math.sin(a), Math.cos(a))), kind]);
    }
    const streets = []; // [ax, az, bx, bz, half width] of each drivable way's segments
    for (const r of roads) if (DRIVABLE.has(r.kind) && !r.tunnel) for (let i = 0; i + 3 < r.pts.length; i += 2) streets.push([...r.pts.slice(i, i + 4), (r.width || 6) / 2]);
    // How far (x, z) lies inside the modelled carriageways, and the way out across the deepest one
    const KERB = 0.6; // m from the carriageway's edge, on the footway
    const intrusion = (x, z) => {
      let worst = null;
      for (const [ax, az, bx, bz, h] of streets) {
        if (Math.min(ax, bx) > x + h || Math.max(ax, bx) < x - h || Math.min(az, bz) > z + h || Math.max(az, bz) < z - h) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        if (l2 < 0.01) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        const depth = h + KERB - d;
        if (depth > 0.01 && (!worst || depth > worst.depth)) {
          // out across the way, on the side the point already is (either side when on its axis)
          const l = Math.sqrt(l2), nx = -dz / l, nz = dx / l, side = (x - px) * nx + (z - pz) * nz;
          worst = { depth, px, pz, nx, nz, side, h };
        }
      }
      return worst;
    };
    // The survey's plan symbols stand off their poles, often over the road, and the OSM carriageways cover some of
    // the islands that carry poles: a pole on the modelled carriageway is moved out to its kerb (the nearer side
    // that is clear of every carriageway, within MAX_SHIFT m)
    const MAX_SHIFT = 9;
    let moved = 0, stuck = 0;
    // With the cadastre's carriageways (data/geneva-roadway.bin), a pole is on the road only where they say so (the
    // islands are not), and moves to the nearest point a kerb's width clear of them
    const surveyed = ROADWAY && ((x, z) => [[0, 0], [KERB, 0], [-KERB, 0], [0, KERB], [0, -KERB]].some(([dx, dz]) => ROADWAY.onCarriageway(x + dx, z + dz)));
    for (const p of poles) {
      p.ox = p.x; p.oz = p.z;
      if (surveyed) {
        if (!p.heads.length || !ROADWAY.onCarriageway(p.x, p.z)) continue;
        let best = null;
        for (let r = 0.5; r <= MAX_SHIFT && !best; r += 0.25) {
          for (let k = 0; k < 32; k++) {
            const a = (k / 32) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
            if (!surveyed(x, z)) { best = { x, z }; break; }
          }
        }
        if (best) { p.x = best.x; p.z = best.z; moved++; } else stuck++;
        continue;
      }
      if (!p.heads.length || !intrusion(p.x, p.z)) continue;
      let done = false;
      for (let step = 0; step < 4 && !done; step++) {
        const w = intrusion(p.x, p.z);
        if (!w) { done = true; break; }
        const options = (Math.abs(w.side) > 0.05 ? [Math.sign(w.side), -Math.sign(w.side)] : [1, -1])
          .map((s) => ({ x: w.px + w.nx * s * (w.h + KERB), z: w.pz + w.nz * s * (w.h + KERB) }))
          .filter((c) => Math.hypot(c.x - p.ox, c.z - p.oz) <= MAX_SHIFT)
          .sort((a, b) => (intrusion(a.x, a.z) ? 1 : 0) - (intrusion(b.x, b.z) ? 1 : 0) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        if (!options.length) break;
        p.x = options[0].x; p.z = options[0].z;
      }
      if (done || !intrusion(p.x, p.z)) moved++;
      else { stuck++; p.x = p.ox; p.z = p.oz; }
    }
    // Cantilever arms reach from the pole across the traffic its vehicle heads face, toward the carriageway's axis
    const axisNear = (x, z) => {
      let best = null, bd = 25;
      for (const [ax, az, bx, bz] of streets) {
        if (Math.min(ax, bx) > x + bd || Math.max(ax, bx) < x - bd || Math.min(az, bz) > z + bd || Math.max(az, bz) < z - bd) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        if (l2 < 0.01) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
        if (d < bd) { bd = d; best = { x: px, z: pz, d }; }
      }
      return best;
    };
    for (const p of poles) {
      if (!p.heads.length) continue;
      let arm = [0, 0];
      const vehicle = p.heads.find(([, kind]) => kind === 0);
      const axis = p.cantilever && vehicle && axisNear(p.x, p.z);
      if (axis && axis.d > 2) {
        // across the face direction, on the side of the axis, as far as the axis less a lane's half
        const cx = Math.cos(vehicle[0]), cz = -Math.sin(vehicle[0]);
        const side = Math.sign((axis.x - p.x) * cx + (axis.z - p.z) * cz) || 1;
        const reach = Math.min(6, Math.max(2.5, Math.abs((axis.x - p.x) * cx + (axis.z - p.z) * cz) - 1.5));
        arm = [r2(cx * side * reach), r2(cz * side * reach)];
      }
      const i = signalPoles.length / 4;
      signalPoles.push(r2(p.x), r2(p.z), arm[0], arm[1]);
      for (const [yaw, kind] of p.heads) signalHeads.push(i, yaw, kind);
    }
    log(`signals (SITG): ${signalPoles.length / 4} poles, ${signalHeads.length / 3} heads (${['vehicle', 'pedestrian', 'cyclist', 'flashing'].map((label, k) => `${signalHeads.filter((v, j) => j % 3 === 2 && v === k).length} ${label}`).join(', ')}), ${poles.filter((p) => p.heads.length && p.cantilever).length} cantilevers; ${moved} moved off the carriageway to its kerb, ${stuck} left`);
  }
}

const data = {
  meta: {
    name: FRAME.name, city: 'Ottawa',
    bounds: WORLD_BOUNDS,
    utm: FRAME.utm,
    frame: `x = UTM 18N east - ${FRAME.E0}, z = ${FRAME.N0} - UTM 18N north, metres; y = height - ${FRAME.H0} m (CGVD2013)`,
    coordinateSystem: 'x east, z south, metres (UTM zone 18N, EPSG:32618)',
    origin: { E: FRAME.E0, N: FRAME.N0, H: FRAME.H0 },
    sources: [
      { name: 'OpenStreetMap contributors', license: 'ODbL 1.0', attribution: '© OpenStreetMap contributors' },
      { name: 'City of Ottawa: 3D Buildings LOD1 (building heights where the survey has none)', license: 'Open Government Licence – City of Ottawa', url: 'https://open.ottawa.ca/datasets/3c737857fb174e748b51669cde5e5906_0' },
      { name: 'Natural Resources Canada: HRDEM Mosaic, 1 m (terrain, building heights)', license: 'Open Government Licence – Canada', url: 'https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b' }
    ],
    areas, shopKinds: SHOP_KINDS,
    counts: { buildings: buildings.length, roads: roads.length, water: water.length, parks: parks.length, railways: railways.length, trees: trees.length, signals: signals.length, fountains: fountains.length, tramStops: tramStops.length }
  },
  buildings, roads, water, parks, railways, trees, signals, fountains, tramStops, landmarks, crossrides, crossings, roadGraph, terrainPatches, underpasses, signalPoles, signalHeads
};
fs.writeFileSync(OUT, `// js/ottawa-geodata.js — GENERATED by tools/build-ottawa-geodata.mjs, do not edit by hand.\n// Central Ottawa in the UTM 18N world frame of js/ottawa-frame.js. © OpenStreetMap contributors (ODbL), City of Ottawa, Natural Resources Canada.\nexport const CITY_DATA = ${JSON.stringify(data)};\n`);
log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB)`, JSON.stringify(data.meta.counts));
log('landmarks:', Object.keys(landmarks).join(', '), '| missing:', Object.keys(LANDMARKS).filter((k) => !landmarks[k]).join(', '));
log('areas:', areas.map((a) => a.name).join(', '));
