// For the project's owner, after a build of the map: packs what split.mjs reads, so that others can rebuild the walls (next/fetch-map-data.mjs).
//   node next/tools/pack-map-data.mjs <folder>    writes the archive there, and next/map-data.json
// It prints the command that attaches the archive to a new release. Do that before pushing next/map-data.json: until then nobody can fetch it.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { LIST, sha256 } from '../fetch-map-data.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), wide = path.join(path.resolve(process.env.OTTAWA_CACHE || path.join(ROOT, 'tools/data/cache')), 'wide'), REPO = 'Etienne-Lefebvre/pedal-ottawa-3d', NAME = 'pedal-ottawa-map-data.tar.gz';
const FILES = ['ottawa.json', ...['buildings.pack', 'decks.bin', 'fronts.json', 'ground.bin', 'ground.pack', 'ice.js', 'lines.json', 'slabs.json', 'streets.pack'].map(f => 'built/' + f)];
const out = process.argv[2] && path.resolve(process.argv[2]); if (!out) throw new Error('which folder? node next/tools/pack-map-data.mjs <folder>');
if (fs.existsSync(path.join(wide, 'from-github.json'))) throw new Error('these data came from GitHub: only the computer that built the map packs them');

// the data have to belong to the map in next/data: rebuilt from them, every file is the same
const trial = fs.mkdtempSync(path.join(os.tmpdir(), 'map-data-')), r = spawnSync(process.execPath, [path.join(HERE, 'split.mjs'), trial], { stdio: ['ignore', 'ignore', 'inherit'] }); if (r.status !== 0) throw new Error('split.mjs failed');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]), rebuilt = walk(trial).map(f => path.relative(trial, f)), other = rebuilt.filter(f => { const f2 = path.join(ROOT, 'next/data', f); return !fs.existsSync(f2) || sha256(f2) !== sha256(path.join(trial, f)); });
fs.rmSync(trial, { recursive: true, force: true }); if (other.length) throw new Error(`${other.length} of ${rebuilt.length} files differ from next/data (${other.slice(0, 3).join(', ')}): run node next/tools/split.mjs first, or the whole build`);

const work = path.join(out, 'files'); fs.rmSync(work, { recursive: true, force: true }); for (const f of FILES) { fs.mkdirSync(path.dirname(path.join(work, f)), { recursive: true }); fs.copyFileSync(path.join(wide, f), path.join(work, f)); }
fs.writeFileSync(path.join(work, 'SOURCES.txt'), `Map data of Pedal Ottawa 3D (https://github.com/${REPO}), built from these sources:
- (c) OpenStreetMap contributors, Open Database License (ODbL) 1.0: https://www.openstreetmap.org/copyright. This database is offered under the same licence.
- Contains information licensed under the Open Government Licence - City of Ottawa: https://open.ottawa.ca/pages/open-data-licence
- Contains information licensed under the Open Government Licence - Canada: https://open.canada.ca/en/open-government-licence-canada
README.md in the repository says what comes from where.
`);
execFileSync('tar', ['czf', NAME, '-C', 'files', 'SOURCES.txt', ...FILES], { cwd: out }); fs.rmSync(work, { recursive: true, force: true });
const archive = path.join(out, NAME), sum = sha256(archive), date = new Date().toISOString().slice(0, 10), tag = `map-data-${date}-${sum.slice(0, 6)}`;
fs.writeFileSync(LIST, JSON.stringify({ date, url: `https://github.com/${REPO}/releases/download/${tag}/${NAME}`, bytes: fs.statSync(archive).size, sha256: sum, files: Object.fromEntries(FILES.map(f => [f, sha256(path.join(wide, f))])) }, null, 1) + '\n');
console.log(`${(fs.statSync(archive).size / 1e6).toFixed(1)} MB. Attach it, once the owner agrees:\n  gh release create ${tag} "${archive.replace(/\\/g, '/')}" -R ${REPO} --target main --title "Map data of ${date}" --notes "For contributors: npm run walls fetches this by itself. See CONTRIBUTING.md."`);
