// The buildings described from photographs (js/seen-walls.js): every line can be read, names its photo, and reaches the ride's map.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { SEEN } from '../js/seen-walls.js'; import { SURFACES, faces, lookOf } from '../js/look.js'; import { HOUSES, houseLook } from '../js/seen-houses.js'; import { HERITAGE } from '../js/heritage-houses.js'; import { houseWalls } from '../next/tools/houses.mjs';

test('every description can be read, and says which photo it comes from', () => {
  assert.ok(SEEN.size > 20); for (const [id, s] of SEEN) { assert.match(id, /^[wr]\d+([-_]\d+)?$/); const o = lookOf(s.look); assert.ok(o.surface in SURFACES, id); assert.match(s.source, /^(k \d+|c .+|f \w{16,}|r (60|262)_\d+|https:\/\/.+)$/, `${id}: ${s.source}`); if (o.up) assert.ok(o.up[0] > 1, `${id}: up${o.up[0]} is the whole wall: a number is the first storey of the other surface`); if (o.levels) assert.ok(o.levels >= 1 && o.levels < 60, id); if (o.bay && o.win) assert.ok(o.win[0] <= o.bay + 4, `${id}: windows wider than what they stand in`); }
});
test('every house names its photo, and none is described twice', () => {
  assert.ok(HOUSES.size > 1000); for (const [id, h] of HOUSES) { assert.match(id, /^[wr]\d+([-_]\d+)?$/); assert.ok(lookOf(h.look).house, id); assert.match(h.source, /^(k|r (60|262)_)\s?\d+$/); }
  const text = fs.readFileSync(new URL('../js/seen-houses.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^([wr]\d+\S*) \S+ \d+$/gm)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const her = HERITAGE.map(q => q[0]); assert.equal(new Set(her).size, her.length); assert.equal(HOUSES.size, ids.length + her.length, 'a house of the register needs no line in seen-houses.js'); assert.deepEqual(ids.filter(i => SEEN.has(i)), [], 'described in seen-walls.js, so the line in seen-houses.js does nothing');
});
test('a house takes its wall from its photo, then from the house it is built against; buildings that were looked up keep theirs', () => {
  const id = [...HOUSES.keys()][0], box = x => [x, 0, x + 6, 9], ring = x => [x, 0, x + 6, 0, x + 6, 9, x, 9], b = (id, x, free = true) => ({ id, x: x + 3, z: 4, h: 8, area: 54, box: box(x), ring: ring(x), free, open: free }), out = houseWalls([b(id, 0), b('w1', 6), b('w2', 12, false), b('w3', 60)], () => .5);
  assert.equal(out.get(id).how, 'photo'); assert.equal(out.get('w1').how, 'twin'); assert.equal(out.get('w1').look, HOUSES.get(id).look); assert.ok(!out.has('w2') && !out.has('w3'));
});
test('a word that is not known is an error, not a silent guess', () => { assert.throws(() => lookOf('brick:7c5a4e wobbly')); assert.throws(() => lookOf('wood:7c5a4e')); assert.throws(() => lookOf('brick:red')); assert.throws(() => lookOf('brick:7c5a4e blank:up')); });
test('the code of a house says what it is built of, its porch and its paint', () => {
  const o = lookOf(houseLook('r/W2+g', 'arch')); assert.equal(o.surface, 'brick'); assert.equal(o.up[1], 'siding'); assert.equal(o.porches, 2); assert.equal(o.wide, true); assert.equal(o.heads, 'arch'); assert.ok(o.paint >= 0); assert.equal(lookOf(houseLook('r')).porches, undefined); assert.equal(lookOf(houseLook('s0')).porches, 0); assert.throws(() => houseLook('r3')); assert.throws(() => houseLook('x'));
});
test('a wall knows which way it faces', () => { assert.ok(faces([0], 0, -1)); assert.ok(faces([90], 1, 0)); assert.ok(faces([180], 0, 1)); assert.ok(!faces([0, 90], -1, 0)); assert.ok(faces([45], .5, -.87)); });
test('the ride knows the descriptions', () => {
  const file = fs.readFileSync(new URL('../next/data/map.z', import.meta.url)), raw = zlib.gunzipSync(file), n = raw.readUInt32LE(4), head = JSON.parse(raw.subarray(8, 8 + n).toString('utf8')), looks = head.s.looks; assert.ok(Array.isArray(looks)); const words = new Set([...SEEN.values(), ...HOUSES.values()].map(s => s.look)); assert.equal(looks.length, new Set(looks).size); /* (next/tools/split.mjs adds what the Heritage Register says of storeys, dormers and bays) */ for (const l of looks) assert.ok(words.has(l) || words.has(l.replace(/( L\d)?( dormer:\w)?( crossgable)?$/, '')), `next/data is older than js/seen-walls.js: run node next/tools/split.mjs (${l})`);
  const plain = new Set(looks.map(l => words.has(l) ? l : l.replace(/( L\d)?( dormer:\w)?( crossgable)?$/, ''))); assert.ok(plain.size > words.size * .9, `only ${plain.size} of ${words.size} descriptions are on the map`);
});
test('the sides of a building can have words of their own', () => {
  const o = lookOf('glass:94a5a5 L32 grid bal:xx low2:stone-dedad0 / ends brick:a4896c b3.2 / ne.sw concrete:cccccc bands'), [[a, x], [b, y]] = o.sides;
  assert.equal(o.surface, 'glass'); assert.equal(a, null); assert.equal(x.surface, 'brick'); assert.equal(x.levels, 32); assert.deepEqual(x.low, o.low); assert.equal(x.bal, undefined); assert.deepEqual(b, [45, 225]); assert.equal(y.kind, 'bands');
  assert.throws(() => lookOf('glass:94a5a5 / up brick:a4896c')); assert.throws(() => lookOf('glass:94a5a5 / ends wobbly'));
});
