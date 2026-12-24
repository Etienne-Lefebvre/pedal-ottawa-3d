import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { TREE_SHAPES } from '../js/phenology.js';
import { BARE, FAR_SHAPES, LEAF_TILES, farTriangles, formOf, growTree, isGrown, treeTriangles } from '../js/tree-shapes.js';

const all = TREE_SHAPES.flatMap((name, k) => [0, 1].map((grown) => ({ name, grown, form: formOf(name, grown), tree: growTree(name, grown, k * 2 + grown + 3) })));
const extent = ({ position }) => { let top = 0, low = Infinity, wide = 0; for (let i = 0; i < position.length; i += 3) { top = Math.max(top, position[i + 1]); low = Math.min(low, position[i + 1]); wide = Math.max(wide, Math.hypot(position[i], position[i + 2])); } return { top, low, wide }; };

test('every shape grows as high and about as wide as it says, from the ground up, and keeps its size as one comes closer', () => {
  for (const { name, form, tree } of all) {
    const [close, further] = [0, 1].map((level) => extent(treeTriangles(tree, level, 5))), what = `${name}, ${form.h} m`;
    for (const { top, low, wide } of [close, further]) {
      // (the corners of the pictures stand out by a tenth or so, but they are empty)
      assert.ok(top > form.h * 0.98 && top < form.h * 1.2, `${what}: ${top.toFixed(1)} m high`);
      assert.ok(Math.abs(low) < (name === 'spruce' ? 0.5 : 0.35), `${what}: starts at ${low.toFixed(2)} m`);
      assert.ok(wide * 2 > form.w && wide * 2 < form.w * 1.52, `${what}: ${(wide * 2).toFixed(1)} m wide instead of ${form.w}`);
    }
    assert.ok(Math.abs(close.top - further.top) < form.h * 0.09, `${what}: ${close.top.toFixed(1)} m close by, ${further.top.toFixed(1)} m further away`);
  }
});

test('the triangles are sound: whole numbers, unit normals, corners that exist', () => {
  for (const { name, tree } of all) for (const level of [0, 1]) {
    const { position, normal, uv, aTree, index } = treeTriangles(tree, level, 5), corners = position.length / 3;
    for (const a of [position, normal, uv, aTree]) assert.ok(a.every(Number.isFinite), name);
    assert.ok(index.every((i) => i < corners), name);
    for (let i = 0; i < corners; i++) assert.ok(Math.abs(Math.hypot(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]) - 1) < 0.01, name);
    for (let i = 0; i < corners; i++) assert.ok(aTree[i * 4 + 1] >= 0 && aTree[i * 4 + 1] <= 1, `${name}: light`);
  }
});

test('trees stay light enough: the limits of what the graphics card draws in the park', () => {
  for (const { name, grown, tree } of all) {
    const near = treeTriangles(tree, 0, 5).index.length / 3, further = treeTriangles(tree, 1, 5).index.length / 3;
    assert.ok(near < (grown ? 4200 : 1500), `${name}: ${near} close by`);
    assert.ok(further < (grown ? 680 : 320), `${name}: ${further} further away`);
  }
  for (const k of FAR_SHAPES.keys()) assert.ok(farTriangles(k).index.length / 3 <= 40);
});

test('the same number grows the same tree, another one another', () => {
  const a = treeTriangles(growTree('elm', 1, 4), 0, 4), b = treeTriangles(growTree('elm', 1, 4), 0, 4), c = treeTriangles(growTree('elm', 1, 9), 0, 9);
  assert.deepEqual(a.position, b.position);
  assert.notDeepEqual(a.position, c.position);
});

test('close by, only sprays on a twig stay as bare twigs in winter; further away some of the clumps do', () => {
  for (const { name, tree } of all) for (const level of [0, 1]) {
    const { aTree } = treeTriangles(tree, level, 5);
    let heaps = 0, bare = 0;
    for (let i = 0; i < aTree.length; i += 4) if (aTree[i] === 1 && aTree[i + 3] >= 1) { heaps++; if (aTree[i + 3] % 1 < BARE - 0.001) bare++; }
    if (level) assert.ok(bare > heaps * 0.4, name); else assert.equal(bare, 0, name);
  }
});

test('a tree is drawn young or grown by its height', () => {
  assert.equal(isGrown('maple', 5), false);
  assert.equal(isGrown('maple', 14), true);
  assert.equal(isGrown('small', 6.5), true);
});

test('the leaves lie in the picture where its tool put them, inside and apart', () => {
  const tool = readFileSync(new URL('../tools/fetch-tree-photos.py', import.meta.url), 'utf8').match(/^TILES = (\{[\s\S]*?\})$/m)[1];
  const drawn = JSON.parse(tool.replaceAll('(', '[').replaceAll(')', ']'));
  assert.deepEqual(drawn, LEAF_TILES);
  const tiles = Object.values(LEAF_TILES);
  for (const [x, y, s] of tiles) assert.ok(x + s <= 2048 && y + s <= 1024);
  tiles.forEach(([x, y, s], i) => tiles.slice(i + 1).forEach(([u, v, r]) => assert.ok(x + s <= u || u + r <= x || y + s <= v || v + r <= y)));
});
