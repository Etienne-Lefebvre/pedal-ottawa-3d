// Does the traffic of Highway 417 flow? At a few places beside it: how many cars, how fast, whether any drive into one another, jump or get stuck, and whether they come and go by the ramps.
//   node next/check-highway.mjs [seconds at each place, 60] [x,z ...]
import { open } from './open.mjs';
const [sec = 60, ...where] = process.argv.slice(2), PLACES = where.length ? where.map(p => p.split(',').map(Number)) : [[-738, 1730], [66, 1288], [592, 984], [1420, 640], [2780, 440], [-1330, 1900], [-2690, 2590]];
const g = await open({ size: [640, 360] }); let bad = 0;
for (const [x, z] of PLACES) {
  const r = await g.page.evaluate(async ([x, z, sec]) => {
    await LDN.around(x, z, 300); LDN.go(x, z, 0); const T = LDN.traffic, W = T.way; T.clear(); LDN.step(.1); if (!W.live) return null;
    const o = { most: 0, n: 0, v: 0, still: 0, deep: [], jumps: [], stuck: [], ons: 0, offs: 0, onto: 0, lanes: 0, ramp: 0, guests: 0, kinds: {} }, was = new Map(), take = W.take, put = T.put; W.take = function (...a) { const q = take.apply(this, a); if (q && this.live) o.ons++; return q; }; T.put = function (id, e, s, d, m) { const q = put.call(this, id, e, s, d, m); if (q && m?.joins) o.offs++; return q; };
    const box = v => { const s = Math.sin(v.yaw), c = -Math.cos(v.yaw); return [v.x, v.z, s, c, v.T.L / 2, v.T.w]; }, meet = (a, b) => { let m = 9; for (const [p, q] of [[a, b], [b, a]]) { const dx = q[0] - p[0], dz = q[1] - p[1], c = Math.abs(p[2] * q[2] + p[3] * q[3]), s = Math.abs(p[2] * q[3] - p[3] * q[2]); m = Math.min(m, p[4] + q[4] * c + q[5] * s - Math.abs(dx * p[2] + dz * p[3]), p[5] + q[4] * s + q[5] * c - Math.abs(dz * p[2] - dx * p[3])); } return m; };
    let k = 0; const pairs = new Set();
    LDN.step(sec, 1 / 30, () => { const V = W.v; o.most = Math.max(o.most, V.length); for (const v of V) { const p = was.get(v); if (p) { const d = Math.hypot(v.x - p[0], v.z - p[1]), turn = Math.abs(Math.atan2(Math.sin(v.yaw - p[3]), Math.cos(v.yaw - p[3]))); if (d > v.v / 30 + .35 || turn > .12) o.jumps.push([p[2], v.path ? 'curve' : v.M ? 'lanes' : 'ramp ' + v.r.id, v.x.toFixed(0), v.z.toFixed(0), d.toFixed(2), turn.toFixed(2)].join(' ')); } was.set(v, [v.x, v.z, v.path ? 'curve' : v.M ? 'lanes' : 'ramp ' + v.r.id, v.yaw]); if (v.wait > 45 && !v.told) { v.told = 1; o.stuck.push([v.path ? 'curve' : v.M ? 'lanes' : 'ramp ' + v.r.id, v.x.toFixed(0), v.z.toFixed(0), v.T.id].join(' ')); } }
      if (k++ % 6) return; for (const v of V) { o.kinds[v.T.id] = (o.kinds[v.T.id] || 0) + 1; if (v.M) { o.n++; o.v += v.v; if (v.v < 1) o.still++; } else if (v.r) o.ramp++; } o.guests += W.guests.length;
      for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const a = V[i], b = V[j]; if (a.up !== b.up || Math.abs(a.x - b.x) > 24 || Math.abs(a.z - b.z) > 24) continue; const m = meet(box(a), box(b)); if (m > .15) { a.key ??= ++W.k; b.key ??= ++W.k; const key = a.key + ' ' + b.key; if (!pairs.has(key)) { pairs.add(key); const w = v => (v.path ? 'curve' : v.M ? 'lane ' + v.j : 'ramp ' + v.r.id) + ' ' + v.v.toFixed(0) + ' m/s'; o.deep.push([m.toFixed(1), 'm', w(a), '/', w(b), a.x.toFixed(0), a.z.toFixed(0)].join(' ')); } } }
    }); W.take = take; T.put = put; o.steps = Math.ceil(k / 6); return o; }, [x, z, +sec]);
  if (!r) { console.log(`${x},${z}: out of sight of the highway`); continue; }
  bad += r.deep.length + r.jumps.length + r.stuck.length; const kinds = Object.entries(r.kinds).map(([k, n]) => k + ' ' + (n / r.steps).toFixed(1)).join(', ');
  console.log(`${x},${z}: up to ${r.most} cars, ${(r.n / r.steps).toFixed(0)} in the lanes at ${(r.v / r.n * 3.6).toFixed(0)} km/h (${(r.still / r.steps).toFixed(1)} standing), ${(r.ramp / r.steps).toFixed(1)} on ramps, ${(r.guests / r.steps).toFixed(1)} near the streets; ${r.ons} came from the streets, ${r.offs} left to them; ${kinds}`);
  for (const [t, L] of [['into one another', r.deep], ['jumps', r.jumps], ['stuck', r.stuck]]) if (L.length) console.log(`   ${t}: ${L.length}: ${L.slice(0, 6).join(' | ')}`);
}
console.log(g.errors.length, 'errors', g.errors.slice(0, 3)); await g.close(); process.exit(g.errors.length || bad ? 1 : 0);
