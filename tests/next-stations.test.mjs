// The O-Train's stations above the ground (js/landmark-stations.js), and the paths that go under and through them, as the ride has them: next/data on the ground and bridges of the ride itself.
// Needs the engine (node next/fetch-engine.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as MODELS from '../js/landmark-stations.js';
import { ROOFS } from '../js/station-roofs.js';
import { PANEL, station } from '../js/station-kit.js';
import { BASES } from '../js/underpass.js';

const { ride } = await import('../next/tools/node-ride.mjs').catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
const R = ride ? await ride('map.js').then(async ({ GP, SP }) => { const { Streets } = await ride('streets.js'), D = await ride('deck.js'), { land } = await ride('land.js'); D.readDecks(GP); return { GP, D, land, zero: GP.head.zero, S: new Streets(SP, null, GP) }; }).catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; }) : null;
const there = R ? {} : { skip: 'the engine is not on this computer' }, models = Object.entries(MODELS).map(([name, build]) => [name, build()]);
/** the walls of the models as next/src/sights.js gives them to the level the rider is on */
const walls = !R ? [] : models.flatMap(([name, m]) => m.colliders.flatMap((c) => { const { cx, cz, hx, cs, sn } = c.obb, at = (t) => [cx + cs * hx * t, cz - sn * hx * t], both = R.D.onClosed(...at(-1), ...at(1)), n = both ? Math.max(1, Math.ceil(hx / 1.5)) : 1; return Array.from({ length: n }, (_, k) => [...at(k * 2 / n - 1), ...at((k + 1) * 2 / n - 1)]).filter((L) => { const y = R.land((L[0] + L[2]) / 2, (L[1] + L[3]) / 2, 0) + R.zero; return c.maxY > y + 0.35 && c.minY < y + 1.6; }).map((L) => [name, ...L]); }));
const away = (x, z, [, a, b, c, d]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z); };
const PATHS = {
  'Pimisi, below the tracks': [[-1652, 808], [-1649, 811], [-1643, 824], [-1640, 832], [-1644, 836]],
  'Lees, beside the northern platform': [[1780, 530], [1750, 513], [1723, 498], [1692, 481]],
  'Hurdman, the walkway below the viaduct': [[2270, 966], [2271, 980], [2273, 993]],
  'Bayview, through the hall': [[-2324, 1289], [-2310, 1301], [-2300, 1311]],
  'Bayview, Trillium Pathway': [[-2260, 1271], [-2274, 1256]],
  'Carleton, below the tracks': [[-269, 4021], [-256, 4021]]
};

test('the nine stations are whole and not too heavy', () => {
  assert.equal(models.length, 9); for (const [name, m] of models) { for (const [, q] of m.parts) for (const a of Object.values(q)) if (Array.isArray(a)) assert.ok(a.every((v) => Number.isFinite(v)), name); assert.ok(m.triangles > 500 && m.triangles < 9000, `${name}: ${m.triangles} triangles`); assert.ok(m.colliders.length > 8 && m.colliders.every((c) => Number.isFinite(c.obb.hx)), name); }
  const m = station('a block'); m.block([[0, 0], [4, 0], [4, 3], [0, 3]], 0, PANEL, 5); assert.equal(m.triangles, 10, 'a closed block has four sides and a top');
});

test('the measured roofs lie as high above the street as a station is', () => {
  const street = { pimisi: 20.7, tunneys: 19.6, bayview: 24.9, lees: 18.4, hurdman: 26.9, tremblay: 23.3 }; for (const [s, R1] of Object.entries(ROOFS)) for (const [n, { p, rim }] of Object.entries(R1)) { const top = Math.max(...p.map((q) => q[2])); assert.ok(top > street[s] + 3 && top < street[s] + 12, `${s} ${n}: ${top}`); assert.ok(rim.length > 3, `${s} ${n} has no rim`); }
});

test('every path under and through the stations is free', there, () => {
  const shut = []; for (const [name, P] of Object.entries(PATHS)) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; for (const w of walls) if (away(x, z, w) < 0.8) shut.push(`${name}: ${w[0]} at ${x.toFixed(0)},${z.toFixed(0)}`); const V = R.S.on(0); for (const j of V.solid.near(x, z, 2)) if (away(x, z, [0, ...V.sw.slice(j * 4, j * 4 + 4)]) < 0.7) shut.push(`${name}: the map at ${x.toFixed(0)},${z.toFixed(0)}`); } }
  assert.deepEqual([...new Set(shut)], []);
});

test('Pimisi’s tracks lie level on their base, and one rides below them with room overhead', there, () => {
  const { D, land, zero } = R, B = BASES[0]; for (const [x, z] of B.poly.map((p, i) => { const q = B.poly[(i + 3) % 6]; return [(p[0] * 2 + q[0]) / 3, (p[1] * 2 + q[1]) / 3]; })) if (D.deckAt(x, z)) assert.ok(Math.abs(land(x, z, 1) + zero - B.top) < 0.05, `${(land(x, z, 1) + zero).toFixed(2)} at ${x.toFixed(0)},${z.toFixed(0)}`);
  const [a, b] = B.path; for (let t = 0; t <= 1; t += 0.05) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; assert.ok(D.rise(x, z) - B.slab > 2.5, `only ${(D.rise(x, z) - B.slab).toFixed(2)} m of room at ${x.toFixed(0)},${z.toFixed(0)}`); }
  assert.ok(D.allDecks().some((d) => d.pit && d.own));
});
