// Dresses the bare streets: works out what each one is made of, bakes the stones, paints the lines, sets the ironwork, and gives wet roads their mirror.
import * as THREE from 'three';
import { KERB, WATER } from '../ground.js';
import { Grid } from '../streets.js';
import { R, RoadMap, styles } from './map.js';
import { bakeStone } from './stone.js';
import { paintMat } from './shade.js';
import { markings, sort } from './paint.js';
import { Decals } from './decals.js';
import { buildCurbs } from './cycling.js';
import { buildStairs, buildRails } from './ways.js';
import { buildFences, buildSnow } from './fences.js';
import { paintCourts, buildPlay } from './play.js';
import { paintThings, buildThings } from './things.js';
import { Banks } from './water.js';
import { railsIn, buildLine } from '../trains.js'; import { buildWires } from '../wires.js'; import { buildHighway } from '../highway.js';
import { land, above } from '../land.js';
import { season } from '../season.js';

/** Gives ground.road: what follows the rider, and build(), which dresses one block. blocks: src/blocks.js. */
export function dressRoads(ground, { renderer, camera, finish, streets: S, props, gp, sp, T, scene, blocks }) {
  R.tN.value = T.noise; bakeStone(renderer); const style = styles(S), cross = new Grid(32); for (const c of ground.cross) cross.add(c, c.x, c.z, c.x, c.z);
  const trees = props.K.tree, tg = props.treeGrid, sg = new Grid(48); for (const k of ['stop_shelter', 'stop_pole']) props.each(k, q => q.gone || sg.add({ x: q.x, z: q.z }, q.x, q.z, q.x, q.z));
  const decals = new Decals(scene, S, { cross, trees, height: KERB, ground }), mat = paintMat(T), sorted = sort(S, ground.cross, gp.get('stops'), blocks.key), trim = sp.get('trim'), near = (x, z) => cross.near(x, z, 4).some(c => Math.hypot(c.x - x, c.z - z) < 4);
  /** What is painted in one block, its low curbs, stairs, rails and fences, and the snow on its paths. */
  const build = function* (b) { const P = yield* markings({ S, sp: b.s, trim, sorted, k: b.k, near }); paintCourts(P, b.s, S); paintThings(P, b.s, S); b.paint = P.build(mat, b.group); yield; b.curbs = buildCurbs(b.s, T.noise, b.group); yield; b.curbs.push(...buildStairs(b.s, T.noise, b.group)); yield; b.curbs.push(...buildRails(railsIn(b), T.noise, b.group)); yield; b.curbs.push(...yield* buildFences(b.s, T.noise, b.group, S, !b.stood)); yield; b.curbs.push(...yield* buildPlay(b.s, T.noise, b.group, S, !b.stood)); yield; b.curbs.push(...yield* buildThings(b.s, b.group, S, !b.stood)); yield; b.curbs.push(...yield* buildLine(b, b.group, S, !b.stood)); yield; b.curbs.push(...yield* buildWires(b, b.group, S, !b.stood)); yield; { const H = yield* buildHighway(b, T.noise, b.group, S, !b.stood); b.curbs.push(...H); b.boards = H.sheet; } b.snow = false; };
  decals.bake(); const drain = decals.kinds.get('gully').n;
  const map = new RoadMap(renderer, S, ground, style, (x, z, h, cap) => { // what else leaves its mark: trees, crossings and stops, drains
    for (const t of tg.near(x, z, h)) cap(t.x, t.z, t.x, t.z, 4.2 * (t.tall || 13) / 13, 1); for (const c of cross.near(x, z, h)) { const a = c.w / 2 + 1; cap(c.x + c.s * a, c.z - c.c * a, c.x - c.s * a, c.z + c.c * a, 3.6, 2); } for (const b of sg.near(x, z, h)) cap(b.x, b.z, b.x, b.z, 5, 2);
    for (const q of decals.squares.values()) { const L = q[2]; for (let i = 0; i < L.length; i += 12) if (Math.floor(L[i + 6]) === drain) cap(L[i], L[i + 2], L[i], L[i + 2], 1.1, 3); } });
  const banks = new Banks(renderer, scene, gp, WATER, map.km);
  const move = first => { const { x, z } = camera.position; if (above(camera.position) > 90) return; decals.update(x, z, first); map.update(x, z); banks.update(x, z, first); };
  // Last frame's picture and depth are the mirror. While a frame is drawn with several samples a pixel they are not being written, so reading them is safe; the low setting goes without.
  const eye = new THREE.Matrix4(), was = scene.onAfterRender; scene.onAfterRender = function (r, s, cam) { was?.apply(this, arguments); if (cam === camera) { R.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); R.uLens.value.set(finish.rt?.samples > 0 ? 1 : 0, cam.near, cam.far); } };
  const road = ground.road = { style, map, decals, banks, build, add: (...a) => decals.add(...a), update() { move(false); const on = finish.rt?.samples > 0; R.tPrev.value = on ? finish.rt.texture : null; R.tPrevD.value = on ? finish.rt.depthTexture : null; if (!on) R.uLens.value.x = 0; const c = camera.position, up = above(c), reach = up > 30 ? 1e9 : 420; R.uFine.value = finish.level > 1 ? 1 : 0; if (season.snow > .15) for (const q of blocks.up) if (q.snow === false) { q.snow = true; q.curbs.push(...buildSnow(q.s, q.group)); break; } /* one block a picture */ for (const q of blocks.up) { for (const m of q.curbs) { const b = m.geometry.boundingSphere; m.visible = (!m.when || m.when()) && Math.hypot(b.center.x - c.x, b.center.z - c.z) < b.radius + m.reach; } for (const m of q.paint) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - c.x, b.center.z - c.z) < b.radius + reach; } } } };
  blocks.tell(b => { const c = camera.position; if (Math.hypot(Math.max(b.box[0] - c.x, 0, c.x - b.box[2]), Math.max(b.box[1] - c.z, 0, c.z - b.box[3])) < 200) map.stale(); });
  /** Works out the ground round a point at once, behind the loading screen or after a jump. */
  road.start = (x, z) => { const p = camera.position.clone(); camera.position.set(x, 2 + land(x, z), z); move(true); camera.position.copy(p); }; return road;
}
