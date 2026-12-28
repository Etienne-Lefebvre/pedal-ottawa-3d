// Streets that next/tools/build_map.py raises onto the level of a bridge (RAISED_STREETS), and splits where they come down to the ground. The finished map needs the city data it was made from and the engine, like next-paths.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { moveWays } from '../next/tools/moved.mjs';

test('ways get the lines the map builder gave them, and the second half of a split one joins them', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moved-')); try {
    const ways = () => [{ id: 'w1', kind: 'secondary', name: 'Ramp', p: [[0, 0], [100, 0]], n: ['a', 'b'], bridge: 0 }, { id: 'w2', kind: 'footway', name: '', p: [[0, 5], [9, 5]], n: ['c', 'd'], bridge: 0 }];
    assert.deepEqual(moveWays(ways(), dir), ways(), 'without the file nothing changes');
    fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify({ 'w1+': { of: 'w1', p: [[60, 0], [100, 0]], n: ['m', 'b'], bridge: 0 }, w1: { p: [[0, 0], [60, 0]], n: ['a', 'm'], bridge: 1 } }));
    const [a, b, c, ...more] = moveWays(ways(), dir); assert.equal(more.length, 0); assert.deepEqual(a, { id: 'w1', kind: 'secondary', name: 'Ramp', p: [[0, 0], [60, 0]], n: ['a', 'm'], bridge: 1 }); assert.deepEqual(b, ways()[1]);
    assert.deepEqual(c, { id: 'w1+', kind: 'secondary', name: 'Ramp', p: [[60, 0], [100, 0]], n: ['m', 'b'], bridge: 0 });
  } finally { fs.rmSync(dir, { recursive: true }); }
});

const { ride } = await import('../next/tools/node-ride.mjs').catch(() => ({})), missing = (e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; };
const R = ride && await (async () => { const { GP, SP } = await ride('map.js'), { land } = await ride('land.js'), D = await ride('deck.js'), { unpackTrees } = await ride('treelist.js'); D.readDecks(GP); return { land, D, trees: unpackTrees(SP) }; })().catch(missing), there = R ? {} : { skip: 'the engine is not on this computer' };
// Booth Street: metres from the end of its bridge towards Fleet Street, and across the street towards the east. The heights are the survey's surface there
const A = [-1611.3, 735.1], U = [-0.3692, -0.9294], at = (s, o) => [A[0] + U[0] * s - U[1] * o, A[1] + U[1] * s + U[0] * o], SURVEY = [[0, -6.6], [20, -7.15], [40, -7.95], [60, -8.6], [80, -9.3], [100, -10], [120, -10.7], [140, -11.4], [150, -11.7]];

test('Booth Street falls evenly from its bridge to Fleet Street, as the survey shows it', there, () => {
  const { land, D } = R; for (const [name, o] of [['the way north', 1], ['the way south', 9], ['the western sidewalk', -5.4], ['the eastern sidewalk', 15.3]]) {
    let up = 1, was = null, steep = 0; const off = []; for (let s = -10; s <= 152; s += .5) { const [x, z] = at(s, o); up = D.levelAt(x, z, up); const y = land(x, z, up); if (was !== null) steep = Math.max(steep, Math.abs(y - was) / .5); was = y; for (const [k, h] of SURVEY) if (k === s && Math.abs(y - h) > .35) off.push(`${(y - h).toFixed(2)} m at ${s}`); }
    assert.deepEqual(off, [], name); assert.ok(steep < .12, `${name}: ${(steep * 100).toFixed(0)} % at its steepest`);
  }
});
test('its trees stand on the ramp, beside the bike tracks', there, () => {
  const { D, trees } = R, up = trees.map((t) => { const x = t.x - A[0], z = t.z - A[1]; return { ...t, s: x * U[0] + z * U[1], o: -x * U[1] + z * U[0] }; }).filter((t) => t.s > 2 && t.s < 138 && t.o > -7 && t.o < 17);
  assert.ok(up.length >= 10, up.length + ' trees'); for (const t of up) assert.equal(D.topAt(t.x, t.z), 1, `at ${t.s.toFixed(0)} m`);
});
