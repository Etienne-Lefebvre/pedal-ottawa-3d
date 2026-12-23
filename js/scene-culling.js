import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tuning } from './quality.js';

// js/scene-culling.js
// Spatial culling for the island-wide static geometry. Most of Manhattan's street furniture and building massing is
// built as a handful of instanced meshes spanning the whole island (bounding spheres ~7 km across), which three.js can
// never cull: every frame the GPU transformed every lamp post, signal and facade box of the island three times (the
// view and both sun shadow cascades). This module, run once after the city is built (main.js):
// 1. Splits the instanced meshes of small props into spatial chunks, each culled by the view frustum and hidden beyond
//    the distance where its props shrink below a pixel or two (updateSceneCulling, every frame).
// 2. Gives the big static shadow casters (facade boxes, piers, viaducts...) position-only stand-ins cut into cells, on
//    a layer only the shadow cascade cameras render (they cull the cells outside the ~300 m the cascades cover); the
//    originals stop casting. The stand-ins share one material per face side, so a cell costs one draw. The buildings,
//    the ground's solid parts and the landmarks (MERGED) all get them, whatever their size: a building's walls come in
//    14 materials, each a draw of its own per cell, but their shadows are all plain boxes. The small ones among them
//    (NEAR_SHADOW_SIZE) stand in for the near cascade only.
// 3. Splits the remaining large batches into cells for view-frustum culling, keeping their full draw distance.
// 4. Joins the ground's and the landmarks' pieces of one material that lie in the same area: one draw instead of several.

const SHADOW_PROXY_LAYER = 3;
// Distance at which an instance of typical size s (m) is culled: about s / d * 1100 px tall on a 1300 px viewport
// (tuning.cull and tuning.cullMin, js/quality.js, bring it closer on lighter settings)
const CULL_PER_METRE = 1100;
const CULL_MIN = 300; // never closer: the shadow cascades reach ~300 m at street level
const CULL_MAX = 2000; // beyond this the props are kept at any distance
const PROXY_CELL = 320; // the far cascade spans ~400 m at street level: a cascade sees a few cells
const SHADOW_PROXY_NEAR_LAYER = 5; // stand-ins of small casters: the near cascade alone
const FAR_SHADOW_LAYER = 6; // stand-ins for the far cascade alone (the trees': js/trees.js)
const MERGED = new Set(['GenevaCityBlocks', 'GenevaCityGrid', 'GenevaLandmarks']);
const STATIC_CELL = 1000;
const JOIN_CELL = { GenevaCityGrid: 500, GenevaLandmarks: 800 }; // (bigger ones would draw much more behind the camera)

const _m = new THREE.Matrix4();
const _wm = new THREE.Matrix4();
const _size = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

const triangleCount = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;

// Typical size of an instance: sqrt(middle x largest of its extents), so thin poles count by their length and flat
// decals by their area. The 90th percentile, so the larger instances of a mesh set its cull distance.
function instanceSize(mesh) {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  geo.boundingBox.getSize(_size);
  const e = mesh.instanceMatrix.array;
  const n = mesh.count;
  const step = Math.max(1, Math.floor(n / 1024));
  const sizes = [];
  for (let i = 0; i < n; i += step) {
    const o = i * 16;
    const d = [
      Math.hypot(e[o], e[o + 1], e[o + 2]) * _size.x,
      Math.hypot(e[o + 4], e[o + 5], e[o + 6]) * _size.y,
      Math.hypot(e[o + 8], e[o + 9], e[o + 10]) * _size.z
    ].sort((p, q) => p - q);
    sizes.push(Math.sqrt(d[1] * d[2]));
  }
  sizes.sort((p, q) => p - q);
  return sizes[Math.floor(sizes.length * 0.9)] || 0;
}

function isStaticMesh(o) {
  return o.isMesh && !o.isSkinnedMesh && o.visible && o.frustumCulled !== false && !o.morphTargetInfluences;
}

function copyObjectState(dst, src) {
  dst.name = src.name;
  dst.castShadow = src.castShadow;
  dst.receiveShadow = src.receiveShadow;
  dst.renderOrder = src.renderOrder;
  dst.layers.mask = src.layers.mask;
  dst.visible = src.visible;
  dst.userData = { ...src.userData };
  dst.position.copy(src.position);
  dst.quaternion.copy(src.quaternion);
  dst.scale.copy(src.scale);
  dst.matrixAutoUpdate = src.matrixAutoUpdate;
  dst.matrix.copy(src.matrix);
  if (Object.prototype.hasOwnProperty.call(src, 'onBeforeRender')) dst.onBeforeRender = src.onBeforeRender;
  if (Object.prototype.hasOwnProperty.call(src, 'onAfterRender')) dst.onAfterRender = src.onAfterRender;
}

// One InstancedMesh per `cell` x `cell` m square of the instances' positions, sharing the source's vertex data and
// material (so the same shader pipeline) with its per-instance data split up
function chunkInstancedMesh(mesh, cell) {
  const n = mesh.count;
  const src = mesh.instanceMatrix.array;
  const cells = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.floor(src[i * 16 + 12] / cell) + ',' + Math.floor(src[i * 16 + 14] / cell);
    let ids = cells.get(key);
    if (!ids) cells.set(key, (ids = []));
    ids.push(i);
  }
  const geo0 = mesh.geometry;
  if (!geo0.boundingSphere) geo0.computeBoundingSphere();
  if (!geo0.boundingBox) geo0.computeBoundingBox();
  const attrs = Object.entries(geo0.attributes);
  const chunks = [];
  for (const ids of cells.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(geo0.index);
    for (const [name, a] of attrs) {
      if (!a.isInstancedBufferAttribute) {
        geo.setAttribute(name, a);
        continue;
      }
      const s = a.itemSize;
      const arr = new a.array.constructor(ids.length * s);
      ids.forEach((id, j) => arr.set(a.array.subarray(id * s, id * s + s), j * s));
      geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, s, a.normalized, a.meshPerAttribute));
    }
    for (const g of geo0.groups) geo.addGroup(g.start, g.count, g.materialIndex);
    geo.setDrawRange(geo0.drawRange.start, geo0.drawRange.count);
    geo.boundingSphere = geo0.boundingSphere;
    geo.boundingBox = geo0.boundingBox;

    const chunk = new THREE.InstancedMesh(geo, mesh.material, ids.length);
    ids.forEach((id, j) => chunk.instanceMatrix.array.set(src.subarray(id * 16, id * 16 + 16), j * 16));
    if (mesh.instanceColor) {
      const c = mesh.instanceColor.array;
      const arr = new Float32Array(ids.length * 3);
      ids.forEach((id, j) => arr.set(c.subarray(id * 3, id * 3 + 3), j * 3));
      chunk.instanceColor = new THREE.InstancedBufferAttribute(arr, 3);
    }
    copyObjectState(chunk, mesh);
    chunk.computeBoundingSphere();
    chunks.push(chunk);
  }
  return chunks;
}

// A caster can stand in as bare positions only if its material neither moves its vertices nor cuts holes in it
function proxyableMaterial(mat) {
  return !!mat && !Array.isArray(mat) && !mat.transparent && !(mat.alphaTest > 0) && !mat.alphaMap &&
    !mat.positionNode && !mat.castShadowPositionNode && !mat.castShadowNode && !mat.alphaTestNode &&
    !mat.maskNode && !mat.maskShadowNode && !mat.depthNode && !mat.displacementMap;
}

function replaceWithChunks(mesh, cell) {
  const parent = mesh.parent;
  const chunks = chunkInstancedMesh(mesh, cell);
  parent.remove(mesh);
  chunks.forEach((chunk, k) => {
    parent.add(chunk);
    // Shader precompile: every chunk shares the first chunk's pipeline (main.js).
    if (k > 0) chunk.userData.sharesPipelineWith = chunks[0];
    chunk.updateMatrixWorld(true);
  });
  return chunks;
}

/**
 * Sets up the culling of the static city under `roots` (Object3Ds). `shadow` is the SunLightShadow whose cascade
 * cameras render the shadow stand-ins (none are made without it). Per-frame culling runs in updateSceneCulling().
 */
function setupSceneCulling(scene, roots, shadow = null) {
  scene.updateMatrixWorld(true);
  const culled = [];

  // 1. Small props: chunked & distance culled
  const chunkable = [];
  const largeMeshes = [];
  for (const root of roots) {
    root.traverse((o) => {
      if (!o.isInstancedMesh || !isStaticMesh(o) || o.count < 64 || o.count !== o.instanceMatrix.count) return;
      if (o.count * triangleCount(o.geometry) < 40000) return;
      if (!o.boundingSphere) o.computeBoundingSphere();
      if (o.boundingSphere.radius < 1500) return;
      chunkable.push(o);
    });
  }
  for (const mesh of chunkable) {
    // unlit (glowing) props, like signal lenses & lamp bulbs, read from much further away at night
    const glow = mesh.material.isMeshBasicNodeMaterial || mesh.material.type === 'MeshBasicNodeMaterial' ? 3 : 1;
    const size = instanceSize(mesh);
    const cullDist = Math.max(CULL_MIN, size * CULL_PER_METRE * glow);
    if (cullDist > CULL_MAX) {
      largeMeshes.push(mesh);
      continue;
    }
    const cell = Math.min(600, Math.max(250, cullDist * 0.5));
    for (const chunk of replaceWithChunks(mesh, cell)) {
      const sphere = chunk.boundingSphere.clone().applyMatrix4(chunk.matrixWorld);
      culled.push({ mesh: chunk, x: sphere.center.x, y: sphere.center.y, z: sphere.center.z, r: sphere.radius, d: cullDist, size, name: mesh.name || mesh.geometry.name || mesh.material.name || '' });
    }
  }

  // 2. Shadow stand-ins for the big static casters
  const culledMeshes = new Set(culled.map((c) => c.mesh));
  const cams = [];
  if (shadow && typeof shadow.getCamera === 'function') {
    const count = typeof shadow.getViewportCount === 'function' ? shadow.getViewportCount() : 2;
    for (let i = 0; i < count; i++) {
      const cam = shadow.getCamera(i);
      if (cam && cam.layers) cams.push(cam);
    }
  }
  if (cams.length) {
    const instancedBySig = new Map(); // geometry signature + face side + reach -> { geometry, material, near, cells: Map(key -> [matrices]) }
    const triCells = new Map(); // face side + reach -> { side, near, cells: Map(key -> number[] world positions) }
    const proxyMaterials = new Map();
    const proxyMaterial = (side) => {
      let m = proxyMaterials.get(side);
      if (!m) {
        m = new THREE.MeshBasicNodeMaterial({ side: side.side, color: 0x000000 });
        m.shadowSide = side.shadowSide;
        m.name = 'ShadowProxy';
        proxyMaterials.set(side, m);
      }
      return m;
    };
    const sideKeys = new Map();
    const sideOf = (mat) => {
      const k = mat.side + ',' + mat.shadowSide;
      let s = sideKeys.get(k);
      if (!s) sideKeys.set(k, (s = { side: mat.side, shadowSide: mat.shadowSide }));
      return s;
    };
    const cellKey = (x, z) => Math.floor(x / PROXY_CELL) + ',' + Math.floor(z / PROXY_CELL);

    const sources = [];
    for (const root of roots) {
      const merged = MERGED.has(root.name);
      root.traverse((o) => {
        if (!o.castShadow || !isStaticMesh(o) || !proxyableMaterial(o.material)) return;
        // (a pool that is refilled while riding: js/buildings.js, update)
        if (o.isInstancedMesh && (o.count !== o.instanceMatrix.count || o.userData.streamed || o.instanceMatrix.usage === THREE.DynamicDrawUsage)) return;
        if (merged) {
          if (!culledMeshes.has(o)) sources.push(o);
          return;
        }
        const tris = triangleCount(o.geometry) * (o.isInstancedMesh ? o.count : 1);
        if (tris < 20000) return;
        let radius;
        if (o.isInstancedMesh) {
          if (!o.boundingSphere) o.computeBoundingSphere();
          radius = o.boundingSphere.radius;
        } else {
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          radius = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
        }
        if (radius > 600) sources.push(o);
      });
    }

    for (const o of sources) {
      const side = sideOf(o.material), near = objectSize(o) < NEAR_SHADOW_SIZE;
      const geo = o.geometry;
      if (o.isInstancedMesh) {
        const pos = geo.attributes.position;
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const sig = [pos.count, geo.index ? geo.index.count : -1, bb.min.toArray().map((v) => v.toFixed(3)), bb.max.toArray().map((v) => v.toFixed(3)), side.side, side.shadowSide, near].join('|');
        let entry = instancedBySig.get(sig);
        if (!entry) {
          const g = new THREE.BufferGeometry();
          g.setIndex(geo.index);
          g.setAttribute('position', pos);
          entry = { geometry: g, material: proxyMaterial(side), near, cells: new Map() };
          instancedBySig.set(sig, entry);
        }
        const e = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) {
          _wm.multiplyMatrices(o.matrixWorld, _m.fromArray(e, i * 16));
          const key = cellKey(_wm.elements[12], _wm.elements[14]);
          let list = entry.cells.get(key);
          if (!list) entry.cells.set(key, (list = []));
          list.push(..._wm.elements);
        }
      } else {
        const group = `${side.side},${side.shadowSide},${near}`;
        if (!triCells.has(group)) triCells.set(group, { side, near, cells: new Map() });
        const byCell = triCells.get(group).cells;
        const pos = geo.attributes.position;
        const idx = geo.index;
        const start = geo.drawRange.start;
        const end = Math.min(idx ? idx.count : pos.count, start + geo.drawRange.count);
        for (let t = start; t + 2 < end; t += 3) {
          const i0 = idx ? idx.getX(t) : t;
          const i1 = idx ? idx.getX(t + 1) : t + 1;
          const i2 = idx ? idx.getX(t + 2) : t + 2;
          _a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
          _b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
          _c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
          const key = cellKey((_a.x + _b.x + _c.x) / 3, (_a.z + _b.z + _c.z) / 3);
          let list = byCell.get(key);
          if (!list) byCell.set(key, (list = []));
          list.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
        }
      }
      o.castShadow = false;
    }

    const firstProxy = new Map(); // material + kind -> the stand-in that compiles their shared pipeline
    const addProxy = (mesh, near) => {
      mesh.name = 'ShadowProxy';
      mesh.layers.set(near ? SHADOW_PROXY_NEAR_LAYER : SHADOW_PROXY_LAYER);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.userData.shadowProxy = true;
      const kind = mesh.material.uuid + (mesh.isInstancedMesh ? ':i' : ':m');
      if (firstProxy.has(kind)) mesh.userData.sharesPipelineWith = firstProxy.get(kind);
      else firstProxy.set(kind, mesh);
      scene.add(mesh);
    };
    for (const entry of instancedBySig.values()) {
      for (const list of entry.cells.values()) {
        const n = list.length / 16;
        const mesh = new THREE.InstancedMesh(entry.geometry, entry.material, n);
        mesh.instanceMatrix.array.set(list);
        mesh.computeBoundingSphere();
        addProxy(mesh, entry.near);
      }
    }
    for (const { side, near, cells } of triCells.values()) {
      for (const list of cells.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
        g.computeBoundingSphere();
        addProxy(new THREE.Mesh(g, proxyMaterial(side)), near);
      }
    }
    for (const cam of cams) cam.layers.enable(SHADOW_PROXY_LAYER);
    cams[0].layers.enable(SHADOW_PROXY_NEAR_LAYER);
    if (cams[1]) cams[1].layers.enable(FAR_SHADOW_LAYER);
  }

  // Preserve the shadow stand-ins above before splitting their visible geometry.
  // These large objects stay visible at any distance and need no per-frame distance checks.
  for (const mesh of largeMeshes) {
    if (!mesh.castShadow) replaceWithChunks(mesh, STATIC_CELL);
  }

  for (const root of roots) if (JOIN_CELL[root.name]) joinPieces(root, JOIN_CELL[root.name]);

  state.culled = culled;
}

// Step 4: the direct children of `root` that never move, by material and `cell` metres of their middles
function joinPieces(root, cell) {
  const groups = new Map();
  for (const o of root.children) {
    const g = o.geometry;
    if (!isStaticMesh(o) || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || g.groups.length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) continue;
    if (Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const middle = _a.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
    const attributes = Object.entries(g.attributes).map(([name, a]) => `${name}${a.itemSize}${a.normalized}${a.array.constructor.name}`).sort();
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, o.layers.mask, attributes, Math.floor(middle.x / cell), Math.floor(middle.z / cell)].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  }
  for (const pieces of groups.values()) {
    if (pieces.length < 2) continue;
    const indexed = pieces.every((o) => o.geometry.index);
    const geometry = mergeGeometries(pieces.map((o) => {
      const g = indexed || !o.geometry.index ? o.geometry.clone() : o.geometry.toNonIndexed();
      return g.applyMatrix4(_m.copy(root.matrixWorld).invert().multiply(o.matrixWorld));
    }), false);
    if (!geometry) continue;
    const joined = new THREE.Mesh(geometry, pieces[0].material);
    copyObjectState(joined, pieces[0]);
    joined.position.set(0, 0, 0); joined.quaternion.identity(); joined.scale.set(1, 1, 1); joined.matrix.identity();
    delete joined.userData.sharesPipelineWith;
    geometry.computeBoundingSphere();
    for (const o of pieces) { root.remove(o); o.geometry.dispose(); }
    root.add(joined);
    joined.updateMatrixWorld(true);
  }
}

const state = { culled: [] };

// Per frame (after the warm-up frame, which must see everything): hide the chunks beyond their cull distance
function updateSceneCulling(cameraPosition) {
  const { x, y, z } = cameraPosition, { cull, cullMin } = tuning;
  for (const c of state.culled) {
    const dx = c.x - x;
    const dy = c.y - y;
    const dz = c.z - z;
    c.mesh.visible = Math.sqrt(dx * dx + dy * dy + dz * dz) - c.r < Math.max(cullMin, c.d * cull);
  }
}

// Small shadow casters stay out of the far sun cascade: at street level it spans ~80-300 m of the view, where a
// post's, a car's or a person's shadow is a few pixels, yet each caster costs a draw there (~250-450 draws a frame).
// They go on NEAR_SHADOW_LAYER alone, which the view camera and the near cascade render and the far one does not.
// Objects added later (streamed buildings, photomesh tiles) stay on layer 0, casting in both cascades.
const NEAR_SHADOW_LAYER = 4;
const NEAR_SHADOW_SIZE = 6; // m, typical size (see instanceSize) under which a caster is near-only

// Typical size of a mesh or of its instances (an instanced mesh with none yet: its geometry's)
function objectSize(o) {
  if (o.isInstancedMesh && o.count > 0) return instanceSize(o);
  const geo = o.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  geo.boundingBox.getSize(_size);
  const m = o.matrixWorld.elements;
  const d = [
    Math.hypot(m[0], m[1], m[2]) * _size.x,
    Math.hypot(m[4], m[5], m[6]) * _size.y,
    Math.hypot(m[8], m[9], m[10]) * _size.z
  ].sort((p, q) => p - q);
  return Math.sqrt(d[1] * d[2]);
}

/**
 * Puts the scene's small shadow casters on NEAR_SHADOW_LAYER (see above). `camera` is the view camera, `shadow` the
 * SunLightShadow. Run once the city and the players are built, before the shaders are precompiled.
 */
function setupNearShadows(scene, camera, shadow) {
  if (!shadow || typeof shadow.getCamera !== 'function') return 0;
  camera.layers.enable(NEAR_SHADOW_LAYER);
  shadow.getCamera(0).layers.enable(NEAR_SHADOW_LAYER);
  scene.updateMatrixWorld(true);
  let near = 0;
  scene.traverse((o) => {
    // (only default-layer meshes: the shadow stand-ins and anything already on other layers keep theirs)
    if (!o.isMesh || !o.castShadow || o.layers.mask !== 1 || !o.geometry) return;
    if (!o.userData.farStandIn && objectSize(o) >= NEAR_SHADOW_SIZE) return; // (a stand-in takes its place in the far one)
    o.layers.set(NEAR_SHADOW_LAYER);
    near++;
  });
  return near;
}

// The chunked props by source mesh: size (m), cull distance (m), chunks, instances, shadow casting (?perf=1 report)
function cullingReport() {
  const bySource = new Map();
  for (const c of state.culled) {
    const k = `${c.name}|${c.size.toFixed(2)}|${Math.round(c.d)}`;
    const r = bySource.get(k) || { name: c.name, size: +c.size.toFixed(2), cull: Math.round(c.d), chunks: 0, instances: 0, castShadow: c.mesh.castShadow, visible: 0 };
    r.chunks++;
    r.instances += c.mesh.count;
    if (c.mesh.visible) r.visible++;
    bySource.set(k, r);
  }
  return [...bySource.values()].sort((a, b) => b.visible - a.visible);
}

export { setupSceneCulling, setupNearShadows, updateSceneCulling, cullingReport, SHADOW_PROXY_LAYER, NEAR_SHADOW_LAYER, FAR_SHADOW_LAYER };
