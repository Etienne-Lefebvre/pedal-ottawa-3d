// The street lamps' light, worked out once for the whole map (js/lamp-field.js)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { loadModule } = require('./helpers/module.cjs');

class Light { static registerNode() {} }
const anything = new Proxy({}, { get: () => () => {}, has: () => true });
const { bakeLamps, buildingCells } = loadModule(fs.readFileSync(path.join(__dirname, '..', 'js', 'lamp-field.js'), 'utf8'),
  { imports: { 'three/webgpu': { Light, AnalyticLightNode: class {}, DataTexture: class {}, Vector2: class {} }, 'three/tsl': anything } });

const BOUNDS = [-60, -60, 60, 60], CELL = 2;
/** What the picture holds at (x, z): the light, the side it comes from and the lamps' height (m) */
const at = ({ data, cols }, x, z) => {
  const i = (Math.floor((z + 60) / CELL) * cols + Math.floor((x + 60) / CELL)) * 4;
  return { light: (data[i + 2] / 255) ** 2 * 2.5, x: data[i] / 127.5 - 1, z: data[i + 1] / 127.5 - 1, y: data[i + 3] / 255 * 80 - 10 };
};
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a}, not ${b}`);

test('a lamp lights the ground below it most and nothing far away', () => {
  const map = bakeLamps([{ x: 0, y: 35, z: 0 }], [], BOUNDS), below = at(map, 1, 1), beside = at(map, 13, 1), far = at(map, 35, 1);
  near(below.light, 1, 0.1);
  near(below.y, 35, 0.4);
  assert.ok(beside.light > 0.2 && beside.light < 0.6, `${beside.light}`);
  assert.ok(beside.x < -0.7, 'the light comes from the lamp, to the west');
  near(beside.z, 0, 0.12);
  assert.equal(far.light, 0);
});

test('between two lamps the light adds up and comes from above', () => {
  const map = bakeLamps([{ x: -13, y: 8, z: 1 }, { x: 15, y: 8, z: 1 }], [], BOUNDS), one = bakeLamps([{ x: -13, y: 8, z: 1 }], [], BOUNDS);
  const onGround = (p) => p.light * Math.sqrt(1 - p.x ** 2 - p.z ** 2); // (what comes from the sides cancels out)
  near(onGround(at(map, 1, 1)), 2 * onGround(at(one, 1, 1)), 0.03);
  near(at(map, 1, 1).x, 0, 0.1);
});

test('a building keeps the light out of its yard, not off its wall', () => {
  const house = { ring: [8, -40, 16, -40, 16, 40, 8, 40] }, map = bakeLamps([{ x: 0, y: 8, z: 1 }], [house], BOUNDS), open = bakeLamps([{ x: 0, y: 8, z: 1 }], [], BOUNDS);
  assert.equal(at(map, 19, 1).light, 0);
  assert.ok(at(open, 19, 1).light > 0.05);
  near(at(map, 7, 1).light, at(open, 7, 1).light, 0.001);
});

test('buildings are filled in without their courtyards, parts and bridges', () => {
  const ring = [-20, -20, 20, -20, 20, 20, -20, 20], cells = (b) => buildingCells([b], -60, -60, 60, 60).reduce((a, b) => a + b, 0);
  assert.equal(cells({ ring }), 400);
  assert.equal(cells({ ring, holes: [[-10, -10, 10, -10, 10, 10, -10, 10]] }), 300);
  assert.equal(cells({ ring, part: true }), 0);
  assert.equal(cells({ ring, minHeight: 4 }), 0);
});
