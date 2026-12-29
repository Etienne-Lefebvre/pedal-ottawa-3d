// The names of the streets on the city map (next/src/map-names.js): what they say, and that they lie on their streets and not on each other
import test from 'node:test'; import assert from 'node:assert/strict';

const load = async () => { const { ride } = await import('../next/tools/node-ride.mjs'), { SP } = await ride('map.js'), names = await ride('map-names.js'), E = SP.get('edges'), pts = SP.lines('edge'), n = E.length / 8, S = { n, pts, names: SP.head.names, a: [], b: [], name: [], rank: [], len: [] };
  for (let e = 0; e < n; e++) { [S.a[e], S.b[e], S.name[e], S.rank[e]] = E.subarray(e * 8, e * 8 + 4); const p = pts.of(e); let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); S.len[e] = l; } return { S, ...names }; };
const W = await load().catch(e => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; }), there = W ? {} : { skip: 'the engine is not on this computer' };
/** The city from above, h metres high, without the camera's tilt */
const view = (x, z, h, w = 1600, tall = 900) => { const k = tall / (2 * h * Math.tan(23 * Math.PI / 180)); return { to: (a, b) => [(a - x) * k + w / 2, (b - z) * k + tall / 2], k, w, h: tall, text: W.short, size: r => r < 3 ? 14 : 12, measure: t => t.length * .46, gap: 380, back: (a, b) => [(a - w / 2) / k + x, (b - tall / 2) / k + z] }; };

test('names are shortened as maps do it, in both languages', there, () => {
  for (const [name, short, core] of [['Bank Street', 'Bank St', 'Bank'], ['Laurier Avenue West', 'Laurier Ave W', 'Laurier'], ['Avenue Road', 'Avenue Rd', 'Avenue Rd'], ['Queen Elizabeth Driveway', 'Queen Elizabeth Driveway', 'Queen Elizabeth'], ['Kichi Zībī Parkway', 'Kichi Zībī Pkwy', 'Kichi Zībī'], ['Rue Montcalm', 'Rue Montcalm', 'Montcalm'], ['Boulevard des Allumettières', 'Boul. des Allumettières', 'Allumettières'],
    ['avenue Laurier Ouest', 'av. Laurier O.', 'Laurier'], ['rue Bank', 'rue Bank', 'Bank'], ['promenade Kichi Zībī', 'prom. Kichi Zībī', 'Kichi Zībī'], ['chemin de la Montagne', 'ch. de la Montagne', 'Montagne'], ['Broadway', 'Broadway', 'Broadway'], ['avenue Park', 'av. Park', 'Park'], ['rue Dufferin', 'rue Dufferin', 'Dufferin'], ['chemin de l’Île', 'ch. de l’Île', 'Île'], ['The Driveway', 'The Driveway', 'The Driveway']]) { assert.equal(W.short(name), short); assert.equal(W.core(name), core); }
});
test('every street with a name is in a row, whole and once', there, () => {
  const R = W.chains(W.S), of = new Map(), is = new Map(); for (const r of R) of.set(r.name, (of.get(r.name) || 0) + r.L); for (let e = 0; e < W.S.n; e++) if (W.S.name[e] && W.S.rank[e] < 7) { const n = W.S.names[W.S.name[e] - 1]; is.set(n, (is.get(n) || 0) + W.S.len[e]); }
  assert.equal(of.size, is.size); for (const [n, l] of is) assert.ok(Math.abs(of.get(n) - l) < 3 + l * .01, `${n}: ${of.get(n)} of ${l} m`); const bank = R.filter(r => r.name === 'Bank Street').sort((a, b) => b.L - a.L)[0]; assert.ok(bank.L > 3000, 'Bank Street is in pieces: ' + bank.L);
});
test('names lie on their streets, apart from each other, and stay when the map moves', there, () => {
  const N = new W.Names(W.S); for (const [x, z, h, least] of [[0, 0, 600, 12], [0, 0, 1500, 50], [0, 0, 4000, 15], [2500, 500, 1200, 10], [-2500, -1500, 1500, 30]]) {
    const v = view(x, z, h), L = N.put(v), dots = []; assert.ok(L.length >= least, `${h} m up at ${x},${z}: only ${L.length} names`);
    for (const l of L) { const w = l.text.length * .46 * l.size, D = l.letters ? l.letters.map(g => [g[1], g[2]]) : Array.from({ length: 9 }, (_, i) => [l.x + Math.cos(l.a) * w * (i / 8 - .5), l.y + Math.sin(l.a) * w * (i / 8 - .5)]); assert.ok(Math.abs(l.a) < 1.6, l.text + ' stands on its head');
      for (const d of D) { const [a, b] = v.back(...d); let near = 1e9; for (const r of N.rows) if (r.name === l.name) for (let i = 2; i < r.p.length; i += 2) { const dx = r.p[i] - r.p[i - 2], dz = r.p[i + 1] - r.p[i - 1], t = Math.max(0, Math.min(1, ((a - r.p[i - 2]) * dx + (b - r.p[i - 1]) * dz) / (dx * dx + dz * dz))); near = Math.min(near, Math.hypot(r.p[i - 2] + dx * t - a, r.p[i - 1] + dz * t - b)); } assert.ok(near * v.k < l.size * .5, `${l.text} lies ${(near * v.k).toFixed(1)} pixels beside its street`); for (const [q, qx, qy] of dots) assert.ok(q === l || Math.hypot(qx - d[0], qy - d[1]) > 7, `${l.text} touches ${q.text}`); }
      dots.push(...D.map(d => [l, ...d])); }
    const same = N.put(view(x + 30 / v.k, z, h)), kept = same.filter(l => L.some(o => o.text === l.text && Math.hypot(o.x - 30 - l.x, o.y - l.y) < 1.5)).length; assert.ok(kept > L.length * .85, `${kept} of ${L.length} names stay where they are`); }
});
