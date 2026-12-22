import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { FRAME, WORLD_BOUNDS, utmToWgs84, utmToWorld, wgs84ToUtm } from '../js/ottawa-frame.js';
import { CITY_DATA as CITY } from '../js/ottawa-geodata.js';
import { gridHeight, parseTerrain } from '../js/terrain-grid.js';

const file = fs.readFileSync(new URL('../data/ottawa-terrain.bin', import.meta.url));
const terrain = parseTerrain(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const SURVEYED = new Set(['hrdem', 'ottawa_lod1']);
const metres = (h) => h + FRAME.H0;
// The nearest point of the named bridge's deck to (x, z): its surveyed height in metres
const deckAt = (name, x, z) => {
  let best = Infinity, y;
  for (const r of CITY.roads) if (r.bridge && r.name === name) r.ys.forEach((h, i) => {
    const d = Math.hypot(r.pts[2 * i] - x, r.pts[2 * i + 1] - z);
    if (d < best) { best = d; y = metres(h); }
  });
  return y;
};

test('the frame matches UTM 18N (reference values from pyproj)', () => {
  for (const [lon, lat, E, N] of [
    [-75.70543890366972, 45.41144148269632, 444800, 5028900],
    [-75.6975, 45.4215, 445430.90142, 5030012.03791],
    [-75.6801407, 45.43319796, 446800.00019, 5031299.99901]
  ]) {
    const p = wgs84ToUtm(lon, lat), q = utmToWgs84(p.E, p.N);
    assert.ok(Math.hypot(p.E - E, p.N - N) < 0.001);
    assert.ok(Math.abs(q.lon - lon) < 1e-9 && Math.abs(q.lat - lat) < 1e-9);
  }
});

test('the terrain covers the frame, from the Ottawa River up to Parliament Hill', () => {
  assert.deepEqual([terrain.minX, terrain.minZ, terrain.maxX, terrain.maxZ], WORLD_BOUNDS);
  const lowest = metres(terrain.heights.reduce((a, b) => Math.min(a, b))), highest = metres(terrain.heights.reduce((a, b) => Math.max(a, b)));
  assert.ok(lowest > 41 && lowest < 42 && highest > 85 && highest < 95, `${lowest} to ${highest} m`);
});

test('the streets meet at Laurier and Elgin, the origin', () => {
  const near = (name) => Math.min(...CITY.roads.filter((r) => r.name === name).flatMap((r) => {
    const d = [];
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i, i + 4), dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (dx * dx + dz * dz || 1)));
      d.push(Math.hypot(ax + t * dx, az + t * dz));
    }
    return d;
  }));
  assert.ok(near('Laurier Avenue West') < 10);
  assert.ok(near('Elgin Street') < 10);
});

test('the canal lies well above the river', () => {
  const canal = utmToWorld(446160, 5030120), river = metres(terrain.heights.reduce((a, b) => Math.min(a, b)));
  assert.ok(metres(gridHeight(terrain, canal.x, canal.z)) - river > 15);
});

test('nearly every building has a surveyed height', () => {
  const surveyed = CITY.buildings.filter((b) => SURVEYED.has(b.heightSource)).length;
  assert.ok(CITY.buildings.length > 3000 && surveyed / CITY.buildings.length > 0.95);
  // typical roofs, not spires: Parliament's West Block stays well below the Peace Tower
  const height = (name) => CITY.buildings.find((b) => b.name === name).h;
  assert.ok(height('West Block') < 40 && height('Peace Tower') > 70);
  assert.ok(CITY.buildings.every((b) => b.h > 0 && b.h < 130));
  assert.ok(CITY.buildings.every((b) => !SURVEYED.has(b.heightSource) || b.h >= 2.5));
});

test('behind Parliament the ground falls to the river', () => {
  const at = (E, N) => { const p = utmToWorld(E, N); return metres(gridHeight(terrain, p.x, p.z)); };
  let top = 0, bottom = Infinity;
  for (let N = 5030400; N <= 5030800; N += 4) { const h = at(445200, N); top = Math.max(top, h); bottom = Math.min(bottom, h); }
  assert.ok(top > 75 && bottom < 43, `${top} to ${bottom} m`);
});

test('no street or path leaves the map', () => {
  const [x0, z0, x1, z1] = WORLD_BOUNDS, out = [];
  const check = (id, p) => { for (let i = 0; i < p.length; i += 2) if (p[i] < x0 - 0.1 || p[i] > x1 + 0.1 || p[i + 1] < z0 - 0.1 || p[i + 1] > z1 + 0.1) out.push(id); };
  for (const r of [...CITY.roads, ...CITY.railways]) check(r.id, r.pts);
  check('graph', CITY.roadGraph.nodes);
  assert.deepEqual(out, []);
});

test('the bridges stand at their surveyed height', () => {
  // over the canal: about 11 m above the water
  const laurier = deckAt('Laurier Avenue West', 340, -140);
  assert.ok(laurier > 71 && laurier < 75, `Laurier Avenue Bridge at ${laurier} m`);
});

test('streets have their real widths', () => {
  const widths = (name) => CITY.roads.filter((r) => r.name === name && !/^(footway|cycleway|path)$/.test(r.kind)).map((r) => r.width).sort((a, b) => a - b);
  const median = (a) => a[a.length >> 1];
  assert.ok(median(widths('Laurier Avenue West')) > 12);
  assert.ok(median(widths('Bank Street')) > 9 && median(widths('Bank Street')) < 13);
});

test('loops and plazas keep their shape', () => {
  assert.ok(CITY.roads.every((r) => r.pts.length > 4 || r.pts[0] !== r.pts[2] || r.pts[1] !== r.pts[3]));
  assert.ok(CITY.parks.filter((p) => p.kind === 'plaza').length > 30);
});
