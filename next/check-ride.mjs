// A robot rides every street, on the lane at the curb and near the middle, and reports what stands in the way: node next/check-ride.mjs
// It also looks where cars drive. Only things and walls that are solid in the game count.
import { open } from './open.mjs';
const g = await open({ size: [640, 360], whole: true }), R = await g.page.evaluate(() => {
  const S = LDN.streets, [X0, Z0, X1, Z1] = LDN.ground.bounds, hits = [], o = {}; let km = 0, spots = 0;
  const what = (x, z) => { let best = '', bd = 1.2; for (const [k, L] of Object.entries(LDN.props.L)) if (Array.isArray(L)) for (const q of L) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = k; } } for (const [k, L] of Object.entries(LDN.props.K)) if (Array.isArray(L)) for (const q of L) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = k; } } return best || 'post'; };
  for (let e = 0; e < S.n; e++) { const [n, lw] = S.ways(e), hw = S.w[e] / 2, lanes = new Set(); if (S.rank[e] > 7) lanes.add(0); else for (const side of S.one[e] ? [1] : [1, -1]) { lanes.add(side * Math.max(.6, hw - .9)); for (let i = 0; i < n; i++) lanes.add(S.one[e] ? (i - (n - 1) / 2) * lw : side * (n === 1 ? Math.min(2.7, Math.max(1.3, S.w[e] / 4)) : (i + .5) * lw)); }
    km += S.len[e] / 1000; for (const off of lanes) for (let s = 1; s < S.len[e] - 1; s += 1) { S.at(e, s, o); const x = o.x - o.dz * off, z = o.z + o.dx * off; if (x < X0 + 8 || x > X1 - 8 || z < Z0 + 8 || z > Z1 - 8) continue; spots++; const up = S.up[e], p = { x, z, up }, w = S.resolve(p, .38), b = S.bumpPosts({ x, z, up }, .38); if (!w && !b) continue; const kind = w ? 'wall' : what(x, z); hits.push([S.rank[e], kind, S.names[S.name[e] - 1] || '-', Math.round(x), Math.round(z), +off.toFixed(1)]); } }
  return { km, spots, hits }; });
console.log(`${R.km.toFixed(1)} km of streets, ${R.spots} places, something in the way at ${R.hits.length}`); const by = {}, seen = [];
for (const h of R.hits) { const k = (h[0] < 7 ? 'street ' : h[0] < 8 ? 'lane ' : 'path ') + h[1]; by[k] = (by[k] || 0) + 1; if (h[0] !== 7 && !seen.some(q => q[1] === h[1] && Math.hypot(q[3] - h[3], q[4] - h[4]) < 6)) seen.push(h); } console.log(by);
console.log(seen.length + ' separate things on streets and paths (rank from 8):\n' + seen.slice(0, 120).map(h => h.join(' ')).join('\n')); console.log(g.errors.length, 'errors'); await g.close(); process.exit(0);
