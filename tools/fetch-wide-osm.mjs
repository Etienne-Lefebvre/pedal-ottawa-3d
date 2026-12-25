// Everything from OpenStreetMap for the whole map: each query of tools/data/q_*.overpassql in pieces, joined to one file each in tools/data/cache/wide/.
//   node tools/fetch-wide-osm.mjs [names ...]      a piece that is there already isn't fetched again; delete tools/data/cache/wide/osm-parts/ to bring everything up to date
import fs from 'node:fs'; import path from 'node:path'; import { FRAME, utmToWgs84 } from '../js/ottawa-frame.js';
const CACHE = process.env.OTTAWA_CACHE || path.join(import.meta.dirname, 'data/cache'), OUT = path.join(CACHE, 'wide'), PARTS = path.join(OUT, 'osm-parts'); fs.mkdirSync(PARTS, { recursive: true });
const [E0, N0, E1, N1] = FRAME.wide, C = [[E0, N0], [E1, N0], [E0, N1], [E1, N1]].map(([e, n]) => utmToWgs84(e, n)), lon = C.map(c => c.lon), lat = C.map(c => c.lat), box = [Math.min(...lat) - .0005, Math.min(...lon) - .0005, Math.max(...lat) + .0005, Math.max(...lon) + .0005];
const SPLIT = { ottawa: [4, 3], parts: [2, 2], street_things: [3, 2] }, NAME = { ottawa: 'osm' }, wait = ms => new Promise(r => setTimeout(r, ms)), HOSTS = ['https://overpass-api.de/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
async function ask(q, file) {
  if (fs.existsSync(file)) return; for (let k = 0; k < 24; k++) { const host = HOSTS[k % HOSTS.length]; try {
    const r = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'city-map-research/1.0' }, signal: AbortSignal.timeout(300000) }), t = await r.text();
    if (r.status === 200) { const d = JSON.parse(t); if (Array.isArray(d.elements) && !d.remark) { fs.writeFileSync(file, t); console.log(path.basename(file), d.elements.length, 'elements,', (t.length / 1e6).toFixed(1), 'MB'); return; } console.log(path.basename(file), 'incomplete:', d.remark); } else console.log(path.basename(file), host.split('/')[2], r.status); } catch (e) { console.log(path.basename(file), String(e.message || e).slice(0, 90)); }
    await wait(8000 + k * 5000); } throw new Error('no answer for ' + file);
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(import.meta.dirname, 'data')).map(f => /^q_(.+)\.overpassql$/.exec(f)?.[1]).filter(Boolean);
for (const name of names) {
  const text = fs.readFileSync(path.join(import.meta.dirname, `data/q_${name}.overpassql`), 'utf8'), [nx, ny] = SPLIT[name] || [1, 1], seen = new Map();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = (a, b, k, n) => (a + (b - a) * k / n).toFixed(6), bb = [at(box[0], box[2], j, ny), at(box[1], box[3], i, nx), at(box[0], box[2], j + 1, ny), at(box[1], box[3], i + 1, nx)].join(','), q = text.replace(/\(\s*45\.\d+\s*,\s*-75\.\d+\s*,\s*45\.\d+\s*,\s*-75\.\d+\s*\)/g, `(${bb})`).replace(/\[bbox:[^\]]*\]/, `[bbox:${bb}]`); if (!q.includes(bb)) throw new Error('no place for the box in ' + name);
    const file = path.join(PARTS, `${name}-${i}-${j}.json`); await ask(q, file); for (const e of JSON.parse(fs.readFileSync(file, 'utf8')).elements) { const k = e.type + e.id, o = seen.get(k); if (!o) seen.set(k, e); } await wait(1500); }
  const file = path.join(OUT, `osm_${name}.json`); fs.writeFileSync(file, JSON.stringify({ elements: [...seen.values()] })); console.log('==', path.basename(file), seen.size, 'elements'); }
