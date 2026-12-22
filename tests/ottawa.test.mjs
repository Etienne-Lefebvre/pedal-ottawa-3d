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

const pieces = (pts) => { const out = []; for (let i = 2; i < pts.length; i += 2) out.push(pts.slice(i - 2, i + 2)); return out; };
const lengthOf = (pts) => pieces(pts).reduce((L, [ax, az, bx, bz]) => L + Math.hypot(bx - ax, bz - az), 0);

test('Laurier has protected lanes on both sides', () => {
  const laurier = CITY.roads.find((r) => r.name === 'Laurier Avenue West' && lengthOf(r.pts) > 60);
  assert.ok(laurier);
  // the two one-way tracks west of Elgin, by their OpenStreetMap numbers
  for (const id of ['w581290097', 'w589537682']) {
    const lane = CITY.roads.find((r) => r.id === id);
    const protectedLength = lane.sep.reduce((L, [a, b]) => L + b - a, 0);
    assert.ok(protectedLength > lengthOf(lane.pts) * 0.6, `${id}: ${protectedLength} m`);
  }
});

test('separators lie on their track', () => {
  for (const r of CITY.roads) for (const [a, b, side] of r.sep || []) {
    assert.ok(r.kind === 'cycleway' && a >= 0 && b > a && b <= lengthOf(r.pts) + 0.2 && Math.abs(side) === 1, r.id);
  }
});

test('car lanes stay out of the bike tracks', () => {
  const g = CITY.roadGraph, at = (n) => [g.nodes[n * 2], g.nodes[n * 2 + 1]];
  const lanes = [];
  for (const [a, b, , , , , mid, bridge, cars] of g.links) {
    if (!cars) continue;
    for (const [ax, az, bx, bz] of pieces([...at(a), ...mid, ...at(b)])) {
      const L = Math.hypot(bx - ax, bz - az), rx = -(bz - az) / L, rz = (bx - ax) / L;
      for (const o of [...cars[0], ...cars[1].map((v) => -v)]) lanes.push([ax + rx * o, az + rz * o, (bx - ax) / L, (bz - az) / L, L, !!bridge]);
    }
  }
  let metres = 0, overlapping = 0;
  for (const r of CITY.roads) if (r.sep) for (const [ax, az, bx, bz] of pieces(r.pts)) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 0.5; s < L; s++) {
      metres++;
      const x = ax + ux * s, z = az + uz * s;
      if (lanes.some(([px, pz, dx, dz, l, bridge]) => {
        const t = (x - px) * dx + (z - pz) * dz;
        return bridge === !!r.bridge && t > 0 && t < l && Math.abs(dx * ux + dz * uz) > 0.9 && Math.abs((x - px) * dz - (z - pz) * dx) < 0.9 + r.width / 2;
      })) overlapping++;
    }
  }
  assert.ok(metres > 4000, `${metres} m of separated tracks`);
  assert.ok(overlapping / metres < 0.03, `${overlapping} of ${metres} m`);
});

test('the paths under the bridges stay open and the crossings are marked', () => {
  assert.ok(CITY.underpasses.length > 100);
  assert.ok(CITY.crossings.length > 400 && CITY.crossings.every((c) => /^(lines|ladder|zebra)$/.test(c.style)));
  assert.ok(CITY.crossrides.length > 30);
});

test('buildings keep the materials OpenStreetMap gives them', () => {
  const named = (name) => CITY.buildings.find((b) => b.name === name);
  for (const name of ['East Block', 'West Block', 'Confederation Building']) {
    assert.equal(named(name).material, 'sandstone', name);
    assert.equal(named(name).roofMaterial, 'copper', name);
  }
  assert.equal(CITY.buildings.filter((b) => 'material' in b && !b.material).length, 0);
});

test('the mapped shops belong to buildings beside them', () => {
  const kinds = CITY.meta.shopKinds, shops = CITY.buildings.filter((b) => b.shops);
  assert.ok(shops.length > 400, 'in some hundred buildings');
  let far = 0, all = 0;
  for (const b of shops) for (let i = 0; i < b.shops.length; i += 3) {
    const [x, z, kind] = b.shops.slice(i, i + 3);
    assert.ok(kinds[kind], 'a known kind');
    let d = Infinity;
    for (let k = 0; k < b.ring.length; k += 2) {
      const n = (k + 2) % b.ring.length, dx = b.ring[n] - b.ring[k], dz = b.ring[n + 1] - b.ring[k + 1];
      const t = Math.max(0, Math.min(1, ((x - b.ring[k]) * dx + (z - b.ring[k + 1]) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(b.ring[k] + dx * t - x, b.ring[k + 1] + dz * t - z));
    }
    all++;
    if (d > 15.2) far++;
  }
  assert.ok(far < all * 0.03, `${far} of ${all} far from a wall`); // (shops mapped as a whole building)
});
