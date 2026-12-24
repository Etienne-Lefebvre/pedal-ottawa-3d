// js/lamp-field.js
// The street lamps' light: worked out once for the whole map, then read from one picture by everything that is lit.
//
// Every 2 m of the ground knows how much lamplight reaches it, from which side and how high its lamps hang. One lookup
// then lights a road, a wall, a car or a cyclist, however many lamps there are and however far away: the 84 lights that
// used to follow the camera cost more, hung at the height of Elgin and Laurier everywhere and went out 115 m away.
// Buildings keep the light out of the yards behind them. The lamps themselves are drawn by js/street-details.js.

import * as THREE from 'three/webgpu';
import { Fn, If, cameraViewMatrix, clamp, dot, max, mix, normalWorldGeometry, positionWorld, roughness, smoothstep, sqrt, texture, vec2, vec3 } from 'three/tsl';

const CELL = 2; // m
const REACH = 28; // m from its lamp at which the light has faded away
const SPREAD = 9; // m from below the lamp to where half the light is left: street lamps throw it sideways, for an even street
const HEAD = 8; // m a lamp hangs over the ground, for the light's direction in the picture
const RANGE = 2.5; // the most light the picture holds: 1 is right under a single lamp
const LOW = -10, SPAN = 80; // m, the heights of the lamps that it holds (world)
const SECTORS = 48, INTO_WALL = 3; // directions in which buildings are looked for, and how deep the light goes into one, m

/** Calls visit(column, row) for the cells of a grid of `cols` × `rows` from (x0, z0) whose middle is inside `ring` and outside `holes` ([x, z, x, z…]) */
export function eachCellIn(ring, holes, x0, z0, cols, rows, cell, visit) {
  const rings = [ring, ...holes], cuts = [];
  let top = Infinity, bottom = -Infinity;
  for (let i = 1; i < ring.length; i += 2) { top = Math.min(top, ring[i]); bottom = Math.max(bottom, ring[i]); }
  for (let r = Math.max(0, Math.ceil((top - z0) / cell - 0.5)); r < rows; r++) {
    const z = z0 + (r + 0.5) * cell;
    if (z > bottom) break;
    cuts.length = 0;
    for (const line of rings) for (let i = 0, j = line.length - 2; i < line.length; j = i, i += 2) {
      const az = line[j + 1], bz = line[i + 1];
      if (az > z !== bz > z) cuts.push(line[j] + (z - az) / (bz - az) * (line[i] - line[j]));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const last = Math.min(cols - 1, Math.floor((cuts[i + 1] - x0) / cell - 0.5));
      for (let c = Math.max(0, Math.ceil((cuts[i] - x0) / cell - 0.5)); c <= last; c++) visit(c, r);
    }
  }
}

/** Marks the cells inside the buildings ({ ring, holes, minHeight }) */
export function buildingCells(buildings, x0, z0, cols, rows, cell = CELL) {
  const cells = new Uint8Array(cols * rows);
  for (const b of buildings) {
    if (!b.ring || b.part || (b.minHeight || 0) > 2) continue; // (you can pass under those)
    eachCellIn(b.ring, b.holes || [], x0, z0, cols, rows, cell, (c, r) => { cells[r * cols + c] = 1; });
  }
  return cells;
}

/**
 * The picture: per cell the horizontal part of the direction to the lamps (red, green), the square root of the light
 * (blue) and the height of the lamps (alpha). `lamps`: { x, y, z } in the world, `bounds`: [minX, minZ, maxX, maxZ]
 */
export function bakeLamps(lamps, buildings, bounds) {
  const [x0, z0] = bounds, cols = Math.ceil((bounds[2] - x0) / CELL), rows = Math.ceil((bounds[3] - z0) / CELL);
  const walls = buildingCells(buildings, x0, z0, cols, rows);
  const sum = new Float32Array(cols * rows * 3), weight = new Float32Array(cols * rows), height = new Float32Array(cols * rows), free = new Float32Array(SECTORS + 1);
  // The sector in which a cell lies, by how many cells it is from the lamp's own (near enough: a sector is 7.5° wide)
  const wide = Math.ceil(REACH / CELL) + 1, across = 2 * wide + 1, sector = new Float32Array(across * across);
  for (let r = -wide; r <= wide; r++) for (let c = -wide; c <= wide; c++) sector[(r + wide) * across + c + wide] = ((Math.atan2(r, c) / (2 * Math.PI) + 1) % 1) * SECTORS;
  for (const lamp of lamps) {
    const ownC = Math.floor((lamp.x - x0) / CELL), ownR = Math.floor((lamp.z - z0) / CELL);
    let shaded = false;
    for (let s = 0; s < SECTORS; s++) {
      const angle = (s / SECTORS) * 2 * Math.PI, dx = Math.cos(angle), dz = Math.sin(angle);
      let inside = 0, d = 1;
      for (; d < REACH && inside < INTO_WALL; d++) {
        const c = Math.floor((lamp.x + dx * d - x0) / CELL), r = Math.floor((lamp.z + dz * d - z0) / CELL);
        if (c >= 0 && r >= 0 && c < cols && r < rows && walls[r * cols + c]) inside++;
      }
      free[s] = d;
      if (d < REACH) shaded = true;
    }
    free[SECTORS] = free[0];
    const c0 = Math.max(0, Math.floor((lamp.x - REACH - x0) / CELL)), c1 = Math.min(cols - 1, Math.floor((lamp.x + REACH - x0) / CELL));
    const r0 = Math.max(0, Math.floor((lamp.z - REACH - z0) / CELL)), r1 = Math.min(rows - 1, Math.floor((lamp.z + REACH - z0) / CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const dx = lamp.x - (x0 + (c + 0.5) * CELL), dz = lamp.z - (z0 + (r + 0.5) * CELL), d2 = dx * dx + dz * dz;
      if (d2 >= REACH * REACH) continue;
      const fade = 1 - (d2 / (REACH * REACH)) ** 2;
      let light = fade * fade / (1 + d2 / (SPREAD * SPREAD));
      if (shaded) {
        const at = sector[(r - ownR + wide) * across + c - ownC + wide], s = Math.floor(at), reach = free[s] + (free[s + 1] - free[s]) * (at - s);
        light *= Math.min(1, Math.max(0, (reach + 1 - Math.sqrt(d2)) / 2));
      }
      if (light <= 0) continue;
      const i = r * cols + c, slant = light / Math.sqrt(d2 + HEAD * HEAD);
      sum[i * 3] += dx * slant; sum[i * 3 + 1] += HEAD * slant; sum[i * 3 + 2] += dz * slant;
      weight[i] += light; height[i] += light * lamp.y;
    }
  }
  const data = new Uint8Array(cols * rows * 4), byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < weight.length; i++) {
    const o = i * 4;
    data[o] = data[o + 1] = 128;
    if (!weight[i]) continue;
    const x = sum[i * 3], y = sum[i * 3 + 1], z = sum[i * 3 + 2], all = Math.sqrt(x * x + y * y + z * z);
    data[o] = byte(x / all * 0.5 + 0.5); data[o + 1] = byte(z / all * 0.5 + 0.5);
    data[o + 2] = byte(Math.sqrt(all / RANGE)); data[o + 3] = byte((height[i] / weight[i] - LOW) / SPAN);
  }
  // (the graphics card blends neighbouring cells: a dark one next to a lit one needs the same direction and height)
  for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
    const i = r * cols + c;
    if (weight[i]) continue;
    const from = [i - 1, i + 1, i - cols, i + cols].find((n) => weight[n]);
    if (from !== undefined) for (const k of [0, 1, 3]) data[i * 4 + k] = data[from * 4 + k];
  }
  return { data, cols, rows };
}

/** All street lamps as one light. `intensity` is what a single lamp gives the ground right below it */
export class LampLight extends THREE.Light {
  constructor(lamps, buildings, bounds) {
    super(0xffe6bd, 0);
    this.type = 'LampLight';
    const { data, cols, rows } = bakeLamps(lamps, buildings, bounds);
    this.map = new THREE.DataTexture(data, cols, rows);
    this.map.name = 'lamplight';
    this.map.minFilter = this.map.magFilter = THREE.LinearFilter;
    this.map.needsUpdate = true;
    this.corner = new THREE.Vector2(bounds[0], bounds[1]);
    this.size = new THREE.Vector2(cols * CELL, rows * CELL);
  }

  dispose() { super.dispose(); this.map.dispose(); }
}

class LampLightNode extends THREE.AnalyticLightNode {
  static get type() { return 'LampLightNode'; }

  setup(builder) {
    const { reflectedLight, irradiance } = builder.context, { map, corner, size } = this.light;
    for (const part of [reflectedLight.directDiffuse, reflectedLight.directSpecular, irradiance]) part.toStack();
    Fn(() => {
      If(this.colorNode.r.greaterThan(0), () => { // (nothing to look up by day)
        // A wall takes the light of the ground a metre in front of it
        const at = positionWorld.xz.add(normalWorldGeometry.xz);
        const read = texture(map, at.sub(vec2(corner.x, corner.y)).div(vec2(size.x, size.y))).level(0).toVar();
        const light = read.b.mul(read.b).mul(RANGE).toVar();
        If(light.greaterThan(0.002), () => {
          const side = read.rg.mul(2).sub(1).toVar();
          const under = read.a.mul(SPAN).add(LOW).sub(positionWorld.y).toVar(); // m that this point is below the lamps
          // Where the lamps are, as seen from the ground, and from there what they give this point
          const flat = side.mul(HEAD).div(sqrt(max(dot(side, side).oneMinus(), 0.05))).toVar(), away = dot(flat, flat).toVar();
          const nearer = clamp(away.add(HEAD * HEAD).div(away.add(under.mul(under))), 0, 1.2);
          const toLamp = vec3(flat.x, max(under, 0.5), flat.y).normalize().toVar();
          const lightColor = this.colorNode.mul(light).mul(nearer)
            .mul(smoothstep(0.02, 0.6, toLamp.y)); // (a lamp lights what is below it, hardly what is beside it)
          const shine = reflectedLight.directSpecular, before = vec3(shine).toVar();
          builder.lightsNode.setupDirectLight(builder, this, { lightDirection: cameraViewMatrix.transformDirection(toLamp), lightColor });
          shine.assign(mix(before, shine, smoothstep(0.12, 0.35, roughness))); // (a pane of glass would mirror all the lamps as one, all over)
          // What the lit street throws back at the walls above it and at what the lamps don't reach themselves
          irradiance.addAssign(this.colorNode.mul(light).mul(smoothstep(-16, 4, under)).mul(0.14));
        });
      });
    }, 'void')();
  }
}
LampLight.registerNode(LampLightNode);
