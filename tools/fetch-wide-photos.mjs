// The list of the street photos on KartaView (kartaview.org, CC BY-SA 4.0, by its contributors) for the whole map: where each was taken, which way it looks, and when.
//   node tools/fetch-wide-photos.mjs      writes tools/data/cache/wide/photos.json: { by: [names], photos: [[id, x, z, heading, day, name, sequence, file], ...] }; goes on where it stopped
// The pictures themselves aren't fetched here, and none of them is part of the ride: tools/show-buildings.mjs gets the few that show a building someone wants to look at.
import fs from 'node:fs'; import path from 'node:path'; import { CACHE, beyondArea } from './sources.mjs'; import { utmToWgs84, wgs84ToUtm, utmToWorld, FRAME } from '../js/ottawa-frame.js';
const FILE = path.join(CACHE, 'wide', 'photos.json'), PART = path.join(CACHE, 'wide', 'photos.part.json'), STEP = 350, MOST = 5000, r1 = v => Math.round(v * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));
const state = fs.existsSync(PART) ? JSON.parse(fs.readFileSync(PART, 'utf8')) : { done: {}, by: [], photos: {} }, who = new Map(state.by.map((n, i) => [n, i]));
async function near(x, z, radius) {
  const { lon, lat } = utmToWgs84(FRAME.E0 + x, FRAME.N0 - z);
  for (let t = 0; ; t++) { try {
    const r = await fetch('https://api.kartaview.org/1.0/list/nearby-photos/', { method: 'POST', headers: { 'user-agent': 'city-map-research/1.0', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ lat, lng: lon, radius, ipp: MOST, page: 1 }), signal: AbortSignal.timeout(90000) });
    if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).currentPageItems || [];
  } catch (e) { if (t > 3) throw e; await wait(5000 * (t + 1)); } }
}
const add = (L) => { for (const p of L) { if (state.photos[p.id]) continue; const u = wgs84ToUtm(+p.lng, +p.lat), w = utmToWorld(u.E, u.N); if (!who.has(p.username)) { who.set(p.username, state.by.length); state.by.push(p.username); } const [store, , , ...f] = p.name.split('/'); state.photos[p.id] = [r1(w.x), r1(w.z), Math.round(+p.heading), +f.slice(0, 3).map((v, i) => (i ? v.padStart(2, '0') : v)).join(''), who.get(p.username), +p.sequence_id, `${store}/${f[4]}`]; } };
// (a spot with more photos than one answer holds is asked again in four smaller pieces)
async function cell(x, z, half) { const L = await near(x, z, Math.ceil(half * Math.SQRT2)); add(L); if (L.length >= MOST && half > 25) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) await cell(x + a * half / 2, z + b * half / 2, half / 2); }
const [minE, minN, maxE, maxN] = FRAME.wide || FRAME.utm, work = [], a = utmToWorld(minE, maxN), b = utmToWorld(maxE, minN);
for (let z = a.z; z < b.z; z += STEP) for (let x = a.x; x < b.x; x += STEP) { const k = `${Math.round(x)},${Math.round(z)}`, cx = x + STEP / 2, cz = z + STEP / 2; let inside = false; for (const [p, q] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) if (beyondArea(cx + p * STEP / 2, cz + q * STEP / 2) < 60) inside = true; if (inside && !state.done[k]) work.push([k, cx, cz]); }
console.log(work.length, 'squares to ask'); let n = 0; const save = () => { fs.writeFileSync(PART + '.new', JSON.stringify(state)); fs.renameSync(PART + '.new', PART); };
await Promise.all([0, 1, 2].map(async () => { for (;;) { const w = work.shift(); if (!w) return; await cell(w[1], w[2], STEP / 2); state.done[w[0]] = 1; if (++n % 20 === 0) { save(); console.log(n, 'squares,', Object.keys(state.photos).length, 'photos'); } await wait(300); } }));
save(); fs.writeFileSync(FILE, JSON.stringify({ by: state.by, photos: Object.entries(state.photos).map(([id, p]) => [+id, ...p]) })); console.log('done:', Object.keys(state.photos).length, 'photos by', state.by.length, 'people');
