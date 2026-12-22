// tools/shape-buildings.mjs — gives the buildings of tools/build-ottawa-geodata.mjs their real shape (`parts`, see
// js/building-shapes.js) instead of one flat block:
//   1. where somebody has modelled the building in OpenStreetMap, those parts, with their heights checked against the
//      federal survey: most were estimated, some 7 m off
//   2. everywhere else, what the survey shows (tools/fit-roofs.mjs)
//   3. where the survey is older than the building, its mapped storeys or height
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inRings, isFlat, pairs, roofAt, signedArea, toRings } from '../js/building-shapes.js';
import { churchLook, isChurch, towerCorners } from '../js/churches.js';
import { cleanRing, polygons } from './osm-geometry.mjs';
import { mappedPart, metres } from './mapped-parts.mjs';
import { fitAll, readHighest, readSurvey } from './survey-heights.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const WORSHIP = /^(church|cathedral|chapel|synagogue|mosque|temple|monastery)$/;

/** Points on a grid inside a set of rings, at least a few for the smallest */
function samples(rings) {
  const xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]), out = [];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), s = Math.max(0.25, Math.min(1, Math.sqrt((x1 - x0) * (z1 - z0)) / 7));
  for (let x = x0 + s / 2; x < x1; x += s) for (let z = z0 + s / 2; z < z1; z += s) if (inRings(rings, x, z)) out.push([x, z]);
  return out;
}
const middle = (list) => (list.length ? list.sort((a, b) => a - b)[list.length >> 1] : null);
const raise = (part, by) => { part.p = part.p.map(([a, b, c]) => [r2(a + by), b, c]); };
const stretch = (part, s) => { part.p = part.p.map(([a, b, c]) => [r2(a * s), Math.round(b * s * 1000) / 1000, Math.round(c * s * 1000) / 1000]); if (part.y) part.y = r2(part.y * s); };

/** The heights of a building's mapped parts corrected by the survey `at(x, z)`. Returns the scale. */
export function correctHeights(parts, at) {
  const info = parts.map((part) => { const rings = toRings(pairs(part.r), (part.h || []).map(pairs)); return { part, rings, points: samples(rings) }; });
  // (what the survey sees of a part: where no other one is higher)
  for (const i of info) i.seen = i.points.filter(([x, z]) => { const y = roofAt(i.part, x, z); return Number.isFinite(at(x, z)) && !info.some((o) => o !== i && roofAt(o.part, x, z) > y && inRings(o.rings, x, z)); });
  const ratios = [];
  for (const { part, seen } of info) if (seen.length >= 12) { const h = middle(seen.map(([x, z]) => at(x, z))), y = middle(seen.map(([x, z]) => roofAt(part, x, z))); if (y > 5 && h > 3) ratios.push([h / y, seen.length]); }
  ratios.sort((a, b) => a[0] - b[0]);
  const all = ratios.reduce((s, [, n]) => s + n, 0);
  let scale = 1, sum = 0;
  // (something as slender as the War Memorial is blurred away in a 1 m survey)
  if (info.reduce((s, i) => s + signedArea(i.rings[0]), 0) > 400) for (const [r, n] of ratios) { sum += n; if (sum >= all / 2) { scale = Math.max(0.7, Math.min(1.45, r)); break; } }
  if (Math.abs(scale - 1) < 0.02) scale = 1;
  for (const { part, seen } of info) {
    stretch(part, scale);
    if (!isFlat(part) || part.y || seen.length < 40) continue;
    const h = seen.map(([x, z]) => at(x, z)), real = middle(h), off = real - part.p[0][0];
    if (real > 2.5 && Math.abs(off) > 0.7 && h.filter((v) => Math.abs(v - real) < 1.2).length > h.length * 0.5) raise(part, off);
  }
  return scale;
}

/** Is a building that is `top` metres high in the survey too low for its mapped storeys? Then the survey is older. */
export const outgrown = (levels, top) => levels >= 3 && top < levels * 1.7;

/** Sets `parts` (and a better `h`) on the buildings; `plain`: the ids that aren't drawn from here (hand-built landmarks) */
export async function shapeBuildings(buildings, { plain = new Set(), log = () => {} } = {}) {
  const { at } = readSurvey(), highest = readHighest();
  const all = buildings.filter((b) => !plain.has(b.id)).map((b) => { const rings = toRings(pairs(b.ring), b.holes.map(pairs)), xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]); return { b, rings, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], parts: [] }; });
  const standing = new Set(plain);
  const unused = [];
  for (const e of JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'cache', 'osm_parts.json'), 'utf8')).elements) for (const p of polygons(e)) {
    const ring = cleanRing(p.ring, 0.05), holes = p.holes.map((h) => cleanRing(h, 0.05));
    if (ring.length < 3) continue;
    const points = samples(toRings(ring, holes));
    let best = null, most = points.length * 0.5;
    for (const a of all) {
      const [x0, z0, x1, z1] = a.box;
      if (!points.length || points[0][0] < x0 - 80 || points[0][0] > x1 + 80 || points[0][1] < z0 - 80 || points[0][1] > z1 + 80) continue;
      const n = points.filter(([x, z]) => inRings(a.rings, x, z)).length;
      if (n > most) { most = n; best = a; }
    }
    if (best) best.parts.push({ ring, holes, tags: e.tags }); else unused.push(e.id);
  }

  // (back to what OpenStreetMap says, as one block; its tagged height, or 3.2 m a storey: the survey's towers have 3.24)
  const asTagged = (b) => { b.h = b.tagged.h; b.heightSource = b.tagged.src; tally.newer.push(`${b.name || b.id} ${b.h} m`); };
  const tally = { newer: [], mapped: 0, storeys: 0, surveyed: 0, flat: 0, plain: 0 }, scales = [], toFit = [];
  for (const a of all) {
    const { b, rings, parts } = a;
    const own = samples(rings), tagged = parts.filter((p) => metres(p.tags.height) !== null);
    if (tagged.length >= 5) {
      const shapes = parts.map((p) => mappedPart(p, (ring) => middle(samples(toRings(ring)).map(([x, z]) => at(x, z)).filter(Number.isFinite)))).filter(Boolean);
      const scale = correctHeights(shapes, at);
      // What the parts leave open: the outline at the height the survey has there
      const outlines = shapes.map((s) => toRings(pairs(s.r), (s.h || []).map(pairs)));
      const open = own.filter(([x, z]) => !outlines.some((r) => inRings(r, x, z)) && inRings(rings, x + 1, z) && inRings(rings, x - 1, z) && inRings(rings, x, z + 1) && inRings(rings, x, z - 1));
      const rest = middle(open.map(([x, z]) => at(x, z)).filter(Number.isFinite));
      const filled = open.length > own.length * 0.06 && open.length > 20 && rest > 2.5;
      if (filled) shapes.unshift({ r: b.ring, ...(b.holes.length && { h: b.holes }), p: [[r2(rest), 0, 0]] });
      b.parts = shapes; b.modelled = 1; tally.mapped++;
      // (the National Gallery's granite halls are lit from above)
      if (b.id === 'w39036376') for (const s of shapes) if (!s.g) s.n = 1;
      // (what most of its walls are made of, where only the parts say so)
      const stuff = {};
      for (const p of parts) { const s = p.tags['building:material'] || p.tags.material; if (s && s !== 'glass') stuff[s] = (stuff[s] || 0) + Math.abs(signedArea(p.ring)); }
      const [most] = Object.entries(stuff).sort((x, y) => y[1] - x[1]);
      if (!b.material && most) b.material = most[0];
      scales.push(`${b.name || b.id} ${shapes.length} parts x${scale.toFixed(2)}${filled ? ` (rest ${rest.toFixed(1)} m)` : ''}`);
      continue;
    }
    a.top = highest(rings[0]);
    // (built since the survey: hardly anything stands there yet)
    const seen = own.map(([x, z]) => at(x, z)).filter(Number.isFinite), low = seen.length < own.length * 0.5 || seen.filter((h) => h < 2.5).length > seen.length * 0.5;
    const storeys = parts.filter((p) => metres(p.tags['building:levels']) !== null);
    if (low && storeys.length > 1) {
      const top = Math.max(...storeys.map((p) => metres(p.tags['building:levels']))), storey = Math.max(2.8, Math.min(4, (a.top > 5 ? a.top : top * 3.2) / top));
      b.parts = storeys.map((p) => mappedPart({ ...p, tags: { ...p.tags, height: String(metres(p.tags['building:levels']) * storey) } })).filter(Boolean);
      b.h = r1(top * storey); if (!(a.top > 5)) b.heightSource = 'building:levels';
      tally.storeys++;
      continue;
    }
    if (low) { if (b.tagged && outgrown(b.levels, b.h)) asTagged(b); else tally.plain++; continue; }
    toFit.push(a);
  }
  const fits = await fitAll(toFit.map(({ b }) => ({ ring: b.ring, holes: b.holes, kind: b.kind, fine: WORSHIP.test(b.kind), blind: isChurch(b) ? churchLook(b).towers.map((t) => towerCorners(t, 1.7)) : [] })));
  let pieces = 0;
  toFit.forEach(({ b, rings }, i) => {
    const fit = fits[i], points = fit?.parts.length ? samples(rings) : [];
    if (points.length && b.tagged && outgrown(b.levels, Math.max(...fit.parts.flatMap((part) => { const r = toRings(pairs(part.r), (part.h || []).map(pairs)); return points.filter(([x, z]) => inRings(r, x, z)).map(([x, z]) => roofAt(part, x, z)); }), 0))) { asTagged(b); return; }
    if (!fit?.parts.length) { tally.plain++; return; }
    if (fit.parts.length === 1 && isFlat(fit.parts[0])) { b.h = r1(Math.max(2.5, fit.parts[0].p[0][0])); tally.flat++; return; }
    b.parts = fit.parts; pieces += fit.parts.length; tally.surveyed++;
  });
  log(`building shapes: ${tally.mapped} modelled in OSM, ${tally.surveyed} from the survey (${pieces} parts), ${tally.storeys} from mapped storeys (newer than the survey), ${tally.flat} with one flat roof, ${tally.plain} without a shape`);
  if (tally.newer.length) log(`  ${tally.newer.length} much lower in the survey than their mapped storeys, so newer: ${tally.newer.join(', ')}`);
  for (const b of buildings) delete b.tagged;
  for (const s of scales) log(`  ${s}`);
  if (unused.length) log(`  ${unused.length} mapped parts belong to no building drawn from here (${standing.size} are hand-built)`);
}
