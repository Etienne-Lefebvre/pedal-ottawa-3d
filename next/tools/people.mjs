// Makes the people in summer clothes: next/data/people/<id>.json from next/tools/people/<id>.mjs, with the engine's own workshop (its docs/PEOPLE.md tells how a person is described). About 40 seconds a person.
//   node next/tools/people.mjs [ids]
// Needs, once, in tools/data/cache/mh: MakeHuman's data, which is free of rights (CC0), and the packages the workshop is written with:
//   git clone --depth 1 https://github.com/makehumancommunity/mpfb2 mpfb2      (only src/mpfb/data is read)
//   mkdir shop && cd shop && npm init -y && npm install --ignore-scripts three@0.188.0 meshoptimizer@1.3.0 sharp@0.35.6 three-mesh-bvh@0.10.1
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { CACHE, DATA, ROOT } from './ours.mjs';
const SHOP = path.join(CACHE, 'mh/shop'), FROM = path.join(ROOT, 'next/tools/people'), own = fs.readdirSync(FROM).map(f => f.replace(/\.mjs$/, '')), ids = process.argv.slice(2).length ? process.argv.slice(2) : own;
for (const id of ids) if (!own.includes(id)) throw new Error(`there is no next/tools/people/${id}.mjs`);
// (the engine's copy stays as it is: the workshop is copied, and works in its own folder)
fs.cpSync(path.join(CACHE, 'boris-bikes/tools/people'), path.join(SHOP, 'tools/people'), { recursive: true }); for (const f of ['chrome.mjs', 'serve.mjs']) fs.copyFileSync(path.join(CACHE, 'boris-bikes/tools', f), path.join(SHOP, 'tools', f));
const pkg = path.join(SHOP, 'package.json'); fs.writeFileSync(pkg, JSON.stringify({ ...JSON.parse(fs.readFileSync(pkg, 'utf8')), type: 'module' }));
fs.mkdirSync(path.join(SHOP, 'public/data/people'), { recursive: true }); fs.mkdirSync(path.join(DATA, 'people'), { recursive: true }); for (const id of ids) fs.copyFileSync(path.join(FROM, id + '.mjs'), path.join(SHOP, 'tools/people/cast', id + '.mjs'));
const r = spawnSync(process.execPath, ['tools/people/build.mjs', ...ids], { cwd: SHOP, stdio: 'inherit', env: { ...process.env, MH: path.join(CACHE, 'mh/mpfb2/src/mpfb/data') } }); if (r.status) process.exit(r.status);
for (const id of ids) fs.copyFileSync(path.join(SHOP, 'public/data/people', id + '.json'), path.join(DATA, 'people', id + '.json')); console.log(ids.length, 'people made');
