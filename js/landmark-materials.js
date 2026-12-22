import * as THREE from 'three/webgpu';
import { abs, atan, attribute, clamp, cos, float, floor, fract, fwidth, length, max, min, mix, mx_noise_float, positionLocal, positionWorld, sin, smoothstep, sqrt, step, texture, time, uniform, uv, vec2, vec3 } from 'three/tsl';
import { cityUniforms } from './tsl-materials.js';

// The landmarks' surfaces. Their colours and sizes come with the vertices (aColor, aData: see landmark-kit.js), so
// each landmark needs one mesh per material.

const night = () => smoothstep(0.7, 1.45, cityUniforms.uInteriorGlow);
const hash = (p) => fract(sin(p.dot(vec2(127.1, 311.7))).mul(43758.5453));
const is = (value, k) => step(abs(value.sub(k)), 0.5); // 1 where value (a whole number) is k

// Cut stone in courses: every block a little different, darker joints that fade out before they flicker
function stoneMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  const base = attribute('aColor', 'vec3'), d = attribute('aData', 'vec4'), p = uv();
  const row = floor(p.y.div(d.x)), along = p.x.div(d.y).add(hash(vec2(row, 3.7)));
  const block = hash(vec2(floor(along), row));
  const fw = max(fwidth(p.x).div(d.y), fwidth(p.y).div(d.x)), near = smoothstep(0.7, 0.18, fw);
  const joint = max(step(fract(p.y.div(d.x)), float(0.02).div(d.x)), step(fract(along), float(0.02).div(d.y))).mul(near);
  const weather = mx_noise_float(positionWorld.mul(vec3(0.16, 0.05, 0.16))).mul(0.1).add(mx_noise_float(positionWorld.mul(1.3)).mul(0.05)).add(1);
  const rough = d.w.oneMinus(), tone = mix(float(1), block.mul(0.3).add(0.85), near.mul(0.8).add(0.2).mul(rough));
  const col = base.mul(tone).mul(weather).mul(mix(vec3(1), vec3(1.05, 1, 0.93), hash(vec2(row, floor(along).add(9))).mul(near).mul(rough)));
  m.colorNode = mix(col, col.mul(0.62), joint.mul(rough.mul(0.6).add(0.4)));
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
  const W = d.x, H = d.y, style = floor(d.z), seed = fract(d.z), lights = max(d.w, 1);
  const p = uv().mul(vec2(W, H)), x = p.x.sub(W.mul(0.5)), y = p.y, px = max(fwidth(p.x), fwidth(p.y));
  const [RECT, POINTED, LOUVRE, DOOR, ROUND, CASEMENT, CLOCK, ROSE, BLIND, SHOP] = Array.from({ length: 10 }, (_, k) => is(style, k));
  const pointed = POINTED.add(LOUVRE).add(DOOR).add(BLIND).min(1), arched = pointed.add(ROUND).min(1), circle = CLOCK.add(ROSE).min(1);
  // The opening: `dist` is negative inside it, and the stone frame reaches `t` out from its edge
  const t = min(W.mul(0.13), 0.24), a = W.mul(0.5).sub(t);
  const R = a.mul(mix(float(1), float(1.6), pointed)), c = R.sub(a), rise = sqrt(max(R.mul(R).sub(c.mul(c)), 0)).mul(arched);
  const spring = H.sub(t).sub(rise);
  const arch = length(vec2(abs(x).add(c), max(y.sub(spring), 0))).sub(R);
  const box = max(abs(x).sub(a), y.sub(H.sub(t)));
  const disc = length(vec2(x, y.sub(H.mul(0.5)))).sub(a);
  const sill = t.mul(0.7).mul(DOOR.oneMinus());
  const dist = mix(max(mix(box, arch, arched), sill.sub(y)), disc, circle);
  m.opacityNode = step(dist, t);
  m.alphaTestNode = float(0.5); // (alphaTestNode, not alphaTest: see createTreeMaterial (tsl-materials.js))

  // Bars between the lights, pointed heads and a ring of tracery in the arched ones, transoms in the others
  const bw = clamp(W.mul(0.022), 0.035, 0.11), line = (q, w) => smoothstep(w.add(px), w, abs(q)).mul(clamp(w.div(px).mul(1.6), 0, 1));
  const cell = a.mul(2).div(lights), xm = x.add(a).sub(floor(x.add(a).div(cell)).mul(cell));
  const mullion = line(min(xm, cell.sub(xm)), bw).mul(step(1.5, lights));
  const ca = cell.mul(0.5), headY = spring.sub(cell.mul(0.35)), head = length(vec2(abs(xm.sub(ca)).add(ca.mul(0.6)), max(y.sub(headY), 0))).sub(ca.mul(1.6));
  const heads = line(head, bw.mul(0.8)).mul(step(headY, y)).mul(step(1.5, lights));
  const ring = line(length(vec2(x, y.sub(spring.add(rise.mul(0.5))))).sub(a.mul(0.36)), bw).mul(step(1.5, lights));
  const crossY = H.mul(0.66), transom = line(y.sub(crossY), bw);
  const saddle = line(fract(y.div(1.7)).sub(0.5).mul(1.7), bw.mul(0.45)).mul(step(3, H));
  const petals = line(sin(atan(y.sub(H.mul(0.5)), x).mul(4)).mul(length(vec2(x, y.sub(H.mul(0.5))))).mul(0.25), bw).max(line(length(vec2(x, y.sub(H.mul(0.5)))).sub(a.mul(0.3)), bw));
  const bars = clamp(mullion.mul(circle.oneMinus()).mul(DOOR.oneMinus()).mul(BLIND.oneMinus())
    .add(heads.add(ring).mul(POINTED.add(LOUVRE)))
    .add(transom.mul(RECT.add(CASEMENT))).add(saddle.mul(arched).mul(DOOR.oneMinus()).mul(BLIND.oneMinus()))
    .add(petals.mul(ROSE)), 0, 1);

  // Inside the bars: glass, louvres, doors, blind panels, or a clock's dial
  const reveal = smoothstep(0, float(0.45).min(a.mul(0.6)), dist.negate()).mul(0.65).add(0.35); // (shade under the frame)
  const pane = mx_noise_float(vec3(x.mul(0.9), y.mul(0.9), seed.mul(40))).mul(0.25).add(0.9);
  const glass = mix(vec3(0.045, 0.058, 0.07), vec3(0.1, 0.105, 0.1), seed).mul(pane);
  const slats = mix(vec3(0.03, 0.028, 0.025), vec3(0.2, 0.19, 0.16), smoothstep(0.35, 0.6, fract(y.div(0.5))).mul(smoothstep(0.35, 0.1, px)).add(smoothstep(0.1, 0.35, px).mul(0.35)));
  const planks = vec3(0.12, 0.062, 0.03).mul(step(fract(x.div(0.28)), 0.08).mul(-0.5).add(1)).mul(step(abs(x), 0.03).mul(-0.7).add(1));
  const shop = vec3(0.07, 0.075, 0.075).mul(pane);

  // The clock: Ottawa's time
  const q = vec2(x, y.sub(H.mul(0.5))).div(a), r = length(q), now = clock.add(time);
  const turn = (seconds) => now.div(seconds).mul(Math.PI * 2);
  const hand = (angle, len, w) => { const s = sin(angle), k = cos(angle), u = q.x.mul(s).add(q.y.mul(k)), v = q.x.mul(k).sub(q.y.mul(s)); return step(abs(v), w).mul(step(-0.12, u)).mul(step(u, len)); };
  const mark = abs(fract(atan(q.x, q.y).div(Math.PI * 2).mul(12).add(0.5)).sub(0.5)).mul(r);
  const ink = max(max(hand(turn(43200), 0.52, 0.05), hand(turn(3600), 0.8, 0.032)), max(step(mark, 0.075).mul(step(0.74, r)).mul(step(r, 0.92)), step(0.955, r)));
  const dial = mix(vec3(0.78, 0.76, 0.68), vec3(0.03, 0.03, 0.035), ink);

  const plainGlass = RECT.add(POINTED).add(ROUND).add(CASEMENT).add(ROSE).min(1);
  let inside = glass.mul(plainGlass).add(slats.mul(LOUVRE)).add(planks.mul(DOOR)).add(trim.mul(0.72).mul(BLIND)).add(shop.mul(SHOP)).mul(mix(reveal, float(1), CLOCK)).add(dial.mul(CLOCK));
  const barColor = mix(trim.mul(0.85), vec3(0.62, 0.6, 0.54), CASEMENT.add(RECT.mul(0)));
  inside = mix(inside, barColor, bars);
  const frame = smoothstep(px.negate().mul(0.5), px.mul(0.5), dist);
  const edge = smoothstep(0.03, 0, abs(dist)).mul(0.35).mul(smoothstep(0.12, 0.02, px));
  m.colorNode = mix(inside, trim.mul(edge.oneMinus()), frame);
  m.roughnessNode = mix(mix(float(0.14), float(0.85), max(bars, LOUVRE.add(DOOR).add(BLIND).add(CLOCK).min(1))), float(0.9), frame);

  const lit = step(seed, 0.52), warm = mix(vec3(1, 0.62, 0.3), vec3(1, 0.76, 0.48), seed.mul(1.9).min(1));
  const open = frame.oneMinus().mul(bars.oneMinus());
  m.emissiveNode = warm.mul(plainGlass.mul(lit).add(SHOP)).mul(open).mul(reveal).mul(night().mul(0.6).add(cityUniforms.uInteriorGlow.mul(0.05)))
    .add(dial.mul(CLOCK).mul(open).mul(night()).mul(0.9))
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

let shared = null;
/** The materials, made once: the landmarks (landmarks.js) and the churches (buildings.js) share them */
export function createLandmarkMaterials() {
  if (shared) return shared;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
  const clock = uniform(get('hour') * 3600 + get('minute') * 60 + get('second'));
  const all = { stone: stoneMaterial(), copper: copperMaterial(), plain: plainMaterial(), glass: glassMaterial(), window: windowMaterial(clock), flag: flagMaterial() };
  for (const [name, m] of Object.entries(all)) m.name = `landmark.${name}`;
  return (shared = all);
}
