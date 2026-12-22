import * as THREE from 'three/webgpu';
import { Fn, cameraPosition, color, float, fwidth, length, max, mix, normalView, normalize, positionWorld, pow, smoothstep, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CANAL_TRACK, HUTS, ICE_LIFT, RINKS, RINK_LIFT, RINK_TRACKS, SKATEWAY, STAIRS, along, iceHeight, onCanal, stairHeight } from './ice.js';
import { genevaPolygonGeometry } from './ottawa-geometry.js';
import { PersonCrowd, PersonRig } from './pedestrians.js';
import { winter } from './seasons.js';
import { snowNormal } from './snow.js';
import { drapeOverlay, groundHeight } from './terrain.js';
import { noise2D } from './tsl-materials.js';

// The Rideau Canal Skateway in its season (js/seasons.js `winter.skating`): the swept ice between banks of snow, the wooden
// stairs down to it, the changing huts, the city's outdoor rinks, and the people skating on them. Where all of it lies:
// js/ice.js. The huts' and the stairs' looks, the benches and the signs are typical ones, not surveyed.

// Pale grey ice, with clearer, darker patches, drifts of frost and the marks of the skates
function iceMaterial() {
  const m = new THREE.MeshStandardNodeMaterial();
  m.name = 'SweptIce';
  m.userData.snow = 'none';
  const look = Fn(() => {
    const p = positionWorld.xz, pixel = length(fwidth(p));
    const clear = smoothstep(0.42, 0.72, noise2D(p.mul(0.045)).mul(0.6).add(noise2D(p.mul(0.27)).mul(0.4)));
    const frost = smoothstep(0.5, 0.85, noise2D(p.mul(0.9)).mul(0.6).add(noise2D(p.mul(4.3)).mul(0.4)));
    const marks = float(0).toVar();
    for (const [angle, across, down, salt] of [[0.45, 17, 0.35, 3.1], [0.95, 23, 0.5, 9.7], [1.5, 13, 0.3, 21.3], [2.4, 19, 0.6, 33.9]]) {
      const c = Math.cos(angle), s = Math.sin(angle);
      const bent = noise2D(p.mul(0.11).add(salt)).mul(5); // (skaters go in curves)
      marks.assign(max(marks, smoothstep(0.86, 0.97, noise2D(vec2(p.x.mul(c).sub(p.y.mul(s)).add(bent).mul(across), p.x.mul(s).add(p.y.mul(c)).mul(down))))));
    }
    return vec3(clear, frost, marks.mul(smoothstep(0.07, 0.015, pixel)));
  })();
  m.colorNode = mix(mix(color(0xb4c2cb), color(0x71858f), look.x.mul(0.8)), color(0xe4eaef), max(look.y.mul(0.5), look.z.mul(0.55)));
  m.roughnessNode = mix(float(0.5), float(0.28), look.x).add(look.y.mul(0.3)).add(look.z.mul(0.25));
  // (the reflections of water, dulled: see createWaterMaterial)
  const grazing = float(1).sub(normalize(cameraPosition.sub(positionWorld)).y.clamp(0, 1));
  m.metalnessNode = pow(grazing, 5).mul(0.7).mul(look.y.oneMinus());
  return m;
}

const level = (geometry) => {
  const n = geometry.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return geometry;
};
const ringOf = (points) => points.map(([x, z]) => ({ x, z }));

// The snow swept off the ice, heaped along its edge: along an outline (ice on its inside), `room(x, z, nx, nz)` metres wide
function snowBanks(outline, heightAt, room, clear) {
  const n = outline.length, area = outline.reduce((s, [x, z], i) => { const [u, w] = outline[(i + 1) % n]; return s + x * w - u * z; }, 0);
  const edge = (i) => { const [ax, az] = outline[i % n], [bx, bz] = outline[(i + 1) % n], L = Math.hypot(bx - ax, bz - az) || 1, k = Math.sign(area) / L; return [(bz - az) * k, -(bx - ax) * k]; };
  const pos = [], index = [], ACROSS = [0, 0.45, 1, 1.7, 2.6], RISE = [0, 0.24, 0.46, 0.4, 0.3];
  const wobble = (x, z) => Math.sin(x * 0.9 + z * 0.4) * 0.5 + Math.sin(x * 0.31 - z * 0.83) * 0.5;
  for (let i = 0; i < n; i++) {
    const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % n], pieces = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.4));
    const n0 = edge(i + n - 1), n1 = edge(i), n2 = edge(i + 1);
    for (let k = 0; k < pieces; k++) {
      const t = k / pieces, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      // (the outward direction turns round the corners)
      const w0 = Math.max(0, 0.5 - t), w2 = Math.max(0, t - 0.5), nx = n1[0] * (1 - w0 - w2) + n0[0] * w0 + n2[0] * w2, nz = n1[1] * (1 - w0 - w2) + n0[1] * w0 + n2[1] * w2, L = Math.hypot(nx, nz) || 1;
      const wide = room(x, z, nx / L, nz / L);
      ACROSS.forEach((d, c) => {
        // (up to the wall where there is one, else down to the ground again)
        const out = Math.min(d, wide.width), px = x + (nx / L) * out, pz = z + (nz / L) * out, last = c === ACROSS.length - 1;
        const rise = clear(px, pz) || (last && !wide.wall) ? 0 : RISE[c] * (1 + 0.45 * wobble(px, pz)) * Math.min(1, wide.width / 1.2);
        pos.push(px, heightAt(px, pz) + rise - 0.02, pz);
      });
    }
  }
  const rows = pos.length / 3 / ACROSS.length;
  for (let r = 0; r < rows; r++) for (let c = 0; c + 1 < ACROSS.length; c++) {
    const a = r * ACROSS.length + c, b = ((r + 1) % rows) * ACROSS.length + c;
    index.push(...(area > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// --- Wood and boards: boxes in the axes of a stair or a hut (x to its left, y up, z along it) ------------------------------------
class Boxes {
  constructor() { this.byColour = new Map(); }
  add(frame, hex, w, h, d, x, y, z, pitch = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    g.translate(x, y, z);
    g.rotateY(frame.yaw);
    g.translate(frame.x, frame.y, frame.z);
    if (!this.byColour.has(hex)) this.byColour.set(hex, []);
    this.byColour.get(hex).push(g);
  }
  meshes(group) {
    for (const [hex, list] of this.byColour) {
      const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardNodeMaterial({ color: hex, roughness: 0.85 }));
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}
const WOOD = 0x8d6d49, WOOD_DARK = 0x6d5338, RED = 0x8e2320, WHITE = 0xe6e4de, DARK = 0x23272b, STEEL = 0x767c80;

function buildStairs(boxes) {
  for (const s of STAIRS) {
    const frame = { x: s.x, y: 0, z: s.z, yaw: Math.atan2(s.ux, s.uz) }, w = s.half * 2;
    const drop = s.top - s.foot, run = s.to - s.from, steps = Math.max(2, Math.round(drop / 0.17)), pitch = Math.atan2(drop, run), slope = Math.hypot(drop, run);
    boxes.add(frame, WOOD, w, 0.08, s.from + 0.4, 0, s.top - 0.04, (s.from - 0.4) / 2);
    for (let i = 1; i < steps; i++) boxes.add(frame, WOOD, w, 0.05, run / steps + 0.03, 0, s.top - (drop * i) / steps - 0.025, s.from + (run * (i - 0.5)) / steps);
    for (const side of [-1, 1]) {
      const x = side * (s.half + 0.03);
      boxes.add(frame, WOOD_DARK, 0.06, 0.26, slope, x, (s.top + s.foot) / 2 - 0.06, (s.from + s.to) / 2, pitch);
      // handrails: along the landing (past the canal's wall only) and down the flight
      const start = s.wall - 0.5;
      for (const up of [0.98, 0.52]) {
        boxes.add(frame, WOOD, 0.07, 0.07, s.from - start, x, s.top + up, (start + s.from) / 2);
        boxes.add(frame, WOOD, 0.07, 0.07, slope, x, (s.top + s.foot) / 2 + up, (s.from + s.to) / 2, pitch);
      }
      for (const [z, floor] of [[start, s.top], [s.from, s.top], [(s.from + s.to) / 2, (s.top + s.foot) / 2], [s.to, s.foot]]) boxes.add(frame, WOOD_DARK, 0.09, 1.08, 0.09, x, floor + 0.5, z);
      // the legs that carry the landing
      boxes.add(frame, WOOD_DARK, 0.12, drop, 0.12, side * (s.half - 0.1), s.foot + drop / 2 - 0.08, s.from - 0.1);
      // a bench on each side of the foot, to lace up one's skates
      const seat = { x: s.x + s.ux * (s.to + 1.1), y: iceHeight(s.x + s.ux * s.to, s.z + s.uz * s.to), z: s.z + s.uz * (s.to + 1.1), yaw: frame.yaw }, bx = side * (s.half + 1.9);
      boxes.add(seat, WOOD, 2, 0.06, 0.42, bx, 0.46, 0);
      for (const end of [-0.8, 0.8]) boxes.add(seat, WOOD_DARK, 0.09, 0.44, 0.36, bx + end, 0.22, 0);
    }
  }
}

// The changing huts, on the ice against the canal's wall (their outlines are mapped: here a little further in)
function placeHuts() {
  return HUTS.map((ring) => {
    const [a, b, c] = ring, side = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])], long = side[1] > side[0] ? [b, c] : [a, b];
    const length = Math.max(...side), width = Math.min(...side), ux = (long[1][0] - long[0][0]) / length, uz = (long[1][1] - long[0][1]) / length;
    let x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const p = {};
    let middle = null;
    for (let s = 0, best = Infinity; s < CANAL_TRACK.len; s += 4) { along(CANAL_TRACK, s, p); const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; middle = [p.x, p.z]; } }
    // towards the middle of the canal, square to the hut
    const toward = Math.sign((middle[0] - x) * -uz + (middle[1] - z) * ux), nx = -uz * toward, nz = ux * toward;
    const dry = () => [-1, 1].some((i) => [-1, 0, 1].some((k) => !onCanal(x + nx * i * (width / 2 + 0.3) + ux * k * length / 2, z + nz * i * (width / 2 + 0.3) + uz * k * length / 2)));
    for (let i = 0; i < 40 && dry(); i++) { x += nx * 0.25; z += nz * 0.25; }
    return { x, z, ux, uz, nx, nz, length, width, y: iceHeight(x, z), yaw: Math.atan2(nx, nz) };
  });
}
const HUT_WALL = 2.9;
function buildHuts(boxes, huts) {
  for (const h of huts) {
    // (z towards the ice, x along the hut)
    const w = h.length, d = h.width;
    boxes.add(h, RED, w, HUT_WALL, d, 0, 0.25 + HUT_WALL / 2, 0);
    boxes.add(h, WOOD_DARK, w + 0.3, 0.25, d + 1.6, 0, 0.125, 0.65);
    boxes.add(h, WHITE, w + 0.7, 0.22, d + 1, 0, HUT_WALL + 0.36, 0);
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) boxes.add(h, WHITE, 0.18, HUT_WALL, 0.18, x, 0.25 + HUT_WALL / 2, z);
    const bays = Math.max(3, Math.floor(w / 3));
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * (w / bays), door = i % 3 === 1;
      boxes.add(h, WHITE, door ? 1.24 : 1.5, door ? 2.24 : 1.1, 0.08, x, door ? 0.25 + 1.12 : 1.85, d / 2);
      boxes.add(h, door ? 0x5b1715 : DARK, door ? 1.05 : 1.3, door ? 2.12 : 0.9, 0.12, x, door ? 0.25 + 1.06 : 1.85, d / 2);
    }
  }
}

// --- Signs at the top of the stairs --------------------------------------------------------------------------------------------
const SIGN = { w: 1.25, h: 0.84, px: 512, py: 344 };
function buildSigns(group, boxes, huts) {
  const cells = [...STAIRS.map((s) => ({ stair: s })), ...(huts.length ? [{ hut: true }] : [])], canvas = document.createElement('canvas');
  canvas.width = SIGN.px * 2;
  canvas.height = SIGN.py * Math.ceil(cells.length / 2);
  const ctx = canvas.getContext('2d'), geometries = [];
  const place = (cell, frame, x, y, z) => {
    const g = new THREE.PlaneGeometry(SIGN.w, SIGN.h), uv = g.attributes.uv, col = cell % 2, row = Math.floor(cell / 2), rows = Math.ceil(cells.length / 2);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + uv.getX(i)) / 2, 1 - (row + 1 - uv.getY(i)) / rows);
    g.translate(x, y, z);
    g.rotateY(frame.yaw);
    g.translate(frame.x, frame.y, frame.z);
    geometries.push(g);
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  cells.forEach((cell, i) => {
    const x = (i % 2) * SIGN.px, y = Math.floor(i / 2) * SIGN.py, line = (text, size, at, colour = '#ffffff', weight = 700) => { ctx.fillStyle = colour; ctx.font = `${weight} ${size}px Overpass, Arial, sans-serif`; ctx.fillText(text, x + SIGN.px / 2, y + at, SIGN.px - 40); };
    ctx.fillStyle = '#17324d';
    ctx.fillRect(x, y, SIGN.px, SIGN.py);
    if (cell.hut) { line('Change hut', 74, 118); line('Vestiaire', 74, 226); return; }
    line('Rideau Canal Skateway', 42, 48);
    line('Patinoire du canal Rideau', 38, 98);
    const { name } = cell.stair;
    if (name) { line(`${name} Stairs`, 34, 166, '#cfe0ee', 600); line(`Escalier ${name}`, 34, 208, '#cfe0ee', 600); }
    ctx.fillStyle = '#1f8a4c';
    ctx.fillRect(x, y + 246, SIGN.px, SIGN.py - 246);
    line('OPEN · OUVERTE', 46, 299);
    const s = cell.stair, side = s.half + 0.95, frame = { x: s.x, y: 0, z: s.z, yaw: Math.atan2(s.ux, s.uz) + Math.PI };
    // (facing whoever comes to the stairs; the back is plain)
    const ground = s.top - 0.14, at = -(s.wall - 0.7);
    place(i, frame, side, ground + 1.75, at + 0.05);
    boxes.add(frame, STEEL, SIGN.w + 0.06, SIGN.h + 0.06, 0.05, side, ground + 1.75, at);
    for (const post of [-0.45, 0.45]) boxes.add(frame, STEEL, 0.07, 2.2, 0.07, side + post, ground + 1.1, at - 0.05);
  });
  for (const h of huts) place(cells.length - 1, h, 0, 0.25 + HUT_WALL - 0.36, h.width / 2 + 0.09);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(mergeGeometries(geometries), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.5 }));
  mesh.receiveShadow = true;
  group.add(mesh);
}

// --- The skaters ------------------------------------------------------------------------------------------------------------------
const SEEN = 260; // m: further skaters aren't drawn
const random = (seed) => { let s = seed; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
class Skaters {
  constructor(group, canal, perRink) {
    const rand = random(1971);
    this.list = [];
    const add = (track, leader = null) => {
      const child = leader ? rand() < 0.55 : rand() < 0.08, female = rand() < 0.5;
      const skater = {
        track, leader, child,
        // metres into the round: down one side of the ice, round its end and back up the other
        m: rand() * 2 * track.len, lane: 0.2 + rand() * 0.6, side: rand() < 0.5 ? -1 : 1, cruise: child ? 1.6 + rand() * 1.2 : 2.6 + rand() * rand() * 4.6, speed: 2, rest: 0,
        behind: !child && rand() < 0.22, x: 0, z: 0, y: 0, heading: 0,
        rig: new PersonRig({ seed: rand() * 90 + 5, scale: child ? 0.62 + rand() * 0.18 : 0.93 + rand() * 0.13, female, girth: 0.95 + rand() * 0.2, hair: female ? 0.5 + rand() * 0.5 : rand() * 0.3, skates: true })
      };
      skater.rig.phase = rand();
      this.list.push(skater);
      return skater;
    };
    for (let i = 0; i < canal; i++) { const s = add(CANAL_TRACK); if (rand() < 0.3) add(CANAL_TRACK, s); }
    for (const t of RINK_TRACKS) for (let i = 0; i < perRink; i++) add(t);
    this.crowd = new PersonCrowd(this.list.length, { farDistance: 40 });
    this.crowd.meshes.forEach((m) => { m.name = m.name.replace('People', 'Skaters'); group.add(m); });
    this.rand = rand;
  }

  /** Where a skater is on its round: out along the right side of the ice and back, turning at the ends */
  place(k) {
    const t = k.track, p = this.p ??= {}, before = { x: k.x, z: k.z };
    if (t.closed) {
      along(t, k.m, p);
      const off = (k.lane - 0.5) * 2 * p.half * k.side;
      k.x = p.x - p.dz * off;
      k.z = p.z + p.dx * off;
    } else {
      // (each end is a half circle from one lane to the other)
      const lane = (half) => 0.5 + k.lane * (half - 1.4), r0 = lane(t.pts[0][2]), r1 = lane(t.pts[t.pts.length - 1][2]), straight = t.len - r0 - r1;
      let m = k.m, s, off;
      if (m >= 2 * straight + Math.PI * (r0 + r1)) m = k.m = 0;
      if (m < straight) { s = r0 + m; off = 1; }
      else if ((m -= straight) < Math.PI * r1) { s = t.len - r1 + r1 * Math.sin(m / r1); off = Math.cos(m / r1); }
      else if ((m -= Math.PI * r1) < straight) { s = t.len - r1 - m; off = -1; }
      else { m -= straight; s = r0 - r0 * Math.sin(m / r0); off = -Math.cos(m / r0); }
      along(t, s, p);
      off *= lane(p.half);
      k.x = p.x - p.dz * off;
      k.z = p.z + p.dx * off;
    }
    const moved = Math.hypot(k.x - before.x, k.z - before.z);
    if (moved > 1e-4 && moved < 2) k.heading = Math.atan2(k.x - before.x, k.z - before.z);
    k.y = t.closed ? groundHeight(k.x, k.z) + RINK_LIFT : iceHeight(k.x, k.z);
  }

  update(dt, camera, player) {
    dt = Math.min(dt, 0.1);
    this.crowd.begin();
    const cam = camera.position;
    for (const k of this.list) {
      if (k.leader) {
        // a child or a friend alongside
        const l = k.leader, dx = Math.sin(l.heading), dz = Math.cos(l.heading), off = l.lane > 0.5 ? 0.95 : -0.95;
        const x = l.x - dz * -off - dx * 0.25, z = l.z + dx * -off - dz * 0.25;
        k.x += (x - k.x) * (Math.hypot(x - k.x, z - k.z) > 6 ? 1 : 1 - Math.exp(-dt / 0.3));
        k.z += (z - k.z) * (Math.hypot(x - k.x, z - k.z) > 6 ? 1 : 1 - Math.exp(-dt / 0.3));
        k.heading = l.heading; k.speed = l.speed; k.y = k.track.closed ? groundHeight(k.x, k.z) + RINK_LIFT : iceHeight(k.x, k.z);
      } else {
        // slower behind someone, and round them; well round the player
        let target = k.cruise;
        const fx = Math.sin(k.heading), fz = Math.cos(k.heading);
        const mind = (x, z, wide) => {
          const dx = x - k.x, dz = z - k.z, ahead = dx * fx + dz * fz;
          if (ahead < 0.2 || ahead > 5) return;
          const aside = dz * fx - dx * fz;
          if (Math.abs(aside) > wide) return;
          target = Math.min(target, Math.max(0.6, k.cruise * (ahead / 5)));
          // (lanes are counted outwards from the middle, to the right)
          k.lane = Math.max(0.05, Math.min(0.98, k.lane + (aside > 0 ? -1 : 1) * dt * 0.22 * (k.track.closed ? k.side : 1)));
        };
        const near = Math.hypot(k.x - cam.x, k.z - cam.z) < 140;
        if (near) for (const o of this.list) if (o !== k && o.leader !== k && o.track === k.track && Math.abs(o.x - k.x) < 5 && Math.abs(o.z - k.z) < 5 && o.speed <= k.speed + 0.3) mind(o.x, o.z, 0.8);
        if (player && Math.abs(player.x - k.x) < 6 && Math.abs(player.z - k.z) < 6) mind(player.x, player.z, 1.3);
        k.speed += Math.max(-3 * dt, Math.min(1.2 * dt, target - k.speed));
        k.m += k.speed * dt / (k.track.closed ? 1 - (k.lane - 0.5) * k.side : 1);
        this.place(k);
        // striding for a while, then a rest on the glide
        k.rest -= dt;
        if (k.rest < -4 - k.cruise * 2) k.rest = 1 + this.rand() * 3;
      }
      const d = Math.hypot(k.x - cam.x, k.z - cam.z);
      if (d > SEEN) continue;
      const own = k.leader || k, effort = own.rest > 0 ? 0.08 : k.behind ? 0.55 : 0.75 + Math.min(0.25, own.speed * 0.04);
      k.rig.skate(dt, k.x, k.z, k.heading, k.speed, k.y, effort, k.behind);
      this.crowd.add(k.rig, d);
    }
    this.crowd.end();
  }
}

export function buildSkateway(scene) {
  const group = new THREE.Group();
  group.name = 'Skateway';
  group.userData.terrain = 'absolute';
  const add = (geometry, material, castShadow = false) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const huts = placeHuts();
  const byHut = (x, z) => huts.some((h) => Math.abs((x - h.x) * h.ux + (z - h.z) * h.uz) < h.length / 2 + 0.6 && Math.abs((x - h.x) * h.nx + (z - h.z) * h.nz) < h.width / 2 + 1.8);

  const ice = [level(drapeOverlay(genevaPolygonGeometry(ringOf(SKATEWAY)), { surface: 'water', maxEdge: 12, lift: ICE_LIFT }))];
  for (const r of RINKS) ice.push(level(drapeOverlay(genevaPolygonGeometry(ringOf(r)), { lift: RINK_LIFT })));
  add(mergeGeometries(ice), iceMaterial());

  const toWall = (x, z, nx, nz) => { let d = 0.3; while (d < 7 && onCanal(x + nx * d, z + nz * d)) d += 0.15; return d >= 7 ? { width: 2.6, wall: false } : { width: d + 0.05, wall: true }; };
  const banks = [snowBanks(SKATEWAY, iceHeight, toWall, (x, z) => { const h = stairHeight(x, z, 0.35); return h === h || byHut(x, z); })];
  for (const r of RINKS) banks.push(snowBanks(r, (x, z) => groundHeight(x, z) + 0.06, () => ({ width: 1.7, wall: false }), () => false));
  const snow = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide });
  snow.name = 'SnowBanks';
  snow.userData.snow = 'none';
  snow.colorNode = mix(color(0xe9eef4), color(0xbfc9d2), smoothstep(0.35, 0.8, noise2D(positionWorld.xz.mul(1.1)).mul(0.6).add(noise2D(positionWorld.xz.mul(0.3)).mul(0.4))).mul(0.7));
  snow.normalNode = normalize(mix(normalView, snowNormal, 0.8));
  add(mergeGeometries(banks), snow, true);

  const boxes = new Boxes();
  buildStairs(boxes);
  buildHuts(boxes, huts);
  buildSigns(group, boxes, huts);
  boxes.meshes(group);
  const skaters = new Skaters(group, 190, 7);
  scene.add(group);

  const colliders = huts.map((h) => {
    const hx = h.length / 2, hz = h.width / 2, ex = Math.abs(h.ux) * hx + Math.abs(h.nx) * hz, ez = Math.abs(h.uz) * hx + Math.abs(h.nz) * hz;
    return { minX: h.x - ex, maxX: h.x + ex, minZ: h.z - ez, maxZ: h.z + ez, baseY: h.y, minY: h.y - 1, maxY: h.y + HUT_WALL, inWinter: true, obb: { cx: h.x, cz: h.z, hx, hz, cs: h.ux, sn: -h.uz } };
  });
  return {
    group, colliders, skaters: skaters.list,
    /** Out of season there is nothing here (drawn once at the start all the same, so its shaders are ready) */
    update(dt, camera, player, ready = true) {
      group.visible = winter.skating || !ready;
      if (group.visible) skaters.update(dt, camera, player);
    }
  };
}
