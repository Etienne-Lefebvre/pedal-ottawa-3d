// Reads the world files outside a browser: const { head, get, lines } = pack('streets.json')
import fs from 'node:fs'; import path from 'node:path'; import { BUILT, WIDE } from './ours.mjs';
const T = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, uint8: Uint8Array };
export function pack(file) {
  const b = WIDE ? fs.readFileSync(path.join(BUILT, file.replace('.json', '.pack'))) : Buffer.concat(JSON.parse(fs.readFileSync(path.join(BUILT, file))).map(s => Buffer.from(s, 'base64'))), B = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n = new DataView(B).getUint32(4, true), head = JSON.parse(Buffer.from(B, 8, n).toString());
  const get = k => { const [t, o, c] = head.sections[k]; return new T[t](B, 8 + n + o, c); }, lines = k => { const at = get(k + '.at'), xy = get(k + '.xy'); return { n: at.length - 1, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; }; return { head, get, lines };
}
