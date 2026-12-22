import assert from 'node:assert/strict';
import test from 'node:test';
import { SEPARATOR, carLanes, layBikeLanes, outside, streetClipper } from '../tools/bike-lanes.mjs';
import { measureWidths } from '../tools/street-widths.mjs';

const street = (more = {}) => ({ kind: 'secondary', width: 14, pts: [0, 0, 100, 0], ...more });
const track = (z, more = {}) => ({ kind: 'cycleway', width: 2, pts: [0, z, 100, z], ...more });

test('a separator keeps clear of the gaps and stays inside its track', () => {
  assert.deepEqual(outside(50, [[20, 30]]), [[0, 20], [30, 50]]);
  assert.deepEqual(outside(50, [[-5, 3], [2, 10], [48, 70]]), [[10, 48]]);
  assert.deepEqual(outside(50, [[60, 70]]), [[0, 50]], 'a gap past the end');
  assert.deepEqual(outside(50, [[3, 50]]), [], 'pieces too short to stand a curb on');
});

test('a track inside the curbs is separated from the traffic and takes room from it', () => {
  const road = street(), lane = track(6); // z is south, so this one is on the right of a street drawn eastwards
  layBikeLanes([road, lane]);
  assert.equal(lane.street, true);
  assert.deepEqual(lane.sep, [[2, 98, -1]], 'on its left, open at both ends');
  assert.deepEqual(road.bike, [0, Math.round((7 - 5 + SEPARATOR) * 10) / 10]);
});

test('a separator opens at side streets, driveways and crosswalks', () => {
  const side = street({ kind: 'residential', width: 8, pts: [50, -40, 50, 40] }), lane = track(6);
  layBikeLanes([street(), lane, side], [{ pts: [80, -8, 80, 8], half: 1.5 }]);
  assert.equal(lane.sep.length, 3);
  for (const [a, b] of lane.sep) assert.ok(b < 46 || (a > 54 && b < 79) || a > 81, `${a} to ${b}`);
});

test('a pathway beside the street gets no separator', () => {
  const road = street(), path = track(12);
  layBikeLanes([road, path]);
  assert.ok(!path.street && !path.sep && !road.bike);
});

test('cars keep out of the bike lanes', () => {
  for (const [width, lanes, dir, bike] of [[14, 2, 0, [2.5, 2.5]], [11, 2, 1, [3.9, 0]], [11, 2, -1, [3.9, 0]], [18, 4, 0, [0, 2.5]]]) {
    const [along, against] = carLanes({ width, lanes, dir, bike });
    assert.ok(dir > 0 ? !against.length : dir < 0 ? !along.length : along.length && against.length);
    for (const o of [...along, ...against.map((v) => -v)]) {
      assert.ok(o - 1 >= bike[0] - width / 2 && o + 1 <= width / 2 - bike[1], `a car ${o} m from the centreline of ${width} m`);
    }
  }
});

test('crosswalks are cut at the curbs', () => {
  const [piece, ...rest] = streetClipper([street({ width: 10 })])([50, -12, 50, 12]);
  assert.equal(rest.length, 0);
  assert.ok(Math.abs(piece[1] + 5) < 0.3 && Math.abs(piece.at(-1) - 5) < 0.3, `${piece}`);
});

test('a street without sidewalks takes the width of its own measured blocks first', () => {
  const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  const way = (id, name, z) => ({ id, name, kind: 'residential', lanes: 2, oneway: false, pts: [[0, z], [60, z]] });
  const curbs = (z, half) => [box(0, z - half - 1.5, 60, z - half), box(0, z + half, 60, z + half + 1.5)];
  const ways = [way(1, 'Wide', 0), way(2, 'Narrow', 100), way(3, 'Narrow', 200), way(4, 'Wide', 400)];
  measureWidths(ways, [...curbs(0, 5.5), ...curbs(100, 4), ...curbs(200, 4)]);
  assert.ok(Math.abs(ways[3].width - 11) < 0.01, `${ways[3].width}`);
});
