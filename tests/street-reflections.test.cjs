// The two maps behind the reflections around Elgin and Laurier: the buildings (js/glass.js) and the lamps (js/lamp-shine.js)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { loadModule } = require('./helpers/module.cjs');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
// Stand-in for the shader language: whatever is called or read gives another one of itself
const anything = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything), apply: () => anything, has: () => true });
const three = { DataTexture: class { constructor(data) { this.data = data; } }, Color: class { setHex() { return this; } }, Vector3: class {}, Light: class { static registerNode() {} }, AnalyticLightNode: class {}, Vector2: class {} };
const PILOT = { x: 0, z: 0, full: 215, none: 250 }, STREETS = { u: [0.866, -0.5], v: [0.5, 0.866] };
const lampField = loadModule(read('lamp-field.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything } });
const glass = loadModule(read('glass.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything, './lamp-field.js': lampField, './photo-surfaces.js': { PILOT, STREETS }, './quality.js': { quality: { preset: {} } } } });
const { mapLampsToMirror } = loadModule(read('lamp-shine.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything, './glass.js': glass, './photo-surfaces.js': { PILOT, photoShare: anything }, './seasons.js': { snowCover: anything } } });

/** The height that the building map holds at (x, z), or null for none */
const roofAt = (cells, x, z) => {
  const c = Math.floor((x * STREETS.u[0] + z * STREETS.u[1]) / 3) + 128, r = Math.floor((x * STREETS.v[0] + z * STREETS.v[1]) / 3) + 128, a = cells[(r * 256 + c) * 4 + 3];
  return a ? a / 255 * 130 - 10 : null;
};

test('the glass knows how high the buildings around it are, in the world', () => {
  const colour = { r: 0.25, g: 0.25, b: 0.25 }, box = (x, z, s) => [x - s, z - s, x + s, z - s, x + s, z + s, x - s, z + s];
  const cells = glass.mapForGlass([
    { ring: box(60, -40, 15), top: () => 45, colour }, { ring: box(60, -40, 6), top: () => 20, colour }, // (a lower part inside a higher one)
    { ring: box(-100, 30, 20), holes: [box(-100, 30, 8)], top: () => 12, colour }, { ring: box(900, 0, 20), top: () => 12, colour }], 0);
  assert.ok(Math.abs(roofAt(cells, 60, -40) - 45) < 0.5);
  assert.ok(Math.abs(roofAt(cells, -114, 30) - 12) < 0.5);
  assert.equal(roofAt(cells, -100, 30), null, 'a courtyard stays open');
  assert.equal(roofAt(cells, 0, 0), null);
});

test('every spot of the road finds the lamps nearest to its mirrored line of sight', () => {
  const lamps = [];
  for (let x = -300; x <= 300; x += 27) for (let z = -300; z <= 300; z += 31) lamps.push({ x: x + 0.3, y: 9 + x / 100, z: z - 0.2 });
  lamps.push({ x: 2000, y: 9, z: 0 });
  const data = mapLampsToMirror(lamps), LAMPS = 7, COUNT = 168, CELL = 4;
  assert.equal(data.length, COUNT * COUNT * LAMPS * 4);
  for (const [c, r] of [[0, 0], [84, 84], [100, 31], [167, 167]]) {
    const x = (c + 0.5) * CELL - COUNT * CELL / 2, z = (r + 0.5) * CELL - COUNT * CELL / 2;
    const nearest = lamps.map((l) => Math.hypot(l.x - x, l.z - z)).sort((a, b) => a - b).slice(0, LAMPS);
    for (let i = 0; i < LAMPS; i++) {
      const [lx, ly, lz, there] = data.slice((r * COUNT * LAMPS + c * LAMPS + i) * 4);
      assert.equal(there, 1);
      assert.ok(Math.abs(Math.hypot(lx - x, lz - z) - nearest[i]) < 0.01);
      assert.ok(Math.abs(ly - 9 - (lx - 0.3) / 100) < 0.01, 'at its own height');
    }
  }
});

test('with fewer lamps than a cell holds, the rest stays dark', () => {
  const data = mapLampsToMirror([{ x: 1, y: 8, z: 1 }]);
  assert.deepEqual([...data.slice(0, 8)], [1, 8, 1, 1, 0, 0, 0, 0]);
});
