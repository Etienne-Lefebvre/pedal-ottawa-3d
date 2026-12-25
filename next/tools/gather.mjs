// Gathers everything known about Ottawa in one file for next/tools/build_map.py: the current ride's city data (js/ottawa-geodata.js), the raw
// OpenStreetMap ways behind it (their junctions, speeds and surfaces), the City's sidewalks and the mapped street furniture.
//   node next/tools/gather.mjs      writes tools/data/cache/next/ottawa.json
// Everything is in the ride's world: x east, z south, metres. Heights are above the street at Laurier and Elgin (zero metres above H0).
import fs from 'node:fs'; import path from 'node:path'; import { ours, CACHE } from './ours.mjs';

const read = f => JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8'));
const { CITY_DATA: C } = await ours('js/ottawa-geodata.js'), { lonLatToWorld, utmToWorld, FRAME } = await ours('js/ottawa-frame.js'), { wallsOf } = await ours('js/wall-colours.js');
const { groundHeight, waterSurfaceHeight } = await ours('js/terrain.js'), { LOCKS, toLocks, fromLocks } = await ours('js/ottawa-locks.js'), { standBuilding } = await ours('js/terrain-grid.js');
const { mainHeight, signedArea } = await ours('js/building-shapes.js'), { isChurch } = await ours('js/churches.js'), { signParts } = await ours('js/street-names.js'), { LANDMARK_MODELS } = await ours('js/landmark-models.js');
const built = new Map(LANDMARK_MODELS.flatMap(l => [...l.buildings.map(id => [id, 1]), ...(l.open || []).map(id => [id, 2])])); // the buildings a model stands in for (next/src/sights.js)
const zero = Math.round(groundHeight(0, 0) * 100) / 100; // Laurier at Elgin counts as 0
const r2 = v => Math.round(v * 100) / 100, [X0, Z0, X1, Z1] = C.meta.bounds, inside = (x, z, m = 0) => x > X0 + m && x < X1 - m && z > Z0 + m && z < Z1 - m, pairs = f => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);
const world = (lon, lat) => { const p = lonLatToWorld(lon, lat); return [p.x, p.z]; }, num = v => { const m = /-?\d+(\.\d+)?/.exec(v ?? ''); return m ? +m[0] : undefined; };

// ---------- streets and paths: the widths and names of the city data on the full points and junctions of OpenStreetMap
const osm = read('osm_geneva.json').elements, tags = new Map(), at = new Map();
for (const e of osm) if (e.type === 'way' && e.nodes && e.geometry) { tags.set('w' + e.id, e.tags || {}); e.nodes.forEach((n, i) => { const g = e.geometry[i]; if (g && !at.has(n)) at.set(n, world(g.lon, g.lat)); }); }
// (painted bike lanes on the left and right of a street: L along it, l against it; S where bikes and cars share a lane, marked with arrows)
const lanesOf = (r, t) => { const both = t['cycleway:both'] || t.cycleway, c = ['left', 'right'].map((k, i) => { const v = r.cyc?.[i]; return v && v !== '-' ? v : (t['cycleway:' + k] || both) === 'shared_lane' ? 'S' : '-'; }); if (r.reverse) c.reverse(); return c.join(''); };
const metres = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
// (the curbs beside the protected lanes, as metres along the way and the side they are on: tools/bike-lanes.mjs found them)
const separators = (r, p) => { const L = metres(pairs(r.pts)), k = metres(p) / L; return (r.sep || []).map(([a, b, side]) => r.reverse ? [r2((L - b) * k), r2((L - a) * k), -side] : [r2(a * k), r2(b * k), side]); };
/** Cars at the curb: [left, right], only where OpenStreetMap says so of the street. */
const parkedAt = (t, back) => { const on = k => /^(lane|parallel|diagonal|perpendicular|yes|on_street)$/.test(t['parking:' + k] || t['parking:both'] || t['parking:lane:' + k] || t['parking:lane:both'] || '') ? 1 : 0, p = [on('left'), on('right')]; return back ? p.reverse() : p; };
const lost = [], ways = C.roads.map(r => {
  const id = r.id.replace(/-\d+$/, ''), t = tags.get(id) || {}, ends = pairs(r.pts); let n = r.nodeIds, p = n.map((k, i) => at.get(k) ?? (i === 0 ? ends[0] : i === n.length - 1 ? ends[ends.length - 1] : null));
  if (!n.length || p.some(q => !q)) { lost.push(r.id); p = ends; n = ends.map((_, i) => r.id + ':' + i); }
  let one = r.oneway ? 1 : 0; if (r.reverse) { n = [...n].reverse(); p = [...p].reverse(); } const kind = r.kind.replace(/_link$/, '');
  const speed = num(t.maxspeed) ?? ({ motorway: 100, primary: 50, secondary: 50, tertiary: 50, unclassified: 50, residential: 40, living_street: 20, pedestrian: 10 }[kind] ?? 20);
  return { id: r.id, kind, link: /_link$/.test(r.kind) ? 1 : 0, name: r.name || '', w: r.width, one, lanes: r.lanes, speed, bridge: r.bridge ? 1 : 0, tunnel: r.tunnel ? 1 : 0, passage: t.tunnel === 'building_passage' ? 1 : 0, layer: r.layer, service: t.service || '', access: t.access || t.motor_vehicle || '', surface: t.surface || '', walk: t.footway || '', steps: num(t.step_count) || 0, rail: t.handrail === 'yes' || t['handrail:left'] === 'yes' || t['handrail:right'] === 'yes' || t['handrail:center'] === 'yes' ? 1 : 0,
    park: parkedAt(t, r.reverse), cyc: lanesOf(r, t), bike: r.bike ? r.reverse ? [r.bike[1], r.bike[0]] : r.bike : [0, 0], centre: r.centre ? 1 : 0, sep: separators(r, p), gate: r.gate ?? -1, inStreet: r.street ? 1 : 0, area: t.area === 'yes' ? 1 : 0, ys: (r.ys || []).map(y => r2(y - zero)), n: n.map(String), p: p.map(([x, z]) => [r2(x), r2(z)]) };
});

// ---------- water: every stretch at its own level; the flight of locks is cut into its chambers by the build
const middle = ring => { const p = pairs(ring); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
const water = C.water.map(w => ({ id: w.id, name: w.name, ring: pairs(w.ring), holes: (w.holes || []).map(pairs), level: null, middle: middle(w.ring) }));
// (the canal, and the river; what is left are the locks)
const LEVEL = { water0: LOCKS.water[0], water2: LOCKS.water[0], water4: 0.1 }; for (const w of water) w.level = w.id in LEVEL ? r2(LEVEL[w.id] - zero) : null;
const chambers = []; { const g = LOCKS.gates.map(([tip]) => tip), cut = [LOCKS.cover - 40, ...g, LOCKS.to + 60]; for (let i = 0; i + 1 < cut.length; i++) { const W = 40; chambers.push({ level: r2(LOCKS.water[i] - zero), ring: [[cut[i], -W], [cut[i + 1], -W], [cut[i + 1], W], [cut[i], W]].map(([s, q]) => fromLocks(s, q)) }); } }

// ---------- buildings: their parts, roofs and walls, as the current ride has them
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2, shopNames = read('osm_shops.json').elements.map(e => { const g = e.type === 'node' ? e : e.center; if (!g) return null; const [x, z] = world(g.lon, g.lat); return { x, z, name: e.tags?.['name:en'] || e.tags?.name || '', kind: e.tags?.shop || e.tags?.amenity || e.tags?.tourism || '', level: e.tags?.level || '' }; }).filter(Boolean);
const kinds = C.meta.shopKinds, buildings = C.buildings.filter(b => b.ring?.length >= 6).map(b => {
  const ring = pairs(b.ring), A = area(ring), seed = (b.styleSeed || b.id).split('').reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 701), rand = mulberry(seed); rand(); const height = Math.max(.15, b.h || (b.levels || 6) * 3.4), wall = wallsOf(b, height, A, rand);
  const outline = ring.map((a, i) => ({ a: { x: a[0], z: a[1] }, b: { x: ring[(i + 1) % ring.length][0], z: ring[(i + 1) % ring.length][1] }, street: false })), tall = b.parts ? mainHeight(b.parts) : height, base = standBuilding(outline, { height: tall, storey: 3.5, groundAt: groundHeight }).top - tall;
  const shops = []; for (let i = 0; i < (b.shops || []).length; i += 3) { const [x, z, k] = b.shops.slice(i, i + 3); let best = null, bd = .35; for (const s of shopNames) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } } shops.push([x, z, kinds[k], best?.name || '', best?.kind || '']); }
  return { id: b.id, name: b.name || '', kind: b.kind, seed: seed >>> 0 & 65535, base: r2(base - zero), h: height, levels: wall.levels ?? b.levels ?? 0, hide: built.get(b.id) || (isChurch(b) ? 1 : 0), known: wall.source ? 1 : 0, style: wall.style, colour: wall.colour, glass: wall.glass ?? null, roof: wall.roof ?? (b.roofMaterial === 'copper' ? 'copper' : null), shopStreet: wall.shops || '', lobby: wall.lobby ? 1 : 0, rail: wall.railing || '', material: b.material || '', shops,
    parts: (b.parts || [{ r: b.ring, h: b.holes, p: [[height, 0, 0]] }]).map(p => ({ r: pairs(p.r), h: (p.h || []).map(pairs), y: p.y || 0, p: p.p, m: p.m || 0, n: p.n || 0, g: p.g || 0, w: typeof p.w === 'string' ? parseInt(p.w.replace('#', ''), 16) : p.w ?? null })) };
});

// ---------- the ground between the streets
const ringOf = e => (e.geometry || []).map(g => world(g.lon, g.lat)).map(([x, z]) => [r2(x), r2(z)]), closed = p => p.length > 3, places = read('osm_places.json').elements;
const lots = [], zones = [], hoods = []; for (const e of places) { const t = e.tags || {}; if (e.type === 'node' && t.place) { const [x, z] = world(e.lon, e.lat); if (/suburb|neighbourhood/.test(t.place)) hoods.push([r2(x), r2(z), t['name:en'] || t.name]); continue; } if (e.type !== 'way') continue; const p = ringOf(e); if (!closed(p)) continue;
  if (t.place === 'suburb') hoods.push([...middle(p.flat()).map(r2), t.name]); else if (t.amenity === 'parking') { if ((t.parking || 'surface') === 'surface' || t.parking === 'street_side') lots.push({ ring: p, side: t.parking === 'street_side' ? 1 : 0, surface: t.surface || '' }); } else if (t.landuse || t.amenity) zones.push({ kind: t.landuse || t.amenity, ring: p }); }
const parks = C.parks.map(p => { const t = tags.get(p.id.replace(/-\d+$/, '')) || {}; return { id: p.id, kind: p.kind, name: p.name || '', surface: t.surface || '', sport: t.sport || '', ring: pairs(p.ring), holes: (p.holes || []).map(pairs) }; });
// (the City's rings come one after another: clockwise an outline, the other way round a hole in the last outline. A sidewalk round a whole block has one)
const sidewalks = []; for (const ring of read('ottawa_sidewalks.json').sidewalks) { const p = ring.map(([E, N]) => { const q = utmToWorld(E, N); return [r2(q.x), r2(q.z)]; }); let s = 0; ring.forEach((q, i) => { const n = ring[(i + 1) % ring.length]; s += q[0] * n[1] - n[0] * q[1]; }); if (s < 0 || !sidewalks.length) sidewalks.push([p]); else sidewalks[sidewalks.length - 1].push(p); }

// ---------- street furniture, only where it is mapped
const things = { lamp: [], bench: [], rack: [], bin: [], bollard: [], stop: [], halt: [] }; for (const e of read('osm_street_things.json').elements) {
  const t = e.tags || {}, g = e.type === 'node' ? e : e.center; if (!g) continue; const [x, z] = world(g.lon, g.lat).map(r2); if (!inside(x, z, 1)) continue; const dir = num(t.direction);
  if (t.highway === 'street_lamp') things.lamp.push([x, z, t.lamp_mount || t.support || '', t.lamp_type || '']); else if (t.highway === 'bus_stop') things.stop.push([x, z, t['name:en'] || t.name || '', t.shelter === 'yes' ? 1 : 0, t.ref || '']);
  else if (t.amenity === 'bench' && e.type === 'node') things.bench.push([x, z, dir ?? null, t.backrest === 'no' ? 0 : 1]); else if (t.amenity === 'bicycle_parking') things.rack.push([x, z, num(t.capacity) ?? 0, t.bicycle_parking || '', t.covered || t.indoor || '']);
  else if (t.highway === 'stop' && e.type === 'node') things.halt.push([x, z, t.stop === 'all' ? 1 : 0, t.direction || '']); else if (t.amenity === 'waste_basket') things.bin.push([x, z]); else if (t.barrier === 'bollard' && e.type === 'node') things.bollard.push([x, z]); }

// ---------- the churches are models too (next/src/churches.js): their parts, and how far the street is in front of every wall
const drive = ways.filter(w => /^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|trunk)/.test(w.kind) && !w.tunnel), toStreet = (x, z, nx, nz) => { let best = 35, bx = 0, bz = 0; for (const { p } of drive) for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x + nx * 3 - ax) * dx + (z + nz * 3 - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x - nx * 3, az + dz * t - z - nz * 3); if (d < best) { best = d; bx = ax + dx * t; bz = az + dz * t; } } return best < 35 && (bx - x) * nx + (bz - z) * nz > best * .5 ? r2(best) : 0; };
const churches = C.buildings.filter(b => isChurch(b) && b.ring?.length >= 6).map(b => { const walls = []; for (const [n, ring] of [b.ring, ...(b.holes || [])].map(pairs).entries()) { const turn = Math.sign(signedArea(ring)) || 1; ring.forEach((a, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); if (l < .3) return; const k = n ? -turn : turn, nx = dz / l * k, nz = -dx / l * k; walls.push([a[0], a[1], q[0], q[1], n || l < 2.5 ? 0 : toStreet((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, nx, nz), n ? 1 : 0]); }); } return { id: b.id, kind: b.kind, name: b.name || '', walls, parts: b.parts || [{ r: b.ring, h: b.holes, p: [[b.h || 8, 0, 0]] }] }; }); console.log('churches', churches.length, 'walls towards a street', churches.reduce((s, c) => s + c.walls.filter(w => w[4]).length, 0));

/* the street name signs: [x, z, on a traffic light's pole, name, yaw, name, yaw], each name as [French type, name, English type, the other name] */
const sign = n => { const p = signParts(n, C.meta.french[n]); return [p.before, p.name, p.after, p.other || '']; }, signs = C.streetSigns.map(([x, z, on, a, ya, b, yb]) => [x, z, on, sign(C.roadGraph.names[a]), ya, sign(C.roadGraph.names[b]), yb]);
const out = { signs, churches, bounds: C.meta.bounds, h0: FRAME.H0, zero, ways, water, chambers, buildings, parks, lots, zones, hoods, sidewalks, things, trees: C.trees, crossings: C.crossings, crossrides: C.crossrides, signals: C.signals.map(s => [s.x, s.z]), poles: Array.from({ length: C.signalPoles.length / 4 }, (_, i) => [...C.signalPoles.slice(i * 4, i * 4 + 4), C.signalHeads[i * 6 + 1]]), french: C.meta.french, rails: C.railways.map(r => ({ p: pairs(r.pts), bridge: r.bridge, tunnel: r.tunnel, kind: r.kind })) };
fs.mkdirSync(path.join(CACHE, 'next'), { recursive: true }); fs.writeFileSync(path.join(CACHE, 'next/ottawa.json'), JSON.stringify(out));
console.log(`ways ${ways.length} (${lost.length} without their junctions), buildings ${buildings.length} with ${buildings.reduce((s, b) => s + b.parts.length, 0)} parts, shops ${buildings.reduce((s, b) => s + b.shops.length, 0)}, ${buildings.reduce((s, b) => s + b.shops.filter(q => q[3]).length, 0)} with a name`);
console.log('lots', lots.length, 'zones', zones.length, 'parks', parks.length, 'sidewalks', sidewalks.length, 'hoods', hoods.map(h => h[2]).join(', ')); console.log(Object.entries(things).map(([k, v]) => k + ' ' + v.length).join(', '), '| trees', C.trees.length, 'crossings', C.crossings.length, 'signals', C.signals.length);
console.log('passages', ways.filter(w => w.passage).length, 'levels', water.map(w => w.id + ' ' + w.level + ' at ' + w.middle.map(Math.round)).join(', '), waterSurfaceHeight(50, -310)); void toLocks;
const sf = {}; for (const w of ways) if (/foot|path|cycle/.test(w.kind)) sf[w.surface || '-'] = (sf[w.surface || '-'] || 0) + 1; console.log('surfaces of paths', sf);
