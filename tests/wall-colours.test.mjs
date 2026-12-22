import assert from 'node:assert/strict';
import test from 'node:test';
import { BRICK, GLASS, GRANITE, STONE, wallsOf } from '../js/wall-colours.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';

const always = (...n) => () => n.shift() ?? 0.5;
const red = (c) => c !== null && (c >> 16) > 1.5 * ((c >> 8) & 255) && ((c >> 8) & 255) > (c & 255);

test('mapped materials and colours come first', () => {
  assert.equal(wallsOf({ kind: 'yes', material: 'granite' }, 20, 900, always()).style, GRANITE);
  assert.deepEqual(wallsOf({ kind: 'hotel', material: 'stone', colour: '#EEDFCC' }, 40, 900, always()), { style: STONE, colour: 0xeedfcc });
  assert.equal(wallsOf({ kind: 'office', material: 'glass', colour: 'red' }, 40, 900, always()).style, GLASS);
  const brick = wallsOf({ kind: 'apartments', material: 'brick', colour: 'red' }, 30, 900, always());
  assert.ok(brick.style === BRICK && red(brick.colour));
});

test('most small buildings are red brick, and towers of offices are not', () => {
  let n = 0;
  for (let i = 0; i < 100; i++) { const w = wallsOf({ kind: 'house' }, 9, 120, always(i / 100, (i * 0.37) % 1)); if (w.style === BRICK && red(w.colour)) n++; }
  assert.equal(n, 80);
  assert.equal(wallsOf({ kind: 'office' }, 60, 1500, always()).style, GLASS);
  // the colours mapped in Ottawa reach the walls
  assert.ok(CITY_DATA.buildings.filter((b) => b.colour).length > 35);
});
