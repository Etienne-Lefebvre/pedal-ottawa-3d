import assert from 'node:assert/strict';
import test from 'node:test';
import { outgrown } from '../tools/shape-buildings.mjs';
import { roofLimit } from '../tools/survey-heights.mjs';

const ring = [[0, 0], [20, 0], [20, 20], [0, 20]], city = () => 10;
const crowns = (x, z) => 14 + 3 * Math.sin(x * 1.7) + 3 * Math.cos(z * 2.1);

test('tree crowns over a low roof are cut off, a newer roof is not', () => {
  assert.equal(roofLimit({ ring }, crowns, city), 10);
  assert.equal(roofLimit({ ring }, (x) => (x < 3 ? 15 : 9), city), 10); // (a small part of it)
  assert.equal(roofLimit({ ring }, () => 16, city), Infinity);
  assert.equal(roofLimit({ ring }, (x, z) => crowns(x, z) + 40, city), Infinity); // no tree is that tall
  assert.equal(roofLimit({ ring, kind: 'garage' }, () => 16, city), 10);
  assert.equal(roofLimit({ ring }, () => 16, () => 0), Infinity); // (the City has nothing there)
});

test('a building far lower than its storeys is newer than the survey', () => {
  assert.ok(outgrown(26, 14)); assert.ok(outgrown(12, 9));
  assert.ok(!outgrown(9, 18.2)); assert.ok(!outgrown(2, 2.5)); assert.ok(!outgrown(0, 3));
});
