// Rides every bike path of the map in both directions, without a browser and without drawing anything: some 440 km in five seconds. Bridges, banks, parked cars, trees and heights come from next/data;
// what else is solid (buildings, fences, furniture) only the ride itself knows: next/check-paths.mjs asks it, and hands it over as `solids`. tests/next-paths.test.mjs rides without them.
import fs from 'node:fs'; import path from 'node:path'; import { CACHE } from './ours.mjs'; import { ride } from './node-ride.mjs';
export const SOURCE = path.join(CACHE, process.env.OTTAWA_MAP === 'small' ? 'next' : 'wide', 'ottawa.json');
const { GP, SP, MAP } = await ride('map.js'), { land } = await ride('land.js'), { readDecks, deckAt, rise, levelAt } = await ride('deck.js'), { Streets, Grid } = await ride('streets.js'), { openPack, part } = await ride('data.js'), { unpackTrees } = await ride('treelist.js'), { Parking } = await ride('parking.js');
const THIN = .25, SIDES = [.6, -.6, 1.1, -1.1, 1.7, -1.7, 2.3, -2.3];

/** solids: { levels: [{ walls: [x, z, x, z][], posts: [x, z, r][] }, the same for the bridges], all: whether the ride's own list was copied whole, with the bridges' walls first }. ids: only these ways. Gives back one line per ride: { id, name, where, back, length, done (%), jolt, steep, stuck: [x, z], why } */
export async function ridePaths({ solids = null, ids = null } = {}) {
  readDecks(GP); const S = new Streets(SP, null, GP), own = S.levels.map(V => V.ns);
  solids?.levels.forEach((l, up) => { for (const w of solids.all ? l.walls.slice(own[up]) : l.walls) S.wall(...w.slice(0, 4), up); for (const [x, z, r] of l.posts) S.levels[up].posts.add([x, z, r, 'post'], x - r, z - r, x + r, z + r); });
  if (!solids || solids.trees === false) for (const t of unpackTrees(SP)) S.levels[0].posts.add([t.x, t.z, THIN, 'tree'], t.x - THIN, t.z - THIN, t.x + THIN, t.z + THIN);
  const cars = Object.assign(Object.create(Parking.prototype), { s: S, boxes: new Grid(16), by: new Map(), cars: [[], [], [], []], bikes: [[], []], marks: [], shades: [], lamps: [], fleet: {} }); cars.lay(SP.head.rows || []);
  for (const [x, z] of MAP.head.blocks) { const s = part(await openPack(`./data/b/${x}_${z}.z`), 's'); cars.lots(s.get('stalls'), s.get('stallid')); }
  const D = JSON.parse(fs.readFileSync(SOURCE, 'utf8')), LINES = path.join(path.dirname(SOURCE), 'built/lines.json'), went = fs.existsSync(LINES) ? JSON.parse(fs.readFileSync(LINES, 'utf8')) : {}; for (const w of D.ways) if (went[w.id]) Object.assign(w, went[w.id]); /* (next/tools/pathways.py moved them) */ const low = new Set(GP.head.low || []), open = new Set(GP.head.open || []), isBridge = w => w.bridge && !low.has(w.id), A = GP.head.area, out = [];
  const inside = (x, z) => { let c = false, b = 1e9; for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const [x0, z0] = A[j], [x1, z1] = A[i], dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x0 + dx * t - x, z0 + dz * t - z)); if (z1 > z !== z0 > z && x < (x0 - x1) * (z - z1) / (z0 - z1) + x1) c = !c; } return c && b >= 6; };
  // which bridges a path crosses without meeting them in a point of the map: it has to stay below those
  const spans = new Grid(32), pieces = [], turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); for (const w of D.ways) if (isBridge(w)) for (let k = 1; k < w.p.length; k++) { spans.add(pieces.length, ...w.p[k - 1], ...w.p[k]); pieces.push([w.p[k - 1], w.p[k], w]); }
  // the 8 m of the next path before a bridge: does it lead up to the deck?
  const byNode = new Map(); for (const w of D.ways) if (/^(cycleway|path|footway|pedestrian)$/.test(w.kind) && !isBridge(w) && !w.tunnel && !w.area && w.p.length > 1) for (const n of new Set(w.n)) { if (!byNode.has(n)) byNode.set(n, []); byNode.get(n).push(w); }
  const before = (w, end) => { const n = w.n.at(end), p = w.p.at(end), q = w.p.at(end ? -2 : 1), u = [p[0] - q[0], p[1] - q[1]]; let best = null, most = .5; for (const o of byNode.get(n) || []) { const i = o.n.indexOf(n); for (const r of [o.p.slice(i), o.p.slice(0, i + 1).reverse()]) { if (r.length < 2) continue; const e = [r[1][0] - p[0], r[1][1] - p[1]], d = (e[0] * u[0] + e[1] * u[1]) / (Math.hypot(...e) * Math.hypot(...u) || 1); if (d > most) { most = d; best = r; } } } const out = []; if (best) for (let k = 1, s = 1; k < best.length && out.length < 8; k++) { const [ax, az] = best[k - 1], dx = best[k][0] - ax, dz = best[k][1] - az, l = Math.hypot(dx, dz) || 1e-6; for (; s <= l && out.length < 8; s++) out.push([ax + dx / l * s, az + dz / l * s]); s -= l; } return out; };
  const joints = new Set(D.ways.filter(isBridge).flatMap(w => [w.n[0], w.n.at(-1)]));
  for (const w of D.ways) {
    if (!/^(cycleway|path|footway|pedestrian)$/.test(w.kind) || w.gate >= 0 || w.area || w.p.length < 2 || ids && !ids.has(w.id)) continue; const P = [], beneath = [], mine = isBridge(w); let under = 0, over = 0;
    for (let k = 1; k < w.p.length; k++) {
      const [a, b] = [w.p[k - 1], w.p[k]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L)); for (let i = k > 1 ? 1 : 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (deckAt(x, z) && rise(x, z) > 1.5) mine ? over++ : under++; P.push([x, z]); }
      if (!mine) for (const i of new Set(spans.near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L / 2 + 1))) { const [c, d, o] = pieces[i]; if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0 && !w.n.some(v => o.n.includes(v))) { const t = turn(c, d, a) / (turn(c, d, a) - turn(c, d, b)); beneath.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
    }
    // (the map builder lets some bridges start a few metres earlier or later: a path begins where the bridge now does)
    if (!mine) { if (joints.has(w.n[0])) while (P.length && deckAt(...P[0])) P.shift(); if (joints.has(w.n.at(-1))) while (P.length && deckAt(...P.at(-1))) P.pop(); } else if (over) { while (P.length && !deckAt(...P[0])) P.shift(); while (P.length && !deckAt(...P.at(-1))) P.pop(); P.unshift(...before(w, 0).filter(q => !deckAt(...q)).reverse()); P.push(...before(w, -1).filter(q => !deckAt(...q))); }
    if (P.length < 8 || !P.every(p => inside(...p)) || w.tunnel && !under && !open.has(w.id) || /^(footway|pedestrian)$/.test(w.kind) && !under && !over) continue; const N = P.length, lvl = mine ? 1 : 0, tunnel = w.tunnel && !open.has(w.id);
    for (const back of [false, true]) {
      if (back) P.reverse(); const p = { x: P[0][0], z: P[0][1], up: 0 }; p.up = levelAt(p.x, p.z, mine && over ? 1 : 0); let at = 0, hit = 0, side = 0, tries = 0, since = 0, from = 0, wrong = null, first = null, last = null, slope = null, jolt = 0, steep = 0, where = null, steered = 0;
      for (let k = 0; k < N * 20 && at < N - 2; k++) {
        while (at < N - 1 && Math.hypot(P[at][0] - p.x, P[at][1] - p.z) < 2 + Math.abs(side)) at++; if (at > from + 4) { from = at; tries = 0; }
        let [x, z] = P[at]; if (side) { const q = P[Math.max(0, at - 1)], l = Math.hypot(x - q[0], z - q[1]) || 1; [x, z] = [x - (z - q[1]) / l * side, z + (x - q[0]) / l * side]; }
        const l = Math.hypot(x - p.x, z - p.z) || 1, ox = p.x, oz = p.z; p.x += (x - p.x) / l * .15; p.z += (z - p.z) / l * .15; S.resolve(p, .42) || S.bumpPosts(p, .3) || cars.bump(p, .3); p.up = levelAt(p.x, p.z, p.up); const m = Math.hypot(p.x - ox, p.z - oz);
        // whoever is stopped tries to pass on one side, then on the other, further and further out, and comes back to the middle later on
        if (m < .04) { if (++hit > 40) { if (at > (first?.[2] ?? -9)) first = [p.x, p.z, at]; if (tries >= SIDES.length) break; side = SIDES[tries++]; hit = 0; since = k; steered++; } } else if (side && k - since > 90) side = 0;
        const y = land(p.x, p.z, p.up); if (last !== null && m > .06) { const g = (y - last) / m; steep = Math.max(steep, Math.abs(g)); if (slope !== null && Math.abs(g - slope) > jolt) { jolt = Math.abs(g - slope); where = [p.x, p.z]; } slope = g; } last = y;
        if (!wrong && p.up && deckAt(p.x, p.z) && rise(p.x, p.z) > 1.5 && !mine && (tunnel || beneath.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 1.5))) wrong = [p.x, p.z]; if (!wrong && !p.up && lvl && deckAt(p.x, p.z) && rise(p.x, p.z) > 1.5) wrong = [p.x, p.z];
      }
      const done = at >= N - 4 ? 100 : Math.round(at / N * 100), why = new Set(); if (done < 97) { const V = S.on(p.up); for (const q of V.posts.near(p.x, p.z, 1)) if (Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + .4) why.add(q[3]); for (const i of new Set(V.solid.near(p.x, p.z, 1))) { const [a, b, c, d] = S.side(i, p.up), L = Math.hypot(c - a, d - b) || 1e-6, t = Math.max(0, Math.min(1, ((p.x - a) * (c - a) + (p.z - b) * (d - b)) / L / L)); if (Math.hypot(a + (c - a) * t - p.x, b + (d - b) * t - p.z) < .55) why.add(i < own[p.up ? 1 : 0] ? 'bridge or bank' : 'building, fence or furniture'); } if (cars.bump({ x: p.x, z: p.z }, .42)) why.add('parked car'); }
      const spot = q => q && [Math.round(q[0]), Math.round(q[1])]; out.push({ id: w.id, name: w.name || w.kind, where: over ? 'over' : under ? 'under' : '', back, length: N, done, jolt: Math.round(jolt * 100), steep: Math.round(steep * 100), stuck: done < 97 ? spot([p.x, p.z]) : null, wrong: spot(wrong), rough: spot(where), steered, why: [...why] });
    }
  }
  return out;
}
export const line = r => `  ${r.where.padEnd(5)} ${r.name} ${r.id}${r.back ? ' (back)' : ''} | ${r.length} m, got to ${r.done} %${r.stuck ? ' at ' + r.stuck.join() + ', ' + (r.why.join(' and ') || 'nothing solid') : ''}${r.wrong ? ', on the wrong level at ' + r.wrong.join() : ''} | jolt ${r.jolt} %, steepest ${r.steep} %${r.rough ? ' at ' + r.rough.join() : ''}`;
export function report(out, most = 25) {
  const bad = out.filter(r => r.done < 97 || r.wrong), rough = out.filter(r => r.jolt > 25 && !bad.includes(r)).sort((a, b) => b.jolt - a.jolt); console.log(out.length, 'rides,', (out.reduce((s, r) => s + r.length, 0) / 1000).toFixed(1), 'km,', out.filter(r => r.steered && !bad.includes(r)).length, 'had to steer round something');
  console.log(new Set(bad.map(r => r.id)).size, "paths can't be ridden to the end"); bad.forEach(r => console.log(line(r))); console.log(rough.length, 'rides with a jolt of more than 25 %'); rough.slice(0, most).forEach(r => console.log(line(r))); return bad;
}
