import * as THREE from 'three/webgpu';
import { Fn, If, abs, atan, attribute, clamp, cos, float, floor, fract, fwidth, length, max, min, mix, mx_noise_float, normalView, positionLocal, positionWorld, sign, sin, smoothstep, sqrt, step, texture, time, uniform, uv, vec2, vec3 } from 'three/tsl';
import { cityUniforms } from './tsl-materials.js';
import { blendPhoto, photo, photoPatches, photoPlace, tiltWall } from './photo-surfaces.js';

// The landmarks' surfaces. Their colours and sizes come with the vertices (aColor, aData: see landmark-kit.js), so
// each landmark needs one mesh per material.

const night = () => smoothstep(0.7, 1.45, cityUniforms.uInteriorGlow);
const hash = (p) => fract(sin(p.dot(vec2(127.1, 311.7))).mul(43758.5453));
const is = (value, k) => step(abs(value.sub(k)), 0.5); // 1 where value (a whole number) is k

// Cut stone in courses: every block a little different, darker joints that fade out before they flicker.
// `photos`: rough stone from a photograph around Elgin and Laurier (js/photo-surfaces.js)
function stoneMaterial(photos = false) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  const base = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4'), p = uv();
  const row = floor(p.y.div(d.x)), along = p.x.div(d.y).add(hash(vec2(row, 3.7)));
  const block = hash(vec2(floor(along), row));
  const fw = max(fwidth(p.x).div(d.y), fwidth(p.y).div(d.x)), near = smoothstep(0.7, 0.18, fw);
  const joint = max(step(fract(p.y.div(d.x)), float(0.02).div(d.x)), step(fract(along), float(0.02).div(d.y))).mul(near);
  const weather = mx_noise_float(positionWorld.mul(vec3(0.16, 0.05, 0.16))).mul(0.1).add(mx_noise_float(positionWorld.mul(1.3)).mul(0.05)).add(1);
  // Ribbed panels: d.y is the distance between the ribs, each lit on its face and dark beside it
  const ribbed = step(1.5, d.w), rib = fract(p.x.div(d.y)), ribs = mix(float(0.7), smoothstep(0, 0.1, rib).mul(smoothstep(0.66, 0.52, rib)).mul(0.72).add(0.36), smoothstep(0.55, 0.16, fwidth(p.x).div(d.y)));
  const rough = clamp(d.w.oneMinus(), 0, 1), wild = clamp(d.w.negate(), 0, 1); // (below zero: rubble, dark stones among light ones)
  const tone = mix(float(1), block.mul(wild.mul(0.75).add(0.3)).add(wild.mul(-0.4).add(0.85)), near.mul(0.8).add(0.2).mul(rough));
  const col = base.mul(tone).mul(weather).mul(mix(vec3(1), vec3(1.05, 1, 0.93), hash(vec2(row, floor(along).add(9))).mul(near).mul(rough)));
  const drawn = mix(col, col.mul(0.62), joint.mul(rough.mul(0.6).add(0.4)).mul(ribbed.oneMinus())).mul(mix(float(1), ribs, ribbed));
  if (photos) {
    const down = vec2(p.x, p.y.negate());
    m.colorNode = Fn(() => {
      const place = photoPlace(down), before = drawn.toVar();
      return blendPhoto(place.share, () => before, () => base.mul(mix(vec3(1), photo('blocks', place.at, place.dx, place.dy).grain(), rough)).mul(photoPatches('concrete', place.at)));
    })();
    m.normalNode = Fn(() => {
      const place = photoPlace(down), lean = vec2(0).toVar();
      If(place.share.greaterThan(0), () => { lean.assign(photo('blocks', place.at, place.dx, place.dy).relief().xy.mul(place.share).mul(rough).mul(0.8)); });
      return tiltWall(normalView, p.x, lean);
    })();
  } else m.colorNode = drawn;
  m.emissiveNode = base.mul(vec3(1, 0.86, 0.62)).mul(d.z).mul(night()).mul(tone).mul(0.55);
  return m;
}

// Weathered copper sheets with standing seams
function copperMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide });
  const base = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4'), p = uv();
  const s = p.x.div(d.x), fw = fwidth(s), near = smoothstep(0.6, 0.15, fw);
  const seam = step(fract(s), 0.09).mul(near), shade = step(fract(s.sub(0.09)), 0.08).mul(near);
  const streak = mx_noise_float(vec2(p.x.mul(1.6), p.y.mul(0.16))).mul(0.12).add(mx_noise_float(positionWorld.mul(0.22)).mul(0.12)).add(1);
  const sheet = hash(vec2(floor(s), floor(p.y.div(2.4)))).mul(0.12).add(0.94);
  const col = base.mul(streak).mul(mix(float(1), sheet, near));
  m.colorNode = col.mul(seam.mul(0.22).add(1)).mul(shade.mul(-0.3).add(1));
  m.emissiveNode = base.mul(d.z).mul(night()).mul(0.4);
  return m;
}

function plainMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  const base = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4');
  m.colorNode = base.mul(mx_noise_float(positionWorld.mul(0.7)).mul(0.08).add(1));
  m.roughnessNode = d.x; m.metalnessNode = d.y;
  m.emissiveNode = base.mul(d.z).mul(night()).mul(0.5);
  return m;
}

// Statues: dark bronze, rubbed brighter on the folds and green where the rain runs. Snow doesn't stay on it.
function bronzeMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  const base = attribute('aColor', 'vec3'), folds = mx_noise_float(positionWorld.mul(vec3(7, 1.7, 7))), stain = smoothstep(0.15, 0.7, mx_noise_float(positionWorld.mul(vec3(2.6, 0.7, 2.6)).add(5)));
  m.colorNode = mix(base.mul(folds.mul(0.42).add(1)), vec3(0.075, 0.105, 0.085), stain.mul(0.45));
  m.roughnessNode = folds.mul(-0.12).add(0.46); m.metalnessNode = float(0.35);
  m.userData.snow = 'none';
  return m;
}

// Sheets of glass between slim bars (aData: bar spacing across and up, 0, lights inside at night 0..1)
function glassMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0.35, side: THREE.DoubleSide });
  const base = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4'), p = uv();
  const cell = vec2(p.x.div(d.x), p.y.div(d.y)), f = fract(cell), fw = fwidth(cell);
  const w = vec2(float(0.07).div(d.x), float(0.07).div(d.y)).add(fw.mul(0.5));
  const bar = max(max(step(f.x, w.x), step(w.x.oneMinus(), f.x)), max(step(f.y, w.y), step(w.y.oneMinus(), f.y))).mul(smoothstep(0.9, 0.3, max(fw.x, fw.y)).mul(0.75).add(0.25));
  const pane = hash(floor(cell));
  m.colorNode = mix(base.mul(pane.mul(0.35).add(0.8)), vec3(0.1, 0.1, 0.095), bar);
  m.roughnessNode = mix(float(0.08), float(0.5), bar);
  const room = mx_noise_float(positionWorld.mul(vec3(0.12, 0.3, 0.12))).mul(0.6).add(0.75); // (some rooms brighter than others)
  const warm = vec3(1, 0.6, 0.27).mul(pane.mul(0.35).add(0.65)).mul(room);
  m.emissiveNode = warm.mul(d.w).mul(bar.oneMinus()).mul(night().mul(0.38).add(cityUniforms.uInteriorGlow.mul(0.08)));
  return m;
}

/**
 * Windows, doors, louvres and clocks: one rectangle each, the shader draws the opening's shape, the stone around it,
 * the bars and the glass, and cuts away the rest. `clock`: a uniform, the time of day in seconds when the page opened.
 */
function windowMaterial(clock) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const trim = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4');
  const H = d.y, style = floor(d.z), seed = fract(d.z), repeat = max(floor(d.w), 1), red = step(0.5, fract(d.w));
  const [RECT, POINTED, LOUVRE, DOOR, ROUND, CASEMENT, CLOCK, ROSE, BLIND, SHOP, LATTICE, LANCETS, BALUSTERS, CRESTING, CORBELS, PORTAL, SEGMENTAL] = Array.from({ length: 17 }, (_, k) => is(style, k));
  // (separate lancets: the same window over and over, one light each)
  const p = uv().mul(vec2(d.x, H)), y = p.y, px = max(fwidth(p.x), fwidth(p.y)), part = d.x.div(repeat), across = p.x.sub(floor(p.x.div(part)).add(0.5).mul(part));
  const W = mix(d.x, part, LANCETS), x = mix(p.x.sub(d.x.mul(0.5)), across, LANCETS), lights = mix(repeat, float(1), LANCETS), screen = BALUSTERS.add(CRESTING).add(CORBELS).min(1);
  const pointed = POINTED.add(LOUVRE).add(DOOR).add(BLIND).add(LANCETS).add(PORTAL).min(1), arched = pointed.add(ROUND).add(SEGMENTAL).min(1), circle = CLOCK.add(ROSE).min(1);
  // The opening: `dist` is negative inside it, and the stone frame reaches `t` out from its edge
  // (and outside that, the arch of red stones)
  const t = min(W.mul(0.13), 0.24), arch0 = red.mul(min(W.mul(0.17), 0.36)), top = H.sub(arch0), a = W.mul(0.5).sub(t).sub(arch0);
  const R = a.mul(mix(float(1), float(1.6), pointed)), c = R.sub(a), rise = mix(sqrt(max(R.mul(R).sub(c.mul(c)), 0)), a.mul(0.32), SEGMENTAL).mul(arched);
  const spring = top.sub(t).sub(rise);
  // (a flat arch: one circle of 1.72 times the half width, its middle 1.4 below the spring)
  const arch = mix(length(vec2(abs(x).add(c), max(y.sub(spring), 0))).sub(R), max(abs(x).sub(a), length(vec2(x, max(y.sub(spring).add(a.mul(1.4)), 0))).sub(a.mul(1.72))), SEGMENTAL);
  const box = max(abs(x).sub(a), y.sub(top.sub(t)));
  const disc = length(vec2(x, y.sub(H.mul(0.5)))).sub(a);
  const sill = t.mul(0.7).mul(DOOR.add(PORTAL).oneMinus());
  const dist = mix(max(mix(box, arch, arched), sill.sub(y)), disc, circle);
  // Strips cut out along their ornament: stout balusters between two rails, spikes with a cross on each, or arches
  const u = abs(across), v = y.div(H), wide = max(px.mul(0.55), 0.016);
  const baluster = step(u, part.mul(float(0.16).add(smoothstep(0.62, 0.2, v).mul(smoothstep(0, 0.2, v)).mul(0.2)))).max(step(v, 0.05)).max(step(0.93, v)).max(step(0.42, px.div(part)).mul(0.6));
  const spikes = step(u, wide).mul(step(v, 0.98)).max(step(v, 0.07)).max(step(abs(v.sub(0.42)), wide.div(H))).max(step(abs(v.sub(0.72)).mul(H).add(u), part.mul(0.24))).max(step(abs(length(vec2(u.sub(part.mul(0.5)), v.sub(0.22).mul(H))).sub(part.mul(0.24))), wide));
  const arcade = step(part.mul(0.33), length(vec2(u, max(y.sub(H.mul(0.4)), 0)))).mul(step(float(0.25).sub(u.div(part)).mul(H).mul(2.4), y));
  const cut = baluster.mul(BALUSTERS).add(spikes.mul(CRESTING)).add(arcade.mul(CORBELS));
  const edgeOf = mix(t, t.add(arch0), step(spring, y));
  m.opacityNode = mix(step(dist, edgeOf), cut, screen);
  m.alphaTestNode = float(0.5); // (alphaTestNode, not alphaTest: see createTreeMaterial (tsl-materials.js))

  // Bars between the lights, pointed heads and a ring of tracery in the arched ones, transoms in the others
  const bw = clamp(W.mul(0.022), 0.035, 0.11), line = (q, w) => smoothstep(w.add(px), w, abs(q)).mul(clamp(w.div(px).mul(1.6), 0, 1));
  const cell = a.mul(2).div(lights), xm = x.add(a).sub(floor(x.add(a).div(cell)).mul(cell));
  const mullion = line(min(xm, cell.sub(xm)), bw).mul(step(1.5, lights));
  const ca = cell.mul(0.5), headY = spring.sub(cell.mul(0.35)), head = length(vec2(abs(xm.sub(ca)).add(ca.mul(0.6)), max(y.sub(headY), 0))).sub(ca.mul(1.6));
  const heads = line(head, bw.mul(0.8)).mul(step(headY, y)).mul(step(1.5, lights));
  const ring = line(length(vec2(x, y.sub(spring.add(rise.mul(0.5))))).sub(a.mul(0.36)), bw).mul(step(1.5, lights));
  const crossY = H.mul(mix(float(0.66), float(0.5), RECT.mul(step(lights, 1.5)))), transom = line(y.sub(crossY), bw);
  const saddle = line(fract(y.div(1.7)).sub(0.5).mul(1.7), bw.mul(0.45)).mul(step(3, H)).mul(SEGMENTAL.oneMinus()).max(line(y.sub(H.mul(0.74)), bw).mul(SEGMENTAL));
  const petals = line(sin(atan(y.sub(H.mul(0.5)), x).mul(4)).mul(length(vec2(x, y.sub(H.mul(0.5))))).mul(0.25), bw).max(line(length(vec2(x, y.sub(H.mul(0.5)))).sub(a.mul(0.3)), bw));
  const bars = clamp(mullion.mul(circle.oneMinus()).mul(DOOR.oneMinus()).mul(BLIND.oneMinus())
    .add(heads.add(ring).mul(POINTED.add(LOUVRE)))
    .mul(PORTAL.add(LATTICE).min(1).oneMinus())
    .add(transom.mul(RECT.add(CASEMENT))).add(saddle.mul(arched).mul(DOOR.oneMinus()).mul(BLIND.oneMinus()))
    .add(petals.mul(ROSE)), 0, 1);

  // Inside the bars: glass, louvres, doors, blind panels, or a clock's dial
  const reveal = smoothstep(0, float(0.45).min(a.mul(0.6)), dist.negate()).mul(0.65).add(0.35); // (shade under the frame)
  const pane = mx_noise_float(vec3(x.mul(0.9), y.mul(0.9), seed.mul(40))).mul(0.25).add(0.9);
  const glass = mix(vec3(0.045, 0.058, 0.07), vec3(0.1, 0.105, 0.1), seed).mul(pane);
  const slats = mix(vec3(0.03, 0.028, 0.025), vec3(0.2, 0.19, 0.16), smoothstep(0.35, 0.6, fract(y.div(0.5))).mul(smoothstep(0.35, 0.1, px)).add(smoothstep(0.1, 0.35, px).mul(0.35)));
  const doors = mix(float(1), float(0.3), smoothstep(0.02, 0, abs(y.div(H).sub(0.46)).sub(0.05))); // (tall windows: a dark band above their doors)
  const planks = vec3(0.12, 0.062, 0.03).mul(step(fract(x.div(0.28)), 0.08).mul(-0.5).add(1)).mul(step(abs(x), 0.03).mul(-0.7).add(1));
  const shop = vec3(0.07, 0.075, 0.075).mul(pane);

  // Pierced stone: a grid of small openings with a thin bar between every six. A portal: arch within arch, dark behind,
  // with glazed wooden doors at its foot
  const hole = vec2(fract(x.div(0.46)).sub(0.5), fract(y.div(0.46)).sub(0.5)), tight = smoothstep(0.3, 0.1, px);
  const pierced = trim.mul(mix(float(0.62), mix(float(0.16), float(0.95), smoothstep(0.24, 0.3, length(hole))), tight)).mul(line(fract(y.div(2.76)).sub(0.5).mul(2.76), float(0.09)).mul(0.25).add(1));
  const depth = dist.negate(), orders = trim.mul(smoothstep(0.02, 0.16, fract(depth.div(0.34)).mul(0.34)).mul(0.5).add(0.42)), doorway = mix(vec3(0.014, 0.013, 0.012), vec3(0.1, 0.05, 0.025).mul(step(fract(x.div(1.1)), 0.14).mul(0.7).add(0.35)), step(y, H.mul(0.4)));
  const portal = mix(doorway, orders, step(depth, a.mul(0.34)));

  // The clock: Ottawa's time
  const q = vec2(x, y.sub(H.mul(0.5))).div(a), r = length(q), now = clock.add(time);
  const turn = (seconds) => now.div(seconds).mul(Math.PI * 2);
  const hand = (angle, len, w) => { const s = sin(angle), k = cos(angle), u = q.x.mul(s).add(q.y.mul(k)), v = q.x.mul(k).sub(q.y.mul(s)); return step(abs(v), w).mul(step(-0.12, u)).mul(step(u, len)); };
  const mark = abs(fract(atan(q.x, q.y).div(Math.PI * 2).mul(12).add(0.5)).sub(0.5)).mul(r);
  const ink = max(max(hand(turn(43200), 0.52, 0.05), hand(turn(3600), 0.8, 0.032)), max(step(mark, 0.075).mul(step(0.74, r)).mul(step(r, 0.92)), step(0.955, r)));
  const dial = mix(vec3(0.78, 0.76, 0.68), vec3(0.03, 0.03, 0.035), ink);

  const plainGlass = SEGMENTAL.add(RECT).add(POINTED).add(ROUND).add(CASEMENT).add(ROSE).add(LANCETS).min(1);
  let inside = glass.mul(mix(float(1), doors, SEGMENTAL)).mul(plainGlass).add(slats.mul(LOUVRE)).add(planks.mul(DOOR)).add(trim.mul(0.72).mul(BLIND)).add(shop.mul(SHOP)).add(pierced.mul(LATTICE)).add(portal.mul(PORTAL)).mul(mix(reveal, float(1), CLOCK.add(PORTAL))).add(dial.mul(CLOCK));
  const barColor = mix(trim.mul(0.85), vec3(0.62, 0.6, 0.54), CASEMENT.add(RECT.mul(0)));
  inside = mix(inside, barColor, bars);
  const frame = smoothstep(px.negate().mul(0.5), px.mul(0.5), dist);
  const edge = smoothstep(0.03, 0, abs(dist)).mul(0.35).mul(smoothstep(0.12, 0.02, px));
  const joints = smoothstep(0.1, 0.02, abs(fract(atan(max(y.sub(spring), 0), abs(x).add(c)).mul(R).div(0.3)).sub(0.5))).mul(smoothstep(0.12, 0.03, px)), voussoirs = vec3(0.34, 0.125, 0.07).mul(joints.mul(-0.35).add(1)).mul(hash(floor(vec2(atan(max(y.sub(spring), 0), abs(x).add(c)).mul(R).div(0.3).add(0.5), sign(x)))).mul(0.4).add(0.8));
  const stoneEdge = mix(trim.mul(edge.oneMinus()), voussoirs, step(t, dist).mul(red));
  const ornament = trim.mul(mix(float(1), smoothstep(part.mul(0.5), 0, u).mul(0.35).add(0.7), BALUSTERS));
  m.colorNode = mix(mix(inside, stoneEdge, frame), ornament, screen);
  m.roughnessNode = mix(mix(float(0.14), float(0.85), max(bars, LOUVRE.add(DOOR).add(BLIND).add(CLOCK).add(LATTICE).add(PORTAL).min(1))), float(0.9), max(frame, screen));

  const lit = step(seed, 0.52), warm = mix(vec3(1, 0.62, 0.3), vec3(1, 0.76, 0.48), seed.mul(1.9).min(1));
  const open = frame.oneMinus().mul(bars.oneMinus()).mul(screen.oneMinus());
  m.emissiveNode = warm.mul(plainGlass.mul(lit).add(SHOP)).mul(open).mul(reveal).mul(night().mul(0.6).add(cityUniforms.uInteriorGlow.mul(0.05)))
    .add(dial.mul(CLOCK).mul(open).mul(night()).mul(0.9))
    .add(warm.mul(PORTAL).mul(open).mul(step(a.mul(0.34), depth)).mul(night()).mul(0.22))
    .add(trim.mul(vec3(1, 0.86, 0.62)).mul(frame).mul(night()).mul(0.12));
  return m;
}

// The flag of Canada, waving (uv.x from the pole outwards)
function flagMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 256);
  c.fillStyle = '#d80621'; c.fillRect(0, 0, 128, 256); c.fillRect(384, 0, 128, 256);
  c.scale(512 / 9600, 256 / 4800);
  c.fill(new Path2D('m4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const u = uv().x, swing = sin(u.mul(9).sub(time.mul(5.2))).mul(u).mul(0.32).add(sin(u.mul(4).sub(time.mul(3.1)).add(uv().y)).mul(u).mul(0.2));
  m.positionNode = positionLocal.add(attribute('normal', 'vec3').mul(swing)).sub(vec3(0, u.mul(u).mul(0.5), 0));
  m.colorNode = texture(map).rgb;
  m.emissiveNode = texture(map).rgb.mul(night()).mul(0.25);
  return m;
}

/** The churches' stone: the landmarks' own, with the photo of it where photos show */
export function createChurchStone() {
  const m = stoneMaterial(true);
  m.name = 'church.stone';
  return m;
}

let shared = null;
/** The materials, made once: the landmarks (landmarks.js) and the churches (buildings.js) share them */
export function createLandmarkMaterials() {
  if (shared) return shared;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
  const clock = uniform(get('hour') * 3600 + get('minute') * 60 + get('second'));
  const all = { stone: stoneMaterial(), copper: copperMaterial(), plain: plainMaterial(), bronze: bronzeMaterial(), glass: glassMaterial(), window: windowMaterial(clock), flag: flagMaterial() };
  for (const [name, m] of Object.entries(all)) m.name = `landmark.${name}`;
  return (shared = all);
}
