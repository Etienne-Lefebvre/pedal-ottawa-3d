import * as THREE from 'three/webgpu';
import { CITY_DATA } from './city-config.js';

// Geometry adapters only: rendering stays in the upstream WebGPU/TSL systems.
export const CITY_RENDER_CELL = 750;

export function genevaSpatialGroups(items, position = item => item) {
  const cells = new Map();
  for (const item of items) {
    const { x, z } = position(item);
    const key = `${Math.floor(x / CITY_RENDER_CELL)}/${Math.floor(z / CITY_RENDER_CELL)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(item);
  }
  return cells.values();
}

export function genevaGeometryGroups(geometries) {
  return genevaSpatialGroups(geometries, geometry => {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
  });
}

export function genevaPoints(flat) {
  const points = [];
  for (let i = 0; i < flat.length; i += 2) points.push({ x: flat[i], z: flat[i + 1] });
  return points;
}

export function genevaBounds(points) {
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const p of points) {
    b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x);
    b.minZ = Math.min(b.minZ, p.z); b.maxZ = Math.max(b.maxZ, p.z);
  }
  return b;
}

export function genevaPolygonGeometry(ring, holes = [], y = 0) {
  const shape = new THREE.Shape(ring.map(p => new THREE.Vector2(p.x, -p.z)));
  for (const hole of holes) if (hole.length >= 3) shape.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p.x, -p.z))));
  const geometry = new THREE.ShapeGeometry(shape, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return geometry;
}

export function genevaStrip(a, b, halfWidth, y, offset = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
  if (len < 0.1) return null;
  const nx = -dz / len, nz = dx / len;
  return genevaPolygonGeometry([
    { x: a.x + nx * (offset - halfWidth), z: a.z + nz * (offset - halfWidth) },
    { x: b.x + nx * (offset - halfWidth), z: b.z + nz * (offset - halfWidth) },
    { x: b.x + nx * (offset + halfWidth), z: b.z + nz * (offset + halfWidth) },
    { x: a.x + nx * (offset + halfWidth), z: a.z + nz * (offset + halfWidth) },
  ], [], y);
}

export const PEDESTRIAN_WAYS = new Set(['footway', 'pedestrian', 'path', 'steps', 'cycleway', 'bridleway']);
let segments;
let roadIndex;
export function genevaRoadSegments() {
  if (segments) return segments;
  segments = [];
  roadIndex = new Map();
  for (const road of CITY_DATA.roads || []) {
    if (road.tunnel || !road.pts) continue;
    const points = genevaPoints(road.pts);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.8) continue;
      const s = { a, b, len, road, width: road.width || 6, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len,
        pedestrian: PEDESTRIAN_WAYS.has(road.kind), bridge: !!road.bridge };
      segments.push(s);
      if (s.pedestrian && road.kind !== 'pedestrian') continue;
      for (let x = Math.floor(Math.min(a.x, b.x) / 64); x <= Math.floor(Math.max(a.x, b.x) / 64); x++) {
        for (let z = Math.floor(Math.min(a.z, b.z) / 64); z <= Math.floor(Math.max(a.z, b.z) / 64); z++) {
          const key = `${x}/${z}`;
          if (!roadIndex.has(key)) roadIndex.set(key, []);
          roadIndex.get(key).push(s);
        }
      }
    }
  }
  return segments;
}

const LANES = /^(trunk|primary|secondary|tertiary|residential|unclassified|living_street)/;
/** The street on the ground whose lanes (x, z) is on, or closer than `gap` metres to: how far it reaches past the lanes' edge, or null */
function onLanes(x, z, gap) {
  genevaRoadSegments();
  let deepest = null;
  for (let gx = Math.floor((x - 14) / 64); gx <= Math.floor((x + 14) / 64); gx++) for (let gz = Math.floor((z - 14) / 64); gz <= Math.floor((z + 14) / 64); gz++) {
    for (const s of roadIndex.get(`${gx}/${gz}`) || []) {
      if (s.bridge || !LANES.test(s.road.kind)) continue;
      const t = Math.max(0, Math.min(s.len, (x - s.a.x) * s.ux + (z - s.a.z) * s.uz));
      const past = s.width / 2 + gap - Math.hypot(s.a.x + s.ux * t - x, s.a.z + s.uz * t - z);
      if (past > 0 && past > (deepest ?? 0)) deepest = past;
    }
  }
  return deepest;
}

/**
 * Where something put at (x, z) can stand: there, or if that is on a street's lanes the nearest place beside them that is
 * `free(x, z)`, such as outside every building. null: there is none within 9 m
 */
export function besideLanes(x, z, gap = 0.7, free = () => true) {
  if (onLanes(x, z, -0.6) === null) return { x, z };
  for (let r = 0.75; r <= 9; r += 0.75) {
    const around = Math.ceil(r * 8);
    for (let k = 0; k < around; k++) {
      const a = (k / around) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (onLanes(px, pz, gap) === null && free(px, pz)) return { x: px, z: pz };
    }
  }
  return null;
}

/** The nearest street with traffic; with `walking`, also the pedestrian streets, such as Sparks Street */
export function nearestGenevaRoad(x, z, reach = 40, walking = false) {
  genevaRoadSegments();
  let best = null, bestD = reach * reach;
  for (let gx = Math.floor((x - reach) / 64); gx <= Math.floor((x + reach) / 64); gx++) {
    for (let gz = Math.floor((z - reach) / 64); gz <= Math.floor((z + reach) / 64); gz++) {
      for (const s of roadIndex.get(`${gx}/${gz}`) || []) {
        if (s.pedestrian && !walking) continue;
        const t = Math.max(0, Math.min(s.len, (x - s.a.x) * s.ux + (z - s.a.z) * s.uz));
        const px = s.a.x + s.ux * t, pz = s.a.z + s.uz * t;
        const d2 = (px - x) ** 2 + (pz - z) ** 2;
        if (d2 < bestD) { bestD = d2; best = { ...s, x: px, z: pz, distance: Math.sqrt(d2) }; }
      }
    }
  }
  return best;
}

/**
 * A test for places on foot: is (x, z) in one of `buildings`, or less than `gap` metres from its wall? `within(x, z)`
 * says where it matters; everywhere else the answer is no
 */
export function wallsNear(buildings, gap, within) {
  const CELL = 24, cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 100000 + Math.floor(z / CELL);
  for (const { ring, part, minHeight = 0 } of buildings) {
    if (!ring || part || minHeight > 2) continue; // (you can walk under those)
    const xs = ring.filter((_, i) => !(i % 2)), zs = ring.filter((_, i) => i % 2);
    for (let x = Math.min(...xs) - gap; ; x = Math.min(x + CELL, Math.max(...xs) + gap)) {
      for (let z = Math.min(...zs) - gap; ; z = Math.min(z + CELL, Math.max(...zs) + gap)) {
        const k = key(x, z);
        if (!cells.has(k)) cells.set(k, new Set());
        cells.get(k).add(ring);
        if (z >= Math.max(...zs) + gap) break;
      }
      if (x >= Math.max(...xs) + gap) break;
    }
  }
  return (x, z) => {
    if (!within(x, z)) return false;
    for (const ring of cells.get(key(x, z)) || []) {
      let inside = false;
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const ax = ring[j], az = ring[j + 1], dx = ring[i] - ax, dz = ring[i + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < gap) return true;
        if (az > z !== az + dz > z && x < ax + (z - az) / dz * dx) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  };
}
