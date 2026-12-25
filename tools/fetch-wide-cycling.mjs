// The City of Ottawa's cycling network for the whole map: which kind of lane or path runs where, what is cleared in winter, and the repair stations.
//   node tools/fetch-wide-cycling.mjs      writes tools/data/cache/wide/cycling.json: { network: [[kind, [E, N, ...]], ...], winter: [...], repair: [[E, N, English, French], ...] }, UTM zone 18N
// City of Ottawa, "Existing Cycling Network" and "Winter-Maintained Cycling Network", Open Government Licence - City of Ottawa. The City knows Ottawa only: Gatineau's paths come from OpenStreetMap alone.
import fs from 'node:fs'; import path from 'node:path'; import { FRAME } from '../js/ottawa-frame.js';
const CACHE = process.env.OTTAWA_CACHE || path.join(import.meta.dirname, 'data/cache'), BASE = 'https://maps.ottawa.ca/arcgis/rest/services/CyclingMap/MapServer/', r1 = v => Math.round(v * 10) / 10;
async function all(layer, fields) {
  const out = []; for (let from = 0; ; from += 1000) {
    const q = new URLSearchParams({ where: '1=1', geometry: FRAME.wide.join(','), geometryType: 'esriGeometryEnvelope', inSR: 32618, outSR: 32618, spatialRel: 'esriSpatialRelIntersects', outFields: fields, orderByFields: 'OBJECTID', resultOffset: from, resultRecordCount: 1000, f: 'json' });
    const r = await fetch(`${BASE}${layer}/query?${q}`, { headers: { 'user-agent': 'city-map-research/1.0' }, signal: AbortSignal.timeout(60000) }), d = await r.json(); if (!d.features) throw new Error(JSON.stringify(d).slice(0, 300)); out.push(...d.features); if (d.features.length < 1000 && !d.exceededTransferLimit) return out;
  }
}
const lines = (F, name) => F.flatMap(f => (f.geometry?.paths || []).map(p => [f.attributes[name] || '', p.flatMap(([E, N]) => [r1(E), r1(N)])])), [net, winter, fix] = await Promise.all([all(3, '*'), all(4, '*'), all(2, '*')]), out = { network: lines(net, 'EXISTING_CYCLING_NETWORK'), winter: lines(winter, 'EXISTING_CYCLING_NETWORK'), repair: fix.map(f => [r1(f.geometry.x), r1(f.geometry.y), f.attributes.LOCATION_EN || '', f.attributes.LOCATION_FR || '']) };
fs.writeFileSync(path.join(CACHE, 'wide', 'cycling.json'), JSON.stringify(out)); const km = L => { const c = {}; for (const [k, p] of L) { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); c[k] = (c[k] || 0) + s / 1000; } return Object.entries(c).map(([k, v]) => `${k || '(no kind)'} ${v.toFixed(1)} km`).join(', '); };
console.log('network:', km(out.network)); console.log('winter:', km(out.winter)); console.log('repair stations:', out.repair.length);
