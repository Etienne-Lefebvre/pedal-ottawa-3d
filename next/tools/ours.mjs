// Lets the tools use the current ride's own modules outside a browser: import { ours } from './ours.mjs'; const { TERRAIN } = await ours('js/terrain.js')
import { registerHooks } from 'node:module'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), CACHE = process.env.OTTAWA_CACHE || path.join(ROOT, 'tools/data/cache'), DATA = path.join(ROOT, 'next/data');
const three = path.join(CACHE, 'three-0.188/package'), at = f => pathToFileURL(path.join(three, f)).href;
registerHooks({ resolve: (name, context, next) => name.startsWith('../ours/') ? { url: pathToFileURL(path.join(ROOT, name.slice(8))).href, shortCircuit: true } /* as the server hands them out */ : name === 'three' || name === 'three/webgpu' ? { url: at('build/three.webgpu.js'), shortCircuit: true } : name === 'three/tsl' ? { url: at('build/three.tsl.js'), shortCircuit: true } : name.startsWith('three/addons/') ? { url: at('examples/jsm/' + name.slice(13)), shortCircuit: true } : next(name, context) });
export const ours = file => import(pathToFileURL(path.join(ROOT, file)).href);
