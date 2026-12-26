// The lines of the bike paths and lanes are where next/tools/pathways.py puts them: a lane beside its curb, as wide as it is mapped, and the canal's paths beside the concrete edge below the railing, 3.2 m wide.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { read } from '../next/tools/ldn.mjs';
import { BARRIERS } from '../tools/bike-facts.mjs';

const DATA = new URL('../next/data/', import.meta.url), open = (name) => read(fs.readFileSync(new URL(name, DATA))), MAP = open('map.z'), blocks = MAP.head.blocks.map(([x, z]) => open(`b/${x}_${z}.z`));
const middle = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];
/** how far x, z is from a line, and how well the line runs along with (ux, uz) there */
const off = (p, x, z, ux, uz) => { let d = 1e9, along = 0; for (let k = 2; k < p.length; k += 2) { const a = p[k - 2], b = p[k - 1], dx = p[k] - a, dz = p[k + 1] - b, l = Math.hypot(dx, dz) || 1e-9, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (l * l))), e = Math.hypot(a + dx * t - x, b + dz * t - z); if (e < d) { d = e; along = Math.abs(dx * ux + dz * uz) / l; } } return [d, along]; };
/** every few metres along the paths and lanes: { x, z, ux, uz, wide, inStreet, up } */
const looks = blocks.flatMap((b) => { const T = b.lines('s.track'), at = b.get('s.trackat'), out = []; for (let i = 0; i < T.n; i++) { const p = T.of(i); for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], l = Math.hypot(dx, dz), n = Math.floor(l / 4); for (let j = 0; j < n; j++) { const s = (j + .5) / n; out.push({ x: p[k - 2] + dx * s, z: p[k - 1] + dz * s, ux: dx / l, uz: dz / l, wide: at[i * 7] / 10, inStreet: at[i * 7 + 3], up: at[i * 7 + 4] }); } } } return out; });

test('the lane on O’Connor Street is 3 m wide in every block, beside its curb', () => {
  const E = MAP.lines('s.edge'), edges = MAP.get('s.edges'), names = MAP.head.s.names, mine = []; for (let e = 0; e < E.n; e++) if (/^O.Connor Street$/.test(names[edges[e * 8 + 2] - 1] || '')) mine.push([E.of(e), edges[e * 8 + 5] / 10]);
  assert.ok(mine.length > 20, `${mine.length} pieces of O’Connor Street`); const room = []; for (const q of looks) if (q.inStreet && !q.up && q.wide === 3) { let best = null; for (const [p, w] of mine) { const [d, along] = off(p, q.x, q.z, q.ux, q.uz); if (along > .95 && d < w / 2 && (!best || d < best[0])) best = [d, w]; } if (best) room.push([best[1] / 2 - best[0], q]); }
  const narrow = room.filter(([r]) => r < 1.2), far = room.filter(([r]) => r > 1.8); assert.ok(room.length > 150, `${room.length} looks`); assert.equal(narrow.length, 0, narrow.slice(0, 5).map(([r, q]) => `${r.toFixed(2)} at ${q.x.toFixed()},${q.z.toFixed()}`).join('; ')); assert.ok(far.length < .04 * room.length, `${far.length} of ${room.length} too far from the curb`);
});
test('the canal’s paths are 3.2 m wide and begin at the concrete edge', () => {
  const near = new Map(), key = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16); for (const b of blocks) { const L = b.lines('s.fence'), at = b.get('s.fenceat'); for (let i = 0; i < L.n; i++) if (BARRIERS[at[i * 2]] === 'canal') { const p = L.of(i); for (let k = 2; k < p.length; k += 2) { const q = [p[k - 2], p[k - 1], p[k], p[k + 1]], n = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / 8) || 1, seen = new Set(); for (let j = 0; j <= n; j++) for (const u of [-6, 6]) for (const v of [-6, 6]) seen.add(key(q[0] + (q[2] - q[0]) * j / n + u, q[1] + (q[3] - q[1]) * j / n + v)); for (const c of seen) { if (!near.has(c)) near.set(c, []); near.get(c).push(q); } } } }
  const gaps = []; for (const q of looks) if (!q.inStreet && !q.up && q.wide >= 3.2) { let best = 9; for (const s of near.get(key(q.x, q.z)) || []) { const [d, along] = off(s, q.x, q.z, q.ux, q.uz); if (along > .95 && d < best) best = d; } if (best < q.wide / 2 + .9) gaps.push(best - q.wide / 2); }      // from the middle of the railing to the asphalt
  assert.ok(gaps.length > 900, `${gaps.length} looks beside the railing`); assert.ok(Math.abs(middle(gaps) - .2) < .1, `${middle(gaps).toFixed(2)} m between them`); const over = gaps.filter((g) => g < -.3).length; assert.ok(over < .03 * gaps.length, `${over} of ${gaps.length} lie under the railing`);
});
