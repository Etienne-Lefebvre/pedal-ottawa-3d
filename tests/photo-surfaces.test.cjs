// The photos of the ground and the walls (js/photo-surfaces.js), and what stands beside the lanes (js/ottawa-geometry.js)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { loadModule } = require('./helpers/module.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('js/photo-surfaces.js');
const names = Object.keys(new Function(`return ${/export const TILES = (\{[^}]*\})/.exec(source)[1]}`)());
const sizes = [...read('js/quality.js').matchAll(/photo: (\d+)/g)].map((m) => Number(m[1])); // high, medium, low

/** Pixels across and down a WebP picture (lossy: "VP8 ") */
function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('latin1', 8, 16), 'WEBPVP8 ', file);
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test('every photo is there in the size each level asks for', () => {
  assert.equal(sizes.length, 3);
  for (const name of names) for (const kind of ['grain', 'relief']) for (const size of sizes) {
    assert.deepEqual(webpSize(path.join(root, 'data', 'textures', `${name}-${kind}-${size}.webp`)), [size, size]);
  }
  for (const name of names) assert.match(read('tools/fetch-textures.py'), new RegExp(`"${name}": \\(`));
});

test('the photos stay small: at most 6 MB on High and 1.5 MB on a phone', () => {
  const total = (size) => names.reduce((sum, name) => sum + ['grain', 'relief'].reduce((s, kind) => s + fs.statSync(path.join(root, 'data', 'textures', `${name}-${kind}-${size}.webp`)).size, 0), 0) / 1048576;
  assert.ok(total(sizes[0]) < 6, `${total(sizes[0])} MB`);
  assert.ok(total(sizes[2]) < 1.5, `${total(sizes[2])} MB`);
});

test('things on the lanes go beside them, and nothing else moves', () => {
  // A street along x, 10 m wide, a bridge over it, and a building north of the street
  const road = (kind, pts, more = {}) => ({ kind, width: 10, pts, ...more });
  const CITY_DATA = { roads: [road('primary', [-100, 0, 100, 0]), road('primary', [0, -100, 0, 100], { bridge: true }), road('footway', [-100, 30, 100, 30])] };
  const { besideLanes } = loadModule(read('js/ottawa-geometry.js'), { imports: { 'three/webgpu': {}, './city-config.js': { CITY_DATA } } });
  const same = (a, b) => assert.deepEqual({ ...a }, b);
  same(besideLanes(20, 9), { x: 20, z: 9 });
  same(besideLanes(20, 4.6), { x: 20, z: 4.6 }); // (on the curb)
  same(besideLanes(0, 40), { x: 0, z: 40 }); // (under the bridge)
  same(besideLanes(50, 30), { x: 50, z: 30 }); // (on a path)
  const moved = besideLanes(20, 3, 0.7);
  assert.ok(moved.z >= 5.7 && Math.hypot(moved.x - 20, moved.z - 3) < 3.5, JSON.stringify(moved));
  const north = besideLanes(20, 3, 0.7, (x, z) => z < 0);
  assert.ok(north.z <= -5.7, JSON.stringify(north));
  assert.equal(besideLanes(20, 3, 0.7, () => false), null);
});

test('the letterboxes come from OpenStreetMap', () => {
  const boxes = JSON.parse(/"postBoxes":(\[[^\]]*\])/.exec(read('js/ottawa-geodata.js'))[1]);
  assert.ok(boxes.length > 50);
  assert.match(read('js/street-details.js'), /for \(const box of CITY_DATA\.postBoxes/);
});

test('a place in a building or against its wall is found, but not under an arch or where it does not matter', () => {
  const { wallsNear } = loadModule(read('js/ottawa-geometry.js'), { imports: { 'three/webgpu': {}, './city-config.js': { CITY_DATA: { roads: [] } } } });
  const house = [0, 0, 60, 0, 60, 30, 0, 30], arch = { ring: [100, 0, 110, 0, 110, 10, 100, 10], minHeight: 4 };
  const atWall = wallsNear([{ ring: house }, arch], 0.5, (x) => x < 200);
  assert.equal(atWall(30, 15), true);
  assert.equal(atWall(30, -0.4), true);
  assert.equal(atWall(30, -0.6), false);
  assert.equal(atWall(60.4, 29), true);
  assert.equal(atWall(105, 5), false);
  assert.equal(wallsNear([{ ring: house }], 0.5, () => false)(30, 15), false);
});
