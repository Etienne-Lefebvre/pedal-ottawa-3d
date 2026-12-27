// Two searches over the finished map (next/data), without a browser: steps where a path or sidewalk crosses the edge of a bridge, and streets on the ground that a bridge's wall, ramp or pier stands in.
// node next/tools/edges.mjs [least step in metres]     tests/next-gates.test.mjs runs both
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { ride } from './node-ride.mjs'; import { SOURCE } from './path-rider.mjs';
const { GP, SP } = await ride('map.js'), { land } = await ride('land.js'), { readDecks, deckAt, levelAt, allDecks } = await ride('deck.js'), { Streets } = await ride('streets.js'); readDecks(GP);
const AREA = GP.head.area, inside = (x, z) => { let c = false; for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) { const [x0, z0] = AREA[j], [x1, z1] = AREA[i]; if (z1 > z !== z0 > z && x < (x0 - x1) * (z - z1) / (z0 - z1) + x1) c = !c; } return c; };

/** Every place where somebody on a path steps `least` metres or more up or down at the edge of a bridge, the highest first: { id, kind, x, z, d, onto, deck } */
export function edgeSteps(least = .08) {
  const D = JSON.parse(fs.readFileSync(SOURCE, 'utf8')), LINES = path.join(path.dirname(SOURCE), 'built/lines.json'), went = fs.existsSync(LINES) ? JSON.parse(fs.readFileSync(LINES, 'utf8')) : {}, low = new Set(GP.head.low || []), out = new Map();
  for (const w of D.ways) {
    if (went[w.id]) Object.assign(w, went[w.id]); if (!/^(cycleway|path|footway|pedestrian)$/.test(w.kind) || w.gate >= 0 || w.p.length < 2 || w.area) continue; const p = w.p;
    for (const q of [p, [...p].reverse()]) { let up = levelAt(...q[0], w.bridge && !low.has(w.id) ? 1 : 0), y = land(...q[0], up), was = deckAt(...q[0]);
      for (let k = 1; k < q.length; k++) { const [ax, az] = q[k - 1], dx = q[k][0] - ax, dz = q[k][1] - az, n = Math.max(1, Math.round(Math.hypot(dx, dz) / .1));
        for (let i = 1; i <= n; i++) { const x = ax + dx * i / n, z = az + dz * i / n, on = deckAt(x, z); up = levelAt(x, z, up); const v = land(x, z, up), d = v - y; if (!!on !== !!was && Math.abs(d) >= least && inside(x, z)) { const key = Math.round(x / 3) + ',' + Math.round(z / 3), o = out.get(key); if (!o || Math.abs(d) > Math.abs(o.d)) out.set(key, { id: w.id, kind: w.kind, x, z, d, onto: !!on, deck: allDecks()[(on || was) - 1].name }); } y = v; was = on; } } }
  }
  return [...out.values()].sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
}

/** Streets on the ground that a wall of a bridge stands in for 6 m or more: { x, z, wide, free, long } (how wide the street is, how much of that is free, over how many metres) */
export function blockedStreets() {
  const V = new Streets(SP, null, GP).levels[0], E = SP.get('edges'), L = SP.lines('edge'), cell = new Map(), spots = [], out = [];
  for (let i = 0; i < V.ns; i++) { const [a, b, c, d] = V.sw.subarray(i * 4, i * 4 + 4), n = Math.ceil(Math.hypot(c - a, d - b) * 2) || 1; for (let k = 0; k <= n; k++) { const x = a + (c - a) * k / n, z = b + (d - b) * k / n, key = Math.floor(x / 8) + ',' + Math.floor(z / 8); if (!cell.has(key)) cell.set(key, []); cell.get(key).push([x, z]); } }
  for (let e = 0; e < L.n; e++) { if (E[e * 8 + 6] === 1) continue; const p = L.of(e), hw = E[e * 8 + 5] / 20;
    for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], l = Math.hypot(dx, dz) || 1;
      for (let s = 0; s < l; s += 2) { const x = p[k - 2] + dx / l * s, z = p[k - 1] + dz / l * s; let left = -hw, right = hw; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [X, Z] of cell.get((Math.floor(x / 8) + a) + ',' + (Math.floor(z / 8) + b)) || []) { const t = ((X - x) * dx + (Z - z) * dz) / l, o = (-(X - x) * dz + (Z - z) * dx) / l; if (Math.abs(t) > 1 || Math.abs(o) > hw - .3) continue; if (o > 0) right = Math.min(right, o); else left = Math.max(left, o); } if (right - left < hw * 2 - .3 && inside(x, z)) spots.push([x, z, hw * 2, right - left, e]); } } }
  for (const [x, z, wide, free, e] of spots) { const o = out.find(q => q.e === e && Math.hypot(q.x - x, q.z - z) < 60); if (o) { o.long += 2; o.free = Math.min(o.free, free); } else out.push({ x, z, wide, free, long: 2, e }); }
  return out.filter(o => o.long >= 6).sort((a, b) => b.long - a.long);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const S = edgeSteps(+process.argv[2] || .08), B = blockedStreets(); console.log(S.length, 'steps at the edge of a bridge'); for (const o of S) console.log(`${o.d.toFixed(2).padStart(6)} m ${o.onto ? 'onto' : 'off '} ${o.deck} | ${o.kind} ${o.id} | ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
  console.log(B.length, 'streets with a wall of a bridge in them'); for (const o of B) console.log(`  ${Math.round(o.x)},${Math.round(o.z)}: ${o.free.toFixed(1)} of ${o.wide.toFixed(1)} m free, over ${o.long} m`);
}
