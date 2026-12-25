// Reads the packed world files written by next/tools/split.mjs
import { lonLatToWorld } from '../ours/js/ottawa-frame.js';
import { unshuffle } from './net.js';
const TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };

/** Opens a packed file: { head, get(name), lines(name) }. What the file doesn't hold is an empty list. onBytes hears how much of it has arrived, 0 to 1. */
export async function openPack(url, onBytes, o) {
  const res = await fetch(url, o); if (!res.ok) throw new Error(`${url}: ${res.status}`); let got = 0; const all = +res.headers.get('content-length'), count = new TransformStream({ transform(c, to) { got += c.length; if (all) onBytes?.(Math.min(1, got / all)); to.enqueue(c); } });
  const buf = new Uint8Array(await new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (String.fromCharCode(...buf.subarray(0, 4)) !== 'LDN2') throw new Error(`${url}: not a world file`);
  const hl = new DataView(buf.buffer).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + hl))); unshuffle(buf, head, 8 + hl);
  const get = k => { const q = head.sections[k]; return q ? new TYPES[q[0]](buf.buffer, 8 + hl + q[1], q[2]) : new Uint32Array(0); };
  // polylines are stored as an offsets table plus one flat xz array
  const lines = k => { const at = get(k + '.at'), xy = get(k + '.xy'); return { n: Math.max(0, at.length - 1), at, xy, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; };
  return { head, get, lines };
}
/** One of the three parts of a file: g the ground, b the buildings, s the streets. */
export const part = (p, k) => ({ head: p.head[k], get: n => p.get(k + '.' + n), lines: n => p.lines(k + '.' + n) });

export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angleTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/** Metres east and south of Laurier and Elgin. */
export const project = (lat, lon) => { const p = lonLatToWorld(lon, lat); return [p.x, p.z]; };

// uniforms every shader shares
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uDay: { value: 1 }, uWind: { value: 1 },
  uAir: { value: null }, uRise: { value: 0 },
};
