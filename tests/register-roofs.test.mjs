// The roofs of old houses: the kind comes from the City's Heritage Register (js/heritage-roofs.js), the measures from the federal survey (tools/register-roofs.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOFS } from '../js/heritage-roofs.js';
import { lookOf } from '../js/look.js';
import { inRings, pairs, roofAt, toRings } from '../js/building-shapes.js';
import { KINDS, kindOf, registeredRoof, registeredRoofs } from '../tools/register-roofs.mjs';

const ring = [[0, 0], [8, 0], [8, 12], [0, 12]], street = [4, 22]; // 8 m wide, 12 m deep, the street to the south
/** A roof as a 1 m survey sees it: averaged over a cell, and lower along the walls */
const seen = (roof) => (x, z) => { let s = 0; for (const a of [-0.4, 0, 0.4]) for (const b of [-0.4, 0, 0.4]) { const u = x + a, v = z + b; s += u > 0 && u < 8 && v > 0 && v < 12 ? roof(u, v) : 0; } return s / 9; };
const height = (parts, x, z) => Math.max(...parts.filter((p) => inRings(toRings(pairs(p.r)), x, z)).map((p) => roofAt(p, x, z)));

test('every line of the list is a kind of roof, with its storeys and dormers', () => {
  assert.ok(ROOFS.size > 2500);
  for (const [id, r] of ROOFS) { assert.match(id, /^[wr]\d+$/); assert.ok(r.kind in KINDS, `${id}: ${r.kind}`); assert.ok(r.storeys >= 0 && r.storeys <= 4, id); assert.match(r.dormer, /^[ghsbo]?$/, id); assert.equal(typeof r.bay, 'boolean'); }
});

test('a gable to the street comes back with its ridge towards the street and its eaves where they are', () => {
  const fit = registeredRoof({ ring, kind: 'G', storeys: 2.5, street, at: seen((x) => 6 + Math.min(x, 8 - x)) }), { parts } = fit;
  assert.equal(kindOf({ parts }), 'G');
  for (const z of [3, 6, 9]) { assert.ok(Math.abs(height(parts, 4, z) - 10) < 0.8, `ridge ${height(parts, 4, z)}`); assert.ok(Math.abs(height(parts, 0.5, z) - 6.5) < 0.8, `eaves ${height(parts, 0.5, z)}`); }
  assert.ok(fit.off < 0.5);
});

test('a hipped roof falls to all sides, and one with its top cut off is level there', () => {
  const hip = (x, z) => 6 + 0.75 * Math.min(x, 8 - x, z, 12 - z), at = seen(hip), whole = registeredRoof({ ring, kind: 'H', storeys: 2, street, at }).parts, cut = registeredRoof({ ring, kind: 'T', storeys: 2, street, at: seen((x, z) => Math.min(hip(x, z), 7.8)) }).parts;
  assert.equal(kindOf({ parts: whole }), 'H'); assert.equal(kindOf({ parts: cut }), 'T');
  assert.ok(height(whole, 4, 0.6) < height(whole, 4, 6) - 1.5); assert.ok(Math.abs(height(cut, 4, 5) - height(cut, 4, 7)) < 0.05);
});

test('a wall shared with the house next door stays upright', () => {
  const { parts } = registeredRoof({ ring, kind: 'H', storeys: 2, street, at: seen((x, z) => 6 + 0.75 * Math.min(8 - x, z, 12 - z)), shared: (x) => x < 0 });
  assert.ok(height(parts, 0.3, 6) > height(parts, 7.7, 6) + 1.5);
});

test('a low porch in the outline stays low', () => {
  const { parts } = registeredRoof({ ring, kind: 'G', storeys: 2, street, at: seen((x, z) => (z > 9.7 ? 3 : 6 + Math.min(x, 8 - x))) });
  assert.ok(height(parts, 4, 11) < 4.2); assert.ok(height(parts, 4, 6) > 9);
});

test('a mansard gets steep sides, and a building the survey has nothing of stays as it is', () => {
  assert.equal(kindOf({ parts: registeredRoof({ ring, kind: 'M', storeys: 2.5, street, at: seen(() => 9) }).parts }), 'M');
  assert.equal(registeredRoof({ ring, kind: 'G', storeys: 2, street, at: () => NaN }), null);
});

test('only roofs the survey got wrong are replaced', () => {
  const flat = ring.flat(), roads = [{ kind: 'residential', pts: [-50, 22, 60, 22] }], at = seen((x) => 6 + Math.min(x, 8 - x)), roofs = new Map([['w1', { kind: 'G', storeys: 2.5 }]]);
  const one = registeredRoofs({ buildings: [{ id: 'w1', ring: flat, h: 8 }], roads, roofs, at }); assert.equal(one.parts.size, 1); assert.equal(one.tally.new, 1);
  assert.equal(registeredRoofs({ buildings: [{ id: 'w1', ring: flat, h: 8, parts: one.parts.get('w1') }], roads, roofs, at }).parts.size, 0);
  assert.equal(registeredRoofs({ buildings: [{ id: 'w1', ring: flat, h: 8 }], roads, roofs, at, leave: () => true }).parts.size, 0);
});

test('the words for dormers are understood', () => {
  const o = lookOf('brick:8a4638 house porch1 dormer:h crossgable'); assert.equal(o.dormer, 'h'); assert.equal(o.crossgable, true); assert.throws(() => lookOf('brick:8a4638 dormer:x'));
});
