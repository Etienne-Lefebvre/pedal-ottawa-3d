// A few photos of every ride on KartaView, spread along it: from them tools/photo-rides.py finds how the phone sat in its holder on that ride.
//   node tools/fetch-ride-photos.mjs [--each=7]      after tools/fetch-wide-photos.mjs. The rides through the centre come first. Can be stopped and started again.
import { fetchPhotos, loadPhotos, store } from './photo-list.mjs'; import fs from 'node:fs';
const each = +(process.argv.find(a => a.startsWith('--each='))?.slice(7) ?? 7), { photos } = loadPhotos(), rides = new Map(), have = new Set(fs.existsSync(store) ? fs.readdirSync(store).map(f => +f.slice(0, -4)) : []);
for (const p of photos) { let r = rides.get(p[6]); if (!r) rides.set(p[6], r = []); r.push(p); }
const want = []; for (const r of rides.values()) { if (r.length < 20) continue; const inner = r.filter(p => p[1] > -1300 && p[1] < 1000 && p[2] > -1500 && p[2] < 1300).length, rank = inner >= 100 ? 0 : inner >= 20 ? 10 : 20, moving = r.filter((p, i) => { const a = r[i - 1], b = r[i + 1]; if (!a || !b) return false; const d = Math.hypot(b[1] - a[1], b[2] - a[2]); return d > 4 && d < 120; }), q = moving.length > 12 ? moving : r, n = r.filter(p => have.has(p[0])).length;
  for (let k = n; k < each; k++) want.push([rank + k, q[Math.floor((k + .5) / each * q.length)]]); }
const seen = new Set(), list = want.sort((a, b) => a[0] - b[0]).map(w => w[1]).filter(p => !have.has(p[0]) && !seen.has(p[0]) && seen.add(p[0])); console.log(rides.size, 'rides'); await fetchPhotos(list, 250); console.log('done');
