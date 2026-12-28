import * as THREE from 'three/webgpu';
import { parseTerrain, gridHeight, gridNormal, subdivideTriangles, cutAtFolds, composeCuts, fillCuts, gradeAlong, lowerBeside, raiseInside } from './terrain-grid.js';
import { CITY_DATA } from './ottawa-geodata.js';
import { WORLD_BOUNDS } from './ottawa-frame.js';
import { ARTS_CENTRE_PLATFORM, ARTS_CENTRE_TERRACE } from './landmark-arts-centre.js';
import { CHATEAU_TERRACE } from './landmark-terrace.js';
import { RAMPS } from './underpass.js';
import { LOCKS, alongLocks, bankAt, copingAt, lockWater, lockWaterBelow, toLocks } from './ottawa-locks.js';

// Geneva's relief for the engine (which was written for a flat Manhattan at y = 0).
//  - groundHeight(x, z): the bare-earth surface (swissALTI3D, data/ottawa-terrain.bin, with the bridgeheads raised and
//    the tunnel ramps filled below), exactly as the terrain mesh draws it (see terrain-grid.js).
//  - deckHeight(x, z): the surveyed deck of the bridge under (x, z) (tools/build-ottawa-geodata.mjs, roads[].ys), or NaN.
//  - surfaceHeight(x, z, nearY): what an actor at height ~nearY stands on: the deck when on a bridge, unless it is
//    clearly passing underneath on land (the Hardbrücke spans streets and the tracks; there is no going under a bridge
//    over the water).
//  - Static geometry built flat by the engine is laid onto the surface afterwards: drapeOverlay() for ground layers
//    (roads, paths, lawns, rivers: subdivided and lifted vertex by vertex), placeOnTerrain() for everything else
//    (street furniture, trees, facades, …).

// (the data tools of the new ride name another file for its whole map: next/tools/ours.mjs)
const TERRAIN_URL = new URL(globalThis.process?.env?.OTTAWA_TERRAIN || '../data/ottawa-terrain.bin', import.meta.url);

// Heights of the drawn surfaces above the terrain. The engine's flat world has the roadway at 0 and raised sidewalks
// (0.22 m, city-config.js ISLAND_BOUNDS.sidewalkHeight); here the terrain itself is the sidewalk, and the roads are
// laid on it (city-grid.js: 0.06 m layer + drapeOverlay's 0.05 m lift).
export const ROAD_TOP = 0.11;
export const SIDEWALK_TOP = 0;
const ENGINE_SIDEWALK = 0.22;
// Flat-world objects standing on the engine's sidewalks (their base at 0.15-0.3 m) stand on the terrain instead
const sidewalkDrop = (base) => (base >= 0.15 && base <= 0.3 ? ENGINE_SIDEWALK - SIDEWALK_TOP : 0);

async function loadBinary(url) {
  if (url.protocol === 'file:') {
    const { readFile } = await import('node:fs/promises');
    const b = await readFile(url);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.arrayBuffer();
}

export const TERRAIN = parseTerrain(await loadBinary(TERRAIN_URL));

// The rivers and the lake (CITY_DATA.water rings, flat [x, z, …])
const pip = (ring, x, z) => { let inside = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) { if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside; } return inside; };
const WATER = CITY_DATA.water.map((w) => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < w.ring.length; i += 2) { minX = Math.min(minX, w.ring[i]); maxX = Math.max(maxX, w.ring[i]); minZ = Math.min(minZ, w.ring[i + 1]); maxZ = Math.max(maxZ, w.ring[i + 1]); }
  return { ring: w.ring, holes: w.holes || [], minX, maxX, minZ, maxZ };
});
const inOutlines = (x, z) => WATER.some((w) => x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ && pip(w.ring, x, z) && !w.holes.some((h) => pip(h, x, z)));
// (asked a great many times: in 4 m squares no shore runs through, the answer is the same everywhere and kept)
const WCELL = 4, shoreIn = new Set(), waterCells = new Map();
for (const w of WATER) for (const ring of [w.ring, ...w.holes]) for (let i = 0; i < ring.length; i += 2) {
  const ax = ring[i], az = ring[i + 1], bx = ring[(i + 2) % ring.length], bz = ring[(i + 3) % ring.length], n = Math.ceil(Math.hypot(bx - ax, bz - az)) || 1;
  // (every metre along the edge, with the squares half a metre around)
  for (let k = 0; k <= n; k++) for (const dx of [-0.6, 0.6]) for (const dz of [-0.6, 0.6]) shoreIn.add(Math.floor((ax + (bx - ax) * k / n + dx) / WCELL) * 65536 + Math.floor((az + (bz - az) * k / n + dz) / WCELL));
}
export const inWater = (x, z) => {
  const key = Math.floor(x / WCELL) * 65536 + Math.floor(z / WCELL);
  if (shoreIn.has(key)) return inOutlines(x, z);
  let wet = waterCells.get(key);
  if (wet === undefined) waterCells.set(key, wet = inOutlines(x, z));
  return wet;
};

// Bridgeheads: the survey lowers the ground under bridges towards the river, bridgeheads included. The data tool lists
// where the surveyed road is higher (CITY_DATA.terrainPatches); the ground rises smoothly to meet it there (never
// inside the rivers and the lake, nor under the bridge, where a street or a path passes).
{
  const { cols, rows, cell, minX, minZ, heights } = TERRAIN;
  const passes = (x, z) => (CITY_DATA.underpasses || []).some(([ax, az, bx, bz, half]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
    return Math.hypot(ax + t * dx - x, az + t * dz - z) < half + cell;
  });
  // (`half`: a deck's end, that far to both sides of the direction dx, dz, and fading out over SIDE m beyond)
  const SIDE = 6;
  const walled = (x, z) => RAMPS.some(({ a, b, half }) => {
    const ux = b[0] - a[0], uz = b[1] - a[1], L = Math.hypot(ux, uz), s = ((x - a[0]) * ux + (z - a[1]) * uz) / L;
    return s > -2 && s < L && Math.abs((x - a[0]) * uz - (z - a[1]) * ux) / L < half;
  });
  for (const { x, z, h, r, dx = 0, dz = 0, half = 0 } of CITY_DATA.terrainPatches || []) {
    if (walled(x, z)) continue;
    const reach = Math.max(r, half + SIDE);
    for (let j = Math.max(0, Math.ceil((z - reach - minZ) / cell)); j <= Math.min(rows - 1, Math.floor((z + reach - minZ) / cell)); j++) {
      for (let i = Math.max(0, Math.ceil((x - reach - minX) / cell)); i <= Math.min(cols - 1, Math.floor((x + reach - minX) / cell)); i++) {
        const nx = minX + i * cell, nz = minZ + j * cell, ex = nx - x, ez = nz - z;
        const d = half ? Math.hypot((ex * dx + ez * dz) / r, Math.max(0, Math.abs(ex * dz - ez * dx) - half) / SIDE) : Math.hypot(ex, ez) / r;
        if (d > 1 || inWater(nx, nz) || passes(nx, nz)) continue;
        const t = 1 - d, w = t * t * (3 - 2 * t), k = j * cols + i;
        heights[k] = Math.max(heights[k], heights[k] + (h - heights[k]) * w);
      }
    }
  }
}
// The terraces of the National Arts Centre count as ground in the survey: on the 4 m grid they spill over the sidewalks
// below their walls (js/landmark-arts-centre.js draws both)
lowerBeside(TERRAIN, ARTS_CENTRE_PLATFORM.ring);
raiseInside(TERRAIN, ARTS_CENTRE_TERRACE.ring, () => ARTS_CENTRE_TERRACE.y, 4);
// The path along the Château Laurier's lower terrace is level up to its balustrade; there the wall drops to the locks
raiseInside(TERRAIN, CHATEAU_TERRACE.ring, CHATEAU_TERRACE.level);
// Streets and bike paths steeper than 15% are walls and stairs beside them, smeared by the 4 m grid
gradeAlong(TERRAIN, CITY_DATA.roads.filter((r) => !r.bridge && !r.tunnel &&
  /^(cycleway|(trunk|primary|secondary|tertiary)(_link)?|residential|unclassified|living_street)$/.test(r.kind)).map((r) => ({ pts: r.pts, half: r.width / 2 })), { skip: inWater });
// (then the walkways and driveways, away from the water: the quays take their height from the bank)
const byWater = (x, z) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, 7], [7, -7], [-7, -7]].some(([dx, dz]) => inWater(x + dx, z + dz));
gradeAlong(TERRAIN, CITY_DATA.roads.filter((r) => !r.bridge && !r.tunnel && /^(pedestrian|service)$/.test(r.kind)).map((r) => ({ pts: r.pts, half: r.width / 2 })), { skip: byWater });
// (on the quays' levelled banks, the quay's height: see SHORE below; set once the shores are known)
let quayCells = null;
// Beyond the city's terrain grid: the ground another module provides (js/canton-ground.js: the canton's 4 m tiles where
// loaded, the surroundings' relief elsewhere), NaN where it has none (the grid's edge then, as before)
let outerGround = null;
export function setOuterGround(fn) { outerGround = fn; }
export const groundHeight = (x, z) => {
  if (outerGround && (x < TERRAIN.minX || x > TERRAIN.maxX || z < TERRAIN.minZ || z > TERRAIN.maxZ)) {
    const h = outerGround(x, z);
    if (h === h) return h;
  }
  const g = gridHeight(TERRAIN, x, z);
  if (!quayCells) return g;
  const q = Math.max(quayHeight(x, z), lockBank(x, z));
  return q > g ? q : g;
};
export const groundNormal = (x, z, out) => gridNormal(TERRAIN, x, z, out);

// --- Bridge decks -------------------------------------------------------------------------------------------------------
const DECK_CELL = 32;
/** Half width of a bridge's deck: the carriageway plus the sidewalks city-grid.js lays along it (width / 2 + 2.8 m), a
 *  path, or a track bed. The deck slab and its parapets are drawn to this edge. */
export const deckHalfWidth = (r) => (r.width ? r.width / 2 + (/^(footway|path|steps|cycleway|pedestrian)$/.test(r.kind) ? 0.6 : 3.2) : 3);
/** How far the deck reaches to the left and right of a bridge way at its point `i`: to the paths joined to it on the same
 *  bridge (road.deck, tools/bridge-decks.mjs), else its half width */
export const deckReach = (r, i) => r.deck?.[i] || [deckHalfWidth(r), deckHalfWidth(r)];
const deckCells = new Map();
let deckSegments = 0;
for (const list of [CITY_DATA.roads, CITY_DATA.railways]) {
  for (const r of list) {
    if (!r.bridge || r.tunnel || !r.ys) continue;
    for (let i = 0; i + 1 < r.ys.length; i++) {
      const [la, ra] = deckReach(r, i), [lb, rb] = deckReach(r, i + 1), half = Math.max(la, ra, lb, rb);
      const s = { la, ra, lb, rb, ax: r.pts[i * 2], az: r.pts[i * 2 + 1], bx: r.pts[i * 2 + 2], bz: r.pts[i * 2 + 3], ya: r.ys[i], yb: r.ys[i + 1], half, road: r };
      const ix0 = Math.floor((Math.min(s.ax, s.bx) - half) / DECK_CELL), ix1 = Math.floor((Math.max(s.ax, s.bx) + half) / DECK_CELL);
      const iz0 = Math.floor((Math.min(s.az, s.bz) - half) / DECK_CELL), iz1 = Math.floor((Math.max(s.az, s.bz) + half) / DECK_CELL);
      for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
        const k = ix * 65536 + iz;
        if (!deckCells.has(k)) deckCells.set(k, []);
        deckCells.get(k).push(s);
      }
      deckSegments++;
    }
  }
}

// The ground never comes up through a deck: raised to the end of one bridge, it may lie above the one beside it
{
  const { cols, rows, cell, minX, minZ, heights } = TERRAIN;
  for (const [k, list] of deckCells) {
    const x0 = Math.floor(k / 65536 + 0.5) * DECK_CELL, z0 = (k - Math.floor(k / 65536 + 0.5) * 65536) * DECK_CELL;
    for (let j = Math.max(0, Math.ceil((z0 - minZ) / cell)); j < rows && minZ + j * cell < z0 + DECK_CELL; j++) {
      for (let i = Math.max(0, Math.ceil((x0 - minX) / cell)); i < cols && minX + i * cell < x0 + DECK_CELL; i++) {
        const x = minX + i * cell, z = minZ + j * cell;
        for (const s of list) {
          const dx = s.bx - s.ax, dz = s.bz - s.az, t = ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1e-9);
          if (t < 0 || t > 1 || Math.hypot(s.ax + t * dx - x, s.az + t * dz - z) > s.half + 1) continue;
          heights[j * cols + i] = Math.min(heights[j * cols + i], s.ya + t * (s.yb - s.ya));
        }
      }
    }
  }
}

/** Height of the bridge deck under (x, z) (nearest bridge centreline within its half width), or NaN */
// Where decks overlap (a quay's walkway passing under the Pont du Mont-Blanc), the one nearest `nearY` (something's
// current height), else the highest; among decks at about the same height, the nearest centreline
export function deckHeight(x, z, nearY) {
  const list = deckCells.get(Math.floor(x / DECK_CELL) * 65536 + Math.floor(z / DECK_CELL));
  if (!list) return NaN;
  let best = Infinity, h = NaN;
  for (const s of list) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    const d = Math.hypot(s.ax + t * dx - x, s.az + t * dz - z);
    if (d > s.half) continue;
    const right = (z - s.az) * dx - (x - s.ax) * dz > 0;
    if (d > (right ? s.ra + t * (s.rb - s.ra) : s.la + t * (s.lb - s.la))) continue;
    const y = s.ya + t * (s.yb - s.ya);
    // (score: metres off in height count far more than metres off the centreline)
    const score = (nearY === undefined || !Number.isFinite(nearY) ? -y : Math.abs(y - nearY)) * 100 + d;
    if (score < best) { best = score; h = y; }
  }
  return h;
}

/** The surface at (x, z) for something at about `nearY`: a bridge deck, or the ground under a bridge (never the water) */
export function surfaceHeight(x, z, nearY) {
  const g = groundHeight(x, z);
  const d = deckHeight(x, z, nearY);
  if (!(d === d)) return g;
  if (nearY === undefined || d - g < 2) return d > g ? d : g;
  return Math.abs(nearY - d) <= Math.abs(nearY - g) || inWater(x, z) ? d : g;
}

// Streets on the ground, kept clear of the bridges' piers (city-grid.js stands one every ~24 m along a span: the
// Lindenhofstrasse's would land in the middle of the Uraniastrasse under it). Only the streets crossing under a bridge
// count: the lanes running beneath a viaduct along it (the Hardstrasse under the Hardbrücke) keep its piers.
const STREET_CELL = 48;
const streetCells = new Map();
for (const r of CITY_DATA.roads) {
  if (r.bridge || r.tunnel || !/^(motorway|trunk|primary|secondary|tertiary)(_link)?$|^(residential|unclassified|living_street|service)$/.test(r.kind)) continue;
  const half = (r.width || 6) / 2;
  for (let i = 0; i + 2 < r.pts.length; i += 2) {
    const s = { ax: r.pts[i], az: r.pts[i + 1], bx: r.pts[i + 2], bz: r.pts[i + 3], half };
    s.len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1e-9;
    for (let ix = Math.floor((Math.min(s.ax, s.bx) - half) / STREET_CELL); ix <= Math.floor((Math.max(s.ax, s.bx) + half) / STREET_CELL); ix++) {
      for (let iz = Math.floor((Math.min(s.az, s.bz) - half) / STREET_CELL); iz <= Math.floor((Math.max(s.az, s.bz) + half) / STREET_CELL); iz++) {
        const k = ix * 65536 + iz;
        if (!streetCells.has(k)) streetCells.set(k, []);
        streetCells.get(k).push(s);
      }
    }
  }
}

/** Whether a bridge pier at (x, z), across the deck (direction ux, uz) of half width `half`, keeps off the streets
 *  crossing under it (at more than 30° to the deck) */
export function pierClear(x, z, ux, uz, half) {
  const nx = -uz, nz = ux, across = half * 0.6 + 0.5;
  for (let k = -4; k <= 4; k++) {
    const px = x + nx * across * k / 4, pz = z + nz * across * k / 4;
    for (const s of streetCells.get(Math.floor(px / STREET_CELL) * 65536 + Math.floor(pz / STREET_CELL)) || []) {
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      if (Math.abs(ux * dz - uz * dx) < 0.5 * s.len) continue;
      const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (s.len * s.len)));
      if (Math.hypot(s.ax + t * dx - px, s.az + t * dz - pz) < s.half + 1.1) return false;
    }
  }
  return true;
}

// --- Tunnel approaches: the ramps down to the road tunnels' mouths are filled to the street ------------------------------
// The engine has no underground: the tunnels are not drawn and their mouths are filled by the data tool, but the open
// ramps leading down to them stay in the bare-earth survey as trenches between retaining walls, which the 4 m grid
// turns into lumpy slopes (the Ulmbergtunnel's ramps on the Tunnelstrasse, the Letten tunnel's on the
// Wasserwerkstrasse). The trench along the streets within APPROACH m of a road tunnel's mouth, from the mouth on, is
// filled from the ground around it (terrain-grid.js fillCuts), so the street stays level and ends at the hill. Only the
// drivable streets lead there: real cuttings (the Rämistrasse under the Hohe Promenade, the Seebahn's trench) stay.
{
  const APPROACH = 150;
  const DRIVABLE = /^(motorway|trunk|primary|secondary|tertiary)(_link)?$|^(residential|unclassified|living_street)$/;
  const streets = CITY_DATA.roads.filter((r) => DRIVABLE.test(r.kind));
  const key = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const at = new Map(); // point -> [street, point index] of the open streets through it
  for (const r of streets) {
    if (r.tunnel || r.bridge) continue;
    for (let i = 0; i < r.pts.length; i += 2) {
      const k = key(r.pts[i], r.pts[i + 1]);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push([r, i / 2]);
    }
  }
  // Mouths: tunnel ends where an open street continues. Walk the open streets from them, up to APPROACH m away.
  const seeds = [], queue = [], left = new Map(), reached = new Map();
  for (const r of streets) {
    if (!r.tunnel) continue;
    for (const i of [0, r.pts.length - 2]) {
      const k = key(r.pts[i], r.pts[i + 1]);
      if (at.has(k)) { seeds.push({ x: r.pts[i], z: r.pts[i + 1], r: 12 }); queue.push([k, APPROACH]); }
    }
  }
  while (queue.length) {
    const [k, budget] = queue.pop();
    for (const [r, i] of at.get(k)) {
      for (const step of [-1, 1]) {
        let b = budget;
        for (let j = i; b > 0 && j + step >= 0 && j + step < r.pts.length / 2; j += step) {
          if (!reached.has(r)) reached.set(r, new Set());
          reached.get(r).add(Math.min(j, j + step));
          b -= Math.hypot(r.pts[(j + step) * 2] - r.pts[j * 2], r.pts[(j + step) * 2 + 1] - r.pts[j * 2 + 1]);
          const nk = key(r.pts[(j + step) * 2], r.pts[(j + step) * 2 + 1]);
          if (b > 0 && (left.get(nk) ?? 0) < b) { left.set(nk, b); queue.push([nk, b]); }
        }
      }
    }
  }
  const corridors = [];
  for (const [r, segments] of reached) for (const s of segments) corridors.push({ pts: r.pts.slice(s * 2, s * 2 + 4), half: r.width / 2 + 3 });
  fillCuts(TERRAIN, corridors, { seeds, skip: (x, z) => inWater(x, z) || deckHeight(x, z) === deckHeight(x, z) });
}

// --- Water level: the river and lake surfaces are the lowest ground within ~12 m (banks and quays rise above) --------
const WATER_LEVEL = (() => {
  const { cols, rows, heights } = TERRAIN, R = 3;
  const tmp = new Float32Array(heights.length), out = new Float32Array(heights.length);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let m = Infinity;
    for (let d = Math.max(0, i - R); d <= Math.min(cols - 1, i + R); d++) m = Math.min(m, heights[j * cols + d]);
    tmp[j * cols + i] = m;
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let m = Infinity;
    for (let d = Math.max(0, j - R); d <= Math.min(rows - 1, j + R); d++) m = Math.min(m, tmp[d * cols + i]);
    out[j * cols + i] = m;
  }
  return { ...TERRAIN, heights: out };
})();
export const waterSurfaceHeight = (x, z) => { const lock = lockWater(x, z); return lock === lock ? lock : gridHeight(WATER_LEVEL, x, z); };

// The jetties' paths (below: raised above the water, with quay walls and railings along both sides, see SHORE)
const jettyPaths = [];
// Under the water (lake and rivers, not the ponds) the ground drops 1.5 m below the surface: the banks then meet the
// water steeply, where js/quays.js stands its quay walls, instead of a sloping band of terrain sticking out of it
{
  const { cols, rows, cell, minX, minZ, heights } = TERRAIN;
  const deep = WATER.filter((w, i) => !/^(pond|basin|reservoir|fountain)$/.test(CITY_DATA.water[i].kind || ''));
  const inDeep = (x, z) => deep.some((w) => x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ && pip(w.ring, x, z) && !w.holes.some((h) => pip(h, x, z)));
  const rim = new Set(); // the corners of the grid cells with both water and land, in the Ottawa Locks
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
    const x = minX + i * cell, z = minZ + j * cell;
    if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => alongLocks(...toLocks(x + a * cell, z + b * cell), LOCKS.bank + 1, 6))) continue;
    let open = false;
    for (let a = 0; a <= 8 && !open; a++) for (let b = 0; b <= 8 && !open; b++) open = inDeep(x + (a * cell) / 8, z + (b * cell) / 8);
    if (open) for (const k of [0, 1, cols, cols + 1]) rim.add(j * cols + i + k);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = minX + i * cell, z = minZ + j * cell, [s, q] = toLocks(x, z), k = j * cols + i;
    // The Ottawa Locks: a bed under each chamber, and banks level with the tops of the walls (js/ottawa-locks.js),
    // except where the hillside rises beside them
    if (alongLocks(s, q, LOCKS.bank + 1)) {
      if (inDeep(x, z)) heights[k] = lockWaterBelow(s) - 1.5;
      else if (s < LOCKS.from) heights[k] = Math.max(bankAt(s, q), copingAt(s)) - 0.1;
      else if (rim.has(k) || heights[k] < copingAt(s) + 1.2) heights[k] = Math.min(copingAt(s), Math.abs(q) < 10.5 ? copingAt(s + 5.7) : Infinity) - 0.1; // (under the stairs' foot too)
      continue;
    }
    const bank = bankAt(s, q);
    if (bank > -Infinity && !inDeep(x, z)) { heights[k] = s < LOCKS.from ? bank - 0.1 : Math.max(heights[k], bank - 0.1); continue; }
    if (!inDeep(x, z)) continue;
    // (only the water's own surface: piers and jetties standing in the lake's polygon, the Bains des Pâquis', stay)
    if (heights[k] > WATER_LEVEL.heights[k] + 0.3) continue;
    heights[k] = Math.min(heights[k], WATER_LEVEL.heights[k] - 1.5);
  }
  // Jetties and moles: the paths OSM maps out over the water (the Jetée du Jet-d'eau, the Pâquis' jetty) are a few
  // metres wide, under the terrain model's 4 m grid: the ground rises to 0.8 m above the water along them, as wide as
  // the path and a metre more
  for (const r of CITY_DATA.roads) {
    if (r.bridge || r.tunnel || !/^(footway|path|pedestrian|cycleway|service|steps)$/.test(r.kind)) continue;
    const half = (r.width || 3) / 2 + 1;
    for (let p = 2; p < r.pts.length; p += 2) {
      const ax = r.pts[p - 2], az = r.pts[p - 1], bx = r.pts[p], bz = r.pts[p + 1];
      if (!inDeep((ax + bx) / 2, (az + bz) / 2)) continue;
      const L = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / L, uz = (bz - az) / L;
      jettyPaths.push({ ax, az, bx, bz, half });
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - half - minX) / cell)), i1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + half - minX) / cell));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - half - minZ) / cell)), j1 = Math.min(rows - 1, Math.ceil((Math.max(az, bz) + half - minZ) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = minX + i * cell, z = minZ + j * cell;
        const t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz));
        // (the nodes within reach, and the next ones out so the grid's triangles carry the full width)
        if (Math.hypot(ax + ux * t - x, az + uz * t - z) > half + cell * 0.75) continue;
        const k = j * cols + i;
        heights[k] = Math.max(heights[k], WATER_LEVEL.heights[k] + 0.8);
      }
    }
  }
}

/**
 * Per-node depths by which the drawn terrain sinks under the ground layers laid on it: the survey has kerb- and
 * rail-sized bumps that a road surface following it vertex by vertex every few metres would let poke through.
 * `strips`: [{ a: {x, z}, b: {x, z}, half }] (nodes within `half` of the centreline sink by `depth`).
 */
export function carveDepths(strips, depth = 0.3) {
  const { cols, rows, cell, minX, minZ } = TERRAIN;
  const depths = new Float32Array(cols * rows);
  for (const { a, b, half } of strips) {
    if (half <= 0) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x) - half - minX) / cell)), i1 = Math.min(cols - 1, Math.floor((Math.max(a.x, b.x) + half - minX) / cell));
    const j0 = Math.max(0, Math.ceil((Math.min(a.z, b.z) - half - minZ) / cell)), j1 = Math.min(rows - 1, Math.floor((Math.max(a.z, b.z) + half - minZ) / cell));
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = minX + i * cell, z = minZ + j * cell;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2));
      if (Math.hypot(a.x + t * dx - x, a.z + t * dz - z) <= half) depths[j * cols + i] = Math.max(depths[j * cols + i], depth);
    }
  }
  return depths;
}

// --- Terrain mesh (same triangulation as gridHeight), in square chunks for culling ---------------------------------------
// `carve(x, z)`: metres to sink the drawn node by; `depths`: per-node sinking (carveDepths), both optional
export function buildTerrainMeshes(material, { chunk = 64, carve = null, depths = null } = {}) {
  const { cols, rows, cell, minX, minZ, heights } = TERRAIN;
  const meshes = [];
  const n = { x: 0, y: 1, z: 0 };
  for (let j0 = 0; j0 < rows - 1; j0 += chunk) for (let i0 = 0; i0 < cols - 1; i0 += chunk) {
    const nc = Math.min(chunk, cols - 1 - i0) + 1, nr = Math.min(chunk, rows - 1 - j0) + 1;
    const positions = new Float32Array(nc * nr * 3), normals = new Float32Array(nc * nr * 3);
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const i = i0 + c, j = j0 + r, v = (r * nc + c) * 3;
      const x = minX + i * cell, z = minZ + j * cell;
      positions[v] = x; positions[v + 2] = z;
      positions[v + 1] = heights[j * cols + i] - Math.max(carve ? carve(x, z) : 0, depths ? depths[j * cols + i] : 0);
      // Vertex normal: the average slope around the node (shading only; the surface itself stays planar per triangle)
      const hl = heights[j * cols + Math.max(0, i - 1)], hr = heights[j * cols + Math.min(cols - 1, i + 1)];
      const hu = heights[Math.max(0, j - 1) * cols + i], hd = heights[Math.min(rows - 1, j + 1) * cols + i];
      n.x = (hl - hr) / (2 * cell); n.z = (hu - hd) / (2 * cell); n.y = 1;
      const len = Math.hypot(n.x, n.y, n.z);
      normals[v] = n.x / len; normals[v + 1] = n.y / len; normals[v + 2] = n.z / len;
    }
    let index = new Uint32Array((nc - 1) * (nr - 1) * 6);
    let k = 0;
    for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) {
      const a = r * nc + c;
      if (shoreCells.has((j0 + r) * cols + i0 + c)) continue;
      index[k++] = a; index[k++] = a + nc + 1; index[k++] = a + 1;
      index[k++] = a; index[k++] = a + nc; index[k++] = a + nc + 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    if (k < index.length) index = index.slice(0, k);
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    mesh.name = `terrain ${i0}/${j0}`;
    meshes.push(mesh);
    const edge = shoreGround(i0, j0, i0 + nc - 1, j0 + nr - 1, depths);
    if (edge) { const m = new THREE.Mesh(edge, material); m.receiveShadow = true; m.name = `${mesh.name} shore`; meshes.push(m); }
  }
  return meshes;
}

// The grid cells a quay wall runs through: on the 4 m grid the ground would slope from the bank to the water's bed in front
// of the wall. They are drawn in 1 m squares cut along the shore instead, and only on land. (From SHORE, below.)
function shoreGround(i0, j0, i1, j1, depths) {
  const { cols, cell, minX, minZ } = TERRAIN, N = 4, step = cell / N, pos = [], nor = [];
  const between = (a, b) => { // where the shore crosses from a on land to b in the water
    let lo = 0, hi = 1;
    for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (inWater(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m)) hi = m; else lo = m; }
    return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo];
  };
  for (const key of shoreCells) {
    const i = key % cols, j = (key - i) / cols;
    if (i < i0 || i >= i1 || j < j0 || j >= j1) continue;
    const x0 = minX + i * cell, z0 = minZ + j * cell;
    const d = (u, v) => (depths ? (depths[key] * (1 - u) + depths[key + 1] * u) * (1 - v) + (depths[key + cols] * (1 - u) + depths[key + cols + 1] * u) * v : 0);
    const at = ([x, z]) => new THREE.Vector3(x, groundHeight(x, z) - 0.1 - d((x - x0) / cell, (z - z0) / cell), z);
    const wet = [];
    for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) wet.push(inWater(x0 + a * step, z0 + b * step));
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const corners = [[a, b], [a, b + 1], [a + 1, b + 1], [a + 1, b]].map(([u, v]) => ({ p: [x0 + u * step, z0 + v * step], wet: wet[v * (N + 1) + u] }));
      const ring = [];
      corners.forEach((c, k) => {
        const n = corners[(k + 1) % 4];
        if (!c.wet) ring.push(c.p);
        if (c.wet !== n.wet) ring.push(c.wet ? between(n.p, c.p) : between(c.p, n.p));
      });
      const v = ring.map(at);
      for (let k = 1; k + 1 < v.length; k++) {
        const n = v[k].clone().sub(v[0]).cross(v[k + 1].clone().sub(v[0])).normalize();
        for (const p of [v[0], v[k], v[k + 1]]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
      }
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

// --- Laying flat engine geometry onto the surface -------------------------------------------------------------------------
function interpolateAttribute(attr, weights, sources) {
  const size = attr.itemSize, src = attr.array, n = sources.length;
  const out = new (attr.normalized ? src.constructor : Float32Array)(n * size);
  for (let v = 0; v < n; v++) {
    const base = sources[v] * 3;
    for (let c = 0; c < size; c++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += weights[v * 3 + k] * src[(base + k) * size + c];
      out[v * size + c] = attr.normalized ? Math.round(s) : s;
    }
  }
  return new THREE.BufferAttribute(out, size, attr.normalized);
}

// Whether a point of a ground layer hangs over the water in front of a quay wall
const overWater = (x, z) => { if (!inWater(x, z)) return false; if (alongLocks(...toLocks(x, z))) return true; const top = overWall(x, z); return top === top; };
/** Cuts what hangs over the water in front of the quay walls off a layer's triangles (as subdivideTriangles returns them) */
function cutAtWalls({ positions, weights, sources }) {
  const wet = new Uint8Array(positions.length / 3);
  let any = false;
  for (let v = 0; v < wet.length; v++) if (alongWalls(positions[v * 3], positions[v * 3 + 2]) && overWater(positions[v * 3], positions[v * 3 + 2])) { wet[v] = 1; any = true; }
  if (!any) return { positions, weights, sources };
  const pos = [], wts = [], src = [];
  const read = (v) => [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2], weights[v * 3], weights[v * 3 + 1], weights[v * 3 + 2]];
  const shore = (dry, wet) => { // the last point on land from one to the other
    let lo = 0, hi = 1;
    for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (inWater(dry[0] + (wet[0] - dry[0]) * m, dry[2] + (wet[2] - dry[2]) * m)) hi = m; else lo = m; }
    return dry.map((a, i) => a + (wet[i] - a) * lo);
  };
  for (let t = 0; t < wet.length; t += 3) {
    const ring = [];
    for (let k = 0; k < 3; k++) {
      const a = t + k, b = t + ((k + 1) % 3);
      if (!wet[a]) ring.push(read(a));
      if (wet[a] !== wet[b]) ring.push(wet[a] ? shore(read(b), read(a)) : shore(read(a), read(b)));
    }
    for (let k = 1; k + 1 < ring.length; k++) for (const p of [ring[0], ring[k], ring[k + 1]]) { pos.push(p[0], p[1], p[2]); wts.push(p[3], p[4], p[5]); src.push(sources[t]); }
  }
  return { positions: new Float32Array(pos), weights: new Float32Array(wts), sources: new Uint32Array(src) };
}

// Where the ground follows a quay or the banks of the locks instead of the terrain model
export const alongWalls = (x, z) => nearQuay(x, z) || bankAt(...toLocks(x, z)) > -Infinity;
// An edge of a ground layer that would cut across the step from a quay's level bank to the ground behind it
function bendsAtQuay(ax, az, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 4);
  if (L < 1.4) return false;
  let near = false;
  for (let k = 0; k <= n && !near; k++) near = alongWalls(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
  if (!near) return false;
  if (L > 5) return true;
  if (overWater(ax, az) !== overWater(bx, bz)) return true;
  return Math.abs(groundHeight((ax + bx) / 2, (az + bz) / 2) - (groundHeight(ax, az) + groundHeight(bx, bz)) / 2) > 0.12;
}

/**
 * A flat ground layer (built at a small y offset over a flat world) laid on the terrain: cut along the terrain's folds
 * (`folds`: another grid to follow, the ground less `sink`; to within `tolerance` metres), every vertex lifted onto the
 * surface plus `lift`, with the terrain's normals. On water and bridges: split until no edge is longer than `maxEdge`.
 * `deck`: the layer belongs to a bridge and follows its deck. `surface`: 'ground' (default) or 'water'. `sink(x, z)`: metres to
 * go down there, under another layer.
 */
export function drapeOverlay(geometry, { deck = false, surface = 'ground', maxEdge = 8, lift = 0.05, sink = null, folds = null, tolerance = 0.015 } = {}) {
  const heightAt = deck ? (x, z) => surfaceHeight(x, z) : surface === 'water' ? waterSurfaceHeight : groundHeight;
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const onGround = !deck && surface === 'ground', flat = g.attributes.position.array;
  const lay = () => { const folded = cutAtFolds(flat, folds || TERRAIN, tolerance); return cutAtWalls(composeCuts(folded, subdivideTriangles(folded.positions, 40, bendsAtQuay))); };
  const { positions, weights, sources } = onGround ? lay() : subdivideTriangles(flat, maxEdge);
  const normals = new Float32Array(positions.length);
  const n = { x: 0, y: 1, z: 0 };
  for (let v = 0; v < positions.length; v += 3) {
    const x = positions[v], z = positions[v + 2];
    positions[v + 1] += heightAt(x, z) + lift - (sink ? sink(x, z) : 0);
    // (the banks of the quays and the locks are level, whatever the terrain model does there)
    if (onGround && alongWalls(x, z) && groundHeight(x, z) > gridHeight(TERRAIN, x, z)) { n.x = n.z = 0; n.y = 1; } else groundNormal(x, z, n);
    normals[v] = n.x; normals[v + 1] = n.y; normals[v + 2] = n.z;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  for (const [name, attr] of Object.entries(g.attributes)) {
    if (name !== 'position' && name !== 'normal') out.setAttribute(name, interpolateAttribute(attr, weights, sources));
  }
  out.computeBoundingSphere(); out.computeBoundingBox();
  if (g !== geometry) g.dispose();
  return out;
}

/** Lifts every vertex by the surface height under it (small solids: curbs, walls; `deck` follows bridge decks) */
export function displaceGeometry(geometry, { deck = false } = {}) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, p.getY(i) + (deck ? surfaceHeight(x, z) : groundHeight(x, z)));
  }
  p.needsUpdate = true;
  geometry.computeBoundingSphere(); geometry.computeBoundingBox();
  return geometry;
}

const RIGID_RADIUS = 20;
const _box = new THREE.Box3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const isIdentity = (m) => m.equals(_m.identity());

/**
 * Lays an engine-built static subtree (built for a flat world) onto the terrain:
 *  - small objects (< 20 m) and groups of them move rigidly by the surface height under their centre, staying upright;
 *  - instanced meshes move each instance the same way;
 *  - both come down from the engine's raised sidewalks onto the terrain (sidewalkDrop);
 *  - large flat meshes (ground decals: road paint, plazas) are draped; other large merged meshes are displaced per vertex.
 * Subtrees whose userData.terrain is 'absolute' (already in world heights) are left alone.
 */
export function placeOnTerrain(root, stats = { rigid: 0, instances: 0, draped: 0, displaced: 0 }) {
  root.updateMatrixWorld(true);
  const visit = (obj) => {
    if (obj.userData.terrain === 'absolute' || obj.userData.terrainPlaced) return;
    obj.userData.terrainPlaced = true;
    if (obj.isInstancedMesh) {
      if (obj.instanceMatrix.usage === THREE.DynamicDrawUsage) return; // driven every frame by its owner
      _inv.copy(obj.matrixWorld).invert();
      const lifted = new THREE.Vector3();
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, _m);
        _v.setFromMatrixPosition(_m).applyMatrix4(obj.matrixWorld);
        // The world-space lift expressed in the mesh's own frame
        lifted.copy(_v).setY(_v.y + surfaceHeight(_v.x, _v.z) - sidewalkDrop(_v.y)).applyMatrix4(_inv);
        _m.elements[12] = lifted.x; _m.elements[13] = lifted.y; _m.elements[14] = lifted.z;
        obj.setMatrixAt(i, _m);
      }
      obj.instanceMatrix.needsUpdate = true;
      obj.computeBoundingSphere?.(); obj.computeBoundingBox?.();
      stats.instances += obj.count;
      return;
    }
    {
      _box.setFromObject(obj, true);
      const size = _box.isEmpty() ? null : _box.getSize(new THREE.Vector3());
      const radius = size ? Math.hypot(size.x, size.z) / 2 : 0;
      if (!size || radius <= RIGID_RADIUS) {
        const c = size ? _box.getCenter(new THREE.Vector3()) : _v.setFromMatrixPosition(obj.matrixWorld);
        const dy = surfaceHeight(c.x, c.z) - (size ? sidewalkDrop(_box.min.y) : 0);
        // Rigid lift in the parent's frame (parents here are plain, unrotated groups)
        obj.position.y += dy;
        obj.updateMatrixWorld(true);
        stats.rigid++;
        return;
      }
      if ((obj.isMesh || obj.isLine || obj.isPoints) && obj.geometry?.attributes?.position) {
        if (!isIdentity(obj.matrixWorld)) {
          obj.geometry.applyMatrix4(obj.matrixWorld);
          obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.set(1, 1, 1);
          if (obj.parent) { obj.applyMatrix4(_inv.copy(obj.parent.matrixWorld).invert()); }
          obj.updateMatrixWorld(true);
        }
        const flat = size.y < 0.6 && obj.isMesh;
        if (flat) { const g = drapeOverlay(obj.geometry, { deck: !!obj.userData.deck, maxEdge: 5 }); if (g !== obj.geometry) { obj.geometry.dispose(); obj.geometry = g; } stats.draped++; }
        else { displaceGeometry(obj.geometry, { deck: true }); stats.displaced++; }
      }
      for (const child of [...obj.children]) visit(child);
    }
  };
  visit(root);
  return stats;
}

export const TERRAIN_INFO = { cols: TERRAIN.cols, rows: TERRAIN.rows, cell: TERRAIN.cell, deckSegments };

/** Shifts flat-world colliders ({ minX, maxX, minZ, maxZ, minY?, maxY }) onto the terrain: from the lowest ground under
 * the footprint up to the height above the highest. `baseY` keeps the shift (heights relative to the ground: maxY - baseY). */
export function liftColliders(colliders) {
  for (const c of colliders) {
    if (c.baseY !== undefined) continue;
    let lo = Infinity, hi = -Infinity;
    for (const x of [c.minX, (c.minX + c.maxX) / 2, c.maxX]) for (const z of [c.minZ, (c.minZ + c.maxZ) / 2, c.maxZ]) {
      const h = surfaceHeight(x, z);
      if (h < lo) lo = h;
      if (h > hi) hi = h;
    }
    c.baseY = lo;
    c.minY = (c.minY ?? 0) + lo;
    c.maxY = (c.maxY ?? 0) + hi;
  }
  return colliders;
}

// --- Shores & quays -------------------------------------------------------------------------------------------------------
// Every shore of the lake and the rivers (the water polygons' edges with land on exactly one side, not the frame's cut),
// in 1.5 m segments: where the bank stands more than WALL above the water, a quay (js/quays.js draws its wall, coping,
// paving and railing); its bank is level at the quay's height (smoothed along the shore) for BAND metres inland, over the
// terrain model's last sloping cell, and groundHeight follows it there (the player, the people and the trees stand on it).
export const QUAY = { STEP: 1.5, BAND: 4, WALL: 0.7, RAILING: 1.4 };
const OVERHANG = 2.5; // (how far a path or lawn mapped over the water's edge is kept level with the bank: overWall)
const QCELL = 8;
// (the banks of the Ottawa Locks: level with their walls, up to the water's edge)
function lockBank(x, z) {
  const [s, q] = toLocks(x, z);
  const bank = bankAt(s, q);
  return bank > -Infinity && !inWater(x, z) ? bank : -Infinity;
}
// (asked of every vertex of the ground: a map of the cells, QMASK x QMASK of them around the origin)
const QMASK = 1024;
const quayMask = new Uint8Array(QMASK * QMASK);
export function nearQuay(x, z) {
  const i = Math.floor(x / QCELL) + QMASK / 2, j = Math.floor(z / QCELL) + QMASK / 2;
  return i >= 0 && i < QMASK && j >= 0 && j < QMASK && quayMask[i * QMASK + j] === 1;
}
function quayHeight(x, z) {
  const list = quayCells.get(Math.floor(x / QCELL) * 100003 + Math.floor(z / QCELL));
  if (!list) return -Infinity;
  let best = -Infinity;
  for (const s of list) {
    const t = ((x - s.x0) * s.ux + (z - s.z0) * s.uz) / s.L;
    const d = (x - s.x0) * s.nx + (z - s.z0) * s.nz;
    if (d < -0.12 || d > (s.band ?? QUAY.BAND)) continue;
    // (a little past its ends, further inland: where the shore bends, the banks of two segments part)
    const past = (0.3 * Math.max(0, d)) / s.L;
    if (t < -past || t > 1 + past) continue;
    const h = s.top0 + (s.top1 - s.top0) * Math.max(0, Math.min(1, t)) + (d < 0.45 ? 0.08 : 0); // the coping stone stands 8 cm proud
    if (h > best) best = h;
  }
  return best;
}
/** The top of the quay wall a point in the water lies in front of, up to OVERHANG away; NaN elsewhere */
function overWall(x, z) {
  let near = OVERHANG, top = NaN;
  for (const s of quayCells?.get(Math.floor(x / QCELL) * 100003 + Math.floor(z / QCELL)) || []) {
    if (s.jetty) continue;
    const t = Math.max(0, Math.min(1, ((x - s.x0) * s.ux + (z - s.z0) * s.uz) / s.L));
    const d = Math.hypot(x - s.x0 - s.ux * s.L * t, z - s.z0 - s.uz * s.L * t);
    if (d < near) { near = d; top = s.top0 + (s.top1 - s.top0) * t; }
  }
  return top;
}
export const SHORE = (() => {
  const [minX, minZ, maxX, maxZ] = WORLD_BOUNDS;
  const inFrame = (x, z) => x > minX && x < maxX && z > minZ && z < maxZ; // (the water is cut 20 m beyond)
  const segs = [], lockSegs = new Set();
  for (const w of CITY_DATA.water) {
    if (/^(pond|basin|reservoir|fountain)$/.test(w.kind || '')) continue;
    for (const ring of [w.ring, ...(w.holes || [])]) {
      if (ring.length < 8) continue;
      for (let i = 0; i < ring.length; i += 2) {
        const ax = ring[i], az = ring[i + 1], bx = ring[(i + 2) % ring.length], bz = ring[(i + 3) % ring.length];
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 0.2) continue;
        const n = Math.max(1, Math.ceil(L / QUAY.STEP));
        const ux = (bx - ax) / L, uz = (bz - az) / L;
        for (let k = 0; k < n; k++) {
          const x0 = ax + ((bx - ax) * k) / n, z0 = az + ((bz - az) * k) / n;
          const x1 = ax + ((bx - ax) * (k + 1)) / n, z1 = az + ((bz - az) * (k + 1)) / n;
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          // (the locks' walls have recesses half a metre deep)
          const [along, across] = toLocks(mx, mz), lock = alongLocks(along, across), off = lock ? 0.15 : 2.5;
          const left = inWater(mx - uz * off, mz + ux * off), right = inWater(mx + uz * off, mz - ux * off);
          if (left === right) continue;
          const nx = left ? uz : -uz, nz = left ? -ux : ux; // towards the land
          if (!inFrame(mx + nx * QUAY.BAND, mz + nz * QUAY.BAND)) continue;
          // (the locks lie in two overlapping outlines, the canal's and their own: one wall is enough)
          const key = `${along.toFixed(1)}/${across.toFixed(1)}`;
          if (lock) {
            if (lockSegs.has(key)) continue;
            lockSegs.add(key);
            const top0 = copingAt(toLocks(x0, z0)[0]), top1 = copingAt(toLocks(x1, z1)[0]);
            segs.push({ x0, z0, x1, z1, nx, nz, ux, uz, L: L / n, water: waterSurfaceHeight(mx - nx * 0.3, mz - nz * 0.3), lock: { top0, top1 } });
            continue;
          }
          segs.push({ x0, z0, x1, z1, nx, nz, ux, uz, L: L / n, water: waterSurfaceHeight(mx - nx * 3, mz - nz * 3) });
        }
      }
    }
  }
  // the jetties: a wall and a railing along both sides of their paths, at the raised top (0.8 m above the water), where
  // the side faces open water (not another raised path beside it)
  const jetty = [];
  for (const p of jettyPaths) {
    const L = Math.hypot(p.bx - p.ax, p.bz - p.az);
    if (L < 0.5) continue;
    const ux = (p.bx - p.ax) / L, uz = (p.bz - p.az) / L;
    const n = Math.max(1, Math.ceil(L / QUAY.STEP));
    for (const side of [1, -1]) {
      const ox = -uz * side, oz = ux * side; // outwards
      for (let k = 0; k < n; k++) {
        const t0 = (L * k) / n, t1 = (L * (k + 1)) / n;
        const x0 = p.ax + ux * t0 + ox * p.half, z0 = p.az + uz * t0 + oz * p.half;
        const x1 = p.ax + ux * t1 + ox * p.half, z1 = p.az + uz * t1 + oz * p.half;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (!inWater(mx + ox * 2, mz + oz * 2)) continue;
        const water = waterSurfaceHeight(mx + ox * 3, mz + oz * 3);
        if (gridHeight(TERRAIN, mx + ox * 1.5, mz + oz * 1.5) > water + 0.3) continue; // another path beside it
        const top = water + 0.8;
        // (drawn with the land on the left of x0 -> x1, like the shores)
        const seg = side > 0 ? { x0: x1, z0: z1, x1: x0, z1: z0 } : { x0, z0, x1, z1 };
        const sux = (seg.x1 - seg.x0) / (L / n), suz = (seg.z1 - seg.z0) / (L / n);
        jetty.push({ ...seg, nx: -ox, nz: -oz, ux: sux, uz: suz, L: L / n, water, top0: top, top1: top, drop: 0.8, wall: true, band: p.half, railing: true, jetty: true });
      }
    }
  }
  // the quay's height: the bank behind each segment, smoothed along the shore (±7 m)
  const raw = segs.map((s) => gridHeight(TERRAIN, (s.x0 + s.x1) / 2 + s.nx * QUAY.BAND, (s.z0 + s.z1) / 2 + s.nz * QUAY.BAND) + 0.05);
  const joined = segs.map((s, i) => i > 0 && Math.hypot(s.x0 - segs[i - 1].x1, s.z0 - segs[i - 1].z1) < 0.5);
  const smooth = raw.map((_, i) => {
    let sum = raw[i], n = 1;
    for (let k = i - 1; k >= Math.max(0, i - 5) && joined[k + 1]; k--) { sum += raw[k]; n++; }
    for (let k = i + 1; k <= Math.min(raw.length - 1, i + 5) && joined[k]; k++) { sum += raw[k]; n++; }
    return sum / n;
  });
  // (a deck low over the bank is an abutment; one with headroom lets the bank and its path run on under it)
  const HEADROOM = 2.2;
  const deck = (x, z, water, top) => { const d = deckHeight(x, z); return d === d && d > water + 1 && d < top + HEADROOM; };
  segs.forEach((s, i) => {
    // (the locks' walls: as high as surveyed, without railings)
    if (s.lock) { Object.assign(s, s.lock, { wall: true, underDeck: false, band: 0.45, drop: (s.lock.top0 + s.lock.top1) / 2 - s.water }); return; }
    const prev = i > 0 && joined[i], next = i + 1 < segs.length && joined[i + 1];
    s.top0 = prev ? (smooth[i] + smooth[i - 1]) / 2 : smooth[i];
    s.top1 = next ? (smooth[i] + smooth[i + 1]) / 2 : smooth[i];
    s.drop = (s.top0 + s.top1) / 2 - s.water;
    s.wall = s.drop > QUAY.WALL;
    // under a bridge's deck (its abutment): the wall runs on beneath, the bank and railing stop at its edge
    const top = (s.top0 + s.top1) / 2;
    s.underDeck = deck((s.x0 + s.x1) / 2 + s.nx * 0.25, (s.z0 + s.z1) / 2 + s.nz * 0.25, s.water, top) ||
      deck(s.x0 + s.nx * 0.25, s.z0 + s.nz * 0.25, s.water, top) || deck(s.x1 + s.nx * 0.25, s.z1 + s.nz * 0.25, s.water, top);
  });
  segs.push(...jetty.map((s) => ({ ...s, underDeck: deck((s.x0 + s.x1) / 2 + s.nx * 0.25, (s.z0 + s.z1) / 2 + s.nz * 0.25, s.water, s.top0) })));
  // the levelled banks, indexed for groundHeight
  const cells = new Map();
  for (const s of segs) {
    if (!s.wall || s.underDeck || s.lock) continue;
    const band = s.band ?? QUAY.BAND;
    const xs = [s.x0, s.x1, s.x0 + s.nx * band, s.x1 + s.nx * band], zs = [s.z0, s.z1, s.z0 + s.nz * band, s.z1 + s.nz * band];
    for (let i = Math.floor((Math.min(...xs) - OVERHANG) / QCELL); i <= Math.floor((Math.max(...xs) + OVERHANG) / QCELL); i++) {
      for (let j = Math.floor((Math.min(...zs) - OVERHANG) / QCELL); j <= Math.floor((Math.max(...zs) + OVERHANG) / QCELL); j++) {
        const k = i * 100003 + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(s);
      }
    }
  }
  quayCells = cells;
  for (const key of cells.keys()) { const i = Math.round(key / 100003); quayMask[(i + QMASK / 2) * QMASK + key - i * 100003 + QMASK / 2] = 1; }
  return segs;
})();
// The terrain grid's cells along the walls (shoreGround draws their ground), except where a beach lies in the same cell
const shoreCells = (() => {
  const { cols, rows, cell, minX, minZ } = TERRAIN, walls = new Set(), beaches = new Set();
  for (const s of SHORE) {
    if (s.jetty) continue;
    for (let t = 0; t <= 8; t++) {
      const i = Math.floor((s.x0 + ((s.x1 - s.x0) * t) / 8 - minX) / cell), j = Math.floor((s.z0 + ((s.z1 - s.z0) * t) / 8 - minZ) / cell);
      if (i >= 0 && j >= 0 && i < cols - 1 && j < rows - 1) (s.wall ? walls : beaches).add(j * cols + i);
    }
  }
  for (const k of beaches) walls.delete(k);
  return walls;
})();
