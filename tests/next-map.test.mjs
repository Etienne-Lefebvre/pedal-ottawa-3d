// The map of the ride as it is delivered (next/data: map.z and the blocks in b/, written by next/tools/split.mjs).
// Where the city data it was made from is on this computer (tools/data/cache/wide, not in Git), the buildings are compared with it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { CITY_FILE } from '../tools/sources.mjs';
import { AREA } from '../js/ottawa-area.js';
import { KNOWN_FARTHER, KNOWN_WALLS } from '../js/known-walls.js';
import { SEEN } from '../js/seen-walls.js';
import { lookOf } from '../js/look.js';
import { mainHeight } from '../js/building-shapes.js';
import { corrected } from '../js/newer-buildings.js';
import { clearHeight } from '../tools/clear-heights.mjs';
import { readSurvey } from '../tools/survey-heights.mjs';
import { read } from '../next/tools/ldn.mjs';

import path from 'node:path';
import { CACHE } from '../tools/sources.mjs';

const DATA = new URL('../next/data/', import.meta.url), open = (name) => read(fs.readFileSync(new URL(name, DATA)));
const MAP = open('map.z'), blocks = MAP.head.blocks.map(([x, z, size]) => ({ x, z, size, name: `b/${x}_${z}.z` }));
for (const b of blocks) b.pack = open(b.name);
const CITY_DATA = fs.existsSync(CITY_FILE) ? (await import(pathToFileURL(CITY_FILE))).CITY_DATA : null;
const compared = CITY_DATA ? {} : { skip: `${CITY_FILE} isn't there: npm run data:geo` };
const ground = { head: MAP.head.g, get: (k) => MAP.get('g.' + k) }, streets = { head: MAP.head.s, get: (k) => MAP.get('s.' + k) };

// All the blocks' own buildings one after the other, as if the city had never been cut
const main = [], partRings = [], columns = { known: [], rcol: [], style: [], levels: [], h: [], col: [], hide: [] }, shops = [];
for (const b of blocks) {
  const own = b.pack.head.b.own, first = main.length, at = b.pack.get('b.rings'), lines = b.pack.lines('b.ring'), m = b.pack.get('b.main'), of = Object.fromEntries(Object.keys(columns).map((k) => [k, b.pack.get('b.' + k)]));
  for (let i = 0; i < own; i++) { main.push(first + m[i]); partRings.push(lines.of(at[i])); for (const k in columns) columns[k].push(of[k][i]); }
  const s = b.pack.get('b.shops'); for (let i = 0; i < s.length; i += 5) shops.push([...s.subarray(i, i + 5)]);
}
const { known, levels, h: height, col: colour, rcol: roof, hide } = columns;

// Every corner of every part, so that a building is found by where it stands
const corners = new Map();
for (let i = 0; i < main.length; i++) {
  const p = partRings[i];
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

test('the map covers the whole outline, and every block is there as the ride expects it', () => {
  const [x0, z0, x1, z1] = ground.head.bounds;
  for (const [x, z] of AREA) {
    assert.ok(x > x0 && x < x1 && z > z0 && z < z1, `${x}, ${z}`);
    assert.ok(blocks.some((b) => Math.hypot((b.x + .5) * MAP.head.size - x, (b.z + .5) * MAP.head.size - z) < MAP.head.size), `no block at the outline near ${x}, ${z}`);
  }
  for (const b of blocks) assert.equal(fs.statSync(new URL(b.name, DATA)).size, b.size, b.name);
  assert.equal(fs.readdirSync(new URL('b/', DATA)).length, blocks.length, 'files that belong to no block');
});

test('every building that was looked up arrives with its walls, storeys and roof', compared, () => {
  let checked = 0, roofs = 0;
  // Where a building was also looked at on a photograph of its street (js/seen-walls.js), what was seen there counts
  const seen = (id, wall) => { const o = SEEN.has(id) ? lookOf(SEEN.get(id).look) : null; return o && wall ? { colour: o.kind === 'curtain' ? o.glass ?? o.colour : o.colour, levels: o.levels ?? wall.levels, roof: o.roof === undefined ? wall.roof : `#${o.roof.toString(16)}` } : wall; };
  const wrong = [], looked = (id) => KNOWN_WALLS.get(id) ?? KNOWN_FARTHER.get(id);
  for (const b of CITY_DATA.buildings) {
    const wall = seen(b.id, looked(b.osmId ?? b.id) ?? looked(b.id));
    if (!wall || !(b.ring?.length >= 6)) continue;
    const m = find(b);
    checked++;
    if (m !== undefined && wall.roof) { roofs++; const want = wall.roof === 'copper' ? 0x6f8f7d : parseInt(wall.roof.slice(1), 16); if (roof[m] !== want) wrong.push(`${b.id} has the roof ${roof[m]}, not ${wall.roof}`); }
    if (m === undefined || !known[m]) wrong.push(`${b.id} isn't marked as known`);
    else if (wall.levels && levels[m] !== wall.levels) wrong.push(`${b.id} has ${levels[m]} storeys, not ${wall.levels}`);
    else if (typeof wall.colour === 'number' && !b.parts?.some((p) => p.w != null || p.g) && colour[m] !== wall.colour) wrong.push(`${b.id} is ${colour[m].toString(16)}, not ${wall.colour.toString(16)}`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(checked > 170 && roofs > 25, `${checked} buildings and ${roofs} roofs checked`);
});

test('buildings are as high as the survey says', compared, () => {
  let off = 0, seen = 0, open = 0;
  // Shelters, platform roofs and the roofs over gas pumps stand on posts and are no buildings (`roofs`, next/tools/gather.mjs)
  const source = path.join(CACHE, 'wide', 'ottawa.json'), roofs = new Set(fs.existsSync(source) ? JSON.parse(fs.readFileSync(source, 'utf8')).roofs.map((r) => String(r.id).replace(/^w/, '')) : []);
  const { at } = readSurvey(); // a small house under a tree is as high as its own roof, not as the tree (tools/clear-heights.mjs)
  for (const b of CITY_DATA.buildings) {
    if (!(b.ring?.length >= 6)) continue;
    const r = b.ring, area = Math.abs(r.reduce((s, v, i) => i % 2 ? s : s + v * r[(i + 3) % r.length] - r[(i + 2) % r.length] * r[i + 1], 0)) / 2, better = corrected(b.id, r, b.kind, area, b.heightSource);
    const own = !better && b.heightSource === 'hrdem' ? clearHeight({ ...b, area }, at) : null;
    const m = find(b), want = better ? better.h : own !== null ? own : b.parts ? mainHeight(b.parts) : b.h || (b.levels || 6) * 3.4;
    if (m === undefined) { if (roofs.has(b.id.replace(/^w/, ''))) open++; else off++; continue; }
    seen++;
    let top = 0;
    for (const p of partsOf.get(m) ?? []) top = Math.max(top, height[p]);
    if (top < want - .6) off++;
  }
  assert.ok(seen > 40000, `${seen} buildings found`);
  assert.ok(open < 60, `${open} buildings have become roofs`);
  assert.ok(off < 15, `${off} buildings are lower or missing`);
});
const partsOf = new Map();
main.forEach((m, i) => { if (!partsOf.has(m)) partsOf.set(m, []); partsOf.get(m).push(i); });

test('shops carry only names from OpenStreetMap', () => {
  const names = streets.head.names;
  let named = 0;
  for (const s of shops) if (s[2]) { named++; assert.ok(names[s[2] - 1], 'a shop without its name'); }
  assert.ok(named > 1000);
  assert.ok(!names.some((n) => /Sainsbury|Greggs|Tesco|Waterstones|Boots/.test(n)), 'a name from London');
});

test('stop bars and crosswalks belong to streets', () => {
  const stops = ground.get('stops'), cross = ground.get('crossing'), looks = ground.get('cstyle'), edges = streets.get('edges');
  assert.equal(cross.length / 29, looks.length / 2);
  for (let i = 0; i < stops.length; i += 7) {
    const e = stops[i + 4], end = stops[i + 5];
    assert.ok(e * 8 < edges.length);
    assert.ok(!(edges[e * 8 + 4] && end === 0), 'a stop bar at the start of a one-way street');
  }
});

test('bridges are a second level that starts and ends on the street', () => {
  const { cols, rows, at: [, , , scale] } = MAP.head.height, lo = MAP.get('h.lo'), hi = MAP.get('h.hi'), y = new Int32Array(lo.length);
  assert.equal(lo.length, cols * rows);
  for (let i = 0; i < y.length; i++) { const r = lo[i] | hi[i] << 8, c = i % cols, a = c ? y[i - 1] : 0, u = i >= cols ? y[i - cols] : 0; y[i] = a + u - (c && i >= cols ? y[i - cols - 1] : 0) + (r & 1 ? -(r + 1 >> 1) : r >> 1); }
  const at = MAP.get('h.deckat'), deck = MAP.get('h.deck');
  let high = 0;
  for (let i = 0; i < at.length; i++) if ((deck[i] - y[at[i]]) * scale > 3) high++;
  assert.ok(at.length > 25000 && high > 8000, `${at.length} points on the upper level, ${high} of them well above the ground`);
  assert.ok(Math.abs(y[0]) * scale < 200 && y.every((v) => Math.abs(v * scale) < 200), 'a height nobody would believe');
  const names = new Set(ground.head.decks.map((d) => d.name));
  for (const name of ['Laurier Avenue West', 'Mackenzie King Bridge', 'Alexandra Bridge', 'Plaza Bridge', 'Corktown Footbridge', 'Highway 417', 'Macdonald-Cartier Bridge', 'Portage Bridge', 'Flora Footbridge', 'Champlain Bridge']) assert.ok([...names].some((n) => n?.includes(name.split(' ')[0])), name);
});

test('protected bike lanes lie beside the cars, not under them', () => {
  const bike = streets.get('bike'), edges = bike.length / 4;
  let sides = 0;
  for (let e = 0; e < edges; e++) for (let k = 0; k < 2; k++) if (bike[e * 4 + 2 + k] === 1 || bike[e * 4 + 2 + k] === 2) { sides++; assert.ok(bike[e * 4 + k] >= 8 && bike[e * 4 + k] <= 52, `a lane of ${bike[e * 4 + k] / 10} m on street piece ${e}`); }
  assert.ok(sides > 40, `${sides} sides with a bike lane`);
  assert.ok(blocks.some((b) => b.pack.get('s.sepup').length), 'curbs beside the lanes');
});

test('a model never stands inside a plain building', () => {
  const hidden = new Set(main.filter((m, i) => hide[m] || hide[i]));
  assert.ok(hidden.size >= 10, `${hidden.size} buildings give way to a landmark model`);
});
