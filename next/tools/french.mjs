// The French names of streets and districts for the ride's display: next/data/french.json. node next/tools/french.mjs
// Streets from the city data (OpenStreetMap's name:fr), districts from the places next/tools/gather.mjs fetched.
import fs from 'node:fs'; import path from 'node:path'; import { DATA, ours } from './ours.mjs'; import { readJson } from '../../tools/sources.mjs';
const { CITY_DATA } = await ours('js/ottawa-geodata.js');
const fr = { ...CITY_DATA.meta.french }, places = readJson('osm_places.json').elements;
for (const { tags: t = {} } of places) if (/suburb|neighbourhood/.test(t.place || '') && t['name:fr']) fr[t.name] = t['name:fr'];
/* OpenStreetMap writes the market's name in two ways and has no French one for the district: its square is Place du marché By */
fr['Byward Market'] = 'Marché By'; const en = { 'Byward Market': 'ByWard Market' };
fs.writeFileSync(path.join(DATA, 'french.json'), JSON.stringify({ fr, en }, null, 0).replace(/","/g, '",\n"')); console.log(Object.keys(fr).length, 'names');
