// The ride's plain-number modules in node, without a browser: the map, the heights, the streets, the bridges. `await ride('land.js')` gives next/src/land.js, or the engine's file if we have none of our own.
// OTTAWA_DATA names another folder than next/data to read the map from.
import { registerHooks } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url'; import { ROOT, CACHE } from './ours.mjs';
const NEXT = path.join(ROOT, 'next'), cache = f => path.join(CACHE, f), DATA = process.env.OTTAWA_DATA || path.join(NEXT, 'data'), LIB = cache('three-0.188/package'), url = f => pathToFileURL(f).href;
const find = sub => sub.startsWith('ours/') ? path.join(ROOT, sub.slice(5)) : sub.startsWith('data/') ? path.join(DATA, sub.slice(5)) : fs.existsSync(path.join(NEXT, sub)) ? path.join(NEXT, sub) : cache('boris-bikes/' + sub);
registerHooks({ resolve(name, from, next) {
  if (name === 'three') return { url: url(path.join(LIB, 'build/three.module.js')), shortCircuit: true }; if (name.startsWith('three/addons/')) return { url: url(path.join(LIB, 'examples/jsm', name.slice(13))), shortCircuit: true };
  const at = from.parentURL?.startsWith('file:') ? path.dirname(fileURLToPath(from.parentURL)).replaceAll('\\', '/').match(/\/(?:next|boris-bikes)\/(src.*)$/) : null; if (at && name.startsWith('.')) return { url: url(find(path.posix.normalize(at[1] + '/' + name))), shortCircuit: true };
  return next(name, from); } });
const web = globalThis.fetch; globalThis.fetch = async (u, o) => String(u).startsWith('./data/') ? new Response(fs.readFileSync(path.join(DATA, String(u).slice(7)))) : web(u, o);
Object.assign(globalThis, { window: globalThis, self: globalThis, location: { search: '', hash: '', href: 'http://127.0.0.1/' }, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() { } }) }); globalThis.addEventListener ??= () => { };
export const ride = f => import(url(path.join(NEXT, 'src', f)));
