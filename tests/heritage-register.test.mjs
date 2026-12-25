// The City's Heritage Register (tools/heritage-register.mjs, js/heritage-houses.js): addresses and places lead to the right building, and every house can be read.
import test from 'node:test'; import assert from 'node:assert/strict'; import { address, distance, meant } from '../tools/heritage-register.mjs'; import { HERITAGE } from '../js/heritage-houses.js'; import { HOUSES, houseLook } from '../js/seen-houses.js'; import { lookOf } from '../js/look.js';
const box = (x, z, w = 8) => [x, z, x + w, z, x + w, z + 10, x, z + 10], house = (id, x, text) => ({ id, ring: box(x, 0), ...address(text) });
test('an address is read in English and French', () => {
  assert.deepEqual(address("554-564, rue O'Connor St"), { numbers: [554, 564], street: 'oconnor' }); assert.deepEqual(address('6, rue Somerset St O/W'), { numbers: [6], street: 'somerset' }); assert.deepEqual(address('75, av Fourth Ave'), address('75 Fourth Avenue')); assert.deepEqual(address(null), { numbers: [], street: '' });
});
test('an outline knows how far a point is', () => { assert.equal(distance(box(0, 0), 4, 5), 0); assert.equal(distance(box(0, 0), 11, 5), 3); });
test('an entry means the houses with its address, else the outline it lies in', () => {
  const row = [house('a', 0, '10 Frank Street'), house('b', 8, '12 Frank Street'), house('c', 16, '14 Frank Street'), house('d', 40, '')], ids = (e) => meant(e, row).map((b) => b.id).sort().join('');
  assert.equal(ids({ x: 4, z: 5, address: '10-14, rue Frank St' }), 'abc'); assert.equal(ids({ x: 4, z: 5, address: '12, rue Frank St' }), 'b'); assert.equal(ids({ x: 44, z: 5, address: '99, rue Lewis St' }), 'd'); assert.equal(ids({ x: 53, z: 5, address: '' }), 'd'); assert.equal(ids({ x: 80, z: 5, address: '' }), '');
});
test('every house of the register can be read and is used', () => {
  assert.ok(HERITAGE.length > 500); for (const [id, code, heads, entry] of HERITAGE) { assert.match(entry, /^(60|262)_\d+$/); const o = lookOf(houseLook(code, heads)); assert.ok(o.house, id); if (o.wide || o.peak || o.paint !== undefined) assert.ok(o.porches >= 0, `${id}: ${code}`); assert.equal(HOUSES.get(id).source, 'r ' + entry); }
});
