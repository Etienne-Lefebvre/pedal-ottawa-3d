// What the ride knows of the whole city from its first moment on (next/tools/split.mjs): streets, crossings, water, bridges, trees and the heights of the ground. The rest comes in blocks (blocks.js).
import { openPack, part } from './data.js';
const bar = globalThis.document?.querySelector('.load i'); // the loading page is there before any of the program: this file is the first fifth of the way
export const MAP = await openPack('./data/map.z', f => { if (bar) bar.style.width = (f * 20).toFixed(1) + '%'; });
export const GP = part(MAP, 'g'), SP = part(MAP, 's'), SIZE = MAP.head.size;
