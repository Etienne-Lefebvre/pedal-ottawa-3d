import * as THREE from 'three/webgpu';
import { CITY_DATA } from './ottawa-geodata.js';
import { groundHeight } from './terrain.js';
import { createLandmarkMaterials } from './landmark-materials.js';
import { LANDMARK_MODELS } from './landmark-models.js';

// Ottawa's hand-built landmarks: each stands where its plain extruded block (js/buildings.js) would be. The models are
// js/landmark-parliament.js and so on, made of the parts in js/landmark-kit.js.

// (left over from the engine's New York; other modules still import these)
export let bryantParkLawn = null;
export const LANDMARKS = [];
export const LANDMARK_TREE_SITES = [];
export const LANDMARK_SOURCE_EXCLUSIONS = new Set(LANDMARK_MODELS.flatMap((l) => [...l.buildings, ...(l.open || [])]));
export const LANDMARK_EXCLUSIONS = [];

export function partMesh(part, material, name) {
  const g = new THREE.BufferGeometry();
  for (const [key, size] of [['position', 3], ['normal', 3], ['uv', 2], ['aColor', 3], ['aData', 4]]) g.setAttribute(key, new THREE.Float32BufferAttribute(part[key], size));
  g.computeBoundingSphere(); g.computeBoundingBox();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function flagMesh(model, material) {
  const { x, z, y, w, h } = model.flag, [wx, wz] = model.world(x, z);
  const g = new THREE.PlaneGeometry(w, h, 24, 8).translate(w / 2, 0, 0).rotateY(-0.45).translate(wx, y + h / 2, wz);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = `${model.name} flag`;
  mesh.frustumCulled = true; mesh.castShadow = false;
  return mesh;
}

export function buildLandmarks(scene) {
  const group = new THREE.Group();
  group.name = 'GenevaLandmarks'; // (the name scene-culling.js looks for)
  group.userData.terrain = 'absolute';
  const materials = createLandmarkMaterials(), colliders = [];
  const byId = new Map(CITY_DATA.buildings.map((b) => [b.id, b]));
  for (const { build, buildings } of LANDMARK_MODELS) {
    const model = build();
    for (const [kind, part] of model.parts) group.add(partMesh(part, materials[kind], `${model.name} ${kind}`));
    if (model.flag) group.add(flagMesh(model, materials.flag));
    // Solid along the mapped outline, as the plain blocks are
    for (const id of buildings) {
      const b = byId.get(id);
      if (!b) { console.warn(`[landmarks] ${id} is not in the map data`); continue; }
      let low = Infinity;
      for (let i = 0; i < b.ring.length; i += 2) low = Math.min(low, groundHeight(b.ring[i], b.ring[i + 1]));
      for (const ring of [b.ring, ...(b.holes || [])]) model.solidRing(ring, low - 1, low + b.h);
    }
    colliders.push(...model.colliders);
  }
  for (const o of group.children) o.userData.terrain = 'absolute';
  scene.add(group);
  return { group, colliders, exclusions: LANDMARK_EXCLUSIONS, update() {} };
}
