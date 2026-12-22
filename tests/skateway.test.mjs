import assert from 'node:assert/strict';
import test from 'node:test';
import { waterAt } from '../js/city-config.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';

const { skateway, stairs, huts, rinks } = CITY_DATA.winter;
const middle = (ring) => { let x = 0, z = 0; for (let i = 0; i < ring.length; i += 2) { x += ring[i]; z += ring[i + 1]; } return [x / (ring.length / 2), z / (ring.length / 2)]; };

test('the skateway lies on the canal', () => {
  assert.equal(skateway.length, 1);
  const [ring] = skateway;
  let wet = 0;
  for (let i = 0; i < ring.length; i += 2) if (waterAt(ring[i], ring[i + 1])) wet++;
  assert.ok(wet / (ring.length / 2) > 0.9, `${wet} of ${ring.length / 2} points on the water`);
});

test('every stair leads from the bank to the ice', () => {
  assert.ok(stairs.length >= 8);
  for (const { name, pts } of stairs) assert.notEqual(waterAt(pts[0], pts[1]), waterAt(pts[2], pts[3]), `${name || 'unnamed'} stairs`);
  assert.ok(stairs.some((s) => s.name === 'Queen') && stairs.some((s) => s.name === 'Lisgar'));
});

test('what stands there in winter only is neither a building nor a path of the rest of the year', () => {
  assert.ok(huts.length > 0 && rinks.length > 0);
  for (const ring of huts) {
    const [x, z] = middle(ring);
    assert.ok(!CITY_DATA.buildings.some((b) => { const [bx, bz] = middle(b.ring); return Math.hypot(bx - x, bz - z) < 3; }));
  }
  assert.ok(!CITY_DATA.roads.some((r) => / Stairs$/.test(r.name || '') && /Queen|Lisgar|Waverley|Delaware|Argyle|Hawthorne|Somerset/.test(r.name)));
});
