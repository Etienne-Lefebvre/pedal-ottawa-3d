// The last step at the edge of a bridge (next/tools/gates.mjs): on a small grid, without the city. Then the finished map (next/tools/edges.mjs), which needs the city data it was made from and the engine, like next-paths.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { mendGates, stepAt, follow } from '../next/tools/gates.mjs';
import { gridHeight } from '../js/terrain-grid.js';

/** 80 m of level ground at 0, a deck from x = 41 on that lies `h` higher, and a path along z = 40 */
const scene = (h, path = [[10, 40], [70, 40]]) => {
  const cols = 21, rows = 21, cell = 4, low = new Float64Array(cols * rows), deck = new Float64Array(cols * rows).map((_, i) => (i % cols) * cell >= 38 ? h : 0), ground = { cols, rows, cell, minX: 0, minZ: 0, heights: low }, onDeck = x => x > 41, w = { p: path };
  return { ground, deck, onDeck, gates: [{ x: 41, z: 40, ox: -1, oz: 0, hw: 1.5, w }], over: { ...ground, heights: deck } };
};

test('a step of 40 cm becomes a slope', () => {
  const s = scene(.4), g = s.gates[0]; assert.ok(stepAt(g, s.ground, s.over) > .35); const { most } = mendGates(s); assert.ok(most > .35); assert.ok(stepAt(g, s.ground, s.over) < .05, 'step ' + stepAt(g, s.ground, s.over));
  let last = null, steep = 0; for (let x = 30; x < 52; x += .25) { const y = gridHeight(x > 41 ? s.over : s.ground, x, 40); if (last !== null) steep = Math.max(steep, Math.abs(y - last) / .25); last = y; } assert.ok(steep < .2, 'steepest ' + steep);
});
test('corners that must stay stay, and so does everything far away', () => {
  const s = scene(.4), before = [Float64Array.from(s.ground.heights), Float64Array.from(s.deck)]; mendGates({ ...s, keep: i => i % 21 < 10 }); for (let i = 0; i < before[0].length; i++) { const c = i % 21, r = (i - c) / 21; if (c < 10 || Math.abs(r - 10) > 2 || c > 13) { assert.equal(s.ground.heights[i], before[0][i]); assert.equal(s.deck[i], before[1][i]); } }
});
test('a bridge that ends high above the ground is left alone', () => { const s = scene(4), before = Float64Array.from(s.deck); mendGates(s); assert.deepEqual(s.deck, before); });
test('the path is followed round a bend, and straight on beyond its end', () => {
  const s = scene(.4, [[38, 30], [38, 40], [44, 40]]), g = s.gates[0], out = follow(g, 1, s.onDeck), inn = follow(g, -1, s.onDeck); assert.ok(out.at(-1)[1] < 38 && Math.abs(out.at(-1)[0] - 38) < .01); assert.ok(inn.at(-1)[0] > 46);
});

const { edgeSteps, blockedStreets } = await import('../next/tools/edges.mjs').catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; }), { SOURCE } = await import('../next/tools/path-rider.mjs').catch(() => ({}));
const there = edgeSteps && SOURCE && fs.existsSync(SOURCE) ? {} : { skip: 'the city data or the engine is not on this computer' };
// Where a bridge really ends above the ground, or the ride can't show it better
const HIGH = {
  w307087153: 'the footbridge at Riverside Station ends at its stairs', w1339260500: 'the bridge into Corso Italia Station ends inside its hall',
  w747008267: 'Bayview Station, the walkway ends on the upper floor', w747008266: 'Bayview Station, the other walkway',
  w735244526: 'a sidewalk that ends at Pimisi Station', w792767182: 'a sidewalk that ends at the mouth of a tunnel in Hull', w1339655282: 'a sidewalk that ends below a bridge',
  w39613004: 'the Brewery Creek pathway drops into its underpass', w734501668: 'a path at uOttawa with stairs right beside the bridge',
};
test('nobody steps up or down at the edge of a bridge', there, () => { const L = edgeSteps(.15).filter((o) => !HIGH[o.id]); assert.deepEqual(L, [], L.map((o) => `${o.d.toFixed(2)} m, ${o.id} at ${o.x.toFixed(0)},${o.z.toFixed(0)}`).join('\n')); });
test('no wall of a bridge stands in a street below', there, () => { const L = blockedStreets(); assert.deepEqual(L, [], L.map((o) => `${o.free.toFixed(1)} of ${o.wide.toFixed(1)} m free at ${o.x.toFixed(0)},${o.z.toFixed(0)}`).join('\n')); });
