import assert from 'node:assert/strict';
import test from 'node:test';
import { LandmarkModel, WINDOW, area, inset, ngon, outward, rect, triangulate } from '../js/landmark-kit.js';
import { LANDMARK_MODELS } from '../js/landmark-models.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';
import { getLocationLabel, TELEPORT_LOCATIONS } from '../js/city-config.js';
import { LOCKS, copingAt, fromLocks, gateDeck, gateOf, lockPools, lockWater, toLocks } from '../js/ottawa-locks.js';

const FLAT = { ox: 0, oz: 0, ux: 1, uz: 0 };
const corners = (part) => { const p = part.position, out = []; for (let i = 0; i < p.length; i += 3) out.push([p[i], p[i + 1], p[i + 2]]); return out; };
const near = (a, b, tolerance, message) => assert.ok(Math.abs(a - b) <= tolerance, `${message}: ${a} is not within ${tolerance} of ${b}`);

test('walls face outwards whichever way round the outline is given', () => {
  for (const poly of [rect(2, 3, 12, 9), rect(2, 3, 12, 9).reverse()]) {
    const m = new LandmarkModel('box', FLAT);
    m.prism(poly, 0, 5);
    const { position: p, normal: n } = m.part('stone');
    for (let i = 0; i < p.length; i += 3) {
      const out = (p[i] - 7) * n[i] + (p[i + 1] - 2.5) * n[i + 1] + (p[i + 2] - 6) * n[i + 2];
      assert.ok(out > 0, 'away from the middle of the box');
    }
  }
});

test('a frame turns and moves a model without mirroring it', () => {
  const m = new LandmarkModel('turned', { ox: 100, oz: -50, ux: 0, uz: 2 });
  const [x, z] = m.world(3, 4);
  assert.deepEqual([x, z], [96, -47]);
  m.local(x, z).forEach((v, i) => near(v, [3, 4][i], 1e-9, 'there and back'));
});

test('any simple outline is covered exactly once', () => {
  const shapes = [rect(0, 0, 4, 3), ngon(1, 1, 5, 9), [[0, 0], [10, 0], [10, 8], [7, 8], [7, 3], [3, 3], [3, 8], [0, 8]], [[0, 0], [5, 0], [10, 0], [10, 5], [0, 5]]];
  for (const shape of shapes) for (const poly of [shape, [...shape].reverse()]) {
    const sum = triangulate(poly).reduce((s, t) => s + Math.abs(area(t.map((i) => poly[i]))), 0);
    near(sum, Math.abs(area(poly)), 1e-6, 'area');
  }
});

test('an inset outline keeps its distance from every edge', () => {
  assert.deepEqual(outward(inset(rect(0, 0, 10, 6), 1)).map((p) => p.map(Math.round)), outward(rect(1, 1, 9, 5)));
});

test("a pitched roof's ridge lies where it is asked for, whichever corner the outline starts from", () => {
  const poly = rect(0, 0, 10, 40);
  for (let k = 0; k < 4; k++) {
    const m = new LandmarkModel('roof', FLAT);
    m.roof([...poly.slice(k), ...poly.slice(0, k)], 5, [5, 8], [5, 32], 11);
    const top = corners(m.part('copper')).filter((c) => c[1] === 11);
    assert.ok(top.length && top.every((c) => c[0] === 5 && (c[2] === 8 || c[2] === 32)));
    const { normal } = m.part('copper');
    for (let i = 1; i < normal.length; i += 3) assert.ok(normal[i] > 0.3, 'every slope faces the sky');
  }
});

test('windows lie on their wall, facing the same way', () => {
  const m = new LandmarkModel('wall', FLAT);
  const bays = m.facade([0, 6], [20, 6], 0, 10, { rows: [{ y: 2, h: 3, w: 2, style: WINDOW.POINTED, lights: 2 }], pitch: 5, margin: 0 });
  assert.equal(bays.length, 4);
  const w = m.part('window');
  for (let i = 0; i < w.position.length; i += 3) { near(w.position[i + 2], 6, 0.2, 'on the wall'); assert.ok(w.normal[i + 2] > 0.99); }
  assert.equal(Math.floor(w.aData[2]), WINDOW.POINTED);
});

// Highest points from the federal surface survey, metres above sea level less FRAME.H0
// (the locks': the railing on the top gate; the Heritage Building's: 57.9 in the survey, which misses the top of a spire)
const TOPS = { Parliament: 143.6, 'East Block': 97.2, 'West Block': 125.4, 'National War Memorial': 56.4, 'Tomb of the Unknown Soldier': 37.8, 'Château Laurier': 94, 'Château Laurier terrace': 40.3, 'National Arts Centre': 57.8, 'Ottawa Locks': 24.3,
  'Ottawa City Hall': 75, 'City Hall Heritage Building': 60.5, 'City Hall bridge': 36.8 };

for (const { build, buildings } of LANDMARK_MODELS) {
  const model = build();
  test(`${model.name}: a sound model, as high as the survey, on its mapped footprint`, () => {
    let top = -Infinity;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [kind, part] of model.parts) {
      const n = part.position.length / 3;
      assert.ok(['stone', 'copper', 'plain', 'bronze', 'glass', 'window'].includes(kind), kind);
      assert.deepEqual([part.normal.length, part.uv.length, part.aColor.length, part.aData.length], [n * 3, n * 2, n * 3, n * 4]);
      for (const list of Object.values(part)) assert.ok(list.every(Number.isFinite), `${kind}: only numbers`);
      for (const [x, y, z] of corners(part)) { top = Math.max(top, y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); }
    }
    near(top, TOPS[model.name], 2.5, 'the highest point');
    assert.ok(model.triangles < 60000, `${model.triangles} triangles`);
    if (!buildings.length) return;
    const mapped = [Infinity, Infinity, -Infinity, -Infinity];
    for (const id of buildings) {
      const b = CITY_DATA.buildings.find((q) => q.id === id);
      assert.ok(b, `${id} is in the map data`);
      for (let i = 0; i < b.ring.length; i += 2) { mapped[0] = Math.min(mapped[0], b.ring[i]); mapped[1] = Math.min(mapped[1], b.ring[i + 1]); mapped[2] = Math.max(mapped[2], b.ring[i]); mapped[3] = Math.max(mapped[3], b.ring[i + 1]); }
    }
    mapped.forEach((v, i) => near(box[i], v, 4, `side ${i} of its bounding box`));
  });
}

test('the locks go down from the canal to the river, each gate between two levels', () => {
  assert.equal(LOCKS.water.length, LOCKS.gates.length + 1, 'a level above, between and below the gates');
  for (let k = 1; k < LOCKS.water.length; k++) assert.ok(LOCKS.water[k] <= LOCKS.water[k - 1], 'never uphill');
  LOCKS.gates.forEach(([tip, hinge], k) => {
    assert.ok(tip < hinge, 'the leaves point up the canal, against the water');
    near(lockWater(...fromLocks(tip - 1, 0)), LOCKS.water[k], 1e-9, 'the water above the gate');
    if (hinge + 1 < LOCKS.to) near(lockWater(...fromLocks(hinge + 1, 3)), LOCKS.water[k + 1], 1e-9, 'the water below the gate');
    assert.ok(copingAt(tip) > LOCKS.water[k] + 1, 'the walls stand above the water');
  });
  const [s, q] = toLocks(...fromLocks(120, -7));
  near(s, 120, 1e-9, 'along'); near(q, -7, 1e-9, 'across');
  assert.ok(Number.isNaN(lockWater(...fromLocks(120, 30))), 'no lock water away from the locks');
});

test('every level piece of lock water lies between its own gates, and together they cover the outline once', () => {
  const canal = CITY_DATA.water.find((w) => w.kind !== 'lock' && w.ring.length < 400 && lockPools(w.ring).length > 12);
  assert.ok(canal, "the canal's outline along the locks");
  const pools = lockPools(canal.ring), flat = (ring) => ring.reduce((out, v, i) => (i % 2 ? out : [...out, [v, ring[i + 1]]]), []);
  for (const { y, ring } of pools) for (const [x, z] of flat(ring)) {
    const [s, q] = toLocks(x, z), nudge = [-0.2, 0.2].map((d) => lockWater(...fromLocks(s + d, q * 0.98)));
    assert.ok(nudge.some((level) => level === y) || s < -52 || s > 290, `${s.toFixed(1)}/${q.toFixed(1)} belongs to the water at ${y}`);
  }
  near(pools.reduce((sum, p) => sum + Math.abs(area(flat(p.ring))), 0), Math.abs(area(flat(canal.ring))), 5, 'covered area');
});

test('the mapped footbridges across the locks are the nine gates, their planks just above the walls', () => {
  const walks = CITY_DATA.roads.filter((r) => r.gate !== undefined);
  assert.deepEqual(walks.map((r) => r.gate).sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const r of walks) {
    assert.equal(gateOf(r.pts), r.gate);
    for (const y of r.ys) near(y, gateDeck(r.gate), 0.01, r.id);
    for (const i of [0, r.pts.length - 2]) near(gateDeck(r.gate), copingAt(toLocks(r.pts[i], r.pts[i + 1])[0]), 0.35, `${r.id}: a step down to the bank`);
  }
  // (the locks are straight; the canal's other footbridges are no gates)
  assert.equal(gateOf([600, 60, 640, 90]), -1);
});

test('beside a landmark, the place is called after it', () => {
  const at = ([x, z]) => getLocationLabel(x, z);
  assert.equal(at(fromLocks(150, 20)), 'Ottawa Locks');
  assert.equal(at(fromLocks(20, -20)), 'Ottawa Locks'); // (also near the Château across the water)
  assert.equal(at([-100, -500]), 'Château Laurier');
  assert.equal(at([TELEPORT_LOCATIONS.nac.x, TELEPORT_LOCATIONS.nac.z]), 'National Arts Centre');
  assert.equal(at([200, 0]), 'Ottawa City Hall');
  assert.equal(at([-500, -400]), 'Centre Block');
  assert.equal(at([0, 60]), 'Elgin Street');
  assert.match(at([TELEPORT_LOCATIONS.chateau.x, TELEPORT_LOCATIONS.chateau.z]), /Street/); // (on the Plaza Bridge)
});
