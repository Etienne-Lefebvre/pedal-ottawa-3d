// The terrain height grid (data/ottawa-terrain.bin, written by tools/build-ottawa-terrain.mjs) and its exact surface.
// Pure functions shared by the data tools and the browser: no I/O here.
//
// The surface is piecewise planar: every grid cell is split into two triangles along the diagonal from node (i, j) to
// node (i + 1, j + 1). The rendered terrain mesh uses the same triangulation, so groundHeight() is exactly the height
// of the drawn ground.

export function parseTerrain(buffer) {
  const view = new DataView(buffer);
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== 'ZTR1') throw new Error(`not a terrain grid (${magic})`);
  const cols = view.getUint16(4, true), rows = view.getUint16(6, true);
  const cell = view.getFloat32(8, true), minX = view.getFloat32(12, true), minZ = view.getFloat32(16, true);
  const scale = view.getFloat32(20, true);
  const raw = new Int16Array(buffer, 24, cols * rows);
  const heights = new Float32Array(cols * rows);
  for (let i = 0; i < heights.length; i++) heights[i] = raw[i] * scale;
  return { cols, rows, cell, minX, minZ, maxX: minX + (cols - 1) * cell, maxZ: minZ + (rows - 1) * cell, heights };
}

// Height of the triangulated surface of `grid` (a parsed terrain, or any { cols, rows, cell, minX, minZ, heights })
export function gridHeight(grid, x, z) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  let u = (x - minX) / cell, v = (z - minZ) / cell;
  u = u < 0 ? 0 : u > cols - 1 ? cols - 1 : u;
  v = v < 0 ? 0 : v > rows - 1 ? rows - 1 : v;
  let i = Math.floor(u), j = Math.floor(v);
  if (i >= cols - 1) i = cols - 2;
  if (j >= rows - 1) j = rows - 2;
  const fu = u - i, fv = v - j, k = j * cols + i;
  const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + cols], h11 = heights[k + cols + 1];
  return fu >= fv ? h00 + fu * (h10 - h00) + fv * (h11 - h10) : h00 + fv * (h01 - h00) + fu * (h11 - h01);
}

// Unit normal of the surface triangle under (x, z), written into `out` ({ x, y, z })
export function gridNormal(grid, x, z, out = { x: 0, y: 1, z: 0 }) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  let u = (x - minX) / cell, v = (z - minZ) / cell;
  u = u < 0 ? 0 : u > cols - 1 ? cols - 1 : u;
  v = v < 0 ? 0 : v > rows - 1 ? rows - 1 : v;
  let i = Math.floor(u), j = Math.floor(v);
  if (i >= cols - 1) i = cols - 2;
  if (j >= rows - 1) j = rows - 2;
  const k = j * cols + i;
  const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + cols], h11 = heights[k + cols + 1];
  // Slopes dh/dx, dh/dz of the plane through the three corners of the triangle
  const upper = u - i >= v - j;
  const sx = (upper ? h10 - h00 : h11 - h01) / cell;
  const sz = (upper ? h11 - h10 : h01 - h00) / cell;
  const n = Math.sqrt(sx * sx + 1 + sz * sz);
  out.x = -sx / n; out.y = 1 / n; out.z = -sz / n;
  return out;
}

// Evens out `grid` along `lines` ([{ pts: flat [x, z, …], half }]), in place, where the ground along them is steeper than
// `max`: a wall beside a path, smeared over the grid's cells, leaves humps in it. The wanted profile lies midway between
// the lowest one above the ground and the highest one below it that keep to `max`, so gentler ground does not change. The
// nodes around the line move by the difference, less and less from `half` + 3 m to `half` + 9 m away. Returns how many moved.
export function gradeAlong(grid, lines, { max = 0.15, skip = () => false, passes = 3 } = {}) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  const moved = new Set();
  // (per node: the distance of the nearest point of the line at hand, and its shift)
  const nearest = new Float64Array(cols * rows).fill(Infinity), nearShift = new Float64Array(cols * rows);
  for (let pass = 0; pass < passes; pass++) {
    const shift = new Map(); // node -> [weighted shift, weight]
    for (const { pts, half } of lines) {
      const line = [];
      for (let i = 2; i < pts.length; i += 2) {
        const [ax, az, bx, bz] = pts.slice(i - 2, i + 2), n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az)));
        for (let k = i > 2 ? 1 : 0; k <= n; k++) line.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
      }
      const g = line.map(([x, z]) => gridHeight(grid, x, z)), above = g.slice(), below = g.slice();
      const step = line.map((p, i) => (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) * max : 0));
      for (let i = 1; i < g.length; i++) { above[i] = Math.max(above[i], above[i - 1] - step[i]); below[i] = Math.min(below[i], below[i - 1] + step[i]); }
      for (let i = g.length - 2; i >= 0; i--) { above[i] = Math.max(above[i], above[i + 1] - step[i + 1]); below[i] = Math.min(below[i], below[i + 1] + step[i + 1]); }
      const touched = [];
      const reach = half + 9, reach2 = reach * reach * 1.0001;
      line.forEach(([x, z], s) => {
        const d = (above[s] + below[s]) / 2 - g[s];
        for (let j = Math.max(0, Math.ceil((z - reach - minZ) / cell)); j <= Math.min(rows - 1, Math.floor((z + reach - minZ) / cell)); j++) {
          for (let i = Math.max(0, Math.ceil((x - reach - minX) / cell)); i <= Math.min(cols - 1, Math.floor((x + reach - minX) / cell)); i++) {
            const dx = minX + i * cell - x, dz = minZ + j * cell - z;
            if (dx * dx + dz * dz > reach2) continue;
            const k = j * cols + i, r = Math.hypot(dx, dz);
            if (r >= reach || r >= nearest[k]) continue;
            if (nearest[k] === Infinity) touched.push(k);
            nearest[k] = r; nearShift[k] = d;
          }
        }
      });
      for (const k of touched) {
        const r = nearest[k], d = nearShift[k];
        nearest[k] = Infinity;
        const w = Math.max(0, Math.min(1, (reach - r) / 6));
        if (!shift.has(k)) shift.set(k, [0, 0, 0]);
        const e = shift.get(k);
        e[0] += d * w * w; e[1] += w; e[2] = Math.max(e[2], w);
      }
    }
    for (const [k, [sum, weight]] of shift) {
      const d = sum / Math.max(weight, 1e-6);
      if (Math.abs(d) < 0.02 || skip(minX + (k % cols) * cell, minZ + Math.floor(k / cols) * cell)) continue;
      heights[k] += d; moved.add(k);
    }
  }
  return moved.size;
}

const within = (ring, x, z) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd; } return odd; };

// Raises the nodes of `grid` inside `ring` ([{ x, z }, …]), at least `margin` metres in, to `level(x, z)`, in place: a
// terrace whose edge the grid smears. Never lowers any. Returns how many moved.
export function raiseInside(grid, ring, level, margin = 0) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  let moved = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = minX + i * cell, z = minZ + j * cell, k = j * cols + i;
    if (!(heights[k] < level(x, z)) || !within(ring, x, z)) continue;
    if (margin && ring.some((a, q) => { const b = ring[(q + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < margin; })) continue;
    heights[k] = level(x, z); moved++;
  }
  return moved;
}

// Takes the smear of a wall's far side out of `grid`, in place: around `ring` ([{ x, z }, …], the outline of a raised platform
// that is drawn on its own), nodes less than `inside` m in and `outside` m out go down to where the ground `reach` m out from
// the nearest point of the wall, and its slope over the next 4 m, lead back to. Never raises any. Returns how many moved.
export function lowerBeside(grid, ring, { inside = 5.7, outside = 5, reach = 7 } = {}) {
  const { cols, rows, cell, minX, minZ, heights } = grid, before = { ...grid, heights: heights.slice() };
  const xs = ring.map((p) => p.x), zs = ring.map((p) => p.z);
  const contains = (x, z) => within(ring, x, z);
  let moved = 0;
  for (let j = Math.max(0, Math.ceil((Math.min(...zs) - outside - minZ) / cell)); j <= Math.min(rows - 1, Math.floor((Math.max(...zs) + outside - minZ) / cell)); j++) {
    for (let i = Math.max(0, Math.ceil((Math.min(...xs) - outside - minX) / cell)); i <= Math.min(cols - 1, Math.floor((Math.max(...xs) + outside - minX) / cell)); i++) {
      const x = minX + i * cell, z = minZ + j * cell;
      let near = Infinity, h = 0;
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(px - x, pz - z);
        if (d >= near) return;
        let nx = dz / Math.sqrt(L2), nz = -dx / Math.sqrt(L2);
        if (contains(px + nx * 0.05, pz + nz * 0.05)) { nx = -nx; nz = -nz; }
        near = d;
        const from = gridHeight(before, px + nx * reach, pz + nz * reach), slope = (from - gridHeight(before, px + nx * (reach + 4), pz + nz * (reach + 4))) / 4;
        h = from + Math.max(-0.1, Math.min(0.5, slope)) * (contains(x, z) ? reach : reach - d);
      });
      const k = j * cols + i;
      if (near < (contains(x, z) ? inside : outside) && h < heights[k]) { heights[k] = h; moved++; }
    }
  }
  return moved;
}

// Fills the pits of `grid` along `corridors` ([{ pts: flat [x, z, …], half }]), in place: the trenches that a 4 m grid
// turns into lumpy slopes under the streets drawn along them. A node within `half` of a corridor (unless `skip(x, z)`) is
// a pit when it lies `depth` or more under the median of the ground `ring` metres around it (other corridor nodes left
// out, so that the hills over a tunnel stay); the pits, grown by a node so that their slopes go too, are raised by
// harmonic interpolation from the ground around them. With `seeds` ([{ x, z, r }]), only the pits joined (node to node)
// to one within a seed's radius are filled: the trench leading to a tunnel mouth, not the hollows beyond where it ends.
// Returns the number of nodes filled.
export function fillCuts(grid, corridors, { skip = () => false, depth = 0.8, ring = [12, 24], iterations = 400, seeds = null } = {}) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  const candidate = new Uint8Array(cols * rows);
  for (const { pts, half } of corridors) {
    for (let k = 2; k < pts.length; k += 2) {
      const ax = pts[k - 2], az = pts[k - 1], dx = pts[k] - ax, dz = pts[k + 1] - az, L2 = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, pts[k]) - half - minX) / cell)), i1 = Math.min(cols - 1, Math.floor((Math.max(ax, pts[k]) + half - minX) / cell));
      const j0 = Math.max(0, Math.ceil((Math.min(az, pts[k + 1]) - half - minZ) / cell)), j1 = Math.min(rows - 1, Math.floor((Math.max(az, pts[k + 1]) + half - minZ) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = minX + i * cell, z = minZ + j * cell, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if (!candidate[j * cols + i] && Math.hypot(ax + t * dx - x, az + t * dz - z) <= half && !skip(x, z)) candidate[j * cols + i] = 1;
      }
    }
  }
  const [r0, r1] = ring, reach = Math.ceil(r1 / cell);
  const pit = new Uint8Array(cols * rows);
  const around = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    if (!candidate[k]) continue;
    around.length = 0;
    for (let dj = -reach; dj <= reach; dj++) for (let di = -reach; di <= reach; di++) {
      const r = Math.hypot(di, dj) * cell, ii = i + di, jj = j + dj;
      if (r >= r0 && r <= r1 && ii >= 0 && jj >= 0 && ii < cols && jj < rows && !candidate[jj * cols + ii]) around.push(heights[jj * cols + ii]);
    }
    if (around.length < 8) continue;
    around.sort((p, q) => p - q);
    if (heights[k] < around[around.length >> 1] - depth) pit[k] = 1;
  }
  if (seeds) {
    const joined = new Uint8Array(cols * rows), stack = [];
    for (const { x, z, r } of seeds) {
      for (let j = Math.max(0, Math.ceil((z - r - minZ) / cell)); j <= Math.min(rows - 1, Math.floor((z + r - minZ) / cell)); j++) {
        for (let i = Math.max(0, Math.ceil((x - r - minX) / cell)); i <= Math.min(cols - 1, Math.floor((x + r - minX) / cell)); i++) {
          const k = j * cols + i;
          if (pit[k] && !joined[k] && Math.hypot(minX + i * cell - x, minZ + j * cell - z) <= r) { joined[k] = 1; stack.push(k); }
        }
      }
    }
    while (stack.length) {
      const k = stack.pop(), i = k % cols, j = (k - i) / cols;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj, nk = jj * cols + ii;
        if (ii >= 0 && jj >= 0 && ii < cols && jj < rows && pit[nk] && !joined[nk]) { joined[nk] = 1; stack.push(nk); }
      }
    }
    pit.set(joined);
  }
  const filled = [];
  for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
    const k = j * cols + i;
    if (pit[k] || (candidate[k] && (pit[k - 1] || pit[k + 1] || pit[k - cols] || pit[k + cols]))) filled.push(k);
  }
  for (let iter = 0; iter < iterations; iter++) {
    for (const k of filled) heights[k] = Math.max(heights[k], (heights[k - 1] + heights[k + 1] + heights[k - cols] + heights[k + cols]) / 4);
  }
  return filled.length;
}

// Splits triangles until no edge is longer than `maxEdge` (in x/z), by bisecting the longest edge, so that a flat layer
// can follow the terrain closely once each vertex is lifted onto it. `positions` is a flat [x, y, z, ...] triangle
// list; returns { positions, weights, sources }: the new triangle list (y interpolated), and for every new vertex the
// barycentric weights (3 per vertex) on the vertices of its source triangle (`sources`: source triangle index per new
// vertex), so that any other attribute can be carried over. `bends(ax, az, bx, bz)`: whether a triangle
// with this shorter edge must be split too (where the ground is not level enough for it); false for the shortest ones.
export function subdivideTriangles(positions, maxEdge, bends = null) {
  const max2 = maxEdge * maxEdge;
  const outPos = [], outW = [], outSrc = [];
  const stack = [];
  for (let t = 0, tri = 0; t < positions.length; t += 9, tri++) {
    const v = (k) => [positions[t + k * 3], positions[t + k * 3 + 1], positions[t + k * 3 + 2], k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0];
    stack.push([v(0), v(1), v(2)]);
    while (stack.length) {
      const [a, b, c] = stack.pop();
      const ab = (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2, bc = (b[0] - c[0]) ** 2 + (b[2] - c[2]) ** 2, ca = (c[0] - a[0]) ** 2 + (c[2] - a[2]) ** 2;
      const longest = Math.max(ab, bc, ca), bent = (p, q) => bends(p[0], p[2], q[0], q[2]);
      // (always at the longest edge, whichever is bent: splitting shorter ones first might never end)
      if (longest > max2 || (bends && (bent(a, b) || bent(b, c) || bent(c, a)))) {
        // Bisect the longest edge, keeping the winding
        const mid = (p, q) => p.map((x, i) => (x + q[i]) / 2);
        if (longest === ab) { const m = mid(a, b); stack.push([a, m, c], [m, b, c]); }
        else if (longest === bc) { const m = mid(b, c); stack.push([a, b, m], [a, m, c]); }
        else { const m = mid(c, a); stack.push([a, b, m], [m, b, c]); }
        continue;
      }
      for (const p of [a, b, c]) { outPos.push(p[0], p[1], p[2]); outW.push(p[3], p[4], p[5]); outSrc.push(tri); }
    }
  }
  return { positions: new Float32Array(outPos), weights: new Float32Array(outW), sources: new Uint32Array(outSrc) };
}

// `second` as a cut of the triangles that `first` was cut from (both as subdivideTriangles returns them, `second` made from
// the triangles of `first`)
export function composeCuts(first, second) {
  const { positions, weights: w, sources: s } = second, n = s.length;
  const weights = new Float32Array(n * 3), sources = new Uint32Array(n);
  for (let v = 0; v < n; v++) {
    const base = s[v] * 3;
    sources[v] = first.sources[base];
    for (let c = 0; c < 3; c++) weights[v * 3 + c] = w[v * 3] * first.weights[base * 3 + c] + w[v * 3 + 1] * first.weights[base * 3 + 3 + c] + w[v * 3 + 2] * first.weights[base * 3 + 6 + c];
  }
  return { positions, weights, sources };
}

// Cuts the triangles of a flat layer along the folds of `grid`: its grid lines and the cells' diagonals. Every piece then
// lies on one of the grid's triangles, so that layers at different heights above the ground never poke through it or each
// other. Pieces are only cut further where the ground under them is more than `tolerance` metres from a plane, so level
// ground costs next to nothing. Takes a flat [x, y, z, …] triangle list; returns what subdivideTriangles does.
export function cutAtFolds(positions, grid, tolerance = 0.015) {
  const { cols, rows, cell, minX, minZ, heights } = grid;
  const pos = [], wts = [], src = [];
  // Is the ground of the cells between these grid coordinates level or evenly sloped? (against the best plane through its nodes)
  const even = (u0, u1, v0, v1) => {
    const i0 = Math.max(0, Math.floor(u0)), i1 = Math.min(cols - 1, Math.ceil(u1)), j0 = Math.max(0, Math.floor(v0)), j1 = Math.min(rows - 1, Math.ceil(v1));
    const ni = i1 - i0 + 1, nj = j1 - j0 + 1;
    if (ni < 1 || nj < 1) return true;
    const mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
    let mean = 0, si = 0, sj = 0, low = Infinity, high = -Infinity;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const h = heights[j * cols + i];
      mean += h; si += (i - mi) * h; sj += (j - mj) * h;
      if (h < low) low = h;
      if (h > high) high = h;
    }
    if (high - low <= tolerance) return true;
    mean /= ni * nj;
    si = ni > 1 ? si / ((nj * ni * (ni * ni - 1)) / 12) : 0; sj = nj > 1 ? sj / ((ni * nj * (nj * nj - 1)) / 12) : 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (Math.abs(mean + (i - mi) * si + (j - mj) * sj - heights[j * cols + i]) > tolerance / 2) return false;
    }
    return true;
  };
  // (a corner: [x, y, z, its weights on the source triangle's corners, its grid coordinates u, v and u - v])
  const mid = [0, 0, 0];
  for (let t = 0, tri = 0; t < positions.length; t += 9, tri++) {
    const corner = (k) => {
      const x = positions[t + k * 3], z = positions[t + k * 3 + 2], u = (x - minX) / cell, v = (z - minZ) / cell;
      return [x, positions[t + k * 3 + 1], z, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0, u, v, u - v];
    };
    const stack = [[corner(0), corner(1), corner(2)]];
    while (stack.length) {
      const ring = stack.pop(), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (const p of ring) for (let f = 0; f < 3; f++) { const c = p[6 + f]; if (c < low[f]) low[f] = c; if (c > high[f]) high[f] = c; }
      // The fold nearest the middle, across the longest way
      let best = -1, reach = 0;
      for (let f = 0; f < 3; f++) {
        const a = Math.floor(low[f] + 1e-4) + 1, b = Math.ceil(high[f] - 1e-4) - 1;
        if (a > b) continue;
        mid[f] = Math.max(a, Math.min(b, Math.round((low[f] + high[f]) / 2)));
        const span = (high[f] - low[f]) * (f === 2 ? 0.7 : 1);
        if (span > reach) { reach = span; best = f; }
      }
      if (best >= 0 && !even(low[0], high[0], low[1], high[1])) {
        const c = mid[best], f = 6 + best, below = [], above = [];
        for (let k = 0; k < ring.length; k++) {
          const a = ring[k], b = ring[(k + 1) % ring.length], da = a[f] - c, db = b[f] - c;
          if (da <= 0) below.push(a);
          if (da >= 0) above.push(a);
          if (da * db < 0) { const s = da / (da - db), m = a.map((q, n) => q + (b[n] - q) * s); m[f] = c; below.push(m); above.push(m); }
        }
        if (below.length > 2) stack.push(below);
        if (above.length > 2) stack.push(above);
        continue;
      }
      for (let k = 1; k + 1 < ring.length; k++) for (const p of [ring[0], ring[k], ring[k + 1]]) { pos.push(p[0], p[1], p[2]); wts.push(p[3], p[4], p[5]); src.push(tri); }
    }
  }
  return { positions: new Float32Array(pos), weights: new Float32Array(wts), sources: new Uint32Array(src) };
}

/** Where the signs of the shops along a wall go: each at the wall's nearest point to its shop (`along`, metres from the
 * wall's start), moved apart so that they don't overlap and stay on the wall. Returns { width, at: [metres, ...] } in
 * the order of the shops along the wall; the last ones are left out where there is no room for all. */
export function spaceSigns(along, length, { widest = 5.2, narrowest = 1.8, margin = 0.4 } = {}) {
  const room = length - margin * 2, n = Math.min(along.length, Math.floor(room / narrowest));
  if (n < 1) return { width: 0, at: [] };
  const width = Math.min(widest, room / n), at = [...along].sort((p, q) => p - q).slice(0, n);
  for (let i = 0; i < n; i++) at[i] = Math.max(at[i], margin + width * (i + 0.5), i ? at[i - 1] + width : 0);
  for (let i = n - 1; i >= 0; i--) at[i] = Math.min(at[i], length - margin - width * (n - 1 - i + 0.5), i + 1 < n ? at[i + 1] - width : Infinity);
  return { width, at };
}

/** How a building stands on uneven ground. Its roof is level, `height` above the average ground along its walls (the
 * survey measures heights above the ground), and so are its storeys, counted from the ground at the walls marked
 * `street` (at all of them when none is). A wall starts a whole number of storeys higher or lower where the ground
 * asks for it, so the window rows of all walls line up. `walls`: [{ a, b, street }] with points { x, z }; `storey`:
 * the usual storey height; `levels`: the mapped number of storeys, used where it gives a believable height (at most `tallest`
 * a storey).
 * Returns { top, storey, storeys, walls: [{ bottom, lowest }] }, `lowest` being the lowest ground along the wall. */
export function standBuilding(walls, { height, storey, levels = 0, tallest = 5, groundAt }) {
  let sum = 0, length = 0, streetSum = 0, streetLength = 0;
  const ground = walls.map(({ a, b, street }) => {
    const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 2));
    let lowest = Infinity, mean = 0;
    for (let i = 0; i <= n; i++) {
      const h = groundAt(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n);
      lowest = Math.min(lowest, h);
      mean += h / (n + 1);
    }
    sum += mean * l; length += l;
    if (street) { streetSum += mean * l; streetLength += l; }
    return { lowest, mean };
  });
  const average = sum / length, top = average + height;
  const floor = Math.min(streetLength ? streetSum / streetLength : average, average + height * 0.4);
  const full = top - floor;
  const mapped = levels > 0 && full / levels >= 2.5 && full / levels <= tallest;
  const storeys = mapped ? Math.round(levels) || 1 : Math.max(1, Math.round(full / storey)), rise = full / storeys;
  return {
    top, floor, storey: rise, storeys,
    walls: ground.map(({ lowest, mean }) => ({ lowest, mean, bottom: floor + rise * Math.min(storeys - 1, Math.round((mean - floor) / rise)) }))
  };
}
