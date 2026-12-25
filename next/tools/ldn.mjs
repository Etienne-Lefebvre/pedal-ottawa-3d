// Writes and reads the ride's own data files (next/data/*.z): a JSON head and lists of numbers, zipped. Numbers are stored as steps from the one `s` places before, with their first
// bytes together, then their second bytes: that zips to about half. The idea and the format are Boris Bikes' (tools/zip.mjs, MIT); src/net.js puts them back, number for number.
import { gzip, gunzipSync } from 'node:zlib'; import { promisify } from 'node:util';
const gz = promisify(gzip), NAME = new Map([[Float32Array, 'float32'], [Uint32Array, 'uint32'], [Int32Array, 'int32'], [Uint16Array, 'uint16'], [Int16Array, 'int16'], [Uint8Array, 'uint8']]), TYPE = Object.fromEntries([...NAME].map(([a, b]) => [b, a]));
function shuffle(raw, w, s) { const n = raw.length / w, out = Buffer.alloc(raw.length), g = w === 4 ? i => raw.readUInt32LE(i * 4) : w === 2 ? i => raw.readUInt16LE(i * 2) : i => raw[i]; for (let i = 0; i < n; i++) { const v = (i >= s ? g(i) - g(i - s) : g(i)) >>> 0; for (let b = 0; b < w; b++) out[b * n + i] = v >>> (b * 8); } return out; }
/** head: anything JSON can hold. sections: { name: typed array }. Steps are tried for each list, and the shortest stays. */
export async function write(head, sections, tries = [1, 2, 3, 4, 5, 8]) {
  const body = [], at = {}; let off = 0; await Promise.all(Object.entries(sections).map(async ([k, a]) => { const w = a.BYTES_PER_ELEMENT, raw = Buffer.from(a.buffer, a.byteOffset, a.byteLength); let best = [raw, 0]; if (raw.length >= 64) { let size = (await gz(raw, { level: 6 })).length; for (const [s, x, n] of await Promise.all(tries.map(async s => { const x = shuffle(raw, w, s); return [s, x, (await gz(x, { level: 6 })).length]; }))) if (n < size) { size = n; best = [x, s]; } } at[k] = best; }));
  const list = {}; for (const [k, a] of Object.entries(sections)) { const [raw, s] = at[k], pad = -raw.length & 7; list[k] = [NAME.get(a.constructor), off, a.length, ...(s ? [s] : [])]; body.push(raw, Buffer.alloc(pad)); off += raw.length + pad; }
  let h = JSON.stringify({ sections: list, ...head }); while ((8 + Buffer.byteLength(h)) % 8) h += ' '; const l = Buffer.alloc(8); l.write('LDN2', 0, 'latin1'); l.writeUInt32LE(Buffer.byteLength(h), 4); return gz(Buffer.concat([l, Buffer.from(h), ...body]), { level: 9 });
}
/** The same outside a browser as src/data.js gives inside one: { head, get, lines }. */
export function read(file) {
  const raw = gunzipSync(file), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), n = new DataView(b).getUint32(4, true), head = JSON.parse(Buffer.from(b, 8, n).toString()), done = new Map();
  const get = k => { if (done.has(k)) return done.get(k); const q = head.sections[k]; if (!q) return new Uint32Array(0); const [t, off, len, s] = q, T = TYPE[t], w = T.BYTES_PER_ELEMENT, out = new T(b, 8 + n + off, len); if (s) { const src = Buffer.from(b.slice(8 + n + off, 8 + n + off + len * w)), a = new (w === 4 ? Uint32Array : w === 2 ? Uint16Array : Uint8Array)(b, 8 + n + off, len); for (let i = 0; i < len; i++) { let v = 0; for (let k = 0; k < w; k++) v |= src[k * len + i] << (8 * k); a[i] = i >= s ? v + a[i - s] : v; } } done.set(k, out); return out; };
  const lines = k => { const at = get(k + '.at'), xy = get(k + '.xy'); return { n: Math.max(0, at.length - 1), at, xy, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; }; return { head, get, lines };
}
