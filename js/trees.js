// js/trees.js
// Plants the trees: their shapes grow in js/tree-shapes.js, their leaves and bark come from js/tree-leaves.js, and
// createTreeMaterial in js/tsl-materials.js colours them by the season.
//
// Every tree is drawn at the level its distance asks for (tuning.treeNear and treeMid, js/quality.js), one draw for all trees
// of one shape and level, whatever their colour:
// - close by with all its twigs and leaves, first only their depth: under a crown a dozen leaves lie behind each other;
// - then as a simpler one: the nearest of them throw shadows into the near cascade, the others lie in SECTORS around the
//   camera, so that those behind it aren't drawn;
// - far away as one of two plain shapes, by squares of FAR_CELL metres.
// The far cascade of the shadows has all trees as those two plain shapes, which never change.
import * as THREE from 'three/webgpu';
import { barkPicture, leafPicture } from './tree-leaves.js';
import { FAR_SHAPES, farTriangles, formOf, growTree, isCone, isGrown, treeTriangles } from './tree-shapes.js';
import { FLOWERS, TREE_SHAPES, TREE_YEARS } from './phenology.js';
import { createTreeMaterial } from './tsl-materials.js';
import { groundHeight } from './terrain.js';
import { quality, tuning } from './quality.js';
import { FAR_SHADOW_LAYER } from './scene-culling.js';

const SECTORS = 6;
const SHADOW_RING = 60; // m beyond the near trees whose shadows still reach into the near cascade
const FAR_CELL = 400;
const FAR_DRAWN = 3000, LOW_DRAWN = 1150; // m; at street level everything beyond is behind buildings
const EDGE = 6; // m a tree keeps the level it has around a border, so that it doesn't flip back and forth
const STEP = 4; // m the camera moves before the levels are worked out again

// The leaves' colour in summer, per shape (sRGB)
const LEAVES = {
  maple: [0x4a6630, 0x55713a, 0x425c2c], linden: [0x4f6d33, 0x5a783a, 0x46622e], locust: [0x67803a, 0x728a40, 0x5c7534], elm: [0x46612f, 0x506c36, 0x3e572a],
  oak: [0x43592a, 0x4d6430, 0x3b5026], small: [0x4c6836, 0x577340, 0x445e32], spruce: [0x3a5244, 0x43594c, 0x33483a], pine: [0x40583a, 0x4a6240, 0x374d32]
};

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

function geometryOf({ position, normal, uv, aTree, index, cards }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aTree', new THREE.BufferAttribute(aTree, 4));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  g.userData = { cards, triangles: index.length / 3 };
  return g;
}

/**
 * Plants `sites`: { x, y, z, h, w, shape, year, yaw? }, y above the ground, h the height and w the width of the crown (m),
 * shape and year their places in TREE_SHAPES and TREE_YEARS (js/phenology.js). Older callers give { scale, species } instead.
 * Follows the camera of every view by itself. Returns { group, material, update(position), dispose(), stats }
 */
export function createTreeField(scene, sites) {
  const group = new THREE.Group();
  group.name = 'Trees';
  group.userData.terrain = 'absolute'; // (each stands on the ground from the start: js/terrain.js leaves them alone)
  const material = createTreeMaterial(leafPicture(), barkPicture());
  const N = sites.length, near = new Float32Array(N * 16), far = new Float32Array(N * 16), data = new Float32Array(N * 4), years = new Float32Array(N * 4);
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), type = new Uint8Array(N), level = new Uint8Array(N).fill(255);

  const dummy = new THREE.Object3D(), tint = new THREE.Color(), TYPES = TREE_SHAPES.length * 2;
  sites.forEach((t, i) => {
    const h = t.h ?? 13 * t.scale, w = t.w ?? h * 0.8, name = TREE_SHAPES[t.shape ?? [0, 2, 3][t.species] ?? 0], grown = isGrown(name, h), form = formOf(name, grown), plain = FAR_SHAPES[isCone(name) ? 1 : 0];
    const r1 = hash(t.x, 1.3, t.z), r2 = hash(t.z, 7.1, t.x), r3 = hash(t.x + t.z, 3.3, 0.7), y = groundHeight(t.x, t.z) + (t.y || 0);
    type[i] = TREE_SHAPES.indexOf(name) * 2 + (grown ? 1 : 0);
    dummy.position.set(t.x, y, t.z);
    dummy.rotation.set(0, t.yaw ?? r2 * Math.PI * 2, 0);
    // (a little wider one way than the other: the same shape turned looks like another tree)
    for (const [model, out] of [[form, near], [plain, far]]) {
      dummy.scale.set(w / model.w * (0.93 + r1 * 0.14), h / model.h, w / model.w * (1.07 - r1 * 0.14));
      dummy.updateMatrix();
      dummy.matrix.toArray(out, i * 16);
    }
    const year = TREE_YEARS[t.year ?? 0] ?? TREE_YEARS[0];
    tint.setHex(year.tint ?? LEAVES[name][Math.floor(r3 * 2.999)]).multiplyScalar(0.85 + r1 * 0.3);
    data.set([tint.r, tint.g, tint.b, r2 * 0.999], i * 4);
    // (a few days earlier or later per tree. A flower's colour goes with the day of the leaves, see createTreeMaterial)
    const days = (hash(t.z, 2.7, t.x) - 0.5) * 10, half = (p) => (p[0] + p[1]) / 2 + days;
    years.set(year.evergreen ? [0, 0, 0, -1] : [half(year.out) + (year.bloom ? 1000 * (1 + FLOWERS.indexOf(year.flower)) + 10000 * Math.max(0, Math.round((year.bloom[0] + year.bloom[1] - year.out[0] - year.out[1]) / 2)) : 0), half(year.turn), half(year.fall), year.autumn], i * 4);
    px[i] = t.x;
    py[i] = y + h * 0.5;
    pz[i] = t.z;
  });

  // The groups that are drawn: { mesh, room (how many fit), count }. A tree is in one of them at a time
  const groups = [];
  const plant = (name, geometry, room, matrices, { shadow = false, sector = -1, depthFirst = false } = {}) => {
    const g = new THREE.BufferGeometry();
    for (const key of Object.keys(geometry.attributes)) g.setAttribute(key, geometry.attributes[key]);
    g.setIndex(geometry.index);
    g.boundingSphere = geometry.boundingSphere;
    g.boundingBox = geometry.boundingBox;
    g.setAttribute('aTreeData', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
    g.setAttribute('aTreePheno', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
    const mesh = new THREE.InstancedMesh(g, material, room);
    mesh.name = name;
    mesh.count = 0;
    mesh.visible = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    // (refilled while riding, and the far cascade has stand-ins: js/scene-culling.js)
    mesh.userData.streamed = mesh.userData.farStandIn = true;
    // The wind moves the crown (createTreeMaterial): leaning by the height squared, and fluttering
    const top = geometry.boundingBox.max.y, sway = 0.21 * (top / 11) ** 2 + 1;
    group.add(mesh);
    let depth = null;
    if (depthFirst) {
      depth = new THREE.InstancedMesh(g, material.userData.depth, room);
      depth.instanceMatrix = mesh.instanceMatrix;
      depth.name = `${name}_depth`;
      depth.renderOrder = -0.5; // (after the sky's stars and before all else)
      depth.visible = false;
      depth.userData.streamed = true;
      group.add(depth);
    }
    groups.push({ mesh, depth, room, matrices, sway, sector, count: 0, dirty: false });
    return groups.length - 1;
  };

  // How many trees of each type there can be at once within reach of anywhere, so that each group has room for them
  const reach = [quality.preset.treeNear + EDGE, quality.preset.treeNear + SHADOW_RING + EDGE, quality.preset.treeMid + EDGE], GRID = 60, slack = GRID * 0.71 + STEP;
  const room = Array.from({ length: TYPES }, () => [0, 0, new Array(SECTORS).fill(0)]);
  const sectorOf = (dx, dz) => Math.min(SECTORS - 1, Math.floor((Math.atan2(dz, dx) / (Math.PI * 2) + 0.5) * SECTORS));
  if (N) {
    const most = (a, f) => { let m = -Infinity; for (const v of a) m = Math.max(m, f * v); return f * m; };
    const all = Uint32Array.from({ length: N }, (_, i) => i).sort((a, b) => px[a] - px[b]), count = Array.from({ length: TYPES }, () => new Uint16Array(2 + SECTORS));
    for (let x = most(px, -1); x <= most(px, 1) + GRID; x += GRID) {
      const here = all.filter((i) => Math.abs(px[i] - x) < reach[2] + slack);
      for (let z = most(pz, -1); z <= most(pz, 1) + GRID; z += GRID) {
        for (const c of count) c.fill(0);
        for (const i of here) {
          const dx = px[i] - x, dz = pz[i] - z, d = Math.hypot(dx, dz);
          if (d > reach[2] + slack) continue;
          const c = count[type[i]];
          if (d < reach[0] + slack) c[0]++;
          if (d < reach[1] + slack) c[1]++;
          // (seen from a little further on, it can lie in the sector beside)
          const s = sectorOf(dx, dz), aside = Math.min(1, slack / Math.max(d, 1));
          c[2 + s]++;
          for (const turn of [aside, -aside]) { const o = sectorOf(dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)); if (o !== s) c[2 + o]++; }
        }
        count.forEach((c, t) => { room[t][0] = Math.max(room[t][0], c[0]); room[t][1] = Math.max(room[t][1], c[1]); for (let s = 0; s < SECTORS; s++) room[t][2][s] = Math.max(room[t][2][s], c[2 + s]); });
      }
    }
  }
  const nearOf = [], ringOf = [], midOf = [], triangles = {};
  for (let t = 0; t < TYPES; t++) {
    if (!room[t][0] && !room[t][1]) continue;
    const name = TREE_SHAPES[t >> 1], label = `Trees_${name}_${t & 1 ? 'grown' : 'young'}`, tree = growTree(name, t & 1, t + 3);
    const full = geometryOf(treeTriangles(tree, 0, t)), simple = geometryOf(treeTriangles(tree, 1, t));
    triangles[label] = [full.userData.triangles, simple.userData.triangles];
    nearOf[t] = plant(`${label}_near`, full, room[t][0] || 1, near, { shadow: true, depthFirst: true });
    ringOf[t] = plant(`${label}_ring`, simple, room[t][1] || 1, near, { shadow: true });
    midOf[t] = room[t][2].map((n, s) => plant(`${label}_mid${s}`, simple, n || 1, near, { sector: s }));
  }
  const plainShapes = FAR_SHAPES.map((_, k) => geometryOf(farTriangles(k))), cells = new Map(), farOf = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const key = `${isCone(TREE_SHAPES[type[i] >> 1]) ? 1 : 0}_${Math.floor(px[i] / FAR_CELL)},${Math.floor(pz[i] / FAR_CELL)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  const standIns = [];
  for (const [key, trees] of cells) {
    const k = +key[0], id = plant(`Trees_far_${key}`, plainShapes[k], trees.length, far);
    for (const i of trees) farOf[i] = id;
    if (!quality.preset.shadows) continue;
    const { mesh } = groups[plant(`Trees_farShadow_${key}`, plainShapes[k], trees.length, far, { shadow: true })];
    groups.pop(); // (never changes)
    fill(mesh, trees, far);
    mesh.count = trees.length;
    mesh.visible = true;
    mesh.layers.set(FAR_SHADOW_LAYER);
    mesh.userData = { shadowProxy: true };
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 1;
    standIns.push(mesh);
  }

  function fill(mesh, trees, matrices) {
    const { aTreeData, aTreePheno } = mesh.geometry.attributes, m = mesh.instanceMatrix; // (main.js swaps instanceMatrix: looked up every time)
    trees.forEach((i, k) => {
      m.array.set(matrices.subarray(i * 16, i * 16 + 16), k * 16);
      aTreeData.array.set(data.subarray(i * 4, i * 4 + 4), k * 4);
      aTreePheno.array.set(years.subarray(i * 4, i * 4 + 4), k * 4);
    });
    for (const a of [m, aTreeData, aTreePheno]) sent(a, trees.length);
  }
  function sent(attribute, count) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }

  // The levels from the camera's place; only groups whose trees changed are filled again
  const at = new Int32Array(N).fill(-1), next = new Int32Array(N), last = new THREE.Vector3(Infinity, Infinity, Infinity);
  let lastMid = 0;
  function update(position) {
    const { treeNear, treeMid } = tuning;
    if (position.distanceToSquared(last) < STEP * STEP && treeMid === lastMid) return false;
    last.copy(position);
    lastMid = treeMid;
    const { x, y, z } = position, edges = [treeNear, treeMid, y < 40 ? LOW_DRAWN : FAR_DRAWN];
    for (const g of groups) g.count = 0;
    for (let i = 0; i < N; i++) {
      const dx = px[i] - x, dz = pz[i] - z, d = Math.hypot(dx, py[i] - y, dz), had = level[i];
      let l = d < edges[0] ? 0 : d < edges[1] ? 1 : d < edges[2] ? 2 : 3;
      if (had < 4 && Math.abs(l - had) === 1 && Math.abs(d - edges[Math.min(l, had)]) < EDGE) l = had;
      level[i] = l;
      const t = type[i];
      let g = l === 0 ? nearOf[t] : l === 1 ? (d < treeNear + SHADOW_RING ? ringOf[t] : midOf[t][sectorOf(dx, dz)]) : l === 2 ? farOf[i] : -1;
      if (g >= 0 && groups[g].count >= groups[g].room) g = farOf[i]; // (no room, which shouldn't happen: a plain one rather than none)
      if (g >= 0) groups[g].count++;
      next[i] = g;
      if (g !== at[i]) { if (g >= 0) groups[g].dirty = true; if (at[i] >= 0) groups[at[i]].dirty = true; }
    }
    const lists = new Map();
    groups.forEach((g, k) => { if (g.dirty) lists.set(k, []); });
    if (!lists.size) return false;
    for (let i = 0; i < N; i++) { at[i] = next[i]; lists.get(next[i])?.push(i); }
    for (const [k, trees] of lists) {
      const g = groups[k], { mesh } = g;
      g.dirty = false;
      mesh.count = trees.length;
      mesh.visible = trees.length > 0;
      if (g.depth) [g.depth.count, g.depth.visible] = [mesh.count, mesh.visible];
      if (!trees.length) continue;
      fill(mesh, trees, g.matrices);
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += g.sway;
      if (!g.depth) continue;
      g.depth.boundingSphere = mesh.boundingSphere;
      if (g.depth.instanceMatrix !== mesh.instanceMatrix) sent(g.depth.instanceMatrix, trees.length);
    }
    return true;
  }

  // Before every view (the shadows' cameras keep its levels): the levels, then only the sectors the camera looks at
  const eye = new THREE.Vector3(), ray = new THREE.Vector3(), ahead = new THREE.Vector3(), looks = new Uint8Array(SECTORS);
  function look(camera) {
    camera.getWorldDirection(ahead);
    const flat = Math.hypot(ahead.x, ahead.z) || 1, way = Math.atan2(ahead.z, ahead.x);
    let widest = 0;
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      ray.set(u, v, 0.5).unproject(camera).sub(eye);
      const l = Math.hypot(ray.x, ray.z) || 1, c = (ray.x * ahead.x + ray.z * ahead.z) / (l * flat);
      widest = Math.max(widest, Math.acos(Math.max(-1, Math.min(1, c))));
    }
    // (looking steeply up or down it sees all around; a crown or two reach over a sector's border)
    const all = widest > 1.45 || Math.abs(ahead.y) > 0.8;
    for (let s = 0; s < SECTORS; s++) {
      const middle = ((s + 0.5) / SECTORS - 0.5) * Math.PI * 2, off = Math.abs(((middle - way + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      looks[s] = all || off < widest + Math.PI / SECTORS + 0.14 ? 1 : 0;
    }
    for (const g of groups) if (g.sector >= 0) g.mesh.visible = g.mesh.count > 0 && looks[g.sector] === 1;
  }
  let disposed = false;
  const shown = () => { for (let o = group; o; o = o.parent) if (!o.visible) return false; return true; };
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, scn, camera, target) {
    before.call(this, renderer, scn, camera, target);
    if (disposed || camera.isOrthographicCamera === true || camera.isArrayCamera === true || !shown()) return;
    update(eye.setFromMatrixPosition(camera.matrixWorld));
    look(camera);
  };
  update(new THREE.Vector3(0, 10, 140)); // (so that the shaders are made ready with trees in sight)

  // One of each shape is enough to make its shader ready: the others use the very same one
  const first = new Map();
  for (const { mesh } of [...groups].sort((a, b) => b.mesh.visible - a.mesh.visible)) {
    const key = mesh.geometry.attributes.position;
    if (first.has(key)) mesh.userData.sharesPipelineWith = first.get(key); else first.set(key, mesh);
  }
  for (const list of [standIns, groups.flatMap((g) => g.depth ?? [])]) for (const mesh of list.slice(1)) mesh.userData.sharesPipelineWith = list[0];
  // The trees' places are all in their instances
  group.traverse((object) => { object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false; });

  /** Gives the shapes back and takes the trees out of the scene */
  function dispose() {
    disposed = true;
    group.removeFromParent();
    group.traverse((o) => o.geometry?.dispose());
  }
  return { group, material, update, dispose, stats: { trees: N, draws: groups.length, triangles } };
}
