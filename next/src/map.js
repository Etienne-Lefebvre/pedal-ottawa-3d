// What the ride knows of the whole city from its first moment on (next/tools/split.mjs): streets, crossings, water, bridges, trees and the heights of the ground. The rest comes in blocks (blocks.js).
import { openPack, part } from './data.js';
/** Whoever shows how far the loading has come puts a function in here. */
export const LOADED = { bytes: 0, tell: null };
export const MAP = await openPack('./data/map.z', n => { LOADED.bytes += n; LOADED.tell?.(LOADED.bytes); });
export const GP = part(MAP, 'g'), SP = part(MAP, 's'), SIZE = MAP.head.size;
