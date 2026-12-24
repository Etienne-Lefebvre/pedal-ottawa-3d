// tools/check-objects.mjs
// Looks for things that float, are buried, or stand inside something else, in the finished city as the browser builds it.
//
//   npm run check:objects                 # what is new since the last accepted list (tools/known-objects.json); fails if any
//   npm run check:objects -- --all        # everything it finds, the known ones too
//   npm run check:objects -- --all --near=0,0,300 --long   # only within 300 m of a place, every one of them
//   npm run check:objects -- --accept     # remember what it finds now as known (after looking at it)
//
// It opens the ride in a test browser (tools/open-ride.mjs). What it can't see: whether something looks right, only whether it touches the
// ground or its neighbours. It works with boxes around things and the triangles of the big ones, so it misses small gaps.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openRide, options } from './open-ride.mjs';

const KNOWN = path.join(ROOT, 'tools', 'known-objects.json'), args = options();

/** Runs in the page */
async function inspect() {
  const at = (f) => new URL(`js/${f}`, location.href).href;
  const { surfaceHeight } = await import(at('terrain.js')), { CITY_DATA } = await import(at('ottawa-geodata.js'));
  const s = __slopottawa, found = [], round = (n) => Math.round(n * 10) / 10;
  s.scene.updateMatrixWorld(true);

  // --- Every separate thing: an instance, or a connected piece of a joined mesh: its box, where from, and its corners ---
  const things = [], triangles = []; // triangles: of the big things [ax … cz], by thing
  const colour = (m) => { const c = (Array.isArray(m) ? m[0] : m)?.color; return c ? '#' + c.getHexString() : ''; };
  const roots = ['GenevaCityGrid', 'Quays', 'GenevaLandmarks', 'GenevaCityBlocks', 'GenevaStreetDetails', 'BikeLaneSeparators'].map((n) => s.scene.getObjectByName(n)).filter(Boolean);
  const trees = [];
  // Points along the edges of a thing's triangles, half a metre apart (a chimney goes into a roof between its corners)
  const along = (l) => {
    const out = [], seen = new Set(), spots = 90; let total = 0;
    for (let k = 0; k < l.length; k += 9) for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) total += Math.hypot(l[k + p] - l[k + q], l[k + p + 1] - l[k + q + 1], l[k + p + 2] - l[k + q + 2]);
    const step = Math.max(0.5, total / 2 / spots);
    for (let k = 0; k < l.length; k += 9) for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) {
      const n = Math.max(1, Math.ceil(Math.hypot(l[k + p] - l[k + q], l[k + p + 1] - l[k + q + 1], l[k + p + 2] - l[k + q + 2]) / step));
      for (let i = 0; i <= n; i++) { const u = i / n, x = l[k + p] + (l[k + q] - l[k + p]) * u, y = l[k + p + 1] + (l[k + q + 1] - l[k + p + 1]) * u, z = l[k + p + 2] + (l[k + q + 2] - l[k + p + 2]) * u, key = `${Math.round(x * 5)},${Math.round(y * 5)},${Math.round(z * 5)}`; if (!seen.has(key)) { seen.add(key); out.push(x, y, z); } }
    }
    return Float32Array.from(out);
  };
  const add = (pts, root, mesh, tris) => {
    const t = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity, root: root.name, mesh: mesh.name, colour: colour(mesh.material), instance: !!mesh.isInstancedMesh };
    for (let i = 0; i < pts.length; i += 3) { t.x0 = Math.min(t.x0, pts[i]); t.x1 = Math.max(t.x1, pts[i]); t.y0 = Math.min(t.y0, pts[i + 1]); t.y1 = Math.max(t.y1, pts[i + 1]); t.z0 = Math.min(t.z0, pts[i + 2]); t.z1 = Math.max(t.z1, pts[i + 2]); }
    t.big = Math.max(t.x1 - t.x0, t.y1 - t.y0, t.z1 - t.z0) > 4;
    let low = 0; for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] < pts[low + 1]) low = i;
    t.low = [pts[low], pts[low + 1], pts[low + 2]];
    t.onGround = t.low[1] <= surfaceHeight(t.low[0], t.low[2], t.low[1]) + 0.3;
    if (t.big || !t.onGround) { const l = tris(); if (t.big) triangles[things.length] = l; if (!t.onGround) t.pts = along(l); }
    things.push(t);
  };
  for (const root of roots) root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    if (/^Trees_farShadow/.test(o.name)) { const e = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) trees.push([e[i * 16 + 12], e[i * 16 + 13], e[i * 16 + 14]]); return; }
    if (o.userData.shadowProxy || !(o.layers.mask & 1 || o.layers.mask & 16) || /^terrain /.test(o.name) || /^(Trees_|FireEscapes|Grass )/.test(o.name) || o.parent?.name?.startsWith('TreeCell')) return;
    if (/Water/.test(o.material?.name || '')) return;
    const p = o.geometry.attributes.position, index = o.geometry.index?.array, n = index ? index.length : p.count, w = o.matrixWorld.elements;
    if (!p.array.length) return;
    const put = (m, x, y, z, out, k) => { out[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; out[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; out[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; };
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array, m = new Float64Array(16), corners = new Map();
      for (let i = 0; i < p.count; i++) corners.set(`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, i);
      const ids = [...corners.values()];
      for (let i = 0; i < o.count; i++) {
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[c * 4 + r] = w[r] * a[i * 16 + c * 4] + w[4 + r] * a[i * 16 + c * 4 + 1] + w[8 + r] * a[i * 16 + c * 4 + 2] + w[12 + r] * a[i * 16 + c * 4 + 3];
        const pts = new Float32Array(ids.length * 3); ids.forEach((id, k) => put(m, p.getX(id), p.getY(id), p.getZ(id), pts, k * 3));
        const size = Math.max(Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]), Math.hypot(a[i * 16 + 4], a[i * 16 + 5], a[i * 16 + 6]), Math.hypot(a[i * 16 + 8], a[i * 16 + 9], a[i * 16 + 10]));
        if (size < 1e-4) continue; // (an unused place)
        const M = m.slice();
        add(pts, root, o, () => { const l = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const id = index ? index[k] : k; put(M, p.getX(id), p.getY(id), p.getZ(id), l, k * 3); } return l; });
      }
      return;
    }
    // a joined mesh: its pieces share corners (to the millimetre)
    const world = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) put(w, p.getX(i), p.getY(i), p.getZ(i), world, i * 3);
    // (the ground itself, laid on the terrain, is what the rest stands on)
    let laid = 0, tried = 0; for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 400))) { tried++; if (Math.abs(world[i * 3 + 1] - surfaceHeight(world[i * 3], world[i * 3 + 2], world[i * 3 + 1])) < 0.4) laid++; }
    if (laid > tried * 0.9) return;
    const same = new Map(), of = new Int32Array(p.count);
    for (let i = 0; i < p.count; i++) { const key = Math.round(world[i * 3] * 1000) * 1e14 + Math.round(world[i * 3 + 1] * 1000) * 1e7 + Math.round(world[i * 3 + 2] * 1000); const k = same.get(key); if (k === undefined) { same.set(key, i); of[i] = i; } else of[i] = k; }
    const top = (i) => { while (of[i] !== i) { of[i] = of[of[i]]; i = of[i]; } return i; };
    for (let k = 0; k < n; k += 3) { const a = top(index ? index[k] : k), b = top(index ? index[k + 1] : k + 1), c = top(index ? index[k + 2] : k + 2); of[b] = a; of[top(c)] = a; }
    const pieces = new Map();
    for (let k = 0; k < n; k += 3) { const r = top(index ? index[k] : k); let l = pieces.get(r); if (!l) pieces.set(r, l = []); for (let j = 0; j < 3; j++) { const id = (index ? index[k + j] : k + j) * 3; l.push(world[id], world[id + 1], world[id + 2]); } }
    for (const [k, l] of pieces) { const f = Float32Array.from(l); pieces.set(k, null); add(f, root, o, () => f); }
  });

  // --- Floating: neither on the ground nor joined, through its neighbours, to something that is ---
  const CELL = 4, near = new Map(), TOUCH = 0.12;
  const cells = (t, fn) => { for (let i = Math.floor((t.x0 - TOUCH) / CELL); i <= Math.floor((t.x1 + TOUCH) / CELL); i++) for (let j = Math.floor((t.z0 - TOUCH) / CELL); j <= Math.floor((t.z1 + TOUCH) / CELL); j++) fn(i * 100003 + j); };
  things.forEach((t, i) => {
    if (!t.big) { cells(t, (k) => { let c = near.get(k); if (!c) near.set(k, c = { small: [], tris: [] }); c.small.push(i); }); return; }
    const l = triangles[i];
    for (let k = 0; k < l.length; k += 9) {
      const b = { x0: Math.min(l[k], l[k + 3], l[k + 6]), x1: Math.max(l[k], l[k + 3], l[k + 6]), z0: Math.min(l[k + 2], l[k + 5], l[k + 8]), z1: Math.max(l[k + 2], l[k + 5], l[k + 8]) };
      cells(b, (q) => { let c = near.get(q); if (!c) near.set(q, c = { small: [], tris: [] }); c.tris.push(i, k); });
    }
  });
  const group = things.map((_, i) => i), head = (i) => { while (group[i] !== i) { group[i] = group[group[i]]; i = group[i]; } return i; };
  // squared distance from a point to a triangle (Ericson)
  const reach = (px, py, pz, l, k) => {
    const ax = l[k], ay = l[k + 1], az = l[k + 2], abx = l[k + 3] - ax, aby = l[k + 4] - ay, abz = l[k + 5] - az, acx = l[k + 6] - ax, acy = l[k + 7] - ay, acz = l[k + 8] - az;
    const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let v, w;
    if (d1 <= 0 && d2 <= 0) { v = 0; w = 0; } else {
      const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
      const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3 || 1); w = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; }
      else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6 || 1); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); v = 1 - w; } else { const den = 1 / (va + vb + vc || 1); v = vb * den; w = vc * den; }
    }
    const dx = apx - abx * v - acx * w, dy = apy - aby * v - acy * w, dz = apz - abz * v - acz * w;
    return dx * dx + dy * dy + dz * dz;
  };
  // (a tree counts from its foot: it may stand on a terrace, a roof garden or a planter)
  for (const [x, y, z] of trees) { const pts = Float32Array.of(x, y - 0.1, z, x, y + 0.2, z, x + 0.25, y, z, x - 0.25, y, z, x, y, z + 0.25, x, y, z - 0.25), t = { x0: x - 0.25, x1: x + 0.25, y0: y - 0.1, y1: y + 0.2, z0: z - 0.25, z1: z + 0.25, root: 'tree', mesh: '', colour: '', instance: true, big: false, pts, low: [x, y, z], onGround: y <= surfaceHeight(x, z, y) + 0.5 }; const i = things.push(t) - 1; cells(t, (k) => { let c = near.get(k); if (!c) near.set(k, c = { small: [], tris: [] }); c.small.push(i); }); }
  const grounded = things.map((t) => t.onGround);
  const seen = new Int32Array(things.length).fill(-1);
  things.forEach((t, i) => cells(t, (q) => {
    const c = near.get(q); if (!c) return;
    if (!t.big) for (const j of c.small) if (j > i && seen[j] !== i) { seen[j] = i; const o = things[j]; if (o.x0 < t.x1 + TOUCH && o.x1 > t.x0 - TOUCH && o.y0 < t.y1 + TOUCH && o.y1 > t.y0 - TOUCH && o.z0 < t.z1 + TOUCH && o.z1 > t.z0 - TOUCH) group[head(j)] = head(i); }
    for (let k = 0; k < c.tris.length; k += 2) {
      const j = c.tris[k], l = triangles[j], a = c.tris[k + 1];
      if (j === i || !t.pts || head(j) === head(i)) continue;
      if (Math.min(l[a + 1], l[a + 4], l[a + 7]) > t.y1 + TOUCH || Math.max(l[a + 1], l[a + 4], l[a + 7]) < t.y0 - TOUCH) continue;
      if (Math.min(l[a], l[a + 3], l[a + 6]) > t.x1 + TOUCH || Math.max(l[a], l[a + 3], l[a + 6]) < t.x0 - TOUCH || Math.min(l[a + 2], l[a + 5], l[a + 8]) > t.z1 + TOUCH || Math.max(l[a + 2], l[a + 5], l[a + 8]) < t.z0 - TOUCH) continue;
      let hit = false;
      for (let e = 0; e < t.pts.length && !hit; e += 3) hit = reach(t.pts[e], t.pts[e + 1], t.pts[e + 2], l, a) < 0.09;
      if (!hit && !t.big) hit = reach((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, (t.z0 + t.z1) / 2, l, a) < 0.09;
      if (hit) group[head(j)] = head(i);
    }
  }));
  const held = new Set(); things.forEach((t, i) => { if (grounded[i]) held.add(head(i)); });
  const loose = new Map();
  things.forEach((t, i) => { const h = head(i); if (held.has(h)) return; let l = loose.get(h); if (!l) loose.set(h, l = []); l.push(t); });
  const what = (t) => t.root === 'tree' ? 'tree' : `${t.root.replace('Geneva', '')}${t.mesh ? ' ' + t.mesh : ''} ${round(t.x1 - t.x0)}×${round(t.y1 - t.y0)}×${round(t.z1 - t.z0)} m ${t.colour}`.trim();
  for (const l of loose.values()) {
    const low = l.reduce((a, b) => (a.y0 < b.y0 ? a : b)), x = (low.x0 + low.x1) / 2, z = (low.z0 + low.z1) / 2, gap = low.low[1] - surfaceHeight(low.low[0], low.low[2], low.low[1]);
    found.push({ kind: 'floating', x, z, what: what(low), note: `${gap.toFixed(1)} m above the ground, ${l.length} piece${l.length > 1 ? 's' : ''}` });
  }

  // --- Buried: its top is under the ground ---
  for (const t of things) {
    if (!t.instance || t.root === 'GenevaCityBlocks' || t.root === 'tree' || t.y1 - t.y0 < 0.15) continue; // (a building's plinth goes down into a slope on purpose)
    const x = (t.x0 + t.x1) / 2, z = (t.z0 + t.z1) / 2, g = surfaceHeight(x, z, t.y1);
    if (t.y1 < g - 0.05) found.push({ kind: 'buried', x, z, what: what(t), note: `its top is ${(g - t.y1).toFixed(1)} m under the ground` });
  }
  for (const [x, y, z] of trees) { const off = surfaceHeight(x, z, y) - y; if (off > 0.5) found.push({ kind: 'buried', x, z, what: 'tree', note: `its foot is ${off.toFixed(1)} m under the ground` }); }

  // --- Standing inside a building, or on the lanes ---
  const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const B = 40, houses = new Map(), lanes = new Map(), put = (m, x0, x1, z0, z1, v) => { for (let i = Math.floor(x0 / B); i <= Math.floor(x1 / B); i++) for (let j = Math.floor(z0 / B); j <= Math.floor(z1 / B); j++) { const k = i * 100003 + j; if (!m.has(k)) m.set(k, []); m.get(k).push(v); } };
  const box = (r) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); b = Math.max(b, r[i]); c = Math.min(c, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; };
  for (const b of CITY_DATA.buildings) put(houses, ...box(b.ring), b);
  for (const r of CITY_DATA.roads) if (!r.bridge && !r.tunnel && /^(trunk|primary|secondary|tertiary|residential|unclassified|living_street)/.test(r.kind)) for (let i = 0; i + 3 < r.pts.length; i += 2) { const [ax, az, bx, bz] = r.pts.slice(i, i + 4), h = r.width / 2; put(lanes, Math.min(ax, bx) - h, Math.max(ax, bx) + h, Math.min(az, bz) - h, Math.max(az, bz) + h, { ax, az, bx, bz, half: h, name: r.name }); }
  const cell = (m, x, z) => m.get(Math.floor(x / B) * 100003 + Math.floor(z / B)) || [];
  const standing = [...trees.map(([x, , z]) => ({ x, z, what: 'tree' })), ...things.filter((t, i) => t.instance && grounded[i] && !['tree', 'GenevaCityBlocks', 'BikeLaneSeparators'].includes(t.root) && t.y1 - t.y0 > 0.4 && Math.max(t.x1 - t.x0, t.z1 - t.z0) < 4).map((t) => ({ x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2, what: what(t) }))];
  for (const t of standing) {
    const b = cell(houses, t.x, t.z).find((b) => inside(t.x, t.z, b.ring) && !(b.holes || []).some((h) => inside(t.x, t.z, h.ring || h)));
    if (b) found.push({ kind: 'in a building', ...t, note: b.name || b.id });
    const r = cell(lanes, t.x, t.z).find((r) => { const dx = r.bx - r.ax, dz = r.bz - r.az, u = Math.max(0, Math.min(1, ((t.x - r.ax) * dx + (t.z - r.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(r.ax + u * dx - t.x, r.az + u * dz - t.z) < r.half - 0.6; });
    if (r) found.push({ kind: 'on the road', ...t, note: r.name || 'a street without a name' });
  }

  // --- Two buildings in the same place: the share of the smaller one that lies in the other (points 1.5 m apart) ---
  const pairs = new Set();
  for (const a of CITY_DATA.buildings) {
    const [x0, x1, z0, z1] = box(a.ring), step = Math.max(1.5, Math.sqrt(((x1 - x0) * (z1 - z0)) / 600)), hits = new Map(); let n = 0;
    for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) { if (!inside(x, z, a.ring)) continue; n++; for (const b of cell(houses, x, z)) if (b !== a && inside(x, z, b.ring) && !(b.holes || []).some((h) => inside(x, z, h.ring || h))) hits.set(b, (hits.get(b) || 0) + 1); }
    for (const [b, k] of hits) { const id = [a.id, b.id].sort().join(' '), area = k * step * step; if (area < 15 || k / n < 0.1 || pairs.has(id)) continue; pairs.add(id); found.push({ kind: 'two buildings', x: (x0 + x1) / 2, z: (z0 + z1) / 2, what: id, note: `${Math.round(area)} m² in common` }); }
  }
  return { found: found.map((f) => ({ ...f, x: Math.round(f.x), z: Math.round(f.z) })), things: things.length, trees: trees.length };
}

// (the shapes' arrays are kept for once: js/geometry-memory.js lets go of them as soon as the city is drawn)
const keep = (text) => {
  const from = 'export function releaseUploaded(';
  if (!text.includes(from)) throw new Error('js/geometry-memory.js has changed: update tools/check-objects.mjs');
  return text.replace(from, 'export const releaseUploaded = () => () => ({ bytes: 0, waiting: 0 });\nfunction unused(');
};
const ride = await openRide({ url: args.url, size: [480, 270], query: 'quality=high&ssr=0&bloom=0&msaa=0&res=0.5', edit: { 'js/geometry-memory.js': keep } });
let result;
try { result = await ride.page.evaluate(inspect); } finally { await ride.close(); }

const { found, things, trees } = result, key = (f) => `${f.kind} | ${f.what} | ${f.x}, ${f.z}`;
console.log(`looked at ${things} things and ${trees} trees`);
const known = new Set(fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')).known : []);
const fresh = found.filter((f) => !known.has(key(f))), [nx, nz, reach] = String(args.near || '0,0,Infinity').split(',').map(Number);
const show = (args.all || args.accept ? found : fresh).filter((f) => Math.hypot(f.x - nx, f.z - nz) <= reach);
for (const kind of [...new Set(show.map((f) => f.kind))]) {
  const l = show.filter((f) => f.kind === kind), kinds = new Map();
  for (const f of l) { const k = f.what.replace(/ [\d.]+×[\d.]+×[\d.]+ m/, ''); kinds.set(k, [...(kinds.get(k) || []), f]); }
  console.log(`\n${kind}: ${l.length}`);
  for (const [, k] of [...kinds].sort((a, b) => b[1].length - a[1].length).slice(0, args.long ? 1000 : 25)) console.log(`  ${String(k.length).padStart(4)} × ${k[0].what}: ${k.slice(0, args.long ? 1000 : 3).map((f) => `(${f.x}, ${f.z}) ${f.note}`).join('; ')}`);
}
if (args.accept) { fs.writeFileSync(KNOWN, JSON.stringify({ about: 'What tools/check-objects.mjs finds and is known: kind | what | x, z. Written by --accept.', known: found.map(key).sort() }, null, 1) + '\n'); console.log(`\n${found.length} remembered as known`); }
else { console.log(`\n${found.length} found, ${found.length - fresh.length} of them known, ${fresh.length} new`); if (fresh.length) process.exitCode = 1; }
