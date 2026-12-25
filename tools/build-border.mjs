// The border between Ottawa and Gatineau (Ontario and Québec), which follows the river: js/ottawa-border.js, from OpenStreetMap.
//   node tools/fetch-wide-osm.mjs border && node tools/build-border.mjs
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, readJson } from './sources.mjs'; import { lonLatToWorld } from '../js/ottawa-frame.js';
const left = readJson('osm_border.json').elements.map(w => ({ ids: [w.nodes[0], w.nodes.at(-1)], p: w.geometry.map(g => { const { x, z } = lonLatToWorld(g.lon, g.lat); return [x, z]; }) })), line = left.shift(); // the pieces one after the other
while (left.length) { const i = left.findIndex(w => w.ids.some(n => line.ids.includes(n))); if (i < 0) throw new Error(left.length + ' pieces of the border don\'t hang together'); const w = left.splice(i, 1)[0]; if (w.ids[0] === line.ids[0] || w.ids[1] === line.ids[1]) { w.p.reverse(); w.ids.reverse(); } if (w.ids[0] === line.ids[1]) { line.p.push(...w.p.slice(1)); line.ids[1] = w.ids[1]; } else { line.p.unshift(...w.p.slice(0, -1)); line.ids[0] = w.ids[0]; } }
if (line.p[0][0] > line.p.at(-1)[0]) line.p.reverse(); // from west to east
const thin = p => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((p[i][0] - a[0]) * (b[1] - a[1]) - (p[i][1] - a[1]) * (b[0] - a[0])) / l; if (d > far) { far = d; at = i; } } return far < 5 ? [a, b] : [...thin(p.slice(0, at + 1)).slice(0, -1), ...thin(p.slice(at))]; }, P = thin(line.p).map(q => q.map(Math.round));
fs.writeFileSync(path.join(ROOT, 'js', 'ottawa-border.js'), `// Written by tools/build-border.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL): the border between Ottawa and Gatineau, from west to east, as [x, z] in metres.
export const BORDER = ${JSON.stringify(P)};

/** Which city a place is in: the border runs down the river, Gatineau lies north of it. */
export function cityAt(x, z) {
  const last = BORDER.length - 1, ring = [...BORDER, [BORDER[last][0], -1e5], [BORDER[0][0], -1e5]]; let north = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < (ring[j][0] - ring[i][0]) * (z - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) north = !north;
  return north ? 'Gatineau' : 'Ottawa';
}
`); console.log('js/ottawa-border.js:', line.p.length, 'points, kept', P.length, 'from', P[0], 'to', P.at(-1));
