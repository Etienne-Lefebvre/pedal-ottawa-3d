// The buildings that are newer than the height survey (js/newer-buildings.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { NEWER, OUTLINES, RISEN, assumedHeight, corrected, risenBuildings, wholeOutline } from '../js/newer-buildings.js';
test('every corrected height says where it comes from', () => {
  for (const [id, n] of Object.entries(NEWER)) { assert.match(id, /^[wr]\d+$/); assert.ok(n.storeys >= 1 && n.storeys < 60, id); assert.match(n.source, /^(https:\/\/.+|f \w{16,}|c .+\.jpg|OpenStreetMap, building:levels|the federal height survey)$/, id); assert.ok(n.what, id); if (n.h) assert.ok(n.h / n.storeys > 2.6 && n.h / n.storeys < (n.parts || n.storeys === 1 ? 6.5 : 4.5), id); for (const p of n.parts || []) assert.ok(p.r.length >= 6 && p.p.length && p.p[0][0] <= Math.max(n.h, 19.5), id); }
});
test('an outline gets the corner the map leaves out, and a changed map is noticed', () => {
  const [out, put] = OUTLINES.w68588553, rest = [0, 0, 5, 5], ring = [...out.slice(4), ...rest, ...out.slice(0, 4)]; assert.deepEqual(wholeOutline('w68588553', ring), [...put, ...rest]); assert.equal(wholeOutline('w1', rest), rest); assert.throws(() => wholeOutline('w68588553', rest));
});
test('a tower on its base: the pieces stand on each other and stay inside the outline', () => {
  const ring = [-82.9, 244, -70.5, 265.6, -123.2, 295.4, -135.5, 273.7], c = corrected('w1144573701', ring, 'apartments', 1507, 'default'); assert.equal(c.levels, 27); assert.equal(c.parts.length, 2); assert.equal(c.parts[0].y, 0); assert.equal(c.parts[1].y, c.parts[0].p[0][0]); assert.equal(c.parts[1].p[0][0], c.h);
  assert.deepEqual(c.parts[0].r, [-70.5, 265.6, -123.2, 295.4, -135.5, 273.7, -82.9, 244]); for (let i = 0; i < 8; i += 2) { assert.ok(c.parts[1].r[i] > -135.5 && c.parts[1].r[i] < -70.5); assert.ok(c.parts[1].r[i + 1] > 244 && c.parts[1].r[i + 1] < 295.4); }
});
test('a building that stands but is mapped as a building site gets its outline from the map and its height from the photograph', () => {
  const at = (lon, lat) => [lon * 10, lat * 10], g = [[0, 0], [1, 0], [1, 1], [0, 0]].map(([lon, lat]) => ({ lon, lat })), site = { type: 'way', id: 1271833261, tags: { building: 'construction', name: 'Ādisōke' }, geometry: g };
  const [b, ...rest] = risenBuildings([site, { ...site, id: 5 }], at, new Set()); assert.equal(rest.length, 0); assert.deepEqual(b.ring, [0, 0, 10, 0, 10, 10]); assert.equal(b.h, RISEN.w1271833261.h); assert.equal(b.name, 'Ādisōke'); assert.deepEqual(risenBuildings([site], at, new Set(['w1271833261'])), []);
  const garage = { type: 'relation', id: 19545068, tags: {}, members: [{ role: 'outer', geometry: g }, { role: 'inner', geometry: g }] }; assert.deepEqual(risenBuildings([garage], at, new Set())[0].holes, [[0, 0, 10, 0, 10, 10]]);
  for (const [id, n] of Object.entries(RISEN)) { assert.match(n.source, /^(c .+\.jpg|f \w{16,})$/, id); for (const p of n.parts || []) for (const [a] of p.p) assert.ok(a > (p.y || 0) && a <= n.h, id); }
});
test('heights nobody knows follow what the map calls the building; measured ones stay', () => {
  assert.equal(corrected('w1', [0, 0, 9, 0, 9, 9], 'detached', 150, 'hrdem'), null); assert.equal(corrected('w1', [0, 0, 9, 0, 9, 9], 'detached', 150, 'default').h, 7.5); assert.equal(assumedHeight('garage', 20), 3); assert.equal(assumedHeight('train_station', 400), 5.5); assert.equal(assumedHeight('apartments', 1000), 14);
});
test('a new tower drawn on the map with its parts keeps them', () => {
  assert.equal(corrected('w1', [0, 0, 30, 0, 30, 30], 'apartments', 900, 'default', true), null); assert.equal(corrected('w1', [0, 0, 30, 0, 30, 30], 'apartments', 900, 'default').h, 14);
});
