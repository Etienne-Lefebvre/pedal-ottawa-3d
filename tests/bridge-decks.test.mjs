import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_DATA as CITY } from '../js/ottawa-geodata.js';
import { deckReach, joinPath, roadBeside } from '../tools/bridge-decks.mjs';
import { measureWidths } from '../tools/street-widths.mjs';

// a 100 m bridge that rises 2 m to its middle, its sidewalk drawn from end to end with a wrong height at one end
const bridge = () => ({ pts: [0, 0, 50, 0, 100, 0], ys: [30, 32, 30], width: 16 });
const sidewalk = (more = {}) => ({ kind: 'footway', pts: [0, 10, 100, 11], ys: [30, 24], width: 2, ...more });
const low = () => 20;

test('a sidewalk lies at the height of the road beside it, all along the bridge', () => {
  const road = bridge(), path = sidewalk();
  const joined = joinPath(path, [road], low);
  assert.equal(path.beside, 1);
  assert.equal(joined.length, path.ys.length);
  path.ys.forEach((y, i) => assert.ok(Math.abs(y - (32 - Math.abs(path.pts[i * 2] - 50) * 0.04)) < 0.02, `${y} at ${path.pts[i * 2]}`));
});

test('paths that cross the bridge, or run too far from it, keep their height', () => {
  for (const pts of [[50, -30, 50, 30], [0, 30, 100, 30]]) {
    const path = sidewalk({ pts });
    assert.equal(joinPath(path, [bridge()], low).length, 0);
    assert.deepEqual([path.pts, path.ys, path.beside], [pts, [30, 24], undefined]);
  }
});

test('a path leaving the bridge goes to its own height in a straight line', () => {
  const path = sidewalk({ pts: [0, 10, 200, 10], ys: [30, 26] });
  joinPath(path, [bridge()], low);
  assert.equal(path.ys.at(-1), 26);
  for (let i = 1; i < path.ys.length; i++) assert.ok(Math.abs(path.ys[i] - path.ys[i - 1]) < 0.5, `a step at ${path.pts[i * 2]}`);
});

test('the deck reaches to the sidewalk joined to it, and its usual width on the other side', () => {
  const road = bridge(), joined = joinPath(sidewalk(), [road], low);
  assert.deepEqual(deckReach(road, joined), [[11.2, 10], [11.2, 10.5], [11.2, 11]]);
  assert.equal(deckReach(bridge(), joined), null);
});

test('a bridge is as wide as the streets it joins, whatever lies under it', () => {
  const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  const way = (id, x0, x1, more = {}) => ({ id, name: 'Main', kind: 'secondary', lanes: 4, oneway: false, pts: [[x0, 0], [x1, 0]], ...more });
  const curbs = (x0, x1, half) => [box(x0, -half - 2, x1, -half), box(x0, half, x1, half + 2)];
  const ways = [way(1, 0, 60), way(2, 60, 100, { bridge: true }), way(3, 100, 140, { bridge: true, name: 'Main East' }), way(4, 140, 200)];
  measureWidths(ways, [...curbs(0, 60, 9), ...curbs(60, 140, 6), ...curbs(140, 200, 10)]);
  assert.ok(ways.slice(1, 3).every((w) => Math.abs(w.width - 19) < 0.01), `${ways.map((w) => w.width)}`);
});

const PATH = /^(footway|path|cycleway|pedestrian|steps)$/;
test('no sidewalk of an Ottawa road bridge dips away from its road', () => {
  const decks = CITY.roads.filter((r) => r.bridge && r.ys && !PATH.test(r.kind));
  let checked = 0;
  for (const p of CITY.roads.filter((r) => r.beside)) for (let i = 0; i + 1 < p.ys.length; i++) {
    const [ax, az, bx, bz] = p.pts.slice(i * 2, i * 2 + 4), L = Math.hypot(bx - ax, bz - az);
    const road = L > 0.5 && roadBeside((ax + bx) / 2, (az + bz) / 2, (bx - ax) / L, (bz - az) / L, p.width, decks);
    if (!road || road.past) continue;
    checked++;
    assert.ok((p.ys[i] + p.ys[i + 1]) / 2 > road.y - 0.3, `${p.id} at ${ax}, ${az}: ${p.ys[i]} beside ${road.y}`);
  }
  assert.ok(checked > 100, `${checked} pieces`);
});

test('Laurier Avenue Bridge is one deck with its two sidewalks', () => {
  const road = CITY.roads.filter((r) => r.bridge && /^Laurier Avenue/.test(r.name));
  assert.ok(road.length && road.every((r) => r.deck && r.width > 16), 'as wide as the street on both sides of it');
  for (const id of ['w589110993', 'w589110998']) assert.ok(Math.min(...CITY.roads.find((r) => r.id === id).ys) > 30, id);
});

test('the Queensway passes above the streets under it', () => {
  for (const r of CITY.roads) if (r.bridge && r.name === 'Highway 417') assert.ok(Math.min(...r.ys) > 30.5, `${r.id}: ${r.ys}`);
});
