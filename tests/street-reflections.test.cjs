// The two maps behind the reflections around Elgin and Laurier and along Elgin: the buildings (js/glass.js) and the lamps (js/lamp-shine.js)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { loadModule } = require('./helpers/module.cjs');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
// Stand-in for the shader language: whatever is called or read gives another one of itself
const anything = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything), apply: () => anything, has: () => true });
const three = { DataUtils: { toHalfFloat: (v) => v }, DataTexture: class { constructor(data) { this.data = data; } }, Color: class { setHex() { return this; } }, Vector3: class {}, Light: class { static registerNode() {} }, AnalyticLightNode: class {}, Vector2: class {} };
const lampField = loadModule(read('lamp-field.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything } });
const surfaces = loadModule(read('photo-surfaces.js').replaceAll('import.meta.url', "'file:///js/'"), { imports: { 'three/webgpu': three, 'three/tsl': anything, './quality.js': { quality: { preset: {} } } } });
const { ELGIN, PILOT, SQUARE, fromStreets, inLook, toStreets } = surfaces;
const glass = loadModule(read('glass.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything, './lamp-field.js': lampField, './photo-surfaces.js': surfaces, './quality.js': { quality: { preset: {} } } } });
const { mapLampsToMirror } = loadModule(read('lamp-shine.js'), { imports: { 'three/webgpu': three, 'three/tsl': anything, './glass.js': glass, './photo-surfaces.js': surfaces, './seasons.js': { snowCover: anything } } });

/** The cell of a map (as its function gives it back) that (x, z) is in */
const cellAt = ({ s0, q0, cols, cell }, x, z) => { const [s, q] = toStreets(x, z); return Math.floor((q - q0) / cell) * cols + Math.floor((s - s0) / cell); };
/** The height that the building map holds at (x, z), or null for none */
const roofAt = (map, x, z) => { const a = map.cells[cellAt(map, x, z) * 4 + 3]; return a ? a / 255 * 130 - 10 : null; };
const box = (x, z, s) => [x - s, z - s, x + s, z - s, x + s, z + s, x - s, z + s], colour = { r: 0.25, g: 0.25, b: 0.25 };

test('the look is a circle around Elgin and Laurier, one around Confederation Square and a strip along Elgin, and both maps reach past it', () => {
  assert.ok(inLook(0, 0) && inLook(-240, 0) && !inLook(-260, 0) && inLook(-260, 0, 15));
  const highway = fromStreets(ELGIN.across, ELGIN.to), beside = (side, down) => fromStreets(ELGIN.across + side, down);
  assert.ok(Math.hypot(highway[0] - 622, highway[1] - 1061) < 8, `Elgin ends at Highway 417, (622, 1061), not ${highway}`);
  assert.ok(inLook(423, 713) && inLook(-262, -339) && inLook(-131, -391) && !inLook(-330, -307), 'Gladstone and both arms around the War Memorial, not Metcalfe');
  assert.ok(inLook(...highway) && inLook(...beside(80, 500)) && inLook(...beside(-80, 500)) && !inLook(...beside(100, 500)) && !inLook(...beside(0, ELGIN.to + 100)));
  const glassMap = glass.mapForGlass([], () => 0), lampMap = mapLampsToMirror([]);
  for (const { s0, q0, cols, rows, cell } of [glassMap, lampMap]) for (const [x, z] of [[-PILOT.none, 0], [0, -PILOT.none], [SQUARE.x - SQUARE.none, SQUARE.z], [SQUARE.x, SQUARE.z - SQUARE.none], beside(ELGIN.none, ELGIN.to), beside(0, ELGIN.to + ELGIN.none)]) {
    const [s, q] = toStreets(x, z);
    assert.ok(s - s0 > 60 && q - q0 > 60 && s0 + cols * cell - s > 60 && q0 + rows * cell - q > 60);
  }
});

test('the glass knows how high the buildings and the ground are, in the world', () => {
  const far = fromStreets(-20, 700), map = glass.mapForGlass([
    { ring: box(60, -40, 15), top: () => 45, colour }, { ring: box(60, -40, 6), top: () => 20, colour }, // (a lower part inside a higher one)
    { ring: box(-100, 30, 20), holes: [box(-100, 30, 8)], top: () => 12, colour }, { ring: box(900, 0, 20), top: () => 12, colour },
    { ring: box(...far, 12), top: () => 22, colour }], (x, z) => 5 + z / 50);
  assert.ok(Math.abs(roofAt(map, 60, -40) - 45) < 0.5);
  assert.ok(Math.abs(roofAt(map, -114, 30) - 12) < 0.5);
  assert.ok(Math.abs(roofAt(map, ...far) - 22) < 0.5, 'down Elgin too');
  assert.equal(roofAt(map, -100, 30), null, 'a courtyard stays open');
  assert.equal(roofAt(map, 0, 0), null);
  // The ground follows the hill, and a building only hides a lamp if it is higher than the ground there by a storey or two
  for (const [x, z] of [[0, 0], [100, -100], far]) assert.ok(Math.abs(map.taken[cellAt(map, x, z) * 2 + 1] / 255 * 64 - 10 - 5 - z / 50) < 0.3);
  assert.equal(map.taken[cellAt(map, 60, -40) * 2], 255);
  assert.equal(map.taken[cellAt(map, ...far) * 2], 0, `${far[1]} is up the hill: 3 m is no obstacle`);
});

test('every spot of the road finds the lamps nearest to its mirrored line of sight', () => {
  const lamps = [];
  for (let x = -300; x <= 700; x += 27) for (let z = -300; z <= 900; z += 31) lamps.push({ x: x + 0.3, y: 9 + x / 100, z: z - 0.2 });
  lamps.push({ x: 2500, y: 9, z: 0 });
  const map = mapLampsToMirror(lamps), { all, s0, q0, cols, rows, cell, lamps: LAMPS } = map;
  assert.equal(LAMPS, 7);
  assert.equal(all.length, cols * rows * LAMPS * 4);
  for (const [c, r] of [[84, 84], [100, 71], [85, 200], [90, rows - 40]]) {
    const [x, z] = fromStreets(s0 + (c + 0.5) * cell, q0 + (r + 0.5) * cell);
    const nearest = lamps.map((l) => Math.hypot(l.x - x, l.z - z)).sort((a, b) => a - b).slice(0, LAMPS);
    for (let i = 0; i < LAMPS; i++) {
      const [lx, ly, lz, there] = all.slice(((r * cols + c) * LAMPS + i) * 4);
      assert.equal(there, 1);
      assert.ok(Math.abs(Math.hypot(lx, lz) - nearest[i]) < 0.05);
      assert.ok(Math.abs(ly - 9 - (x + lx - 0.3) / 100) < 0.01, 'at its own height');
    }
  }
});

test('with fewer lamps than a cell holds, the rest stays dark', () => {
  const map = mapLampsToMirror([{ x: 1, y: 8, z: 1 }]), at = cellAt(map, 1, 1) * map.lamps * 4;
  assert.ok(Math.hypot(map.all[at], map.all[at + 2]) < map.cell);
  assert.deepEqual([map.all[at + 1], ...map.all.slice(at + 3, at + 8)], [8, 1, 0, 0, 0, 0]);
});
