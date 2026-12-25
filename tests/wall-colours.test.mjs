import assert from 'node:assert/strict';
import test from 'node:test';
import { BLANK, BRICK, CONDO, GLASS, GRANITE, HOMES, STONE, wallsOf } from '../js/wall-colours.js';
import { KNOWN_WALLS, KNOWN_FARTHER } from '../js/known-walls.js';
import { BALCONY, balconyBays, balconyStoreys } from '../js/balconies.js';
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
  const styles = (kind, height, more) => Array.from({ length: 100 }, (_, i) => wallsOf({ kind, ...more }, height, 1500, always(i / 100)).style);
  const share = (list, style) => list.filter((s) => s === style).length;
  assert.equal(share(styles('office', 60), GLASS), 40);
  assert.ok(styles('office', 60).every((s) => s >= GLASS));
  assert.ok(styles('apartments', 45).every((s) => s === HOMES || s === CONDO));
  assert.equal(share(styles('apartments', 45, { heightSource: 'building:levels', levels: 14 }), CONDO), 100);
  // the colours mapped in Ottawa reach the walls
  assert.ok(CITY_DATA.buildings.filter((b) => b.colour).length > 35);
});

test('the buildings that were looked up exist, and say where that came from', () => {
  const ids = new Set(CITY_DATA.buildings.flatMap((b) => [b.id, b.osmId]));
  assert.ok(KNOWN_WALLS.size > 175);
  for (const [id, look] of KNOWN_WALLS) {
    assert.ok(ids.has(id), `${id} is not in the data`);
    assert.match(look.source, /^https:\/\/\S+$/, id);
    if (look.shops) assert.ok(CITY_DATA.roads.some((r) => r.name === look.shops), `${id}: ${look.shops} is a street`);
    if (look.levels) assert.ok(look.levels >= 1 && look.levels < 8, `${id}: ${look.levels} storeys`);
    const { style, colour } = wallsOf({ id, kind: 'yes', material: 'wood' }, 40, 900, always());
    assert.ok(Number.isInteger(style) && style >= 0 && style <= BLANK, id);
    assert.ok(style === GLASS ? look.glass >= 3 && look.glass <= 5 : colour === null || Number.isInteger(colour), id);
  }
});

test('the sights beyond the centre have walls of their own, and say where that came from', () => {
  for (const [id, look] of KNOWN_FARTHER) {
    assert.ok(!KNOWN_WALLS.has(id), `${id} is in both tables`);
    assert.match(look.source, /^https:\/\/\S+$/, id);
    const { style, colour } = wallsOf({ id, kind: 'yes', material: 'wood' }, 20, 900, always());
    assert.ok(Number.isInteger(style) && style >= 0 && style <= BLANK, id);
    assert.ok(style === GLASS ? look.glass >= 3 && look.glass <= 5 : Number.isInteger(colour), id);
  }
});

test('balconies fit between the corners of a wall, on whole storeys above the ground floor', () => {
  for (const width of [3, 7.4, 13.1, 24, 61.7]) {
    const bays = balconyBays(width, 3.3);
    bays.forEach(([from, to], i) => {
      assert.ok(from > BALCONY.pier + 1 && to < width - BALCONY.pier - 1 && to - from < 9);
      if (i) assert.ok(from - bays[i - 1][1] > 4);
    });
    assert.equal(bays.length > 0, width > 10);
  }
  assert.deepEqual(balconyStoreys(14.5, 2.9), [1, 2, 3, 4]);
  assert.deepEqual(balconyStoreys(4, 2.9), []);
});
