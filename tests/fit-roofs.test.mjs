import assert from 'node:assert/strict';
import test from 'node:test';
import { pairs, roofAt, signedArea } from '../js/building-shapes.js';
import { fitRoofs, mainAxis } from '../tools/fit-roofs.mjs';

// A made-up building in its own axes, turned like the streets of central Ottawa, on a survey blurred by a metre
const A = -0.53, cs = Math.cos(A), sn = Math.sin(A);
const turn = ([u, v]) => [u * cs - v * sn + 100, u * sn + v * cs - 50], back = (x, z) => [(x - 100) * cs + (z + 50) * sn, -(x - 100) * sn + (z + 50) * cs];
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(turn);
const survey = (roof) => (x, z) => { let s = 0; for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) s += roof(...back(x + a, z + b)); return s / 4; };
const inside = (u, v, [u0, v0, u1, v1]) => u > u0 && u < u1 && v > v0 && v < v1;
const heightOf = (parts, u, v) => { const [x, z] = turn([u, v]); const p = parts.find((q) => { let c = false; const r = pairs(q.r); for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; for (const h of q.h || []) { const g = pairs(h); for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > z) !== (g[j][1] > z) && x < ((g[j][0] - g[i][0]) * (z - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; } return c; }); return p ? roofAt(p, x, z) : NaN; };
const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('a building finds its own axes', () => near(mainAxis(box(0, 0, 30, 12)), A, 1e-6));

test('a tower on a low base comes out as two heights', () => {
  const ring = box(0, 0, 44, 34), roof = (u, v) => (inside(u, v, [8, 8, 34, 26]) ? 40 : inside(u, v, [0, 0, 44, 34]) ? 9 : 0);
  const { parts } = fitRoofs({ ring, heightAt: survey(roof) });
  near(heightOf(parts, 20, 17), 40, 0.5); near(heightOf(parts, 4, 17), 9, 0.5); near(heightOf(parts, 40, 30), 9, 0.5);
  near(parts.reduce((s, p) => s + Math.abs(signedArea(pairs(p.r))) - (p.h || []).reduce((t, h) => t + Math.abs(signedArea(pairs(h))), 0), 0), 44 * 34, 5);
});

test('a gable stays a gable, a flat roof stays flat', () => {
  const gable = fitRoofs({ ring: box(0, 0, 18, 10), heightAt: survey((u, v) => (inside(u, v, [0, 0, 18, 10]) ? 10 - Math.abs(v - 5) * 0.8 : 0)) });
  assert.equal(gable.parts.length, 1); assert.equal(gable.parts[0].p.length, 2);
  near(heightOf(gable.parts, 9, 5), 10, 0.4); near(heightOf(gable.parts, 9, 1), 6.8, 0.5);
  const flat = fitRoofs({ ring: box(0, 0, 18, 10), heightAt: survey((u, v) => (inside(u, v, [0, 0, 18, 10]) ? 7.5 : 0)) });
  assert.deepEqual(flat.parts.map((p) => p.p), [[[7.5, 0, 0]]]);
});

test('the crown of a tree over a roof is not a tower', () => {
  // (rough leaves up to 16 m over one corner; the same numbers every time)
  const rough = (u, v) => 8 + 8 * Math.abs(Math.sin(u * 12.9898 + v * 78.233) * 43758.5453 % 1);
  const { parts } = fitRoofs({ ring: box(0, 0, 20, 16), heightAt: (x, z) => { const [u, v] = back(x, z); return inside(u, v, [0, 0, 7, 7]) ? rough(Math.floor(u), Math.floor(v)) : inside(u, v, [0, 0, 20, 16]) ? 6 : 0; } });
  assert.ok(parts.every((p) => pairs(p.r).every(([x, z]) => roofAt(p, x, z) < 9)), JSON.stringify(parts));
  // a height nobody measured: no roof at all
  assert.equal(fitRoofs({ ring: box(0, 0, 20, 16), heightAt: () => NaN }), null);
});
