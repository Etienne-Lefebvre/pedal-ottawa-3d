import assert from 'node:assert/strict';
import test from 'node:test';
import { cutRings, isFlat, joinRings, pairs, roofAt, roofFaces, signedArea, toPolygons, toRings, wallTop } from '../js/building-shapes.js';

const area = (rings) => rings.reduce((s, r) => s + signedArea(r), 0);
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const square = [[0, 0], [10, 0], [10, 10], [0, 10]];

test('a cut keeps one side, through holes and concave outlines', () => {
  near(area(cutRings(toRings(square), 1, 0, -4)), 60);
  const ring = toRings(square, [[[3, 3], [7, 3], [7, 7], [3, 7]]]);
  near(area(ring), 84);
  const half = cutRings(ring, 1, 0, -5);
  near(area(half), 42);
  assert.equal(half.length, 1); // (the hole has become a notch)
  const u = toRings([[0, 0], [10, 0], [10, 10], [7, 10], [7, 3], [3, 3], [3, 10], [0, 10]]);
  const legs = cutRings(u, 0, 1, -5);
  near(area(legs), 30);
  assert.equal(toPolygons(legs).length, 2);
  // a cut along an edge or through a corner takes nothing away
  near(area(cutRings(toRings(square), 1, 0, 0)), 100, 0.01);
  near(area(cutRings(toRings(square), 1, 1, 0)), 100, 0.01);
  near(area(cutRings(toRings(square), 1, -1, 0)), 50, 0.01);
});

test('pieces of one roof join into one outline', () => {
  const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // four strips around a tower: an outline with a hole
  const around = joinRings([box(0, 0, 3, 10), box(7, 0, 10, 10), box(3, 0, 7, 3), box(3, 7, 7, 10)]);
  near(area(around), 84);
  assert.deepEqual(around.map((r) => r.length), [4, 4]);
  // an L, and two squares that only touch in a corner
  assert.deepEqual(joinRings([box(0, 0, 4, 10), box(4, 6, 10, 10)]).map((r) => r.length), [6]);
  assert.deepEqual(joinRings([box(0, 0, 4, 4), box(4, 4, 8, 8)]).map((r) => r.length), [4, 4]);
});

test('the lowest plane makes the roof, and its faces cover the outline once', () => {
  const r = [0, 0, 10, 0, 10, 6, 0, 6];
  const gable = { r, p: [[5, 0, 1], [11, 0, -1]] };
  near(roofAt(gable, 5, 3), 8); near(roofAt(gable, 5, 0), 5); near(roofAt(gable, 5, 6), 5);
  assert.deepEqual(roofFaces(gable).map((f) => Math.round(f.polygons.reduce((s, p) => s + signedArea(p.outline), 0))), [30, 30]);
  assert.deepEqual(wallTop(gable, 0, 0, 0, 6).map((p) => p.map((v) => Math.round(v * 10) / 10)), [[0, 5], [0.5, 8], [1, 5]]);
  assert.deepEqual(wallTop(gable, 0, 0, 10, 0), [[0, 5], [1, 5]]);
  const hip = { r, p: [...gable.p, [5, 1, 0], [15, -1, 0], [7, 0, 0]] };
  near(roofFaces(hip).reduce((s, f) => s + f.polygons.reduce((t, p) => t + signedArea(p.outline), 0), 0), 60);
  assert.equal(roofFaces(hip).length, 5);
  assert.equal(isFlat({ r, p: [[4, 0, 0]] }), true);
  assert.equal(isFlat(gable), false);
  assert.equal(roofFaces({ r, p: [[4, 0, 0], [4, 0, 0]] }).length, 1);
  assert.equal(pairs(r).length, 4);
});
