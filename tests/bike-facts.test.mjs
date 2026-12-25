// What the map says about riding a bike: tools/bike-facts.mjs, tools/find-trees.mjs, the trees as the ride loads them (next/src/treelist.js), and the result in next/data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BARRIERS, barrierOf, laneKinds } from '../tools/bike-facts.mjs';
import { findTrees, treeGround } from '../tools/find-trees.mjs';
import { packTrees, unpackTrees } from '../next/src/treelist.js';
import { read } from '../next/tools/ldn.mjs';

test('a barrier gets the kind and height the map says, or the usual ones', () => {
  assert.deepEqual(barrierOf({ barrier: 'fence' }), ['mesh', 1.5]);
  assert.deepEqual(barrierOf({ barrier: 'fence', fence_type: 'chain_link', height: '2.4 m' }), ['mesh', 2.4]);
  assert.equal(barrierOf({ barrier: 'fence', fence_type: 'railing' })[0], 'rail');
  assert.equal(barrierOf({ barrier: 'wall', material: 'stone' })[0], 'stone');
  assert.equal(barrierOf({ barrier: 'bollard' }), null);
  for (const t of [{ barrier: 'hedge' }, { barrier: 'retaining_wall' }, { barrier: 'guard_rail' }]) assert.ok(BARRIERS.includes(barrierOf(t)[0]));
});
test('the kinds of barriers are the same in the map build and in the ride', () => {
  const list = (file, re) => re.exec(fs.readFileSync(new URL(file, import.meta.url), 'utf8'))[1].match(/'\w+'/g).map((s) => s.slice(1, -1));
  assert.deepEqual(list('../next/tools/roadside.py', /^KINDS = \[(.*?)\]/m), BARRIERS);
  assert.deepEqual(list('../next/src/road/fences.js', /^export const KINDS = \[(.*?)\]/m), BARRIERS);
});
test('a lane is matched with the line of the City that runs the same way beside it', () => {
  const kindOf = laneKinds([['Segregated Bike Lane', [0, 0, 100, 0]], ['Cycle Track', [50, -50, 50, 50]]], (E, N) => ({ x: E, z: -N }));
  assert.equal(kindOf([[0, 4], [100, 4]]), 'curb'); assert.equal(kindOf([[53, -40], [53, 40]]), 'track'); assert.equal(kindOf([[0, 40], [30, 40]]), '');
});
test('crowns are found in the survey, but no flat roofs and no poles', () => {
  const W = 80, H = 60, h = new Float32Array(W * H), put = (x, z, r, f) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const d = Math.hypot(i - x, j - z); if (d < r) h[j * W + i] = Math.max(h[j * W + i], f(d)); } };
  put(20, 20, 4, (d) => 9 - d * d * 0.3); put(55, 20, 6, () => 7); put(20, 45, 1, () => 8); put(55, 45, 5, (d) => 12 - d * d * 0.3);
  const found = findTrees({ at: (k) => h[k], W, H, X0: 0, Z0: 0, wanted: () => true });
  assert.deepEqual(found.map(([x, z]) => [Math.round(x), Math.round(z)]).sort((a, b) => a[0] - b[0]), [[21, 21], [56, 46]]);
  const free = treeGround({ buildings: [{ ring: [10, 10, 30, 10, 30, 30, 10, 30] }], roads: [{ pts: [0, 50, 80, 50], width: 8, kind: 'residential' }], railways: [], water: [], X0: 0, Z0: 0, W, H });
  assert.equal(free(20, 20), false); assert.equal(free(55, 47), false); assert.equal(free(55, 40), true);
});
test('trees come out of their six bytes where they were', () => {
  const bounds = [-6144, -3072, 4352, 5120], L = Array.from({ length: 500 }, (_, i) => ({ x: -6143 + (i * 7919) % 10490, z: -3071 + (i * 104729 % 81900) / 10, tall: 3 + i % 28, crown: 2 + i % 12, shape: i % 6, year: i % 17 }));
  const P = packTrees(L, bounds), out = unpackTrees({ head: { bounds }, get: (k) => P[k] }); assert.equal(out.length, L.length);
  for (const t of L) { const o = out.find((o) => Math.abs(o.x - t.x) < 0.11 && Math.abs(o.z - t.z) < 0.11 && o.shape === t.shape && o.year === t.year); assert.ok(o, `${t.x}, ${t.z}`); assert.ok(Math.abs(o.tall - t.tall) < 0.08 && Math.abs(o.crown - t.crown) < 0.051); }
});

const DATA = new URL('../next/data/', import.meta.url), open = (name) => read(fs.readFileSync(new URL(name, DATA))), MAP = open('map.z'), blocks = MAP.head.blocks.map(([x, z]) => open(`b/${x}_${z}.z`));
const metres = (p) => { let s = 0; for (let k = 2; k < p.length; k += 2) s += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); return s; };
test('the canal has its railing on both sides, and no fence crosses a pathway', () => {
  const sum = {}, F = [], T = []; for (const b of blocks) { const L = b.lines('s.fence'), at = b.get('s.fenceat'), P = b.lines('s.track'), pa = b.get('s.trackat'); for (let i = 0; i < L.n; i++) { const k = BARRIERS[at[i * 2]]; sum[k] = (sum[k] || 0) + metres(L.of(i)); F.push(L.of(i)); } for (let i = 0; i < P.n; i++) if (!pa[i * 7 + 3] && !pa[i * 7 + 4]) T.push(P.of(i)); }
  assert.ok(sum.canal > 12000 && sum.canal < 16000, `${sum.canal} m of canal railing`); for (const k of BARRIERS) assert.ok(sum[k] > 0, k);
  const grid = new Map(), cells = (p, k, f) => { for (let i = Math.floor(Math.min(p[k - 2], p[k]) / 32); i <= Math.floor(Math.max(p[k - 2], p[k]) / 32); i++) for (let j = Math.floor(Math.min(p[k - 1], p[k + 1]) / 32); j <= Math.floor(Math.max(p[k - 1], p[k + 1]) / 32); j++) f(i + ',' + j); };
  for (const p of T) for (let k = 2; k < p.length; k += 2) cells(p, k, (c) => { if (!grid.has(c)) grid.set(c, []); grid.get(c).push([p[k - 2], p[k - 1], p[k], p[k + 1]]); });
  const side = (a, b, c, d, x, z) => (c - a) * (z - b) - (d - b) * (x - a); let cross = 0;
  for (const p of F) for (let k = 2; k < p.length; k += 2) { const hit = new Set(); cells(p, k, (c) => { for (const q of grid.get(c) || []) if (!hit.has(q) && side(...q, p[k - 2], p[k - 1]) * side(...q, p[k], p[k + 1]) < 0 && side(p[k - 2], p[k - 1], p[k], p[k + 1], q[0], q[1]) * side(p[k - 2], p[k - 1], p[k], p[k + 1], q[2], q[3]) < 0) { hit.add(q); cross++; } }); }
  assert.equal(cross, 0, `${cross} fences stand across a pathway`);
});
test('the trees that only the survey shows are there', () => { const n = unpackTrees({ head: MAP.head.s, get: (k) => MAP.get('s.' + k) }).length; assert.ok(n > 150000 && n < 175000, `${n} trees`); });
