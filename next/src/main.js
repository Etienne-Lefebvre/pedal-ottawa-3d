import { mapHere } from './net.js'; // first: it opens the zipped data for everybody else
import * as THREE from 'three';
import { loadPack, U, clamp, damp, lerp } from './data.js';
import { makeTextures } from './textures.js';
import { makeSigns } from './signs.js';
import { buildGround } from './ground.js';
import { dressRoads } from './road/index.js';
import { buildBuildings } from './buildings.js';
import { Sky, Finish, TIMES } from './sky.js';
import { season } from './season.js';
import { Streets, lightState } from './streets.js';
import { Props } from './props.js';
import { Bike } from './bike.js';
import { Traffic } from './traffic.js';
import { Parking } from './parking.js';
import { city as city_ } from './clock.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { STARTS } from './places.js';
import { World, forget } from './world.js';
import { Life } from './life.js';
import { setNoise, materials } from './kit.js';
import { Pace } from './pace.js';
import { wallSurface } from './facade/surface.js';
import { settleDown, look as nearGround } from './settle.js';
import { shedAll, send, phone, sunMap } from './lean.js';
import { land, above } from './land.js';
import { Sights, dig } from './sights.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), wait = () => new Promise(r => setTimeout(r));
const Q = { low: { dpr: .8, ms: 0, ao: false, sh: 2048, cars: .6, far: 900 }, medium: { dpr: 1, ms: 4, ao: true, sh: 3072, cars: .85, far: 1300 }, high: { dpr: 1.5, ms: 4, ao: true, sh: 4096, cars: 1, far: 2000 } };
let mode = 'load', q = Q.high, renderer, scene, camera, finish, sky, ground, city, streets, props, bike, traffic, ui, world, life; const sound = new Sound();
const I = { steer: 0, go: false, brake: false, brakeHeld: 0, sprint: false, skid: false, hop: false, back: false, looking: false }, K = {}, touch = { on: false, x: 0, steer: 0 };

const A = {
  map() { mode === 'aloft' ? A.resume() : mode === 'ride' && rise(); }, pause(tab) { if (mode === 'ride') { mode = 'pause'; ui.riding(false); root.classList.remove('bare'); ui.open(typeof tab === 'string' ? tab : undefined); } }, resume() { if (mode === 'pause') { mode = 'ride'; ui.close(); ui.riding(true); canvas.focus(); } else if (mode === 'aloft') descend(); },
  land(x, z, yaw) { const g = (yaw !== undefined && streets.nearest(x, z, 70, 5, yaw * Math.PI / 180)) || streets.nearest(x, z, 260, 6) || streets.nearest(x, z, 600, 7); if (!g) return; put(g, yaw); descend(); }, weather() { const s = ui.saved, w = +s.rain; if (!TIMES[s.time]) s.time = 'morning'; season.set(s.season); season.show(w === 2 ? 1 : 0); sky.set(s.time, w); city_.set(s.time + season.id + Math.floor(season.day), sky.hour); props?.green?.season(season.bare); const wear = [w === 1, season.cold < 6, season.cold > 17].join(); if (traffic?.people && A.worn && A.worn !== wear) traffic.people.clear(); A.worn = wear; /* everybody goes home and changes */ }, traffic(k) { traffic.density = +k * q.cars; if (!+k) traffic.clear(); },
  quality(k) { quality(k === 'auto' ? (matchMedia('(pointer: coarse)').matches ? 'medium' : 'high') : k); auto = k === 'auto'; pace.top = finish.level; pace.reset(); pace.tried = pace.stay = false; }, volume(v) { sound.volume(v); }, key(k) { act(k); }, hold(k, v) { K[k] = !!v; },
};
let roads, auto = true, fly = null, frames = 0; const pace = new Pace();

function quality(k, self) { const ms = q?.ms; q = self ? { ...Q[k], ms } : Q[k]; const d = Math.min(devicePixelRatio, q.dpr), w = innerWidth, h = innerHeight; renderer.setPixelRatio(d); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); finish.ao = q.ao; finish.level = { low: 0, medium: 1, high: 2 }[k]; finish.resize(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d)), q.ms); const s = sky.sun.shadow, sh = phone ? Math.min(2048, q.sh) : q.sh; if (s.mapSize.x !== sh || !s.map) { s.mapSize.set(sh, sh); s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = sunMap(sh); } sky.res = sh; if (traffic) traffic.density = +ui.saved.city * q.cars; props?.clutter?.quality(finish.level); quality.k = k; }
/** Joins the right-hand side of the road: the curb lane, where a cyclist rides. */
function put(g, yaw) {
  let dx = g.dx, dz = g.dz; const h = Math.atan2(dx, -dz); if (!streets.one[g.e] && yaw !== undefined && Math.cos(h - yaw * Math.PI / 180) < 0) { dx = -dx; dz = -dz; } const w = streets.w[g.e], side = streets.parking?.room(g.e, g.s)[dx * g.dx + dz * g.dz < 0 ? 0 : 1] ?? w / 2, off = Math.max(0, Math.min(w / 2 - Math.min(1.7, w / 4), side - 1)); bike.place(g.x - dz * off, g.z + dx * off, Math.atan2(dx, -dz), streets.up[g.e]); traffic.clear(); props.last = null; }
function rise() { mode = 'aloft'; ui.riding(false); ui.mapOn(true); ui.hint(''); const p = bike.pos; aloft.x = p.x; aloft.z = p.z; aloft.h = 1500; fly = { t: 0, d: 1.5, from: cam0(), to: null }; }
function descend() { mode = 'ride'; ui.mapOn(false); fly = { t: 0, d: 2.3, from: cam0(), down: true }; ui.close(); setTimeout(() => mode === 'ride' && ui.riding(true), 1500); canvas.focus(); }
const cam0 = () => ({ p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov }), aloft = { x: 0, z: 0, h: 1100, zx: 0, zz: 0 };
function aloftCam(c) { const t = .42; c.position.set(aloft.x, aloft.h, aloft.z + aloft.h * t); c.rotation.set(-Math.atan2(1, t), 0, 0, 'YXZ'); c.fov = 46; c.updateProjectionMatrix(); }
function act(k) {
  if (mode !== 'ride') return; if (k === 'bell') { sound.bell(); traffic.people.bell(bike.pos.x, bike.pos.z); bike.hero?.bell(); } if (k === 'hop') I.hop = true; if (k === 'view') bike.setView(bike.view ? 0 : 1); if (k === 'recover') { const g = streets.nearest(bike.pos.x, bike.pos.z, 400, 6); if (g) put(g, bike.yaw * 180 / Math.PI); }
  if (k === 'time') { const o = Object.keys(TIMES); ui.saved.time = o[(o.indexOf(ui.saved.time) + 1) % o.length]; A.weather(); ui.save(); ui.toast(TIMES[ui.saved.time].name, '', '', 1600); }
}
let W = { street: '', cross: '', hood: '' }, clock = 0, tW = 0, tD = 0, tS = 0;
const bus = (e, v) => sound.event(e, v);

const CODE = { KeyW: 'go', ArrowUp: 'go', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'skid', KeyQ: 'back' }, TAP = { Space: 'hop', KeyB: 'bell', KeyV: 'view', KeyR: 'recover', KeyT: 'time' };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || mode === 'load') return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; if (e.target.tagName === 'INPUT') return; sound.start(); const c = CODE[e.code]; if (c) { K[c] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); } else if (!e.repeat && TAP[e.code]) { act(TAP[e.code]); e.preventDefault(); } else if (!e.repeat) { if (e.code === 'KeyM') A.map(); if (e.code === 'Escape') mode === 'ride' ? A.pause() : A.resume(); if (e.code === 'KeyH') root.classList.toggle('bare'); } });
addEventListener('keyup', e => { const c = CODE[e.code]; if (c) K[c] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
const ptr = new Map(); let moved = 0;
canvas.addEventListener('pointerdown', e => { sound.start(); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (e.pointerType === 'touch' && mode === 'ride' && ptr.size === 1) { touch.on = true; touch.x = e.clientX; } });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (mode === 'aloft' && ptr.size === 2) { const o = [...ptr.entries()].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); aloft.h = clamp(aloft.h * a / (b || 1), 160, 3200); } p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (mode === 'aloft') { const k = aloft.h * 1.1 / innerHeight; aloft.x = clamp(aloft.x - dx * k, ground.bounds[0], ground.bounds[2]); aloft.z = clamp(aloft.z - dy * k * 1.1, ground.bounds[1], ground.bounds[3]); } else if (touch.on) touch.steer = clamp((e.clientX - touch.x) / 90, -1, 1); else if (mode === 'ride') { I.looking = true; bike.look += dx * .0042; bike.camPitch = clamp(bike.camPitch - dy * .0034, -1, 1.1); } });
const up = e => { ptr.delete(e.pointerId); if (!ptr.size) { I.looking = false; touch.on = false; touch.steer = 0; } if (mode === 'aloft' && moved < 6 && e.type === 'pointerup') { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const o = r.ray.origin, d = r.ray.direction, t = -o.y / d.y; A.land(o.x + d.x * t, o.z + d.z * t); } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'aloft') aloft.h = clamp(aloft.h * Math.exp(e.deltaY * .0012), 160, 3200); }, { passive: false }); addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

async function boot() {
  canvas.addEventListener('webglcontextlost', () => { if (!document.hidden) location.reload(); else addEventListener('visibilitychange', () => location.reload(), { once: true }); }); // the shapes live only on the graphics card: if it is taken away, start afresh. What was found is saved
  ui = new UI(root, A); if (window.MARK) { const f = ui.progress.bind(ui); let l; ui.progress = (k, n) => { f(k, n); if (n !== l || !n) MARK((l = n) + ' ' + k.toFixed(2)); }; } renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = !import.meta.env?.PROD; // asking every program for its errors makes the graphics card finish it first
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .08, 9000); finish = new Finish(renderer); let got = 0; const total = 4900000, on = n => { got += n; ui.progress(Math.min(.6, got / total * .6), 'Unfolding the map'); };
  const T = makeTextures(); T.wall = wallSurface(); /* brick and stone are unpacked beside all the rest */ setNoise(T.noise);
  const [gp, bp, sp] = await Promise.all(['ground', 'buildings', 'streets'].map(n => loadPack(`./data/${n}.json`, on))); mapHere(); ui.progress(.62, 'Mixing brick, stone and tarmac'); await wait(); ui.progress(.72); await wait(); sky = new Sky(renderer, scene, T.noise);
  dig(gp.head.zero); ground = buildGround(gp, T, scene); ui.progress(.76, 'Laying bricks'); await wait(); await document.fonts?.ready; const signs = makeSigns(bp, sp); city = buildBuildings(bp, sp, T, signs, scene, f => ui.progress(.76 + f * .06), new Set()); while (!city.step(60)) await wait(); if (lean) send(renderer, scene, camera, [ground.group, city.group]); ui.progress(.82, 'Naming the streets'); await wait();
  streets = new Streets(sp, ground, city.walls, gp); const sights = new Sights(scene, gp, streets, T.noise); while (!sights.step()) await wait(); bike = new Bike(scene, streets); world = new World(scene, streets); world.lean = lean; await world.build(f => ui.progress(.82 + f * .06)); let nn = 0; const step = name => () => { nn++; ui.progress(.88 + .11 * Math.min(1, nn / 70), name); };
  if (lean) send(renderer, scene, camera, scene.children.filter(o => o.isBatchedMesh));
  props = new Props(sp, scene, T, streets, world); await props.build(step('Planting the trees')); if (lean) send(renderer, scene, camera, scene.children.filter(o => !o.isLight && !o.isCamera && o !== ground.group && o !== city.group && !o.isBatchedMesh)); await dressRoads(ground, { renderer, camera, finish, streets, props, gp, sp, T, scene }); props.green.bake(renderer); { const P = new Parking(streets, scene, T); P.lay(sp.head.rows || []); P.lots(sp.get('stalls')); await P.build(async f => { if (!await f.load()) return null; world.fleets.push(f); return f; }); } traffic = new Traffic(scene, streets); await traffic.load(step('Starting the cars')); traffic.people.cam = camera; traffic.people.town(props.L, gp.get('cross')); traffic.people.shops(bp); life = await new Life(scene, streets, world, props).build(step('Feeding the pigeons')); await bike.load(); for (const o of [bike.root, bike.hero?.root]) o?.traverse(q => { for (const m of matsOf(q)) if (m.defines) m.defines.NO_SNOW = ''; }); /* no snow on whoever rides */ ui.build(streets); { const p = new Path2D(); for (const k of ['river']) { const v = gp.get(k + '.v'), ix = gp.get(k + '.i'); for (let i = 0; i < ix.length; i += 3) { p.moveTo(v[ix[i] * 2], v[ix[i] * 2 + 1]); p.lineTo(v[ix[i + 1] * 2], v[ix[i + 1] * 2 + 1]); p.lineTo(v[ix[i + 2] * 2], v[ix[i + 2] * 2 + 1]); p.closePath(); } } ui.water = p; }
  roads = roadMap(); A.quality(ui.saved.quality); A.weather(); sound.volume(ui.saved.vol); traffic.density = +ui.saved.city * q.cars; addEventListener('resize', () => quality(quality.k)); const s = STARTS[0]; put(streets.nearest(s.x, s.z, 80, 5, s.yaw * Math.PI / 180), s.yaw); { const at = /[?&]at=([-\d.]+),([-\d.]+),([-\d.]+)/.exec(location.search)?.slice(1).map(Number); if (at) bike.place(at[0], at[1], at[2] * Math.PI / 180); } // ?at=x,z,compass starts anywhere
  bike.traffic = traffic; sound.attach({ traffic, life, props, streets, sky, camera, gp, bp, bounds: ground.bounds });
  world.prepare = async o => { await compile(o); o.traverse(q => { for (const m of matsOf(q)) if (waiting.delete(m)) m.visible = true; }); };
  sky.raise(bp, ground.bounds, props.K.lamp, props.K.tree, streets); sky.cars = traffic;
  ui.progress(.98, 'Polishing the brass'); await world.preload(bike.pos.x, bike.pos.z); window.MARK?.('preloaded'); city.relief.fill(bike.pos.x, bike.pos.z); for (const t = performance.now(); !city.surface.real && performance.now() - t < 3000;) await new Promise(r => setTimeout(r, 30)); window.MARK?.('walls ' + city.surface.real); await warm(); settleDown(scene, ground.group, [city.group]);
  window.LDN = { time: city_, sights, warm: allWarm, waiting, sound, light: lightState, get clock() { return clock; }, set clock(v) { clock = v; }, Props, world, life, act, set fly(v) { fly = v; }, step: advance, hold(v) { frozen = v; }, A, bike, sky, streets, props, traffic, city, ui, camera, scene, renderer, finish, I, K, ground, get mode() { return mode; }, go(x, z, yaw) { A.land(x, z, yaw); fly = null; ui.riding(true); }, shot(a, b, y, yaw, pitch = 0, fov = 60, up = 0) { mode = 'still'; camera.position.set(a, y + land(a, b, up), b); camera.rotation.set(pitch, -yaw * Math.PI / 180, 0, 'YXZ'); camera.fov = fov; camera.updateProjectionMatrix(); }, ride() { mode = 'ride'; } };
  ui.progress(1, 'Ready'); mode = 'ride'; fly = intro(); prev = performance.now(); tick(prev); requestAnimationFrame(() => { ui.ready(); self.COUNT?.('ride'); }); warmed(); setTimeout(() => { ui.riding(mode === 'ride'); ui.hint(root.classList.contains('touch') ? 'Hold anywhere to pedal. Slide to steer.' : '<kbd>W</kbd> to pedal, <kbd>Shift</kbd> to sprint, <kbd>A</kbd> <kbd>D</kbd> to steer, <kbd>S</kbd> to brake, <kbd>M</kbd> for the map', 12000); }, 6200);
}
/** Shaders are most of the wait on a first visit. So the loading screen only waits for what the opening flight can see; the rest is compiled in the background during the ride, and each thing appears once the graphics card is ready for it. */
const lean = !/[?&]keep/.test(location.search), waiting = new Set(); let warmed = null, release; const allWarm = new Promise(r => release = r);
const kindOf = o => { const a = o.geometry?.attributes || {}; return [o.isInstancedMesh, o.isBatchedMesh, o.isSkinnedMesh, !!o.instanceColor, !!o._colorsTexture, o.receiveShadow, a.color?.itemSize, !!a.uv, !!a.uv1, !!a.tangent, !!a.normal, o.type].join(); }, few = L => ({ traverse: f => L.forEach(f), traverseVisible() {} }), matsOf = o => o.material ? [].concat(o.material) : [];
/** If the graphics card is still busy with the opening's materials after this long, the ride starts with plain stand-ins, and each real one appears as soon as it is ready. */
const PATIENCE = 3500, made = m => { if (window.UNMADE?.(m)) return false; const P = renderer.properties.get(m).programs; return !P || [...P.values()].every(q => q.isReady()); };
function standIn(L) {
  if (!L.length) return null; const back = new Map(); for (const m of L) { back.set(m, []); m.visible = false; waiting.add(m); } const lands = new Set(); ground.group.traverse(o => lands.add(o)); const air = scene.background; scene.background = new THREE.Color(0xa9c4dd);
  scene.traverse(o => { const m = o.material, L = o.isMesh && back.get(m); if (!L || m.transparent || !m.isMeshStandardMaterial || m.colorWrite === false) return; const tint = (o.geometry.attributes.color?.itemSize || 0) > 2, k = tint ? 'tint' : 'plain'; (m.userData.stand ??= {})[k] ??= new THREE.MeshLambertMaterial({ color: tint ? 0xffffff : o === ground.river ? 0x4d5a58 : lands.has(o) ? 0x6f6f6e : m.color.getHex() === 0xffffff ? 0xa59a88 : m.color.getHex(), vertexColors: tint, side: m.side }); o.material = m.userData.stand[k]; L.push(o); });
  return (async () => { while (back.size) { await new Promise(r => setTimeout(r, 120)); for (const [m, L] of back) if (made(m)) { for (const o of L) o.material = m; m.visible = true; waiting.delete(m); back.delete(m); for (const k in m.userData.stand) m.userData.stand[k].dispose(); delete m.userData.stand; await wait(); } } scene.background = air; })();
}
const start = o => { const t = renderer.getRenderTarget(); renderer.setRenderTarget(finish.rt); renderer.compile(o, camera, scene); renderer.setRenderTarget(t); };
const compile = o => { const t = renderer.getRenderTarget(); renderer.setRenderTarget(finish.rt); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(t); return p; };
async function warm() {
  const M = materials(), g = new THREE.BoxGeometry(.01, .01, .01).toNonIndexed(), n = g.attributes.position.count, extra = new THREE.Group(), shown = [], culled = []; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (const k in M) { const m = new THREE.Mesh(g, M[k]); m.castShadow = m.receiveShadow = true; extra.add(m); }
  // fly the opening once without drawing, and note every material that comes into the picture
  const first = new Set(), P = new THREE.Vector3(), F = new THREE.Frustum(), V = new THREE.Matrix4(), look = () => { camera.updateMatrixWorld(); F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); scene.traverseVisible(o => { if (!o.material || o.count === 0) return; if (o.frustumCulled && o.geometry) { if (!F.intersectsObject(o)) return; const b = o.geometry.boundingSphere, d = b && P.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(camera.position) - b.radius; if (b && d > 60 && b.radius / d < .045) return; } /* a few pixels on the skyline can wait */ for (const m of matsOf(o)) { first.add(m); } }); };
  mode = 'ride'; dry = true; for (let i = 0; i < 60; i++) sim(1 / 30); for (const t of [0, 1.6, 3.2, 4.8, 6, 6.4, 9]) { fly = t < 6.5 ? { ...intro(), t } : null; props.last = null; render(.001, .001); look(); } dry = false; fly = null; mode = 'load';
  window.MARK?.('looked'); const by = new Map(); scene.add(extra); scene.traverse(o => { if (o.isLight || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; for (const m of matsOf(o)) { if (!by.has(m)) by.set(m, new Map()); const L = by.get(m), k = kindOf(o); if (!L.has(k)) L.set(k, o); } });
  const now = [], late = []; for (const [m, L] of by) { if (first.has(m) || !m.visible) now.push(...L.values()); else { late.push([m, [...L.values()]]); m.visible = false; waiting.add(m); } }
  window.MARK?.(`compiling ${by.size - late.length} of ${by.size} materials, ${new Set(now).size} objects`); const mine = [...by.keys()].filter(m => !waiting.has(m)); start(few([...new Set(now)])); for (const t = performance.now(); mine.some(m => !made(m)) && performance.now() - t < PATIENCE;) await new Promise(r => setTimeout(r, 10)); const behind = standIn(mine.filter(m => !made(m))); window.MARK?.('compiled' + (behind ? ', some still to come' : ''));
  scene.traverse(o => { if (o.isLight) return; if (!o.visible) { shown.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); camera.position.set(bike.pos.x, 2 + land(bike.pos.x, bike.pos.z), bike.pos.z); camera.updateMatrixWorld();
  if (lean) shedAll(scene); finish.render(scene, camera, sky.exposure); if (lean) forget(); streets.tight(); window.MARK?.('drawn'); for (const o of shown) o.visible = false; for (const o of culled) o.frustumCulled = true; scene.remove(extra); await wait();
  warmed = async () => { let i = 0, gate = Promise.resolve(); const turn = () => gate = gate.then(() => new Promise(r => document.hidden ? setTimeout(r) : requestAnimationFrame(() => r()))), one = async () => { while (i < late.length) { const [m, L] = late[i++]; if (waiting.has(m)) { await turn(); /* one a frame, so that riding stays smooth */ await compile(few(L)); m.visible = true; waiting.delete(m); } await wait(); } }; await Promise.all([one(), one(), one(), behind]); g.dispose(); release(late.length); };
}
const intro = () => { const x = bike.pos.x + 260, z = bike.pos.z + 300; return { t: 0, d: matchMedia('(prefers-reduced-motion: reduce)').matches ? .01 : 6.5, down: true, intro: true, from: { p: new THREE.Vector3(x, 210, z), q: null, f: 50 } }; };
function roadMap() { // pale street lines, only seen from the city map
  const S = streets, p = []; for (const [e, x1, z1, x2, z2, L] of S.segs) { if (S.rank[e] > 6) continue; const w = S.w[e] / 2 + 1, dx = (x2 - x1) / L, dz = (z2 - z1) / L, a = -dz * w, b = dx * w, ex = dx * w * .5, ez = dz * w * .5, q = [[x1 - ex + a, z1 - ez + b], [x2 + ex + a, z2 + ez + b], [x2 + ex - a, z2 + ez - b], [x1 - ex - a, z1 - ez - b]]; for (const i of [0, 1, 2, 0, 2, 3]) p.push(q[i][0], 1, q[i][1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf2ead6, side: THREE.DoubleSide, fog: false, depthTest: false })); m.renderOrder = 15; m.visible = false; m.frustumCulled = false; scene.add(m); return m; }
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
let prev = 0;
function tick(now) {
  const raw = Math.min(.1, (now - prev) / 1000 || .016), dt = Math.min(.05, raw); prev = now; if (frozen) return requestAnimationFrame(tick); sim(dt);
  render(raw, dt); requestAnimationFrame(tick);
}
let frozen = false, dry = false;
/** Tests run the world quickly through this: same rules, no pictures. */
function advance(sec, dt = 1 / 30, each) { dry = true; try { for (let i = Math.round(sec / dt); i > 0; i--) { each?.(); sim(dt); render(dt, dt); } } finally { dry = false; } }
/** One step of the world, without drawing it. */
function sim(dt) {
  const live = mode !== 'pause' && mode !== 'load'; if (live) { clock += dt; city_.tick(dt); } U.uTime.value = clock; const p = bike.pos;
  I.go = !!K.go || touch.on; I.brake = !!K.brake; I.brakeHeld = I.brake ? I.brakeHeld + dt : 0; I.sprint = !!K.sprint; I.skid = !!K.skid; I.back = !!K.back; I.steer = clamp((K.right ? 1 : 0) - (K.left ? 1 : 0) + touch.steer, -1, 1); if (fly && mode === 'ride') { I.go = I.hop = false; I.steer = 0; }
  if (mode === 'ride') { bike.update(dt, I, bus); I.hop = false; if (traffic.hit(p, bike.v)) { if (bike.v > 2) sound.thud(.35); bike.v *= .3; } const [x0, z0, x1, z1] = ground.bounds; p.x = clamp(p.x, x0 + 6, x1 - 6); p.z = clamp(p.z, z0 + 6, z1 - 6); ground.keepIn(p); if (traffic.touch && bike.v > 1) bike.v *= Math.exp(-dt * 7); ui.saved.metres += Math.abs(bike.v) * dt; }
  traffic.bf = bike.fwd(); traffic.bv = Math.abs(bike.v); if (live) traffic.update(dt, mode === 'still' ? camera.position : p, clock, mode !== 'aloft'); ground.update(live ? dt : 0); if (live && mode !== 'still') life.update(dt, p.x, p.z, clock, mode === 'aloft', Math.abs(bike.v)); else if (mode === 'still') life.update(dt, camera.position.x, camera.position.z, clock, false, 0);
}
function render(raw, dt) {
  const p = bike.pos, live = mode !== 'pause';
  // camera
  const high0 = camera.position.y; if (mode === 'aloft') aloftCam(camera); else if (mode === 'ride') bike.camera(camera, dt, I);
  if (fly) { fly.t += dt / fly.d; const k = ease(clamp(fly.t, 0, 1)), to = cam0(); if (fly.t >= 1) fly = null; else { const P = new THREE.Vector3().lerpVectors(fly.from.p, to.p, k); if (fly.intro) { P.y = lerp(fly.from.p.y, to.p.y, 1 - (1 - k) ** 1.6); const a = (1 - k) * 1.1; P.x += Math.sin(a) * 260 * (1 - k); P.z += (1 - k) * -120 * Math.sin(k * 3.1); fly.from.q ??= new THREE.Quaternion().setFromEuler(new THREE.Euler(-.42, Math.PI / 2 + .45, 0, 'YXZ')); } camera.position.copy(P); camera.quaternion.slerpQuaternions(fly.from.q, to.q, fly.intro ? clamp(k * 1.15, 0, 1) : k); camera.fov = lerp(fly.from.f, to.f, k); camera.updateProjectionMatrix(); } }
  const high = above(camera.position); const nr = high > 30 ? clamp(high * .03, 1, 30) : .08; if (Math.abs(camera.near - nr) > nr * .1) { camera.near = nr; camera.updateProjectionMatrix(); } const f = camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(f.x, f.z) || 1; sky.follow(high > 14 && mode === 'aloft' ? { x: aloft.x, z: aloft.z } : camera.position, f.x / l, f.z / l, high); nearGround(camera.position.x, high, camera.position.z, !finish.level); const far = high > 14 ? 1e9 : q.far; for (const m of city.group.children) { const s = m.geometry.boundingSphere, d = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) - s.radius; m.visible = m.userData.near ? d < m.userData.near && high < 60 : d < far || m.geometry.boundingBox.max.y > 70; }
  { const cx = mode === 'aloft' ? aloft.x : camera.position.x, cz = mode === 'aloft' ? aloft.z : camera.position.z; props.update(cx, cz, clock, high > 60); city.update(cx, cz, high > 60, undefined, camera.position.y); world.update(cx, cz, clock, high > 60); } sky.falls(camera.position, high);
  if (mode === 'aloft') { ui.mapEl.style.opacity = fly ? 0 : 1; ui.mapEl.style.pointerEvents = fly ? 'none' : ''; if (!fly) ui.layout(camera); } roads.visible = mode === 'aloft' && !fly; if (mode === 'ride') { tW += dt; if (tW > .3) { tW = 0; const [fx, fz] = bike.fwd(); W = streets.where(p.x, p.z, fx, fz); } ui.tick(bike, W); tD += dt; if (tD > .066 && !fly) { tD = 0; ui.dial(bike); } tS += dt; if (tS > 12) { tS = 0; ui.save(); } } sound.update(dt, bike, traffic.near ?? 99, mode === 'ride', traffic.siren, life.flap, mode);
  if (dry) return; renderer.info.reset(); renderer.shadowMap.autoUpdate = finish.level > 0 || !!(frames & 1) || mode !== 'ride'; finish.render(scene, camera, sky.exposure);
  // step down if this machine cannot keep up
  if (mode === 'ride' && !document.hidden) { frames++; const d = auto ? pace.frame(raw * 1000, finish.level, !waiting.size && !world.busy) : 0; if (d) quality(['low', 'medium', 'high'][finish.level + d], true); }
}
boot().catch(e => { console.error(e); root.innerHTML = '<div class="err"><h1>Ottawa could not load</h1><p></p></div>'; root.querySelector('p').textContent = /webgl/i.test(e.message) ? 'This needs a browser with WebGL 2 turned on.' : 'Check your connection, then reload the page.'; });
