// Shows changed walls without touching next/data: npm run walls [port]
// Fetches the map data if they are missing, rebuilds the map from js/seen-walls.js, js/seen-houses.js, js/heritage-houses.js and js/look.js into tools/data/cache/my-map/, and starts the ride on it.
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process'; import { fetchMapData } from './fetch-map-data.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), cache = path.resolve(process.env.OTTAWA_CACHE || path.join(HERE, '../tools/data/cache')), mine = path.join(cache, 'my-map'), port = +process.argv[2] || 8777;
const free = await new Promise(ok => { const s = net.createServer(); s.on('error', () => ok(false)); s.listen(port, '127.0.0.1', () => s.close(() => ok(true))); });
if (!free) { console.error(`A ride is already running at http://127.0.0.1:${port}/. Stop it first (Ctrl+C where it was started), or choose another number: npm run walls ${port + 1}`); process.exit(1); }
if (!fs.existsSync(path.join(cache, 'three-0.188/package'))) { console.error('The engine is missing. Run this once: node next/fetch-engine.mjs'); process.exit(1); }
await fetchMapData({ cache });
console.log('Rebuilding the walls, about half a minute ...');
const done = spawnSync(process.execPath, [path.join(HERE, 'tools/split.mjs'), mine], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, OTTAWA_CACHE: cache } });
if (done.status !== 0) { console.error('The walls could not be rebuilt: see the message above. Often a word in js/seen-walls.js is misspelt; js/look.js explains them all.'); process.exit(1); }
process.env.OTTAWA_DATA = mine; process.env.OTTAWA_CACHE = cache; const { serve } = await import('./serve.mjs'); await serve(port);
console.log(`Your walls: http://127.0.0.1:${port}/   (reload the page; stop with Ctrl+C, and run this again after another change)`);
