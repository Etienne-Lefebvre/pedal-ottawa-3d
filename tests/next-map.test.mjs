// The map of the new ride (next/data, written by next/tools) against the data of the current one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CITY_DATA } from '../js/ottawa-geodata.js';
import { KNOWN_WALLS } from '../js/known-walls.js';
import { mainHeight } from '../js/building-shapes.js';
import { pack } from '../next/tools/pack.mjs';
import { parseTerrain } from '../js/terrain-grid.js';

const buildings = pack('buildings.json'), streets = pack('streets.json'), ground = pack('ground.json');
const get = (name) => buildings.get(name), rings = get('rings'), outlines = buildings.lines('ring');
const [main, known, style, levels, height, colour] = ['main', 'known', 'style', 'levels', 'h', 'col'].map(get);

// Every corner of every part, so that a building is found by where it stands
const corners = new Map();
for (let i = 0; i + 1 < rings.length; i++) {
  const p = outlines.of(rings[i]);
  for (let k = 0; k < p.length; k += 2) {
    const key = `${Math.round(p[k] * 10)},${Math.round(p[k + 1] * 10)}`;
    if (!corners.has(key)) corners.set(key, new Set());
    corners.get(key).add(main[i]);
  }
}
const partsAt = (x, z) => {
  const found = new Set();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const m of corners.get(`${Math.round(x * 10) + i},${Math.round(z * 10) + j}`) ?? []) found.add(m);
  return found;
};
function find(b) {
  const votes = new Map(), ring = b.parts ? b.parts.flatMap((p) => p.r) : b.ring;
  for (let i = 0; i < ring.length; i += 2) for (const m of partsAt(ring[i], ring[i + 1])) votes.set(m, (votes.get(m) || 0) + 1);
  return [...votes].sort((p, q) => q[1] - p[1])[0]?.[0];
}

test('the map keeps its size', () => {
  assert.deepEqual(ground.head.bounds, [-976, -1343, 1024, 1057]);
});

test('every building that was looked up arrives with its walls and storeys', () => {
  let checked = 0;
  const wrong = [];
  for (const b of CITY_DATA.buildings) {
    const wall = KNOWN_WALLS.get(b.osmId ?? b.id) ?? KNOWN_WALLS.get(b.id);
    if (!wall || !(b.ring?.length >= 6)) continue;
    const m = find(b);
    checked++;
    if (m === undefined || !known[m]) wrong.push(`${b.id} isn't marked as known`);
    else if (wall.levels && levels[m] !== wall.levels) wrong.push(`${b.id} has ${levels[m]} storeys, not ${wall.levels}`);
    else if (typeof wall.colour === 'number' && !b.parts?.some((p) => p.w != null || p.g) && colour[m] !== wall.colour) wrong.push(`${b.id} is ${colour[m].toString(16)}, not ${wall.colour.toString(16)}`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(checked > 170, `${checked} buildings checked`);
});

test('buildings are as high as the survey says', () => {
  let off = 0, seen = 0;
  for (const b of CITY_DATA.buildings) {
    if (!(b.ring?.length >= 6)) continue;
    const m = find(b), want = b.parts ? mainHeight(b.parts) : b.h || (b.levels || 6) * 3.4;
    if (m === undefined) { off++; continue; }
    seen++;
    let top = 0;
    for (const p of partsOf.get(m) ?? []) top = Math.max(top, height[p]);
    if (top < want - .6) off++;
  }
  assert.ok(seen > 3900, `${seen} buildings found`);
  assert.ok(off < 15, `${off} buildings are lower or missing`);
});
const partsOf = new Map();
main.forEach((m, i) => { if (!partsOf.has(m)) partsOf.set(m, []); partsOf.get(m).push(i); });

test('shops carry only names from OpenStreetMap', () => {
  const shops = get('shops'), names = streets.head.names;
  let named = 0;
  for (let i = 0; i < shops.length; i += 5) if (shops[i + 2]) { named++; assert.ok(names[shops[i + 2] - 1], 'a shop without its name'); }
  assert.ok(named > 1000);
  assert.ok(!names.some((n) => /Sainsbury|Greggs|Tesco|Waterstones|Boots/.test(n)), 'a name from London');
});

test('stop bars and crosswalks belong to streets', () => {
  const stops = ground.get('stops'), cross = ground.get('cross'), looks = ground.get('cstyle'), edges = streets.get('edges');
  assert.equal(cross.length / 5, looks.length / 2);
  for (let i = 0; i < stops.length; i += 7) {
    const e = stops[i + 4], end = stops[i + 5];
    assert.ok(e * 8 < edges.length);
    assert.ok(!(edges[e * 8 + 4] && end === 0), 'a stop bar at the start of a one-way street');
  }
});

test('bridges are a second level that starts and ends on the street', () => {
  const file = fs.readFileSync(new URL('../next/data/decks.bin', import.meta.url)), base = fs.readFileSync(new URL('../next/data/ground.bin', import.meta.url));
  const grid = parseTerrain(base.buffer.slice(base.byteOffset, base.byteOffset + base.length)), n = file.readUInt32LE(4);
  let high = 0;
  for (let i = 0; i < n; i++) if (file.readInt16LE(8 + n * 4 + i * 2) * .005 - grid.heights[file.readUInt32LE(8 + i * 4)] > 3) high++;
  assert.ok(n > 2500 && high > 800, `${n} points on the upper level, ${high} of them well above the ground`);
  const names = new Set(ground.head.decks.map((d) => d.name));
  for (const name of ['Laurier Avenue West', 'Mackenzie King Bridge', 'Alexandra Bridge', 'Plaza Bridge', 'Corktown Footbridge', 'Highway 417']) assert.ok([...names].some((n) => n?.includes(name.split(' ')[0])), name);
});

test('protected bike lanes lie beside the cars, not under them', () => {
  const bike = streets.get('bike'), edges = bike.length / 4;
  let sides = 0;
  for (let e = 0; e < edges; e++) for (let k = 0; k < 2; k++) if (bike[e * 4 + 2 + k] === 1 || bike[e * 4 + 2 + k] === 2) { sides++; assert.ok(bike[e * 4 + k] >= 10 && bike[e * 4 + k] <= 50, `a lane of ${bike[e * 4 + k] / 10} m on street piece ${e}`); }
  assert.ok(sides > 40, `${sides} sides with a bike lane`);
  assert.ok(streets.get('sepup').length > 0, 'curbs beside the lanes');
});

test('a model never stands inside a plain building', () => {
  const hide = get('hide'), hidden = new Set(main.filter((m, i) => hide[m] || hide[i]));
  assert.ok(hidden.size >= 10, `${hidden.size} buildings give way to a landmark model`);
});
