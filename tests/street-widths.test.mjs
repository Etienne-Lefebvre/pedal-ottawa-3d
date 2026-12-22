import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_BOUNDS, worldToLonLat } from '../js/ottawa-frame.js';
import { cutAtFrame, simplifyWay } from '../tools/osm-geometry.mjs';
import { measureWidths } from '../tools/street-widths.mjs';

const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const street = (id, z, more = {}) => ({ id, kind: 'residential', lanes: 2, oneway: false, pts: [[0, z], [60, z]], ...more });

test('a street is as wide as the gap between its sidewalks', () => {
  const way = street(1, 0);
  assert.deepEqual(measureWidths([way], [box(0, -6.5, 60, -4.5), box(0, 4, 60, 6)]), { measured: 1, usual: 0, unknown: 0 });
  assert.ok(Math.abs(way.width - 8.5) < 0.01);
});

test('a gap no street of that size could have is not taken for its width', () => {
  const way = street(1, 0);
  assert.deepEqual(measureWidths([way], [box(0, -22, 60, -20), box(0, 20, 60, 22)]), { measured: 0, usual: 0, unknown: 1 });
  assert.equal(way.width, undefined);
});

test('a street without sidewalks takes the usual width of its kind', () => {
  const ways = [0, 100, 200].map((z, i) => street(i, z)), bare = street(9, 400);
  const rings = [0, 100, 200].flatMap((z) => [box(0, z - 6, 60, z - 4.5), box(0, z + 4.5, 60, z + 6)]);
  assert.deepEqual(measureWidths([...ways, bare], rings), { measured: 3, usual: 1, unknown: 0 });
  assert.ok(Math.abs(bare.width - 9) < 0.01);
});

test('a way is cut where it leaves the map', () => {
  const [x0, , x1] = WORLD_BOUNDS, cuts = new Map();
  const geometry = [[x0 + 50, 0], [x1 + 500, 0]].map(([x, z]) => { const p = worldToLonLat(x, z); return { lat: p.lat, lon: p.lon }; });
  const [piece, ...rest] = cutAtFrame({ type: 'way', id: 7, nodes: [1, 2], geometry, tags: {} }, cuts);
  assert.equal(rest.length, 0);
  assert.ok(Math.abs(piece.pts.at(-1)[0] - x1) < 0.01);
  assert.equal(piece.nodes[0], 1);
  assert.deepEqual([cuts.get(piece.nodes[1]).a, cuts.get(piece.nodes[1]).b], [1, 2]);
});

test('a loop keeps its shape when simplified', () => {
  const loop = box(0, 0, 20, 10);
  assert.deepEqual(simplifyWay([[0, 0], [10, 0], ...loop.slice(1)], 0.5), loop);
});
