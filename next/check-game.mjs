// Plays the game by itself: finds every sight, photographs it from a street nearby, and rides every delivery. node next/check-game.mjs
// Counts: sights that no street comes close enough to or that no street shows, deliveries without a way or that can't be finished, and gold times nobody could reach.
import { open } from './open.mjs';
const g = await open({ size: [960, 600], query: 'quality=low', whole: true }), p = g.page; let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
await p.evaluate(() => { Object.assign(LDN.ui.saved, { time: 'noon', rain: 0, season: 'summer', found: [], album: {}, medals: {}, best: {} }); LDN.A.weather(); LDN.A.traffic(0); LDN.ride(); LDN.hold(true); });
// ---- the sights
const S = await p.evaluate(async () => {
  const { SIGHTS } = await import('/src/game.js'), G = LDN.game, B = LDN.bike, T = LDN.streets, out = [];
  for (const s of SIGHTS) {
    LDN.ui.saved.season = s.id === 'canal' ? 'winter' : 'summer'; LDN.A.weather(); const spots = []; for (const i of T.grid.near(s.x, s.z, 320)) { const [e, x1, z1, x2, z2] = T.segs[i]; if (T.rank[e] > 7) continue; const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 15)); for (let k = 0; k <= n; k++) { const x = x1 + (x2 - x1) * k / n, z = z1 + (z2 - z1) * k / n; spots.push([Math.hypot(x - s.x, z - s.z), x, z, T.up[e]]); } }
    spots.sort((a, b) => a[0] - b[0]); const [d, x, z, up] = spots[0]; LDN.ui.saved.found = []; B.place(x, z, 0, up); for (let k = 0; k < 6; k++) { G.look = 0; LDN.step(1 / 30); } const found = LDN.ui.saved.found.includes(s.id);
    let from = null, best = 0, seen = 0; for (const [d, x, z, up] of spots.filter((_, i) => i % 3 === 0).slice(0, 90)) { B.place(x, z, Math.atan2(s.x - x, -(s.z - z)), up); LDN.step(1 / 60); const o = G.subjects(LDN.camera).find(q => q.id === s.id); if (o) { seen++; if (o.size > best) { best = o.size; from = [Math.round(x), Math.round(z), Math.round(d)]; } } }
    out.push([s.id, Math.round(d), s.r, found, seen, from]); await new Promise(r => setTimeout(r));
  } LDN.ui.saved.season = 'summer'; LDN.A.weather(); return out;
});
for (const [id, d, r, found, seen, from] of S) say(found && seen > 1, `${id}: a street ${d} m away (found from ${r} m)${found ? '' : ' NOT FOUND'}, in the picture from ${seen} places${from ? ', best at ' + from.slice(0, 2) + ', ' + from[2] + ' m away' : ''}`);
// ---- the deliveries, by a robot that follows the blue line, brisk but not flat out
const J = await p.evaluate(async () => {
  const { JOBS } = await import('/src/game.js'), G = LDN.game, B = LDN.bike, out = [];
  for (const j of JOBS) {
    LDN.A.job(j.id); LDN.fly = null; if (!G.job) { out.push([j.id, 'no start']); continue; } const J = G.job, len = J.len, par = J.par, way = G.route?.pts; if (!way) { out.push([j.id, 'no way']); continue; } let k = 0, t = 0, back = 0, slow = 0; const stuck = [], x0 = B.pos.x, z0 = B.pos.z;
    for (; t < 900 && G.job; t += 1 / 30) { const P = G.route.pts; if (P !== J.P) { J.P = P; k = 0; } while (k < P.length - 1 && Math.hypot(P[k][0] - B.pos.x, P[k][1] - B.pos.z) < 7) k++; const want = Math.atan2(P[k][0] - B.pos.x, -(P[k][1] - B.pos.z)), turn = Math.atan2(Math.sin(want - B.yaw), Math.cos(want - B.yaw)); LDN.K.left = turn < -.07; LDN.K.right = turn > .07; LDN.K.sprint = Math.abs(turn) < .5; LDN.K.go = Math.abs(turn) < .5 || Math.abs(B.v) < 3; LDN.K.brake = Math.abs(turn) > .9 && B.v > 4; LDN.step(1 / 30); slow = Math.abs(B.v) < .5 && t > 3 ? slow + 1 : 0; if (slow > 60) { back++; slow = 0; if (stuck.length < 3) stuck.push([Math.round(B.pos.x), Math.round(B.pos.z), B.pos.up ? 1 : 0]); LDN.act('recover'); } if (Math.round(t * 30) % 900 === 0) await new Promise(r => setTimeout(r)); }
    for (const q of ['go', 'sprint', 'left', 'right', 'brake']) LDN.K[q] = false; out.push([j.id, G.job ? 'not finished' : 'done', Math.round(len), par, Math.round(t), back, LDN.ui.saved.medals[j.id], [Math.round(x0), Math.round(z0)], stuck]); G.stop();
  } return out;
});
for (const [id, how, len, par, t, back, medal, at, where] of J) say(how === 'done' && back < 3 && t < par * 1.35, `${id}: ${how}, ${len} m from ${at} in ${t} s, gold ${par} s, medal ${medal}, stuck ${back} times${back ? ', first at ' + where.map(w => w.join(',')).join(' ') : ''}`);
for (const e of [...new Set(g.errors)].slice(0, 6)) console.log('ERROR', e.slice(0, 500)); console.log(bad + ' bad, ' + g.errors.length + ' errors'); await g.close(); process.exit(bad || g.errors.length ? 1 : 0);
