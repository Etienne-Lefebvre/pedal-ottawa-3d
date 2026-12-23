import assert from 'node:assert/strict';
import test from 'node:test';
import { gridHeight, gridNormal, subdivideTriangles, cutAtFolds, composeCuts, fillCuts, lowerBeside, raiseInside, gradeAlong, standBuilding, spaceSigns } from '../js/terrain-grid.js';

// A small rough grid: 9 x 7 nodes, 4 m cells, pseudo-random heights with a quay-like step
const cols = 9, rows = 7, cell = 4;
const heights = new Float32Array(cols * rows);
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  heights[j * cols + i] = Math.sin(i * 1.7 + j * 0.9) * 3 + (i > 4 ? -3.5 : 0) + j * 0.4;
}
const grid = { cols, rows, cell, minX: -10, minZ: 20, heights };

test('the surface passes through every node and is planar inside each triangle', () => {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    assert.ok(Math.abs(gridHeight(grid, -10 + i * cell, 20 + j * cell) - heights[j * cols + i]) < 1e-5);
  }
  // Inside the upper triangle (fu >= fv) of cell (2, 3) the height is linear in x and z
  const h = (x, z) => gridHeight(grid, x, z);
  const x0 = -10 + 2 * cell, z0 = 20 + 3 * cell;
  const a = h(x0 + 2, z0 + 0.5), c = h(x0 + 3.5, z0 + 1.5);
  assert.ok(Math.abs(h(x0 + 2.75, z0 + 1) - (a + c) / 2) < 1e-4);
});

test('the normal matches the slope of the surface', () => {
  const n = gridNormal(grid, 3.3, 31.1);
  const e = 0.01, dx = (gridHeight(grid, 3.3 + e, 31.1) - gridHeight(grid, 3.3 - e, 31.1)) / (2 * e);
  const dz = (gridHeight(grid, 3.3, 31.1 + e) - gridHeight(grid, 3.3, 31.1 - e)) / (2 * e);
  assert.ok(Math.abs(-n.x / n.y - dx) < 1e-3 && Math.abs(-n.z / n.y - dz) < 1e-3);
});

test('subdivision bounds the edges, keeps the area and the winding, and carries barycentric weights', () => {
  const tris = new Float32Array([
    -9.3, 0.07, 21.2, 3.3, 0.07, 44.6, 20.1, 0.07, 23.9, // a large road-like triangle
    0.5, 0.02, 30.5, 0.9, 0.02, 31.4, 1.5, 0.02, 30.7 // a small one, left whole
  ]);
  const { positions, weights, sources } = subdivideTriangles(tris, 4);
  assert.equal(positions.length % 9, 0);
  assert.equal(weights.length, positions.length);
  assert.equal(sources.length, positions.length / 3);
  const signed = (p, t) => ((p[t + 3] - p[t]) * (p[t + 8] - p[t + 2]) - (p[t + 6] - p[t]) * (p[t + 5] - p[t + 2])) / 2;
  const before = signed(tris, 0) + signed(tris, 9);
  let after = 0;
  for (let t = 0; t < positions.length; t += 9) {
    after += signed(positions, t);
    assert.equal(Math.sign(signed(positions, t)), Math.sign(signed(tris, sources[t / 3] * 9)), 'winding kept');
    for (const [i, j] of [[0, 3], [3, 6], [6, 0]]) {
      assert.ok(Math.hypot(positions[t + i] - positions[t + j], positions[t + i + 2] - positions[t + j + 2]) <= 4 + 1e-6);
    }
  }
  assert.ok(Math.abs(before - after) < 1e-3, `${before} vs ${after}`);
  assert.equal(sources.filter((s) => s === 1).length, 3, 'small triangle untouched');
  for (let v = 0; v < sources.length; v++) {
    const s = sources[v] * 9;
    const x = weights[v * 3] * tris[s] + weights[v * 3 + 1] * tris[s + 3] + weights[v * 3 + 2] * tris[s + 6];
    assert.ok(Math.abs(x - positions[v * 3]) < 1e-4);
  }
});

test('fillCuts raises the trench leading to a seed, not the hollows beyond it nor the skipped ground', () => {
  // 40 x 20 nodes, 4 m cells, level at 5 m. A street runs along z = 40 from x = 0 to 156: a 3 m trench from x = 8 to
  // 72 (the seed, a tunnel mouth, at x = 72), another hollow from x = 104 to 132; the trench's far end (x = 8) is skipped.
  const g = { cols: 40, rows: 20, cell: 4, minX: 0, minZ: 0, heights: new Float32Array(800).fill(5) };
  const node = (x, z) => (z / 4) * 40 + x / 4;
  for (let x = 8; x <= 132; x += 4) for (const z of [36, 40, 44]) if (x <= 72 || x >= 104) g.heights[node(x, z)] = 2;
  const before = Float32Array.from(g.heights);
  const n = fillCuts(g, [{ pts: [0, 40, 156, 40], half: 6 }], { seeds: [{ x: 72, z: 40, r: 6 }], skip: (x) => x === 8 });
  assert.ok(n > 0);
  for (let x = 16; x <= 68; x += 4) assert.ok(g.heights[node(x, 40)] > 4, `trench at x = ${x}: ${g.heights[node(x, 40)]}`);
  assert.equal(g.heights[node(8, 40)], 2, 'skipped node');
  for (let x = 104; x <= 132; x += 4) assert.equal(g.heights[node(x, 40)], 2, `hollow beyond the trench at x = ${x}`);
  for (let k = 0; k < before.length; k++) assert.ok(g.heights[k] >= before[k], 'only raises');
});

test('gradeAlong evens out a hump in a path and leaves gentle and distant ground alone', () => {
  // 40 x 20 nodes, 4 m cells, rising 4 % eastwards, with a 2 m hump across the path at x = 80
  const g = { cols: 40, rows: 20, cell: 4, minX: 0, minZ: 0, heights: new Float32Array(800) };
  for (let k = 0; k < 800; k++) g.heights[k] = (k % 40) * 0.16;
  for (const z of [32, 36, 40, 44, 48]) g.heights[(z / 4) * 40 + 20] += 2;
  const before = Float32Array.from(g.heights);
  const steepest = () => { let m = 0; for (let x = 2; x < 154; x++) m = Math.max(m, Math.abs(gridHeight(g, x + 1, 40) - gridHeight(g, x, 40))); return m; };
  assert.ok(steepest() > 0.4);
  assert.ok(gradeAlong(g, [{ pts: [0, 40, 156, 40], half: 1.5 }]) > 0);
  assert.ok(steepest() < 0.22, `still ${steepest()}`);
  for (let k = 0; k < 800; k++) {
    const x = (k % 40) * 4, z = Math.floor(k / 40) * 4;
    if (Math.abs(z - 40) > 12 || Math.abs(x - 80) > 40) assert.ok(Math.abs(g.heights[k] - before[k]) < 1e-6, `moved at ${x}, ${z}`);
  }
});

test('a layer is split further where the ground bends, and the splitting ends', () => {
  const step = (x) => (x > 3 ? 1 : 0), bends = (ax, az, bx, bz) => (bx - ax) ** 2 + (bz - az) ** 2 >= 1 && Math.abs(step((ax + bx) / 2) - (step(ax) + step(bx)) / 2) > 0.1;
  // (the second triangle is flat: its three corners lie on one line)
  const tris = new Float32Array([0, 0, 0, 0, 0, 8, 8, 0, 0, 0, 0, 0, 4, 0, 4, 8, 0, 8]);
  const { positions } = subdivideTriangles(tris, 20, bends);
  let area = 0;
  for (let t = 0; t < positions.length; t += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = positions.slice(t, t + 9);
    area += Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) / 2;
    for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]]) assert.ok(!bends(px, pz, qx, qz), 'no long edge crosses the step');
  }
  assert.ok(Math.abs(area - 32) < 1e-3, 'the same area');
  assert.ok(positions.length / 9 > 4 && positions.length / 9 < 600);
});

test('layers cut along the folds lie on the ground everywhere, not only at their corners', () => {
  const tris = new Float32Array([-8, 0, 22, -3, 0, 42, 20, 0, 24, 0.5, 0, 30.5, 0.9, 0, 31.4, 1.5, 0, 30.7]);
  const { positions, weights, sources } = cutAtFolds(tris, grid, 0.01);
  let area = 0;
  for (let t = 0; t < positions.length; t += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = positions.slice(t, t + 9), signed = ((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;
    area += signed;
    for (const [u, v] of [[1 / 3, 1 / 3], [0.5, 0.5], [0.5, 0], [0, 0.5], [0.1, 0.7]]) {
      const w = 1 - u - v, flat = w * gridHeight(grid, ax, az) + u * gridHeight(grid, bx, bz) + v * gridHeight(grid, cx, cz);
      assert.ok(Math.abs(flat - gridHeight(grid, w * ax + u * bx + v * cx, w * az + u * bz + v * cz)) < 0.011);
    }
  }
  const whole = (t) => ((tris[t + 3] - tris[t]) * (tris[t + 8] - tris[t + 2]) - (tris[t + 6] - tris[t]) * (tris[t + 5] - tris[t + 2])) / 2;
  assert.ok(Math.abs(area - whole(0) - whole(9)) < 1e-2, 'the same area');
  for (let v = 0; v < sources.length; v++) {
    const s = sources[v] * 9, z = weights[v * 3] * tris[s + 2] + weights[v * 3 + 1] * tris[s + 5] + weights[v * 3 + 2] * tris[s + 8];
    assert.ok(Math.abs(z - positions[v * 3 + 2]) < 1e-4);
  }
  // cut again, every vertex still knows its place in the first triangles
  const first = { positions, weights, sources }, again = composeCuts(first, subdivideTriangles(positions, 1.5));
  assert.ok(again.sources.length > sources.length);
  for (let v = 0; v < again.sources.length; v++) {
    const s = again.sources[v] * 9, x = again.weights[v * 3] * tris[s] + again.weights[v * 3 + 1] * tris[s + 3] + again.weights[v * 3 + 2] * tris[s + 6];
    assert.ok(Math.abs(x - again.positions[v * 3]) < 1e-4);
  }
  // level or evenly sloped ground is left whole
  const plane = { ...grid, heights: heights.map((_, k) => 0.3 * (k % cols) - 0.2 * Math.floor(k / cols)) };
  assert.equal(cutAtFolds(tris, plane).sources.length, 6);
});

test('raiseInside levels a terrace, and leaves the higher ground in it and everything around it alone', () => {
  const grid = { cols: 5, rows: 5, cell: 4, minX: 0, minZ: 0, heights: new Float32Array(25).fill(2) }, ring = [{ x: 3, z: 3 }, { x: 13, z: 3 }, { x: 13, z: 13 }, { x: 3, z: 13 }];
  grid.heights[12] = 9;
  assert.equal(raiseInside(grid, ring, (x) => 5 + x / 100), 8);
  assert.equal(grid.heights[12], 9);
  assert.ok(Math.abs(grid.heights[6] - 5.04) < 1e-6);
  assert.equal(grid.heights[0], 2); assert.equal(grid.heights[4], 2); assert.equal(grid.heights[24], 2);
  const wide = { ...grid, heights: new Float32Array(25).fill(2) };
  assert.equal(raiseInside(wide, ring, () => 5, 3), 1, 'only the node in the middle is 3 m from the edge');
  assert.equal(wide.heights[12], 5);
});

test('lowerBeside takes a platform\'s smear off the ground around it, and leaves its middle and the rest alone', () => {
  const n = 21, flat = { cols: n, rows: n, cell: 4, minX: 0, minZ: 0, heights: new Float32Array(n * n) };
  const at = (i, j) => flat.heights[j * n + i];
  // a platform 5 m high between 22 and 58 m, smeared half a cell too far
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) flat.heights[j * n + i] = i >= 6 && i <= 14 && j >= 6 && j <= 14 ? 5 : i >= 5 && i <= 15 && j >= 5 && j <= 15 ? 1.5 : 0;
  const ring = [{ x: 22, z: 22 }, { x: 58, z: 22 }, { x: 58, z: 58 }, { x: 22, z: 58 }];
  assert.ok(lowerBeside(flat, ring) > 0);
  assert.equal(at(5, 10), 0, 'just outside'); assert.equal(at(6, 10), 0, 'just inside');
  assert.equal(at(10, 10), 5, 'the middle'); assert.equal(at(1, 1), 0);
  for (const x of [21.9, 20, 17]) assert.equal(gridHeight(flat, x, 40), 0);
});

test('a building on a slope keeps its roof and storeys level, and reaches the lowest ground', () => {
  // 40 x 20 m, on ground falling 1 m in 10 to the east, its street front on the high side (west)
  const p = [[0, 0], [40, 0], [40, 20], [0, 20]].map(([x, z]) => ({ x, z })), groundAt = (x) => 30 - x / 10;
  const walls = p.map((a, i) => ({ a, b: p[(i + 1) % 4], street: i === 3 }));
  const s = standBuilding(walls, { height: 14, storey: 3.5, groundAt });
  assert.ok(Math.abs(s.top - 42) < 1e-6, 'its height above the average ground');
  assert.ok(Math.abs(s.storey * s.storeys - 12) < 1e-6, 'whole storeys from the street to the roof');
  assert.ok(Math.abs(s.walls[3].bottom - 30) < 1e-6, 'the street front starts at the street');
  assert.ok(Math.abs(s.walls[1].bottom - (30 - s.storey)) < 1e-6, 'a storey lower at the back');
  s.walls.forEach((w, i) => assert.ok(Math.abs(w.lowest - Math.min(groundAt(walls[i].a.x), groundAt(walls[i].b.x))) < 1e-6));
  // the mapped storeys count where they fit the height
  assert.equal(standBuilding(walls, { height: 14, storey: 3.5, levels: 4, groundAt: () => 0 }).storeys, 4);
  assert.equal(standBuilding(walls, { height: 40, storey: 3.5, levels: 1, groundAt: () => 0 }).storeys, 11);
  assert.equal(standBuilding(walls, { height: 12, storey: 3.5, levels: 2, groundAt: () => 0 }).storeys, 3);
  assert.equal(standBuilding(walls, { height: 12, storey: 3.5, levels: 2, tallest: 7, groundAt: () => 0 }).storeys, 2);
});

test('shop signs along a wall stay on it and apart', () => {
  assert.deepEqual(spaceSigns([], 20), { width: 0, at: [] });
  assert.deepEqual(spaceSigns([1], 1.5), { width: 0, at: [] }, 'no room');
  assert.deepEqual(spaceSigns([10], 20), { width: 5.2, at: [10] });
  for (const [along, length] of [[[0, 0, 0], 12], [[12, 11.9, 3], 12], [[5, 5.1, 5.2, 30], 40], [Array(30).fill(4), 20]]) {
    const { width, at } = spaceSigns(along, length);
    assert.ok(at.length === along.length || at.length === Math.floor((length - 0.8) / 1.8));
    at.forEach((s, i) => {
      assert.ok(s - width / 2 > 0.39 && s + width / 2 < length - 0.39, 'on the wall');
      if (i) assert.ok(s - at[i - 1] > width - 1e-9, 'apart');
    });
  }
});
