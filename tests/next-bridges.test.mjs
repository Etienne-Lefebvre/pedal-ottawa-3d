// The models of the known bridges (next/src/bridges.js) on the finished map: each stands on its own deck, no pier stands in a street or a path below, and nothing hangs into the lanes above. They need the engine, like next-paths.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { LOOKS } from '../next/src/bridge-looks.js';

const load = async () => { const { ride } = await import('../next/tools/node-ride.mjs'), { GP, SP } = await ride('map.js'), { land } = await ride('land.js'), deck = await ride('deck.js'), { bridges } = await ride('bridges.js'), { KINDS } = await ride('railing.js'); deck.readDecks(GP); return { GP, SP, land, KINDS, ...deck, models: bridges(GP.head.zero).map(l => [l.id, l.build()]), zero: GP.head.zero }; };
const W = await load().catch(e => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; }), there = W ? {} : { skip: 'the engine is not on this computer' };

/** Every street and path of the network in pieces of a metre, by squares of 16 m: [x, z, direction, half its width]. up: those on bridges, else those on the ground */
function lanes(up) { const { SP } = W, E = SP.get('edges'), L = SP.lines('edge'), cell = new Map(); for (let e = 0; e < L.n; e++) { if ((E[e * 8 + 6] === 1) !== up) continue; const p = L.of(e), hw = E[e * 8 + 5] / 20; for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], l = Math.hypot(dx, dz) || 1; for (let s = .5; s < l; s++) { const x = p[k - 2] + dx / l * s, z = p[k - 1] + dz / l * s, c = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (!cell.has(c)) cell.set(c, []); cell.get(c).push([x, z, dx / l, dz / l, hw]); } } } return cell; }
/** How far a point lies inside a lane: more than 0 in it */
const within = (cell, x, z) => { let m = -9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [X, Z, u, w, hw] of cell.get((Math.floor(x / 16) + a) + ',' + (Math.floor(z / 16) + b)) || []) { const s = (x - X) * u + (z - Z) * w; if (Math.abs(s) <= .7) m = Math.max(m, hw - Math.abs(-(x - X) * w + (z - Z) * u)); } return m; };

test('every bridge of the table has a deck of its own', there, () => {
  const on = LOOKS.map(l => W.deckAt(...l.at)); LOOKS.forEach((l, i) => { assert.ok(on[i], `${l.id || l.at}: no bridge there`); assert.equal(on.indexOf(on[i]), i, `${l.id || l.at}: this deck has a line already`); });
  for (const l of LOOKS) { const [kind, colour, high, every, thick] = l.rail; assert.ok(['bars', 'tubes', 'slots', 'wall', ...W.KINDS].includes(kind), `${l.id}: unknown railing ${kind}`); assert.ok(colour >= 0 && high >= 1 && high < 1.5 && every > 1 && thick > 0 && l.curb < high + .01 && l.thick < 1.3, l.id); }
  assert.equal(W.models.length, LOOKS.filter(l => l.id).length, 'a bridge without a model');
});
test('the models are whole and small', there, () => {
  let all = 0; for (const [id, m] of W.models) { let n = 0; for (const [kind, q] of m.parts) { assert.ok(['plain', 'stone', 'lace', 'lamp', 'window'].includes(kind), id + ' ' + kind); n += q.position.length / 9; for (const k of ['position', 'normal', 'uv', 'aColor', 'aData']) assert.ok(q[k].every(Number.isFinite), `${id}: ${kind} ${k}`); } assert.ok(n > 20, id); all += n; } assert.ok(all < 160000, all + ' triangles');
});
test('no pier of a model stands in a street or a path below it', there, () => {
  const cell = lanes(false), bad = []; for (const [id, m] of W.models) for (const { obb: { cx, cz, hx, cs, sn }, minY, maxY } of m.colliders) { const n = Math.ceil(hx * 2) || 1; for (let i = 0; i <= n; i++) { const t = (i / n * 2 - 1) * hx, x = cx + cs * t, z = cz - sn * t, y = W.land(x, z, 0) + W.zero; if (maxY < y + .35 || minY > y + 1.6) continue; const d = within(cell, x, z); if (d > .3) { bad.push(`${id}: ${d.toFixed(1)} m in, at ${x.toFixed(0)},${z.toFixed(0)}`); break; } } } assert.deepEqual([...new Set(bad)], []);
});
test('nothing hangs into the lanes on a bridge', there, () => {
  const cell = lanes(true), bad = new Map(); for (const [id, m] of W.models) for (const [kind, { position: P }] of m.parts) for (let i = 0; i < P.length; i += 9) for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33]]) { const [x, y, z] = [0, 1, 2].map(k => P[i + k] * a + P[i + 3 + k] * b + P[i + 6 + k] * c); if (!W.deckAt(x, z)) continue; const h = y - W.zero - W.land(x, z, 1); if (h < .3 || h > 3.9) continue; const d = within(cell, x, z); if (d > .35 && d > (bad.get(id)?.[0] || 0)) bad.set(id, [d, `${id} ${kind}: ${d.toFixed(1)} m in, ${h.toFixed(1)} m up, at ${x.toFixed(0)},${z.toFixed(0)}`]); } assert.deepEqual([...bad.values()].map(v => v[1]), []);
});
