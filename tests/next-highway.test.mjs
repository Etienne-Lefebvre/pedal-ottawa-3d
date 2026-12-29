// Highway 417 in the ride (next/data/highway.z, from next/tools/highway.py): its lanes and ramps hang together, and nothing of it stands in a street or on a pathway.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { read } from '../next/tools/ldn.mjs';

const DATA = new URL('../next/data/', import.meta.url), open = (name) => read(fs.readFileSync(new URL(name, DATA))), H = open('highway.z').head, MAP = open('map.z'), E = MAP.lines('s.edge'), edges = MAP.get('s.edges');
const pairs = (p, n = 2) => { const out = []; for (let i = 0; i + 1 < p.length; i += n) out.push([p[i], p[i + 1]]); return out; }, toLine = (P, x, z) => { let best = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return best; };
const ramps = H.ramps.map((r) => pairs(r.p));

test('two carriageways cross the map, with two to six lanes each', () => {
  for (const way of ['east', 'west']) { const M = H.main[way], P = pairs(M.p); assert.equal(P.length, M.n.length); assert.ok(P.length * 5 > 8000, `${way}: ${P.length * 5} m`); for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); assert.ok(d < 5.6, `${way}: a gap of ${d.toFixed(1)} m at ${P[i]}`); } assert.ok(Math.min(...M.n) >= 2 && Math.max(...M.n) <= 6, `${way}: ${Math.min(...M.n)} to ${Math.max(...M.n)} lanes`); }
  assert.ok(H.main.east.p.at(-2) > H.main.east.p[0] && H.main.west.p.at(-2) < H.main.west.p[0], 'each runs its own way');
});
test('every ramp begins and ends somewhere', () => {
  const streets = []; for (let e = 0; e < E.n; e++) if (edges[e * 8 + 3] <= 6) streets.push(pairs(E.of(e))); const loose = [];
  H.ramps.forEach((r, i) => { for (const [e, [x, z]] of [[r.start, ramps[i][0]], [r.end, ramps[i].at(-1)]]) { if (e.main) { assert.ok(H.main[e.main], `ramp ${i}`); continue; } if (e.node !== undefined || ramps.some((P, k) => k !== i && toLine(P, x, z) < 4)) continue; if (!streets.some((P) => toLine(P, x, z) < 18)) loose.push(`${i} at ${x.toFixed()},${z.toFixed()}`); } });
  assert.ok(H.ramps.length > 30, `${H.ramps.length} ramps`); assert.deepEqual(loose, []);
});
test('no barrier, wall or limit of the highway crosses a street or a pathway on the ground', () => {
  const near = new Map(), key = (x, z) => Math.floor(x / 32) + ',' + Math.floor(z / 32), put = (a, b, what) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16), seen = new Set(); for (let i = 0; i <= n; i++) { const k = key(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (!seen.has(k)) { seen.add(k); if (!near.has(k)) near.set(k, []); near.get(k).push([a, b, what]); } } };
  for (const [kind, up, ...q] of H.solids) if (kind && !up) { const P = pairs(q, 3); for (let i = 1; i < P.length; i++) put(P[i - 1], P[i], 'a barrier'); } for (const l of H.limit) { const P = pairs(l); for (let i = 1; i < P.length; i++) put(P[i - 1], P[i], 'the limit'); }
  const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; }, bad = new Set();
  for (let e = 0; e < E.n; e++) { if (edges[e * 8 + 6]) continue; const P = pairs(E.of(e)); for (let i = 1; i < P.length; i++) for (const k of new Set([key(...P[i - 1]), key(...P[i])])) for (const [a, b, what] of near.get(k) || []) if (cross(a, b, P[i - 1], P[i])) bad.add(`${what} at ${a.map(Math.round)}`); }
  assert.deepEqual([...bad], []);
});
test('the exits carry the numbers of the real ones', () => {
  const refs = new Set(JSON.stringify(H.frames).match(/"1[12]\d[AB]?"/g).map((t) => JSON.parse(t))); for (const ref of ['117', '118', '119', '121A', '122', '123']) assert.ok(refs.has(ref), `exit ${ref}`);
});
