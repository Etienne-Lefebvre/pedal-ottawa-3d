// The city comes in blocks of 512 m (data/b, cut by next/tools/split.mjs). What lies round the rider is fetched and built a little in every frame; what is far behind is taken down again.
// What the rules of the game need (walls, lamps, curbs, crossings, parked cars) is added once and stays: only shapes and pictures go.
import * as THREE from 'three';
import { openPack, part } from './data.js';
import { MAP, SIZE } from './map.js';
import { shed } from './lean.js';
import { FROZEN } from './land.js';
import { nameSigns } from './name-signs.js';
const AHEAD = 250, BEHIND = 260, FILES = 4, ONCE = 1.5e6; // metres past the edge of what is built within which files are fetched and past which blocks go; files at a time; bytes sent to the graphics card in one go
const still = () => {}, rest = () => new Promise(r => setTimeout(r));
/** From a point to the nearest edge of a block. */
const away = ({ box: [x0, z0, x1, z1] }, x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

export class Blocks {
  /** reach: how far from the rider blocks are built, in metres. */
  constructor(renderer, scene, reach = 1000) {
    this.r = renderer; this.scene = scene; this.reach = reach; this.all = new Map(); this.up = new Set(); this.known = new Set(); this.fns = []; this.job = null; this.asked = 0; this.at = [0, 0]; this.lost = 0; this.seen = new WeakSet(); this.waits = false; this.lean = true; this.opening = 0; this.grace = 0;
    for (const [x, z, bytes] of MAP.head.blocks) this.all.set(x + '_' + z, { k: x + '_' + z, x, z, bytes, box: [x * SIZE, z * SIZE, (x + 1) * SIZE, (z + 1) * SIZE], pack: null, asked: false, stood: false, curbs: [], paint: [] });
    // an empty stage for sending shapes to the graphics card before anybody sees them
    this.dot = new THREE.WebGLRenderTarget(1, 1); this.stage = new THREE.Scene(); this.eye = new THREE.Camera(); this.prop = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.prop.frustumCulled = false; this.stage.add(this.prop);
  }
  key(x, z) { return Math.floor(x / SIZE) + '_' + Math.floor(z / SIZE); }
  /** Whether anything is being built right now. */
  get busy() { return !!this.job; }
  /** Calls fn once for every block, as soon as its houses, lamps and curbs are known: for those that are, and for those to come. */
  tell(fn) { this.fns.push(fn); for (const b of this.known) fn(b); }
  /** Fetches the file of a block. From then on it is known what lies where in it. */
  async fetch(b) {
    b.asked = true; this.asked++; try { const p = await openPack(`./data/b/${b.k}.z`); b.g = part(p, 'g'); b.b = part(p, 'b'); b.s = part(p, 's'); this.w.ground.know(b); this.w.streets.tracks(b.s.lines('railway')); b.pack = p; b.tries = 0; }
    catch (e) { b.tries = (b.tries || 0) + 1; this.lost++; console.warn('block ' + b.k + ': ' + e.message); setTimeout(() => { b.asked = false; }, Math.min(30000, 1000 * 2 ** b.tries)); } finally { this.asked--; }
  }
  *raise(b) {
    const w = this.w, G = b.group = new THREE.Group(), first = !b.stood; G.name = 'block ' + b.k; G.visible = false; G.matrixAutoUpdate = false; this.scene.add(G); b.houses = new THREE.Group(); b.houses.name = 'houses'; b.houses.matrixAutoUpdate = false; G.add(b.houses);
    this.does = 'ground'; yield* w.ground.build(b); yield; this.does = 'houses'; const walls = yield* w.city.raise(b.k, b.b, b.box, b.houses); if (!this.lean) b.walls = walls; yield; if (first) { this.does = 'walls'; w.streets.solids(walls); yield; }
    this.does = 'road'; yield* w.ground.road.build(b); yield; this.does = 'names'; b.names = nameSigns(b.s.head.signs, G); yield; this.does = 'light'; w.sky.town.add(b.k, b.b); yield;
    if (first) { this.does = 'street furniture'; b.stood = true; b.L = yield* w.props.stand(b); yield; this.known.add(b); this.does = 'telling'; for (const f of this.fns) { f(b); yield; } }
    // shapes and pictures go to the graphics card now, a few at a time, so that no frame has to wait for all of them
    this.does = 'sending'; const L = []; G.traverse(o => { if (o.isMesh) L.push(o); }); let n = 0; for (const o of L) { if (this.lean) shed(o.geometry); for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) n += a?.array?.byteLength || 0; this.send(o.geometry); if (n > ONCE) { n = 0; yield; } }
    for (const t of [...w.city.pictures(b.k), b.names?.map]) if (t) { this.r.initTexture(t); yield; }
    // and so do the programs of materials that nobody has used yet: the ride goes on while the graphics card makes them
    { const fresh = L.filter(o => [].concat(o.material).filter(m => !this.seen.has(m) && this.seen.add(m)).length); let busy = fresh.length; if (!this.w.compile) busy = 0; if (busy) this.w.compile({ traverse: f => fresh.forEach(f), traverseVisible() {} }).catch(() => {}).then(() => { busy = 0; }); while (busy) { this.waits = true; yield; } } /* not at the start, where all of them are made side by side */
    G.updateMatrixWorld(true); G.updateMatrixWorld = still; G.visible = true; this.up.add(b); this.far?.set(b, true);
  }
  send(g) { const r = this.r, t = r.getRenderTarget(); this.prop.geometry = g; r.setRenderTarget(this.dot); r.render(this.stage, this.eye); r.setRenderTarget(t); this.prop.geometry = null; }
  /** Takes a block down. It is known what stands in it, and it can be built again. */
  drop(b) {
    this.up.delete(b); this.far?.set(b, false); this.scene.remove(b.group); b.group.traverse(o => { const g = o.geometry; if (!g) return; for (const k of g.userData.shared || []) g.deleteAttribute(k); if (g.userData.shared) g.setIndex(null); g.dispose(); });
    this.w.city.drop(b.k); this.w.sky.town.remove(b.k); b.names?.dispose(); b.boards?.dispose(); b.group = b.houses = b.names = b.boards = null; b.curbs = []; b.paint = [];
  }
  /** Which blocks are within r metres of a point, nearest first. */
  near(x, z, r) { const L = []; for (const b of this.all.values()) { const d = away(b, x, z); if (d < r) { b.d = d; b.m = Math.hypot((b.box[0] + b.box[2]) / 2 - x, (b.box[1] + b.box[3]) / 2 - z); L.push(b); } } return L.sort((p, q) => p.d - q.d || p.m - q.m); }
  /** Whether everything within r metres of a point stands. */
  stands(x, z, r) { return this.near(x, z, r).every(b => this.up.has(b) || b.broken); }
  /** Whether something within r metres can't be fetched at the moment. */
  lacks(x, z, r) { return this.near(x, z, r).some(b => b.tries && !b.pack && !this.up.has(b)); }
  /** One frame's work round a point: ms is how long building may take. */
  update(x, z, ms) {
    if (this.opening) return; const t0 = performance.now(), L = this.near(x, z, this.reach + AHEAD); this.at = [x, z]; for (const b of L) if (!b.asked && this.asked < FILES) this.fetch(b);
    if (t0 > this.grace) for (const b of this.up) if (away(b, x, z) > this.reach + BEHIND) { this.drop(b); break; }
    do { if (!this.job) { const b = L.find(b => b.pack && !b.broken && !this.up.has(b) && b.d < this.reach); if (!b) break; this.job = this.raise(b); this.job.b = b; } this.step(); } while (!this.waits && performance.now() - t0 < ms);
  }
  /** Building asks for the ground itself, never for the ice on it. A block that fails stays away; the ride goes on. */
  step() { this.waits = false; const was = FROZEN.at; FROZEN.at = null; const b = this.job.b; let end = true; try { end = this.job.next().done; } catch (e) { b.broken = true; console.error('block ' + b.k + ', ' + this.does + ': ' + (e.stack || e)); } finally { FROZEN.at = was; if (end) this.job = null; } }
  /** Fetches and builds everything within r metres, behind the loading screen. The rider has a moment to get there before it is taken down again. */
  async open(x, z, r, tell) { this.opening++; try { await this.all_(x, z, r, tell); } finally { this.opening--; this.grace = performance.now() + 2000; } }
  /** Builds every block of the city once, for the checks. No more than `most` of them stand at the same time. */
  async every(most = 40) { this.opening++; try { const L = [...this.all.values()].sort((a, b) => a.x - b.x || (a.x & 1 ? b.z - a.z : a.z - b.z)); for (const b of L) { if (!this.up.has(b)) await this.all_((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2, 1); if (this.all.size > most) for (const o of this.up) if (this.up.size > 12 && o !== b) this.drop(o); } } finally { this.opening--; this.grace = performance.now() + 2000; } }
  async all_(x, z, r, tell) {
    const L = this.near(x, z, r); let t = performance.now(); for (;;) { const left = L.filter(b => !this.up.has(b) && !b.broken); tell?.(1 - left.length / (L.length || 1)); if (!left.length) return; if (left.some(b => b.tries > 3)) throw new Error('blocks'); for (const b of left) if (!b.asked && this.asked < 8) this.fetch(b); if (!this.job) { const b = left.find(b => b.pack); if (!b) { await new Promise(r => setTimeout(r, 15)); continue; } this.job = this.raise(b); this.job.b = b; } while (this.job) { this.step(); if (this.waits || performance.now() - t > 40) { await rest(); t = performance.now(); } } }
  }
}
