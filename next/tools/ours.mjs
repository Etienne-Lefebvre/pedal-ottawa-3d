// Lets the tools use the current ride's own modules outside a browser: import { ours } from './ours.mjs'; const { TERRAIN } = await ours('js/terrain.js')
// With OTTAWA_MAP=wide they get the city data and the terrain of the whole map (tools/sources.mjs) in place of the first ride's
import { registerHooks } from 'node:module'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { CITY_FILE, TERRAIN_FILE, WIDE } from '../../tools/sources.mjs'; export { WIDE };
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), CACHE = process.env.OTTAWA_CACHE || path.join(ROOT, 'tools/data/cache'), DATA = path.join(ROOT, 'next/data');
const three = path.join(CACHE, 'three-0.188/package'), at = f => pathToFileURL(path.join(three, f)).href;
if (WIDE) process.env.OTTAWA_TERRAIN = pathToFileURL(TERRAIN_FILE).href;
registerHooks({ resolve: (name, context, next) => WIDE && name.endsWith('ottawa-geodata.js') ? { url: pathToFileURL(CITY_FILE).href, shortCircuit: true } : name.startsWith('../ours/') ? { url: pathToFileURL(path.join(ROOT, name.slice(8))).href, shortCircuit: true } /* as the server hands them out */ : name === 'three' || name === 'three/webgpu' ? { url: at('build/three.webgpu.js'), shortCircuit: true } : name === 'three/tsl' ? { url: at('build/three.tsl.js'), shortCircuit: true } : name.startsWith('three/addons/') ? { url: at('examples/jsm/' + name.slice(13)), shortCircuit: true } : next(name, context) });
export const ours = file => import(pathToFileURL(WIDE && file === 'js/ottawa-geodata.js' ? CITY_FILE : path.join(ROOT, file)).href);
/** The city as the map's builder reads it, and the folder of what it builds */
export const TOWN = WIDE ? path.join(CACHE, 'wide/ottawa.json') : path.join(CACHE, 'next/ottawa.json'), BUILT = WIDE ? path.join(CACHE, 'wide/built') : DATA;
