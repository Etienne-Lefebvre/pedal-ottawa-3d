// The churches of the larger map seen on photographs (js/more-churches.js), built on the map the ride is delivered with
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test';
import { inRings, mainHeight, piecesOf, toRings } from '../js/building-shapes.js'; import { besideTowers, buildChurch, capped, CHURCHES, churchLook, towerCorners } from '../js/churches.js'; import { MORE_CHURCHES } from '../js/more-churches.js'; import { LandmarkModel } from '../js/landmark-kit.js'; import { read } from '../next/tools/ldn.mjs';
const churches = read(fs.readFileSync(new URL('../next/data/map.z', import.meta.url))).head.g.churches, byId = new Map(churches.map(b => [b.id, b]));
const ringOf = b => { const w = b.walls.filter(q => !q[5]); return toRings(w.map(q => [q[0], q[1]])); };
test('every one of them is a church of the map, once, and says where it was seen', () => {
  for (const [id, look] of Object.entries(MORE_CHURCHES)) { assert.ok(byId.has(id), `${id} is no church of the map`); assert.ok(!CHURCHES[id], id); assert.match(look.seen, /^(k \d+|c .+\.jpe?g|f \w{16,}|r (60|262)_\d+|https:\/\/.+)$/i, id); assert.match(look.roof, /^#[0-9a-f]{6}$/); }
});
test('towers and domes stand on their church and end in the right order', () => {
  for (const [id, look] of Object.entries(MORE_CHURCHES)) {
    const b = byId.get(id), rings = ringOf(b), over = p => { let n = 0; for (const [x, z] of p) if (inRings(rings, x, z)) n++; return n / p.length; };
    for (const t of look.towers) {
      const [A, B, , D] = towerCorners(t), grid = Array.from({ length: 100 }, (_, i) => { const u = (i % 10 + .5) / 10, v = (Math.floor(i / 10) + .5) / 10; return [A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v]; });
      assert.ok(over(grid) > .6, `${id}: only ${Math.round(over(grid) * 100)}% of a tower over its outline`);
      const h = [t.from ?? 0, t.top, ...(t.bends || []).map(q => q[0]), t.spire ?? t.top + 1, t.tip ?? 100]; for (let i = 1; i < h.length; i++) assert.ok(h[i] > h[i - 1], `${id}: ${h}`);
    }
    for (const d of look.domes || []) { const [x, z] = d.at; assert.ok(over([[x, z]]) === 1, `${id}: a dome beside it`); const h = [d.from, d.drum, d.top, d.tip]; for (let i = 1; i < 4; i++) assert.ok(h[i] > h[i - 1], `${id}: ${h}`); }
    for (const t of look.minarets || []) { assert.ok(over([t.at]) === 1, `${id}: a minaret beside it`); const h = [t.from, ...t.gallery, t.cone, t.top]; for (let i = 1; i < h.length; i++) assert.ok(h[i] > h[i - 1], `${id}: ${h}`); }
  }
});
test('all churches of the map can be built', () => {
  let triangles = 0; for (const b of churches) {
    const look = churchLook(b), parts = capped(besideTowers(b.parts, look), look), m = new LandmarkModel('Church', { ox: 0, oz: 0, ux: 1, uz: 0 }); assert.ok(parts.length, b.id); if (look.cap) assert.ok(mainHeight(parts) <= look.cap + .01, b.id);
    const outline = b.walls.map(([ax, az, bx, bz, d, court]) => ({ a: { x: ax, z: az }, b: { x: bx, z: bz }, dx: bx - ax, dz: bz - az, length: Math.hypot(bx - ax, bz - az), road: d > 0 ? { distance: d } : null, street: d > 0, court: !!court }));
    const pieces = piecesOf(parts, outline); for (const p of pieces) if (p.from < .5) { p.ground = 10; p.floor = 10.3; } buildChurch(m, look, pieces, { lift: 10, floor: 10.3 });
    for (const [kind, { position }] of m.parts) assert.ok(position.every(Number.isFinite), `${b.id}: ${kind}`); triangles += m.triangles;
  }
  assert.ok(triangles < 400000, `${triangles} triangles`); console.log(`${churches.length} churches, ${triangles} triangles, ${churches.filter(b => MORE_CHURCHES[b.id]?.seen || CHURCHES[b.id]).length} described`);
});
