// The tunnel below the uOttawa station with the ramp that winds up from it, and the Corktown Footbridge (js/underpass.js), as the ride has them: next/data on the ground and bridges of the ride itself.
// Needs the engine (node next/fetch-engine.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOOTBRIDGES, MOUNDS, UNDERPASSES } from '../js/underpass.js';
import { buildCorktown, deckAt as built } from '../js/landmark-corktown.js';
import { buildUnderpass } from '../js/landmark-uottawa.js';
import { buildUOttawaStation } from '../js/landmark-uottawa-station.js';

const { ride } = await import('../next/tools/node-ride.mjs').catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
const R = ride ? await ride('map.js').then(async ({ GP, SP }) => { const { Streets } = await ride('streets.js'), D = await ride('deck.js'), { land } = await ride('land.js'); D.readDecks(GP); return { GP, D, land, zero: GP.head.zero, S: new Streets(SP, null, GP) }; }).catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; }) : null;
const there = R ? {} : { skip: 'the engine is not on this computer' };
/** points every half metre along [x, z, ...] with the direction there */
const steps = (L) => L.slice(1).flatMap((b, i) => { const a = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l * 2)); return Array.from({ length: n + (i === L.length - 2) }, (_, k) => ({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, y: a[2] + (b[2] - a[2]) * k / n, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l })); });
/** does a wall of this level come nearer to x, z than r? */
const near = (up, x, z, r) => { const V = R.S.on(up); for (const i of V.solid.near(x, z, r + 1)) { const [a, b, c, d] = V.sw.slice(i * 4, i * 4 + 4), dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r) return true; } return false; };

test('one rides through the tunnel below the station and up the ramp to the campus', there, () => {
  const { D, land, zero } = R, U = UNDERPASSES[0]; let was = null, up = 0; const rough = [], shut = [];
  for (const q of [...steps(U.axis), ...steps(U.ramp)]) { up = D.levelAt(q.x, q.z, up); const y = land(q.x, q.z, up && D.deckAt(q.x, q.z) ? 1 : 0) + zero; if (was !== null && Math.abs(y - was) > .11) rough.push(`${(y - was).toFixed(2)} at ${q.x.toFixed(0)},${q.z.toFixed(0)}`); if (near(up, q.x, q.z, .7)) shut.push(`${q.x.toFixed(0)},${q.z.toFixed(0)}`); was = y; }
  assert.deepEqual(rough, [], 'steps on the way'); assert.deepEqual(shut, [], 'walls on the way'); assert.ok(Math.abs(was - U.ramp.at(-1)[2]) < .4, `the ramp ends at ${was.toFixed(2)}`);
});

test('the tunnel has its height, and Nicholas Street, the tracks and the walk before the station lie above it', there, () => {
  const { D, land, zero } = R, U = UNDERPASSES[0];
  for (const q of steps(U.axis).slice(3, -3)) { assert.ok(D.deckAt(q.x, q.z), `no upper level at ${q.x},${q.z}`); assert.ok(Math.abs(land(q.x, q.z, 0) + zero - q.y) < .15, `the floor at ${q.x.toFixed(0)},${q.z.toFixed(0)} is ${(land(q.x, q.z, 0) + zero).toFixed(2)}, not ${q.y.toFixed(2)}`); assert.ok(D.rise(q.x, q.z) > U.high + .3, `only ${D.rise(q.x, q.z).toFixed(1)} m at ${q.x.toFixed(0)},${q.z.toFixed(0)}`); }
});

test('nobody on the plaza falls into the hollow: its edge has a railing all round, except where the ramp comes up', there, () => {
  const U = UNDERPASSES[0], P = U.open, gaps = [], top = U.ramp.at(-1); for (let i = 0; i < P.length; i++) for (const q of steps([P[i], P[(i + 1) % P.length]].map((p) => [...p, 0]))) if (!near(1, q.x, q.z, 1.1) && Math.min(...U.ramp.filter((_, k) => k > 16).map((p) => Math.hypot(p[0] - q.x, p[1] - q.z))) > 3.4 && Math.hypot(top[0] - q.x, top[1] - q.z) > 5) gaps.push(`${q.x.toFixed(0)},${q.z.toFixed(0)}`);
  assert.deepEqual([...new Set(gaps)], []);
});

test('the Corktown Footbridge has its hump, stands on its arch alone and carries no second railing', there, () => {
  const { D, land, GP, zero } = R, F = FOOTBRIDGES.w264164459, A = [649.1, 76.4], B = [688, 40.9], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = D.deckAt((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); assert.ok(n && D.allDecks()[n - 1].own, 'its deck is not marked as the model’s');
  for (let s = 3; s < L - 3; s += 1) { const y = land(A[0] + (B[0] - A[0]) * s / L, A[1] + (B[1] - A[1]) * s / L, 1) + zero; assert.ok(Math.abs(y - built(s)) < .12, `the deck lies at ${y.toFixed(2)} after ${s} m, the model has ${built(s).toFixed(2)}`); }
  assert.ok(Math.max(...F.ys) - F.ys[0] > 1); const P = GP.get('pier'); for (let i = 0; i < P.length; i += 5) assert.notEqual(P[i], n - 1, 'a pier below it');
  for (const [x, z, y] of MOUNDS.find((m) => m.name.startsWith('Corktown')).lines[1]) assert.ok(Math.abs(land(x, z, D.topAt(x, z)) + zero - y) < .3, `the ramp at its eastern end lies at ${(land(x, z, 0) + zero).toFixed(2)}, not ${y}`);
});

test('the three models are whole', () => {
  for (const f of [buildUnderpass, buildUOttawaStation, buildCorktown]) { const m = f(); let n = 0; for (const [, q] of m.parts) { for (const a of Object.values(q)) if (Array.isArray(a)) assert.ok(a.every((v) => Number.isFinite(v)), m.name); n++; } assert.ok(n > 1 && m.colliders.length > 5, m.name); }
});
