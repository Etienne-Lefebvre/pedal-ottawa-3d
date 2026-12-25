// Fetches the two untouched copies that the new ride is built on, always the same versions: node next/fetch-engine.mjs
// They go to tools/data/cache/ (not in Git). What is there already stays.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync, execSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), CACHE = path.resolve(process.env.OTTAWA_CACHE || path.join(HERE, '../tools/data/cache')), COMMIT = 'bcf2465', THREE = '0.188.0', git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
fs.mkdirSync(CACHE, { recursive: true }); const engine = path.join(CACHE, 'boris-bikes'), three = path.join(CACHE, 'three-0.188');
if (!fs.existsSync(path.join(engine, 'src/main.js'))) { git('clone', '--quiet', 'https://github.com/terminum-labs/boris-bikes', engine); git('-C', engine, 'checkout', '--quiet', COMMIT); }
const at = git('-C', engine, 'rev-parse', '--short=7', 'HEAD'); if (at !== COMMIT) throw new Error(`the engine in ${engine} is at ${at}, not at ${COMMIT}`);
if (!fs.existsSync(path.join(three, 'package/build/three.module.js'))) { fs.mkdirSync(three, { recursive: true }); execSync(`npm pack --silent three@${THREE}`, { cwd: three, stdio: ['ignore', 'pipe', 'inherit'] }); execFileSync('tar', ['xzf', `three-${THREE}.tgz`], { cwd: three }); }
const v = JSON.parse(fs.readFileSync(path.join(three, 'package/package.json'), 'utf8')).version; if (v !== THREE) throw new Error(`three.js in ${three} is ${v}, not ${THREE}`); console.log(`engine ${at}, three.js ${v}`);
