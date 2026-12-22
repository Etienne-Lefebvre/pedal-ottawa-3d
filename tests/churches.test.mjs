import assert from 'node:assert/strict';
import test from 'node:test';
import { inRings, mainHeight, pairs, piecesOf, toRings } from '../js/building-shapes.js';
import { besideTowers, buildChurch, CHURCHES, churchLook, hexColour, isChurch, towerCorners } from '../js/churches.js';
import { LandmarkModel } from '../js/landmark-kit.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';

const churches = CITY_DATA.buildings.filter(isChurch);

test('every church described by hand is on the map as a church', () => {
  assert.ok(churches.length >= 20, `${churches.length} churches`);
  for (const id of Object.keys(CHURCHES)) assert.ok(churches.some((b) => b.id === id), `${id} is no church`);
});

test('each tower stands on its church and ends in the right order', () => {
  for (const b of churches) for (const t of churchLook(b).towers) {
    const outline = toRings(pairs(b.ring)), corners = towerCorners(t), size = Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]);
    assert.ok(size > 3 && size < 12, `${b.name}: ${size} m wide`);
    let n = 0;
    for (let i = 0; i < 100; i++) { const u = (i % 10 + 0.5) / 10, v = (Math.floor(i / 10) + 0.5) / 10, [A, B, , D] = corners; if (inRings(outline, A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v)) n++; }
    assert.ok(n > 60, `${b.name}: only ${n}% of a tower over its outline`);
    const heights = [t.top, ...(t.bends || []).map(([y]) => y), t.spire ?? t.top + 1, t.tip ?? 100];
    for (let i = 1; i < heights.length; i++) assert.ok(heights[i] > heights[i - 1], `${b.name}: ${heights}`);
  }
});

test('all churches can be built, with windows and a way in', () => {
  let triangles = 0;
  for (const b of churches) {
    const look = churchLook(b), parts = besideTowers(b.parts || [{ r: b.ring, p: [[b.h, 0, 0]] }], look), m = new LandmarkModel('Church', { ox: 0, oz: 0, ux: 1, uz: 0 });
    assert.ok(parts.length && mainHeight(parts) > 2.4, b.name);
    const pieces = piecesOf(parts, []).map((p) => ({ ...p, road: p.from < 0.5 ? { distance: 12 } : null, ...(p.from < 0.5 && { ground: 10, floor: 10.3 }) }));
    buildChurch(m, look, pieces, { lift: 10, floor: 10.3 });
    for (const [kind, { position }] of m.parts) assert.ok(position.every(Number.isFinite), `${b.name}: ${kind}`);
    assert.ok(m.windowCount > 3, `${b.name}: ${m.windowCount} windows`);
    if (look.towers.length) assert.ok(m.colliders.length >= 4, b.name);
    triangles += m.triangles;
  }
  assert.ok(triangles < 60000, `${triangles} triangles`);
  assert.deepEqual(hexColour('#ffffff').map(Math.round), [1, 1, 1]);
});
