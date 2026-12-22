import * as THREE from 'three/webgpu';
import { isFlat, roofFaces, widen } from './building-shapes.js';

/**
 * The roof of one part of a building (js/building-shapes.js) as a mesh geometry, `lift` metres above the part's own
 * heights. `eaves`: how far a sloping roof reaches out over the walls; it is a slab then, with an underside.
 */
export function partRoof(part, lift, eaves = 0) {
  const flat = isFlat(part), over = flat ? 0 : eaves, wide = over ? widen(part, over) : part, [x0, z0] = wide.r, v = [];
  const thick = over ? 0.17 : 0, up = lift + (flat ? 0.035 : 0.07);
  for (const { plane: [a, b, c], polygons } of roofFaces(wide)) for (const { outline, holes } of polygons) {
    const contour = outline.map(([x, z]) => new THREE.Vector2(x, z)), inner = holes.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z))), all = [...contour, ...inner.flat()];
    const y = (p) => a + b * (p.x - x0) + c * (p.y - z0) + up;
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, inner)) {
      const [p, q, r] = [all[i], all[j], all[k]], turned = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0, [s, t] = turned ? [r, q] : [q, r];
      if (Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) < 1e-7) continue;
      v.push(p.x, y(p), p.y, s.x, y(s), s.y, t.x, y(t), t.y);
      if (thick) v.push(p.x, y(p) - thick, p.y, t.x, y(t) - thick, t.y, s.x, y(s) - thick, s.y);
    }
    if (thick) for (const ring of [contour, ...inner]) ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], [p1, q1] = [y(p), y(q)];
      v.push(p.x, p1, p.y, q.x, q1, q.y, q.x, q1 - thick, q.y, p.x, p1, p.y, q.x, q1 - thick, q.y, p.x, p1 - thick, p.y);
    });
  }
  // the underside of what doesn't stand on the ground
  if ((part.y || 0) > 2.2) {
    const ring = pointsOf(part.r), inner = (part.h || []).map(pointsOf), all = [...ring, ...inner.flat()], y = lift + part.y;
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring, inner)) { const [p, q, r] = [all[i], all[j], all[k]], turned = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0, [s, t] = turned ? [q, r] : [r, q]; v.push(p.x, y, p.y, s.x, y, s.y, t.x, y, t.y); }
  }
  if (!v.length) return null;
  const geometry = new THREE.BufferGeometry(), uv = [];
  for (let i = 0; i < v.length; i += 3) uv.push(v[i], v[i + 2]);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

const pointsOf = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => new THREE.Vector2(flat[i * 2], flat[i * 2 + 1]));

/** Half a unit box, cut from its lower left edge to its upper right one: the wall under a sloping roof */
export function wedgeGeometry() {
  const L = [-0.5, -0.5], R = [0.5, -0.5], T = [0.5, 0.5], v = [], n = [], uv = [];
  const face = (points, normal) => { for (const [x, y, z] of points) { v.push(x, y, z); n.push(...normal); uv.push(x + 0.5, y + 0.5); } };
  const at = ([x, y], z) => [x, y, z];
  face([at(L, 0.5), at(R, 0.5), at(T, 0.5)], [0, 0, 1]);
  face([at(R, -0.5), at(L, -0.5), at(T, -0.5)], [0, 0, -1]);
  face([at(R, 0.5), at(R, -0.5), at(T, -0.5), at(R, 0.5), at(T, -0.5), at(T, 0.5)], [1, 0, 0]);
  face([at(L, 0.5), at(T, 0.5), at(T, -0.5), at(L, 0.5), at(T, -0.5), at(L, -0.5)], [0, 1, 0]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}
