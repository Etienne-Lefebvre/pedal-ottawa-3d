// js/geometry-memory.js
// Two ways to keep the city's shapes small. The ground and the road markings come out of the terrain cutting as loose
// triangles, three vertices each, most of them the same as a neighbour's:
// - shareVertices() keeps every different vertex once and lists the triangles by number. The picture is exactly the same.
// - releaseUploaded() lets go of the arrays once the graphics card has its own copy: nothing reads them again.

/** Gives `geometry` an index over its different vertices, in place. Returns the bytes saved, 0 if it is left as it was. */
export function shareVertices(geometry, { BufferAttribute }) {
  const attributes = Object.entries(geometry.attributes);
  if (geometry.index || geometry.groups.length || !geometry.attributes.position || Object.keys(geometry.morphAttributes || {}).length) return 0;
  if (attributes.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || !(a.array instanceof Float32Array))) return 0;
  const count = geometry.attributes.position.count;
  if (geometry.drawRange.start !== 0 || geometry.drawRange.count < count) return 0;
  // (compared bit by bit, as whole numbers)
  const bits = attributes.map(([, a]) => new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length)), sizes = attributes.map(([, a]) => a.itemSize);
  const stride = sizes.reduce((sum, n) => sum + n, 0);
  let slots = 16;
  while (slots < count * 1.6) slots *= 2;
  const table = new Int32Array(slots).fill(-1); // hash -> number of the kept vertex
  const kept = new Uint32Array(count); // kept vertex -> the vertex it was
  const order = new Uint32Array(count);
  let unique = 0;
  for (let i = 0; i < count; i++) {
    let hash = 0;
    for (let a = 0; a < bits.length; a++) for (let j = 0, n = sizes[a], at = i * n; j < n; j++) { hash = Math.imul(hash ^ bits[a][at + j], 0x5bd1e995); hash ^= hash >>> 15; }
    let slot = hash & (slots - 1);
    for (;;) {
      const k = table[slot];
      if (k < 0) { table[slot] = unique; kept[unique] = i; order[i] = unique++; break; }
      let same = true;
      for (let a = 0; a < bits.length && same; a++) for (let j = 0, n = sizes[a], p = i * n, q = kept[k] * n; j < n; j++) if (bits[a][p + j] !== bits[a][q + j]) { same = false; break; }
      if (same) { order[i] = k; break; }
      slot = (slot + 1) & (slots - 1);
    }
  }
  const index = unique <= 65535 ? new Uint16Array(order) : order;
  const saved = (count - unique) * stride * 4 - index.byteLength;
  if (saved <= 0) return 0;
  attributes.forEach(([name, a], n) => {
    const size = sizes[n], array = new Float32Array(unique * size);
    for (let k = 0; k < unique; k++) for (let j = 0, from = kept[k] * size; j < size; j++) array[k * size + j] = a.array[from + j];
    const b = new BufferAttribute(array, size, a.normalized);
    b.name = a.name;
    geometry.setAttribute(name, b);
  });
  geometry.setIndex(new BufferAttribute(index, 1));
  return saved;
}

/**
 * Empties the arrays of the meshes under `roots` that never change, as each reaches the graphics card (`uploaded(attribute)`).
 * Returns a function to call now and then: it returns the bytes let go of so far and what still waits (shapes not drawn yet).
 */
export function releaseUploaded(roots, uploaded) {
  const waiting = new Set();
  for (const root of roots) root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry) return;
    const g = o.geometry;
    // (what the culling needs, while it can still be worked out)
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.array.length) waiting.add(a);
  });
  let bytes = 0;
  return () => {
    for (const a of waiting) {
      if (!uploaded(a)) continue;
      bytes += a.array.byteLength;
      a.array = new a.array.constructor(0); // (its kind still says how to read the card's copy)
      waiting.delete(a);
    }
    return { bytes, waiting: waiting.size };
  };
}
