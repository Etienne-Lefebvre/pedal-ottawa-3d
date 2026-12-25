// The buildings described from photographs (js/seen-walls.js): every line can be read, names its photo, and reaches the ride's map.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { SEEN } from '../js/seen-walls.js'; import { SURFACES, faces, lookOf } from '../js/look.js';

test('every description can be read, and says which photo it comes from', () => {
  assert.ok(SEEN.size > 20); for (const [id, s] of SEEN) { assert.match(id, /^[wr]\d+([-_]\d+)?$/); const o = lookOf(s.look); assert.ok(o.surface in SURFACES, id); assert.match(s.source, /^(k \d+|c .+|https:\/\/.+)$/, `${id}: ${s.source}`); if (o.levels) assert.ok(o.levels >= 1 && o.levels < 60, id); if (o.bay && o.win) assert.ok(o.win[0] <= o.bay + 4, `${id}: windows wider than what they stand in`); }
});
test('a word that is not known is an error, not a silent guess', () => { assert.throws(() => lookOf('brick:7c5a4e wobbly')); assert.throws(() => lookOf('wood:7c5a4e')); assert.throws(() => lookOf('brick:red')); assert.throws(() => lookOf('brick:7c5a4e blank:up')); });
test('a wall knows which way it faces', () => { assert.ok(faces([0], 0, -1)); assert.ok(faces([90], 1, 0)); assert.ok(faces([180], 0, 1)); assert.ok(!faces([0, 90], -1, 0)); assert.ok(faces([45], .5, -.87)); });
test('the ride knows the descriptions', () => {
  const file = fs.readFileSync(new URL('../next/data/map.z', import.meta.url)), raw = zlib.gunzipSync(file), n = raw.readUInt32LE(4), head = JSON.parse(raw.subarray(8, 8 + n).toString('utf8')), looks = head.s.looks; assert.ok(Array.isArray(looks)); const words = new Set([...SEEN.values()].map(s => s.look)); assert.equal(looks.length, new Set(looks).size); for (const l of looks) assert.ok(words.has(l), `next/data is older than js/seen-walls.js: run node next/tools/split.mjs (${l})`);
  assert.ok(looks.length > words.size * .9, `only ${looks.length} of ${words.size} descriptions are on the map`);
});
