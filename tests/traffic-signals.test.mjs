import assert from 'node:assert/strict';
import test from 'node:test';
import { placeSignals } from '../tools/traffic-signals.mjs';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.3, `${msg}: ${a} instead of ${b}`);
const road = (ways) => (x, z) => ways.some((w) => w.pts.some((p, i) => {
  if (!i) return false;
  const [ax, az] = w.pts[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z) < w.width / 2 + 0.6;
}));

test('a pole for every approach, beyond the crossing street on the right, its arm over the lanes', () => {
  const ways = [
    { nodes: [1, 9, 2], pts: [[0, 60], [0, 0], [0, -60]], width: 10, oneway: 0 }, // north-south
    { nodes: [3, 9, 4], pts: [[-60, 0], [0, 0], [60, 0]], width: 8, oneway: 0 }
  ];
  const { poles, left, junctions } = placeSignals({ signals: [{ id: 9 }], ways, onRoad: road(ways) });
  assert.equal(poles.length, 4); assert.equal(left, 0); assert.equal(junctions, 1);
  const north = poles.find((p) => Math.abs(p.yaw) < 0.01); // (facing south, for the traffic going north)
  near(north.x, 5.9, 'right of the lanes'); near(north.z, -5.2, 'beyond the crossing street');
  near(north.arm[0], -(5.9 - 2.5), 'the arm reaches the middle of the northbound lanes'); near(north.arm[1], 0, 'straight across');
  const corners = new Set(poles.map((p) => `${Math.sign(p.x)},${Math.sign(p.z)}`));
  assert.equal(corners.size, 4, 'one on each corner');
});

test('one junction where a street with a median crosses, and none for traffic leaving it', () => {
  const ways = [
    { nodes: [1, 10, 2], pts: [[-8, 60], [-8, 0], [-8, -60]], width: 7, oneway: -1 }, // southbound (drawn northwards)
    { nodes: [3, 11, 4], pts: [[8, 60], [8, 0], [8, -60]], width: 7, oneway: 1 }, // northbound
    { nodes: [5, 10, 11, 6], pts: [[-60, 0], [-8, 0], [8, 0], [60, 0]], width: 8, oneway: 0 }
  ];
  const { poles, junctions } = placeSignals({ signals: [{ id: 10 }, { id: 11 }], ways, onRoad: road(ways) });
  assert.equal(junctions, 1); assert.equal(poles.length, 4);
  const east = poles.find((p) => p.yaw < -1.5 && p.yaw > -1.6);
  near(east.x, 8 + 3.5 + 1.2, 'across both carriageways'); near(east.z, 4.9, 'on the right');
  assert.ok(poles.every((p) => !road(ways)(p.x, p.z)), 'none on the road');
});
