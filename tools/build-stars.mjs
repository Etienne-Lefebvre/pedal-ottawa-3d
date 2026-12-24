// tools/build-stars.mjs
// Writes js/stars.js: the stars one can see over Ottawa, from the catalogue of d3-celestial (Olaf Frohn, BSD 3-Clause), which
// gives each star of up to magnitude 6 its place (for the year 2000), its brightness and its colour.
//
//   node tools/build-stars.mjs     # downloads the catalogue into tools/data/cache/ if it isn't there
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CACHE = path.join(ROOT, 'tools', 'data', 'cache');
const SOURCE = 'https://cdn.jsdelivr.net/npm/d3-celestial@0.7.35/';
const FAINTEST = 4.5; // (over a city hardly more)
const LOWEST = -43; // degrees: what lies further south never rises here

async function get(file, name) {
  const at = path.join(CACHE, name);
  if (!fs.existsSync(at)) {
    const answer = await fetch(SOURCE + file);
    if (!answer.ok) throw new Error(`${SOURCE + file}: ${answer.status}`);
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(at, Buffer.from(await answer.arrayBuffer()));
  }
  return fs.readFileSync(at, 'utf8');
}

const { features } = JSON.parse(await get('data/stars.6.json', 'stars.6.json')), licence = (await get('LICENSE', 'stars-licence.txt')).trim();
const stars = features.map(({ properties: p, geometry: { coordinates: [ra, dec] } }) => ({ ra: (ra + 360) % 360, dec, mag: p.mag, bv: Number.parseFloat(p.bv) }))
  .filter((s) => s.mag <= FAINTEST && s.dec > LOWEST).sort((a, b) => a.mag - b.mag);
const rows = stars.map((s) => [Math.round(s.ra * 100), Math.round(s.dec * 100), Math.round(s.mag * 100), Math.round((Number.isFinite(s.bv) ? s.bv : 0.6) * 100)].join(','));
const lines = []; for (let i = 0; i < rows.length; i += 8) lines.push(`  ${rows.slice(i, i + 8).join(', ')}`);
fs.writeFileSync(path.join(ROOT, 'js', 'stars.js'), `// js/stars.js, written by tools/build-stars.mjs
// The ${stars.length} stars of up to magnitude ${FAINTEST} that rise over Ottawa, the brightest first. Four numbers each, in hundredths: right
// ascension and declination (degrees, for the year 2000), magnitude, colour index (B-V). From the star catalogue of
// d3-celestial (https://github.com/ofrohn/d3-celestial), under this licence:
//
${licence.split(/\r?\n/).map((l) => `// ${l}`.trimEnd()).join('\n')}

export const STARS = [
${lines.join(',\n')}
];
`);
console.log(`${stars.length} stars, ${Math.round(fs.statSync(path.join(ROOT, 'js', 'stars.js')).size / 1024)} KB`);
