// What the ride knows of the whole city from its first moment on (next/tools/split.mjs): streets, crossings, water, bridges, trees and the heights of the ground. The rest comes in blocks (blocks.js).
import { openPack, part } from './data.js'; import { sorry } from './sorry.js';
const bar = globalThis.document?.querySelector('.load i'); // the loading page is there before any of the program: this file is the first fifth of the way
const load = () => openPack('./data/map.z', f => { if (bar) bar.style.width = (f * 20).toFixed(1) + '%'; });
// Every other file needs the map before it can begin, so nothing of them runs yet when it doesn't come: a second try, then the page says so itself and the rest waits for ever
export const MAP = await load().catch(() => new Promise(r => setTimeout(r, 1500)).then(load)).catch(e => { if (!globalThis.document) throw e; sorry(e); return new Promise(() => {}); });
export const GP = part(MAP, 'g'), SP = part(MAP, 's'), SIZE = MAP.head.size;
