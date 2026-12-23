import assert from 'node:assert/strict';
import test from 'node:test';
import { shareVertices, releaseUploaded } from '../js/geometry-memory.js';

class BufferAttribute {
  constructor(array, itemSize, normalized = false) { this.array = array; this.itemSize = itemSize; this.normalized = normalized; this.count = array.length / itemSize; }
}
const geometry = (attributes) => ({
  attributes: Object.fromEntries(Object.entries(attributes).map(([name, [size, values]]) => [name, new BufferAttribute(new Float32Array(values), size)])),
  index: null, groups: [], drawRange: { start: 0, count: Infinity },
  setAttribute(name, a) { this.attributes[name] = a; }, setIndex(i) { this.index = i; },
  computeBoundingSphere() { this.boundingSphere = {}; }, computeBoundingBox() { this.boundingBox = {}; }
});
// n x n squares of two loose triangles each
function squares(n) {
  const position = [], normal = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [x, z] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { position.push(i + x, 0.1, j + z); normal.push(0, 1, 0); }
  return { position: [3, position], normal: [3, normal] };
}
const corners = (g) => { const p = g.attributes.position, out = []; for (let k = 0; k < (g.index?.count ?? p.count); k++) { const i = g.index ? g.index.array[k] : k; for (const a of Object.values(g.attributes)) out.push(...a.array.slice(i * a.itemSize, i * a.itemSize + a.itemSize)); } return out; };

test('shared vertices: the same triangles from far fewer vertices', () => {
  const g = geometry(squares(20)), before = corners(g), bytes = g.attributes.position.array.byteLength * 2;
  const saved = shareVertices(g, { BufferAttribute });
  assert.equal(g.attributes.position.count, 21 * 21);
  assert.deepEqual(corners(g), before);
  assert.equal(saved, bytes - g.attributes.position.array.byteLength * 2 - g.index.array.byteLength);
});

test('vertices that differ in anything stay apart, and shapes with nothing to gain are left alone', () => {
  const { position, normal } = squares(8);
  const hard = geometry({ position, normal: [3, normal[1].map((v, i) => v + (Math.floor(i / 9) % 2) * 0.01)] }), before = corners(hard);
  shareVertices(hard, { BufferAttribute });
  assert.deepEqual(corners(hard), before);
  const loose = geometry({ position: [3, Array.from({ length: 90 }, (_, i) => i)] });
  assert.equal(shareVertices(loose, { BufferAttribute }), 0);
  assert.equal(loose.index, null);
  const part = geometry(squares(8));
  part.drawRange.count = 6;
  assert.equal(shareVertices(part, { BufferAttribute }), 0);
});

test('arrays go once the graphics card has them, not before, and keep their kind and count', () => {
  const g = geometry(squares(4)), there = new Set();
  const mesh = { isMesh: true, geometry: g }, crowd = { isMesh: true, isInstancedMesh: true, geometry: geometry(squares(1)) };
  const root = { traverse: (visit) => [mesh, crowd].forEach(visit) };
  const release = releaseUploaded([root], (a) => there.has(a));
  assert.deepEqual(release(), { bytes: 0, waiting: 2 });
  there.add(g.attributes.position);
  assert.deepEqual(release(), { bytes: 16 * 6 * 12, waiting: 1 });
  assert.equal(g.attributes.position.array.length, 0);
  assert.ok(g.attributes.position.array instanceof Float32Array);
  assert.equal(g.attributes.position.count, 96);
  assert.ok(g.boundingSphere && g.boundingBox);
  assert.equal(crowd.geometry.attributes.position.array.length, 18);
});
