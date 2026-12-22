import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { FRAME, WORLD_BOUNDS, lv95ToWgs84, lv95ToWorld, wgs84ToLv95 } from '../js/geneva-frame.js';
import { GENEVA_DATA as CITY } from '../js/geneva-geodata.js';
import { gridHeight, parseTerrain } from '../js/terrain-grid.js';

const file = fs.readFileSync(new URL('../data/geneva-terrain.bin', import.meta.url));
const terrain = parseTerrain(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const SURVEYED = new Set(['hrdem', 'ottawa_lod1']);
const metres = (h) => h + FRAME.H0;

test('the frame matches UTM 18N (reference values from pyproj)', () => {
  for (const [lon, lat, E, N] of [
    [-75.70543890366972, 45.41144148269632, 444800, 5028900],
    [-75.6975, 45.4215, 445430.90142, 5030012.03791],
    [-75.6801407, 45.43319796, 446800.00019, 5031299.99901]
  ]) {
    const p = wgs84ToLv95(lon, lat), q = lv95ToWgs84(p.E, p.N);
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
  const canal = lv95ToWorld(446160, 5030120), river = metres(terrain.heights.reduce((a, b) => Math.min(a, b)));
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
