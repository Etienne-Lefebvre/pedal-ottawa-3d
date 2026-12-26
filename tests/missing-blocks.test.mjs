// Towers the fitted shapes leave out (tools/missing-blocks.mjs), on a made-up building of 60 by 40 metres
import test from 'node:test'; import assert from 'node:assert/strict'; import { missingBlocks } from '../tools/missing-blocks.mjs'; import { pairs, signedArea } from '../js/building-shapes.js';
const ring = [0, 0, 60, 0, 60, 40, 0, 40], building = { ring, h: 6 }, over = (x, z, tower) => (x > 0 && x < 60 && z > 0 && z < 40 ? tower(x, z) : 0), area = p => Math.abs(signedArea(pairs(p.r)));
const tower = (x, z) => over(x, z, (a, b) => (a > 20 && a < 44 && b > 10 && b < 30 ? 50 + Math.sin(a * 3) * Math.cos(b * 2) * 1.5 : 6));
test('a tower with an uneven roof gets a block on the base it stands on', () => {
  const [p, ...more] = missingBlocks(building, tower); assert.equal(more.length, 0); assert.ok(Math.abs(area(p) - 480) < 60, area(p)); assert.equal(p.y, 6); assert.ok(Math.abs(p.p[0][0] - 50) < 1.5);
});
test('nothing where the building has the tower already, or another building does', () => {
  assert.deepEqual(missingBlocks({ ...building, parts: [{ r: ring, p: [[6, 0, 0]] }, { r: [20, 10, 44, 10, 44, 30, 20, 30], y: 6, p: [[50, 0, 0]] }] }, tower), []); assert.deepEqual(missingBlocks(building, tower, (x, z) => tower(x, z)), []);
});
test('no block for a tree, and none where the building is newer than the survey', () => {
  assert.deepEqual(missingBlocks(building, (x, z) => over(x, z, (a, b) => (Math.hypot(a - 30, b - 20) < 12 ? 18 + Math.sin(a * 5) * 4 + Math.cos(b * 4) * 3 : 6))), []); assert.deepEqual(missingBlocks({ ...building, h: 30 }, (x, z) => (x > 40 ? 45 : 0)), []);
});
