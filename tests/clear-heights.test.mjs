// Small buildings under trees or beside towers: tools/clear-heights.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellsOver, clearHeight } from '../tools/clear-heights.mjs';

const ring = [0, 0, 8, 0, 8, 12, 0, 12], house = { ring, kind: 'detached', area: 96 };

test('a house under a tree gets the height it has beside the tree', () => {
  const h = clearHeight({ ...house, h: 19 }, (x) => (x < 3 ? 8 : 19)); assert.ok(h >= 7.5 && h <= 8.5, `${h}`);
});

test('a tall house stays tall', () => {
  assert.equal(clearHeight({ ...house, h: 14.2 }, () => 14), null);
  assert.equal(clearHeight({ ...house, h: 11 }, (x) => (x < 3 ? 5 : 11)), null);
});

test('a house wholly under trees is not a tower', () => {
  assert.ok(clearHeight({ ...house, h: 23.4 }, () => 22) <= 10);
});

test('the storeys on the map count where it has them', () => {
  assert.equal(clearHeight({ ring, kind: 'commercial', area: 166, h: 40.5, levels: 2 }, (x) => 7 + x * 4), 7.4);
  assert.equal(clearHeight({ ring, kind: 'yes', area: 39, h: 70, levels: 22 }, () => 70), null);
});

test('a garage under a maple is a garage', () => {
  assert.ok(clearHeight({ ring: [0, 0, 6, 0, 6, 6, 0, 6], kind: 'garage', area: 36, h: 12 }, () => 11) <= 3.6);
  assert.equal(clearHeight({ ring: [0, 0, 6, 0, 6, 6, 0, 6], kind: 'garage', area: 36, h: 3.2 }, () => 3.2), null);
});

test('a large building is left alone', () => {
  assert.equal(clearHeight({ ring: [0, 0, 40, 0, 40, 40, 0, 40], kind: 'yes', area: 1600, h: 50 }, (x) => x), null);
  assert.equal(cellsOver([0, 0, 2, 0, 2, 2, 0, 2], () => 5).length, 4);
});
