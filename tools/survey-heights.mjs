// tools/survey-heights.mjs — the two height surveys as functions of world coordinates, and the fitting of many roofs at
// once on several processor cores (used by tools/build-ottawa-geodata.mjs).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { WORLD_BOUNDS, utmToWorld } from '../js/ottawa-frame.js';
import { inRings, pairs, toRings } from '../js/building-shapes.js';
import { fitRoofs } from './fit-roofs.mjs';

const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'cache');
const [X0, Z0, X1, Z1] = WORLD_BOUNDS, W = X1 - X0, H = Z1 - Z0;

/** The federal 1 m survey (tools/fetch-ottawa-roofs.py): height above the ground at (x, z), trees included, or NaN */
export function readSurvey() {
  const raw = fs.readFileSync(path.join(CACHE, 'ottawa_roofs.f32'));
  if (raw.length !== W * H * 4) throw new Error(`ottawa_roofs.f32: expected ${W} x ${H} values`);
  const cells = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const at = (x, z) => {
    const fx = x - X0 - 0.5, fz = z - Z0 - 0.5, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return NaN;
    const u = fx - i, v = fz - j, k = j * W + i;
    return (cells[k] * (1 - u) + cells[k + 1] * u) * (1 - v) + (cells[k + W] * (1 - u) + cells[k + W + 1] * u) * v;
  };
  return { cells, at };
}

/** The highest point the City's survey (tools/fetch-ottawa-heights.py) has inside an outline; 0 where it has nothing */
export function readHighest() {
  const { step, points } = JSON.parse(fs.readFileSync(path.join(CACHE, 'ottawa_heights.json'), 'utf8'));
  const w = Math.ceil(W / step), h = Math.ceil(H / step), grid = new Float32Array(w * h);
  for (let i = 0; i < points.length; i += 3) {
    const { x, z } = utmToWorld(points[i], points[i + 1]), a = Math.floor((x - X0) / step), b = Math.floor((z - Z0) / step);
    if (a >= 0 && b >= 0 && a < w && b < h) grid[b * w + a] = Math.max(grid[b * w + a], points[i + 2]);
  }
  return (outline) => {
    const ring = toRings(outline), xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]);
    let top = 0;
    for (let b = Math.max(0, Math.floor((Math.min(...zs) - Z0) / step)); b <= Math.min(h - 1, (Math.max(...zs) - Z0) / step); b++) {
      for (let a = Math.max(0, Math.floor((Math.min(...xs) - X0) / step)); a <= Math.min(w - 1, (Math.max(...xs) - X0) / step); a++) {
        if (inRings(ring, X0 + (a + 0.5) * step, Z0 + (b + 0.5) * step)) top = Math.max(top, grid[b * w + a]);
      }
    }
    return top;
  };
}

/**
 * How high a building can be at most: the City's highest point, where the federal survey shows trees above it, and no limit
 * where that shows a newer roof. Roofs are smooth and tree crowns aren't, and none here is over 28 m tall. at: readSurvey,
 * highest: readHighest.
 */
export function roofLimit({ ring, holes = [], kind = '' }, at, highest) {
  const city = highest(ring);
  if (!city) return Infinity;
  if (/^(garages?|shed|carport)$/.test(kind)) return city;
  const rings = toRings(ring, holes), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  let all = 0, over = 0, smooth = 0, tall = 0;
  for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x++) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z++) {
    const h = at(x, z);
    if (!Number.isFinite(h) || !inRings(rings, x, z)) continue;
    all++;
    if (h > city + 3) { over++; if (h > 28) tall++; if (Math.abs(at(x + 1, z) - h) < 0.6 && Math.abs(at(x, z + 1) - h) < 0.6) smooth++; }
  }
  return over > all * 0.25 && (smooth > over * 0.5 || tall > all * 0.25) ? Infinity : city;
}

/** fitRoofs for every { ring, holes, kind, pitched, fine, blind } (flat rings; blind: lists of [x, z]), in order */
export async function fitAll(jobs) {
  const count = Math.max(1, Math.min(6, os.availableParallelism() - 2));
  const pieces = await Promise.all(Array.from({ length: count }, (_, part) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { fitRoofJobs: jobs.filter((_, i) => i % count === part) } });
    worker.once('message', resolve); worker.once('error', reject);
  })));
  return jobs.map((_, i) => pieces[i % count][Math.floor(i / count)]);
}

if (!isMainThread && workerData?.fitRoofJobs) {
  const { at } = readSurvey(), highest = readHighest();
  parentPort.postMessage(workerData.fitRoofJobs.map((job) => {
    // (blind: outlines of towers known already, which the roofs around them shouldn't be stretched to)
    const ring = pairs(job.ring), blind = (job.blind || []).map((r) => toRings(r)), heightAt = blind.length ? (x, z) => (blind.some((r) => inRings(r, x, z)) ? NaN : at(x, z)) : at;
    return fitRoofs({ ...job, ring, holes: job.holes.map(pairs), heightAt, cap: job.fine ? Infinity : roofLimit({ ring, holes: job.holes.map(pairs), kind: job.kind }, at, highest) }); // (for some churches the City's survey leaves out the tower)
  }));
}
