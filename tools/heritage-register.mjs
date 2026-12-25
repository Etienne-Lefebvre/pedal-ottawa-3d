// The City of Ottawa's Heritage Register, which js/heritage-houses.js is read from: about 4,200 buildings, each with a photograph and a short description.
//   node tools/heritage-register.mjs            fetches the entries and finds their buildings on the map: tools/data/cache/wide/register/entries.json
//   node tools/heritage-register.mjs 60_240     prints one entry (layer 60, OBJECTID 240) and the address of its photograph; an OpenStreetMap id (w481816938) works too
// The photographs stay with the City. Their walls, porches and paint were read off by eye, one after the other; that part is not a program.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { CACHE } from './sources.mjs';
const SERVICE = 'https://maps.ottawa.ca/arcgis/rest/services/Planning/MapServer', LAYERS = [60, 262], HEAD = { 'user-agent': 'city-map-research/1.0' }, DIR = path.join(CACHE, 'wide', 'register'), E0 = 445776, N0 = 5029957;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ask = async (url) => { const r = await fetch(url, { headers: HEAD }); if (!r.ok) throw new Error(`${r.status} ${url}`); const j = await r.json(); if (j.error) throw new Error(JSON.stringify(j.error)); return j; };

/** An address as a list of house numbers and the bare name of its street: '554-564, rue O'Connor St' -> { numbers: [554, 564], street: 'oconnor' } */
const COMMON = new Set('street st avenue ave av road rd drive dr boulevard blvd boul crescent cres crois court crt ct place pl lane ln way terrace terr tsse private priv pvt prive parkway pkwy prom promenade rue chemin ch highway square circle n s e w o north south east west nord sud est ouest de la le les des du the'.split(' '));
export function address(text) {
  const words = (text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’]/g, '').split(/[^a-z0-9]+/).filter(Boolean), numbers = []; let i = 0;
  while (i < words.length && /^\d+[a-z]?$/.test(words[i])) numbers.push(parseInt(words[i++], 10));
  return { numbers, street: words.slice(i).filter((w) => !COMMON.has(w)).join(' ') };
}
/** Is a point inside an outline [x, z, x, z, …]? If not, how many metres away. */
export function distance(ring, x, z) {
  let inside = false, best = Infinity;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = ring[j], az = ring[j + 1], dx = ring[i] - ax, dz = ring[i + 1] - az; if ((ring[i + 1] > z) !== (az > z) && x < (ax - ring[i]) * (z - ring[i + 1]) / (az - ring[i + 1]) + ring[i]) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return inside ? 0 : best;
}
/** Which buildings an entry means: those with its address within 90 m, else the outline its point lies in, else the only one within 6 m. buildings: [{ id, ring, numbers, street }] */
export function meant(entry, buildings) {
  const near = buildings.map((b) => ({ b, d: distance(b.ring, entry.x, entry.z) })).filter((q) => q.d < 90).sort((p, q) => p.d - q.d), a = address(entry.address), [low, high] = [Math.min(...a.numbers), Math.max(...a.numbers)];
  const same = near.filter(({ b }) => a.street && b.street === a.street && b.numbers.some((n) => a.numbers.includes(n) || a.numbers.length === 2 && n > low && n < high && high - low < 60 && n % 2 === low % 2)).map((q) => q.b);
  if (near[0]?.d === 0 && (!same.length || same.length > 4)) return [near[0].b]; /* a campus has one address for all its buildings */ if (same.length) return same; if (near[0]?.d < 6 && !(near[1]?.d < near[0].d + 5)) return [near[0].b]; return [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const one = process.argv[2]; fs.mkdirSync(DIR, { recursive: true });
  if (one) {
    const { HERITAGE } = await import('../js/heritage-houses.js'), key = /^\d+_\d+$/.test(one) ? one : HERITAGE.find((h) => h[0] === one)?.[3]; if (!key) throw new Error(`no entry for ${one}`); const [layer, id] = key.split('_');
    const { attributes: a } = (await ask(`${SERVICE}/${layer}/query?objectIds=${id}&outFields=*&returnGeometry=false&f=json`)).features[0], photos = (await ask(`${SERVICE}/${layer}/${id}/attachments?f=json`)).attachmentInfos;
    console.log([a.ADD_BIL, a.NAME, [a.BUILT_AS, a.CONSTRUCTED, a.STYLE1].filter(Boolean).join(', '), `${a.STOREYS} storeys, ${a.CLADDING}, roof: ${a.ROOFLINE}`, a.ARCH_DESCR, ...photos.map((p) => `${SERVICE}/${layer}/${id}/attachments/${p.id}`), ...HERITAGE.filter((h) => h[3] === key).map((h) => 'in the ride: ' + h.slice(0, 3).join(' '))].filter(Boolean).join('\n'));
  } else {
    const all = []; for (const layer of LAYERS) for (let from = 0; ; from += 1000) {
      const { features } = await ask(`${SERVICE}/${layer}/query?where=1%3D1&outFields=*&outSR=32618&orderByFields=OBJECTID&resultOffset=${from}&resultRecordCount=1000&f=json`);
      for (const f of features) all.push({ key: `${layer}_${f.attributes.OBJECTID}`, address: f.attributes.ADD_BIL, x: f.geometry.x - E0, z: N0 - f.geometry.y, clad: f.attributes.CLADDING, storeys: f.attributes.STOREYS, roof: f.attributes.ROOFLINE, use: f.attributes.BUILT_AS, text: f.attributes.ARCH_DESCR });
      if (features.length < 1000) break; await wait(1500);
    }
    const { CITY_DATA } = await import(pathToFileURL(path.join(CACHE, 'wide', 'ottawa-geodata.js'))), tags = new Map(JSON.parse(fs.readFileSync(path.join(CACHE, 'wide', 'osm_ottawa.json'), 'utf8')).elements.filter((e) => e.tags?.['addr:housenumber']).map((e) => [e.type[0] + e.id, `${e.tags['addr:housenumber'].replace(/[;,-]/g, ' ')} ${e.tags['addr:street'] || ''}`]));
    const cell = new Map(), size = 100, at = (x, z) => `${Math.floor(x / size)},${Math.floor(z / size)}`; for (const b of CITY_DATA.buildings) { const q = { id: b.id, ring: b.ring, ...address(tags.get(b.id)) }, k = at(b.ring[0], b.ring[1]); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(q); }
    const found = []; for (const e of all) { const near = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) near.push(...(cell.get(at(e.x + i * size, e.z + j * size)) || [])); const ids = meant(e, near).map((b) => b.id); if (ids.length) found.push({ ...e, ids }); }
    fs.writeFileSync(path.join(DIR, 'entries.json'), JSON.stringify(found)); console.log(`${all.length} entries; ${found.length} on the map, ${new Set(found.flatMap((f) => f.ids)).size} buildings: ${path.join(DIR, 'entries.json')}`);
  }
}
