// The street photos of tools/fetch-wide-photos.mjs with the way each one looks, for tools/show-buildings.mjs and tools/house-photos.mjs.
// A photo is [id, x, z, compass, day, who, ride, "storage/name", direction, how sure 0 to 1, focal length / width, tilt].
import fs from 'node:fs'; import path from 'node:path'; import { CACHE, aboveGround } from './sources.mjs'; import { FRAME } from '../js/ottawa-frame.js';
export const wide = path.join(CACHE, 'wide'), store = path.join(wide, 'photos'), DARK = path.join(wide, 'photos-dark.json'), rad = Math.PI / 180, CELL = 50;
const off = (a, b) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);

export function loadPhotos(file = path.join(wide, 'photos.json')) {
  const dark = new Set(fs.existsSync(DARK) ? JSON.parse(fs.readFileSync(DARK, 'utf8')) : []), list = JSON.parse(fs.readFileSync(file, 'utf8')), photos = list.photos.filter(p => !dark.has(p[6])), rides = new Map(), cells = new Map();
  const POSE = path.join(wide, 'photo-rides.json'), pose = fs.existsSync(POSE) ? JSON.parse(fs.readFileSync(POSE, 'utf8')) : {};
  for (const p of photos) { let r = rides.get(p[6]); if (!r) rides.set(p[6], r = []); r.push(p); }
  // The phone's compass is often wrong, but these are rides, and most phones look ahead. Where tools/photo-rides.py has compared the ride with the survey, its answer counts
  for (const r of rides.values()) { r.sort((a, b) => a[0] - b[0]); const q = pose[r[0][6]], known = q && q[5] < .72; let same = 0, n = 0; const M = r.map((p, i) => { const a = r[i - 1] ?? p, b = r[i + 1] ?? p, d = Math.hypot(b[1] - a[1], b[2] - a[2]); if (d < 3 || d > 160) return null; const m = (Math.atan2(b[1] - a[1], -(b[2] - a[2])) / rad + 360) % 360; n++; if (off(m, p[3]) < 25) same++; return m; }), ahead = n > 3 ? same / n : 0;
    r.forEach((p, i) => { const m = M[i]; if (known) { const [, base, f, turn, tilt, miss] = q; p.push(((base === 'way' && m !== null ? m : p[3]) + turn + 720) % 360, Math.max(.2, 1.15 - miss) * (base === 'way' && m === null ? .3 : 1), f, tilt); return; }
      if (m === null) p.push(p[3], ahead > .6 && p[3] ? .5 : .12); else if (off(m, p[3]) < 25) p.push(p[3], .6 + .4 * ahead); else if (ahead > .5 || !p[3]) p.push(m, .45); else p.push(p[3], .12); p.push(.88, 3); }); }
  for (const p of photos) { const k = Math.floor(p[1] / CELL) + ',' + Math.floor(p[2] / CELL); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(p); }
  const near = function* (x, z, r) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) yield* cells.get(i + ',' + j) || []; };
  return { by: list.by, photos, near, dark };
}
/** How high whatever stands at a place is, trees too, in the federal 1 m survey */
export function surveyHeight() { const above = aboveGround(), [minE, , maxE, maxN] = FRAME.wide, W = maxE - minE, X0 = minE - FRAME.E0, Z0 = FRAME.N0 - maxN; return (x, z) => { const h = above(Math.floor(z - Z0) * W + Math.floor(x - X0)); return h > 0 ? h : 0; }; }

const url = (f) => { const [s, name] = f[7].split('/'), d = String(f[4]); return 'https://cdn.kartaview.org/pr:sharp/' + Buffer.from(`https://${s}.openstreetcam.org/files/photo/${d.slice(0, 4)}/${+d.slice(4, 6)}/${+d.slice(6, 8)}/lth/${name}`).toString('base64url'); };
/** Fetches the pictures that aren't there yet, a few at a time. Returns how many the server doesn't have */
export async function fetchPhotos(list, say = 0) {
  fs.mkdirSync(store, { recursive: true }); const L = list.filter(p => !fs.existsSync(path.join(store, p[0] + '.jpg'))), t0 = Date.now(); let bad = 0, done = 0, i = 0; console.log(list.length, 'photos,', L.length, 'to fetch');
  await Promise.all([0, 1, 2, 3, 4].map(async () => { for (;;) { const p = L[i++]; if (!p) return; for (let t = 0; t < 3; t++) { try { const r = await fetch(url(p), { headers: { 'user-agent': 'city-map-research/1.0' }, signal: AbortSignal.timeout(30000) }); if (r.status === 404) { bad++; break; } if (!r.ok) throw new Error(r.status); fs.writeFileSync(path.join(store, p[0] + '.jpg'), Buffer.from(await r.arrayBuffer())); break; } catch { if (t === 2) bad++; await new Promise(r => setTimeout(r, 1500 * (t + 1))); } } if (++done % say === 0) console.log(done, 'photos,', bad, 'missing,', Math.round((Date.now() - t0) / 1000), 's'); } }));
  if (bad) console.log(bad, 'photos could not be fetched'); return bad;
}
