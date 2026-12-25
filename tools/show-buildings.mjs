// Which street photos show a building: for looking up what its walls are like (js/seen-walls.js).
//   node tools/show-buildings.mjs <folder> <id> [id ...]                    one sheet for every fourteen of them: <folder>/sheet1.jpg ..., and what the map knows about each in <folder>/list.txt
//                                                                           Left out: buildings whose photos don't fit the survey (<folder>/unsure.json), and from a list those already described (--again: these too)
//   node tools/show-buildings.mjs <folder> --list=<file> [--each=6] [--from=0] [--count=100]      the ids from a file, one on a line
// It takes the photos listed by tools/fetch-wide-photos.mjs, knows from tools/photo-rides.py which way they look, asks the federal 1 m survey what stands between the camera and the building (trees too), and cuts the building out. The pictures stay in
// tools/data/cache/wide/photos/ and are only looked at: none of them is part of the ride. KartaView's photos are CC BY-SA 4.0, by its contributors.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { CACHE, ROOT } from './sources.mjs'; import { SEEN } from '../js/seen-walls.js'; import { DARK, fetchPhotos, loadPhotos, rad, store, surveyHeight, wide } from './photo-list.mjs';
const args = process.argv.slice(2), opt = (k, v) => { const a = args.find(a => a.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : v; }, out = path.resolve(args[0]), each = +opt('each', 6);
const ids = (opt('list') ? fs.readFileSync(opt('list'), 'utf8').split(/\s+/).filter(Boolean) : args.slice(1).filter(a => !a.startsWith('--'))).slice(+opt('from', 0)).slice(0, +opt('count', 1e9)).filter(id => !opt('list') || args.includes('--again') || !SEEN.has(id)), SURE = opt('photos', path.join(wide, 'photos.json'));
fs.mkdirSync(out, { recursive: true }); const HIGH = [.35, .62, .9];

const { by, near, dark } = loadPhotos(SURE), height = surveyHeight();
const city = JSON.parse(fs.readFileSync(path.join(wide, 'ottawa.json'), 'utf8')).buildings, of = new Map(city.map(b => [b.id, b])), tags = new Map(); for (const f of ['osm_buildings.json', 'osm_ottawa.json']) { const p = path.join(wide, f); if (fs.existsSync(p)) for (const e of JSON.parse(fs.readFileSync(p, 'utf8')).elements) if (e.tags?.building) tags.set(e.type[0] + e.id, e.tags); }
const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** The photos that see building b best: [{ photo, left, right, up, down }], angles in degrees from the middle of the picture */
function seen(b) {
  const rings = b.parts.filter(p => !p.n).map(p => p.r), pts = rings.flat(), top = b.h, cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length, size = Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[1] - cz))), reach = Math.min(420, Math.max(45, top * 3.6) + size), found = [];
  // points on its outline, where one could look at the wall
  const spots = []; for (const r of rings) for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / Math.max(4, size / 5))); for (let k = 0; k < n; k++) spots.push([a[0] + (c[0] - a[0]) * (k + .5) / n, a[1] + (c[1] - a[1]) * (k + .5) / n]); }
  for (const p of near(cx, cz, reach)) {
    const [, x, z, , day] = p, heading = p[8], sure = p[9], HALF = Math.atan(.5 / p[10]) / rad - 1; let d = 1e9; for (const q of pts) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z)); if (d < 7 || d > reach || rings.some(r => inside(x, z, r))) continue;
    const turn = (q) => { let a = Math.atan2(q[0] - x, -(q[1] - z)) / rad - heading; return ((a + 540) % 360 + 360) % 360 - 180; }, A = pts.map(turn); let lo = Math.min(...A), hi = Math.max(...A); if (hi - lo > 170) continue; const span = hi - lo, l = Math.max(lo, -HALF), r = Math.min(hi, HALF); if (r - l < Math.min(9, span * .5)) continue;
    const up = Math.atan2(top - 1.5, d + 2) / rad, room = Math.min(1, 24 / up), frame = (r - l) / Math.max(span, 1), big = Math.min(1, (r - l) / 26) ** .8 * Math.min(1, up / 13) ** .8; let s = frame ** .5 * room ** 1.3 * big; if (s * sure < .03) continue; s *= sure ** 1.4; s *= [1.15, 1.15, 1.1, 1.1, 1, .85, .8, .8, .85, .95, 1.1, 1.15][Math.floor(day / 100) % 100 - 1] || 1; found.push([s, p, l, r, up, lo, hi]);
  }
  found.sort((a, b) => b[0] - a[0]); const best = [];
  for (const f of found.slice(0, 1500)) { // what stands in between?
    const [, x, z] = f[1], heading = f[1][8]; let clear = 0, n = 0; for (const q of spots) { const D = Math.hypot(q[0] - x, q[1] - z); let a = Math.atan2(q[0] - x, -(q[1] - z)) / rad - heading; a = ((a + 540) % 360 + 360) % 360 - 180; if (a < f[2] - 1 || a > f[3] + 1) continue; let own = false, free = [1, 1, 1]; for (let t = 3; t < D - 4 && !own; t += 1) { const px = x + (q[0] - x) * t / D, pz = z + (q[1] - z) * t / D, h = height(px, pz); if (h < 2) continue; if (rings.some(r => inside(px, pz, r))) { own = true; break; } for (let k = 0; k < 3; k++) if (h > 1.5 + (top * HIGH[k] - 1.5) * t / D) free[k] = 0; } if (own) continue; n++; clear += (free[0] + free[1] + free[2]) / 3; }
    if (!n) continue; const c = clear / n; if (c < .2) continue; best.push([f[0] * c ** 1.3, ...f.slice(1), c]);
  }
  best.sort((a, b) => b[0] - a[0]); const take = []; for (const f of best) { const [, x, z] = f[1], dir = Math.atan2(x - cx, z - cz) / rad; if (take.some(t => { const e = Math.abs(((dir - t.dir + 540) % 360) - 180); return t.f[1][6] === f[1][6] ? e < 35 : e < 18; })) continue; take.push({ f, dir }); if (take.length === each) break; }
  return take.map(({ f }) => ({ photo: f[1], score: +f[0].toFixed(3) }));
}
const jobs = [], want = new Map(), text = [];
ids.forEach((id, i) => { const b = of.get(id); if (!b) { text.push(`${i + 1} ${id}: not on the map`); return; } const t = tags.get(id.replace(/-\d+$/, '')) || {}, S = seen(b), xs = b.parts.flatMap(p => p.r.map(q => q[0])), zs = b.parts.flatMap(p => p.r.map(q => q[1])), addr = t['addr:housenumber'] ? `${t['addr:housenumber']} ${t['addr:street'] || ''}` : '';
  text.push(`${i + 1} ${id} | ${b.name || t.name || ''} | ${addr} | ${b.kind} | ${b.h.toFixed(0)} m, ${b.levels || '?'} storeys | ${Math.round(Math.max(...xs) - Math.min(...xs))} x ${Math.round(Math.max(...zs) - Math.min(...zs))} m | at ${Math.round(xs[0])},${Math.round(zs[0])}${b.known ? ' | known' : ''} | ${S.map(s => `${s.photo[0]} ${s.photo[4]} ${by[s.photo[5]]}`).join('; ') || 'NO PHOTO'}`);
  jobs.push({ n: i + 1, id, name: (addr || b.name || t.name || b.kind).slice(0, 34), h: b.h, levels: b.levels || 0, known: !!b.known, parts: b.parts.filter(p => !p.n).map(p => [p.r, p.p[0]]), shots: S.map(s => { want.set(s.photo[0], s.photo); const p = s.photo; return { id: p[0], ride: p[6], x: p[1], z: p[2], way: p[8], f: p[10], tilt: p[11], score: s.score }; }) }); });
console.log(ids.length, 'buildings'); await fetchPhotos([...want.values()]);
fs.writeFileSync(path.join(out, 'jobs.json'), JSON.stringify(jobs)); fs.writeFileSync(path.join(out, 'list.txt'), text.join('\n') + '\n');
const py = path.join(ROOT, '..', '..', '..', '..', '..', '.venv/Scripts/python.exe'), python = process.env.OTTAWA_PYTHON || (fs.existsSync(py) ? py : path.join(ROOT, '.venv/Scripts/python.exe')), r = spawnSync(python, ['-I', path.join(import.meta.dirname, 'photo-sheets.py'), out, wide], { encoding: 'utf8' }); console.log(r.stdout, r.stderr);
if (fs.existsSync(path.join(out, 'dark.json'))) { for (const s of JSON.parse(fs.readFileSync(path.join(out, 'dark.json'), 'utf8'))) dark.add(s); fs.writeFileSync(DARK, JSON.stringify([...dark])); } // rides at night: not asked again
