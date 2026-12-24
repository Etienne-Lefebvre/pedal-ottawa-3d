// js/grass.js
// Blades of grass on the lawns near you (High and Medium: `grass` in js/quality.js, how far they reach in metres).
//
// They stand in plots of 2 m, all copies of one plot, turned four ways. Only plots with lawn in them and in view are drawn.
// Where exactly a blade may stand, and how high the ground is there, comes from a small map of the ground around you, drawn
// from above whenever you have moved a few metres: whatever lies over the lawn there (paths, curbs, streets, plazas) has no
// grass. Further out the blades get shorter until only the lawn's own photo is left (createParkLawnMaterial).

import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cameraViewMatrix, clamp, cos, float, length, max, mix, normalize, positionWorld, sin, smoothstep, step, texture, time, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { PLOT, lawnPlots, plotOfBlades } from './grass-plots.js';
import { quality, tuning } from './quality.js';
import { snowCover } from './seasons.js';
import { LawnNodeMaterial, TREE_WIND, cityUniforms, lawnGreen, noise2D } from './tsl-materials.js';

const CLOSE = 6.5; // m within which plots have more blades, and rounder ones; further away they are plain triangles
const MOVE = 4, MAP = 352; // m to ride before the map is drawn again, and its pixels
const HIGHEST = 9; // m above the ground from which no blade can be seen

/** The ground around you from above: its height over `floor` (m), and whether lawn is what lies on top */
function createGroundMap(renderer, ground, span) {
  const target = new THREE.RenderTarget(MAP, MAP, { type: THREE.HalfFloatType, format: THREE.RGFormat, colorSpace: THREE.NoColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  target.texture.name = 'Lawns from above';
  const middle = uniform(new THREE.Vector2()), floor = uniform(0);
  const seen = (lawn) => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.fragmentNode = vec4(positionWorld.y.sub(floor), lawn, 0, 1); return m; };
  const [lawn, other] = [seen(1), seen(0)], scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 1, 200);
  camera.up.set(0, 0, -1); // (north is the top of the picture)
  ground.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const copy = new THREE.Mesh(mesh.geometry, mesh.material.userData.lawn ? lawn : other);
    copy.matrixAutoUpdate = false;
    copy.matrix.copy(mesh.matrixWorld);
    scene.add(copy);
  });
  let state;
  return {
    middle, floor,
    draw(x, y, z) {
      middle.value.set(x, z);
      floor.value = y;
      camera.position.set(x, y + 100, z);
      camera.lookAt(x, y, z);
      state = THREE.RendererUtils.resetRendererState(renderer, state);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      THREE.RendererUtils.restoreRendererState(renderer, state);
    },
    /** (height over the floor, lawn) at a world position (x, z), in the vertex stage */
    at: (xz) => texture(target.texture, xz.sub(middle).div(span).add(0.5)).level(0).xy
  };
}

function createBladeMaterial(map, reach, pixel) {
  const mat = new LawnNodeMaterial({ metalness: 0, roughness: 0.8, side: THREE.DoubleSide });
  mat.userData.snow = 'none'; // (they lie under it)
  const plot = attribute('aPlot', 'vec4'), blade = attribute('aBlade', 'vec4'), kind = attribute('aKind', 'vec4');
  const root = plot.xy.add(vec2(blade.x.mul(plot.z).sub(blade.y.mul(plot.w)), blade.x.mul(plot.w).add(blade.y.mul(plot.z))));
  const up = blade.w, own = kind.w, turn = kind.x.add(plot.z.mul(1.7)).add(plot.w.mul(0.9)), heading = vec2(cos(turn), sin(turn));

  mat.positionNode = Fn(() => {
    const at = root.toVar(), ground = map.at(at).toVar(), away = at.sub(cameraPosition.xz).toVar(), far = length(away).toVar();
    // Shorter towards the end of their reach, none on snow, and none where anything lies over the lawn or beside its edge
    const grown = smoothstep(reach, reach.mul(0.55), far.add(own.mul(2))).mul(mix(smoothstep(CLOSE - 1.5, CLOSE - 3.5, far), float(1), step(0, kind.y))).mul(step(0.98, ground.y)).mul(clamp(snowCover.mul(1.4), 0, 1).oneMinus()).toVar();
    const height = abs(kind.y).mul(grown).mul(noise2D(at.mul(0.9)).mul(0.5).add(0.75)).toVar();
    // Never thinner than a pixel, or they would flicker; they turn half towards you, so that none is seen from its edge
    const side = normalize(vec2(away.y.negate(), away.x).div(max(far, 0.01)).add(vec2(heading.y.negate(), heading.x).mul(0.8))), wide = max(float(0.0032), length(vec3(away.x, cameraPosition.y.sub(ground.x.add(map.floor)), away.y)).mul(pixel).mul(0.55));
    const gust = sin(time.mul(0.9).sub(at.dot(TREE_WIND).mul(0.5))).mul(0.5).add(0.5).mul(sin(time.mul(3.1).add(own.mul(6.28))).mul(0.25).add(0.75)).mul(cityUniforms.uWindStrength);
    const bent = heading.mul(kind.z.mul(0.75)).add(TREE_WIND.mul(gust.mul(0.35))).mul(height).mul(up.mul(up));
    const flat = at.add(bent).add(side.mul(blade.z.mul(wide).mul(step(0.004, height))));
    return vec3(flat.x, map.floor.add(ground.x).add(height.mul(up).mul(kind.z.mul(up).mul(-0.25).add(1))).sub(0.004), flat.y);
  })();

  // Lit like the lawn they stand on, a little by the way they lean. Dark at the root, light at the tip, some yellower
  const lean = heading.mul(up.mul(kind.z).mul(0.45));
  mat.normalNode = varying(cameraViewMatrix.mul(vec4(normalize(vec3(lean.x, 1, lean.y)), 0)).xyz).normalize();
  const shade = mix(float(0.55), float(1.5), up).mul(own.mul(0.6).add(0.7)), hue = mix(vec3(0.92, 1, 0.92), vec3(1.14, 1.03, 0.86), sin(own.mul(97)).mul(0.5).add(0.5));
  const green = varying(lawnGreen(root).mul(shade).mul(hue));
  mat.colorNode = green;
  mat.translucencyNode = green.mul(vec3(0.5, 0.48, 0.16)); // (against the light they glow)
  return mat;
}

/**
 * The blades: { group, update(camera, groundY, loading) }. `ground`: the group with every layer of the ground, whose lawns have a
 * material with userData.lawn. `lawns`: their outlines, for lawnPlots
 */
export function createGrass(renderer, ground, lawns) {
  const group = new THREE.Group(), most = quality.preset.grass;
  group.name = 'Grass';
  if (!most) return { group, update() {} };
  const plots = lawnPlots(lawns), span = (most + MOVE) * 2 + 1, map = createGroundMap(renderer, ground, span), reach = uniform(most), pixel = uniform(0.0005);
  const material = createBladeMaterial(map, reach, pixel);
  const rings = [[1800, 1], [1200, 0]].map(([count, joints], k) => { // (the first 1200 are the same: a plot doesn't change as you come close, the others grow in)
    const { blade, kind, index } = plotOfBlades(count, joints, { steady: 1200 }), g = new THREE.InstancedBufferGeometry(), room = Math.ceil(((k ? most : CLOSE) * 2) / PLOT + 2) ** 2;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((blade.length / 4) * 3), 3)); // (three.js counts these; the places come from aBlade)
    g.setAttribute('aBlade', new THREE.BufferAttribute(blade, 4));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 4));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    const places = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4);
    places.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPlot', places);
    g.instanceCount = 1;
    const mesh = new THREE.Mesh(g, material);
    mesh.name = k ? 'Grass further away' : 'Grass close by';
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.renderOrder = -0.4; // (before the lawn, which then needn't be worked out behind them)
    group.add(mesh);
    return { mesh, places, room, count: 0 };
  });
  const view = new THREE.Vector3(), drawnAt = new THREE.Vector3(Infinity, 0, Infinity), size = new THREE.Vector2();

  function update(camera, groundY, loading = false) {
    // (behind the loading screen: draw the map once, so that nothing has to be made ready at the first lawn you reach)
    if (loading) return map.draw(camera.position.x, groundY, camera.position.z);
    const far = Math.min(tuning.grass, most), { x, y, z } = camera.position, eye = y - groundY;
    group.visible = far > 0 && snowCover.value < 0.7 && eye < HIGHEST;
    if (!group.visible) return;
    const tall = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom, wide = tall * camera.aspect;
    for (const ring of rings) ring.count = 0;
    for (let i = Math.floor((x - far) / PLOT); i * PLOT < x + far; i++) for (let j = Math.floor((z - far) / PLOT); j * PLOT < z + far; j++) {
      const px = (i + 0.5) * PLOT, pz = (j + 0.5) * PLOT, away = Math.hypot(px - x, pz - z);
      if (away > far + 1.4 || !plots.has(i, j)) continue;
      // In view? (a ball around the plot against the four sides of the picture)
      view.set(px, groundY, pz).applyMatrix4(camera.matrixWorldInverse);
      const r = 2.2; // (with room for ground that isn't level)
      if (view.z > r || Math.abs(view.x) > -view.z * wide + r * Math.hypot(1, wide) || Math.abs(view.y) > -view.z * tall + r * Math.hypot(1, tall)) continue;
      const ring = rings[away < CLOSE ? 0 : 1];
      if (ring.count >= ring.room) continue;
      const turn = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 3;
      ring.places.array.set([px, pz, [1, 0, -1, 0][turn], [0, 1, 0, -1][turn]], ring.count++ * 4);
    }
    group.visible = rings.some((ring) => ring.count > 0);
    if (!group.visible) return;
    for (const { mesh, places, count } of rings) {
      mesh.visible = count > 0;
      mesh.geometry.instanceCount = count;
      if (!count) continue;
      places.clearUpdateRanges();
      places.addUpdateRange(0, count * 4);
      places.needsUpdate = true;
    }
    reach.value = far;
    pixel.value = (2 * tall) / renderer.getDrawingBufferSize(size).y;
    if (Math.hypot(x - drawnAt.x, z - drawnAt.z) < MOVE && Math.abs(groundY - drawnAt.y) < 20) return;
    drawnAt.set(x, groundY, z);
    map.draw(x, groundY, z);
  }
  return { group, update, plots: plots.size };
}
