// Fetches the data that the walls of the buildings are rebuilt from, for whoever hasn't built the map: node next/fetch-map-data.mjs
// It is attached to a release of this repository (next/map-data.json says which) and goes to tools/data/cache/wide/ (not in Git). next/try-walls.mjs calls this by itself.
// On a computer that built the map from the sources it changes nothing. next/tools/pack-map-data.mjs makes the archive.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIST = path.join(HERE, 'map-data.json'), sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

/** Makes sure the data are there. Returns 'own' (built here, left alone), 'there' or 'fetched'. */
export async function fetchMapData({ cache = path.resolve(process.env.OTTAWA_CACHE || path.join(HERE, '../tools/data/cache')), list = JSON.parse(fs.readFileSync(LIST, 'utf8')), say = console.log } = {}) {
  const wide = path.join(cache, 'wide'), mark = path.join(wide, 'from-github.json'), names = Object.keys(list.files), had = fs.existsSync(mark) ? JSON.parse(fs.readFileSync(mark, 'utf8')).sha256 : null;
  if (!had && names.some(n => fs.existsSync(path.join(wide, n)))) return 'own';
  if (had === list.sha256 && names.every(n => fs.existsSync(path.join(wide, n)))) return 'there';
  const work = path.join(cache, 'map-data-new'); fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
  try {
    say(`Fetching the map data of ${list.date}, ${Math.round(list.bytes / 1e6)} MB ...`);
    const answer = await fetch(list.url); if (!answer.ok) throw new Error(`${list.url} answered ${answer.status}`);
    const archive = path.join(work, 'data.tar.gz'); fs.writeFileSync(archive, Buffer.from(await answer.arrayBuffer()));
    if (sha256(archive) !== list.sha256) throw new Error('the map data arrived damaged. Please try again');
    execFileSync('tar', ['xzf', 'data.tar.gz'], { cwd: work }); // (a name without a drive letter: one kind of tar takes C: for another computer)
    for (const n of names) if (sha256(path.join(work, n)) !== list.files[n]) throw new Error(`${n} in the map data isn't what next/map-data.json says`);
    fs.rmSync(mark, { force: true }); for (const n of names) { const to = path.join(wide, n); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.rmSync(to, { force: true }); fs.renameSync(path.join(work, n), to); }
    fs.writeFileSync(mark, JSON.stringify({ sha256: list.sha256, date: list.date }));
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
  return 'fetched';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const how = await fetchMapData(); console.log({ own: 'This computer built the map from its sources. Nothing was fetched or changed.', there: 'The map data are already here.', fetched: 'The map data are here.' }[how]);
}
