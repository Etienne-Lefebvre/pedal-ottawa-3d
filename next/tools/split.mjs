// Cuts the finished map into what the ride loads: node next/tools/split.mjs
//   map.z        what it needs everywhere from the start: the street network, crossings, traffic lights, water, the outlines of the bridges, the heights of the ground, and the trees
//   b/<x>_<z>.z  one block of 512 m: its ground, curbs, buildings, and what stands on its streets
// The ride builds the blocks near you and takes down those far behind. Run it after build_map.py and ground.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { BUILT, DATA } from './ours.mjs'; import { pack } from './pack.mjs'; import { write } from './ldn.mjs';
const { findKerbs } = await import('../src/road/crossings.js'), SIZE = 512, REACH = 27; // metres: a block, and how far a wall looks for the house across (src/facade/survey.js looks 26 m)
const G = pack('ground.json'), B = pack('buildings.json'), S = pack('streets.json'), T = G.head.tile, PER = SIZE / T, key = (x, z) => Math.floor(x / SIZE) + '_' + Math.floor(z / SIZE), blocks = new Map(), at = k => { let b = blocks.get(k); if (!b) blocks.set(k, b = { tiles: [], under: [], over: [], houses: [], pts: [], stalls: [], signs: [], lines: {} }); return b; };
const join = (T, L) => { let n = 0; for (const a of L) n += a.length; const o = new T(n); n = 0; for (const a of L) { o.set(a, n); n += a.length; } return o; }, polylines = (o, name, L, T = Float32Array) => { const at = new Uint32Array(L.length + 1); L.forEach((l, i) => at[i + 1] = at[i] + l.length / 2); o[name + '.at'] = at; o[name + '.xy'] = join(T, L); };
const copy = (P, names) => Object.fromEntries(names.filter(k => P.head.sections[k]).map(k => [k, P.get(k)])), named = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));

// ---------- the ground
for (const kind of ['tiles', 'under', 'over']) for (const t of G.head[kind]) at(Math.floor(t[0] / PER) + '_' + Math.floor(t[1] / PER))[kind].push(t);
const V = G.get('v'), I = G.get('i'), K = G.lines('kerb');
function ground(b, o) { // the pieces of its tiles, one after the other
  const v = [], ix = [], kerb = [], ids = [], head = {}; let nv = 0, ni = 0; for (const kind of ['tiles', 'under', 'over']) head[kind] = b[kind].map(t => { const q = [...t]; for (const p of [2, 6, 10, 14, 22]) { const [vo, vn, io, ii] = t.slice(p, p + 4); if (!ii) { q[p] = q[p + 1] = q[p + 2] = q[p + 3] = 0; continue; } v.push(V.subarray(vo * 2, (vo + vn) * 2)); ix.push(I.subarray(io, io + ii)); q[p] = nv; q[p + 2] = ni; nv += vn; ni += ii; } q[18] = kerb.length; for (let i = t[18]; i < t[18] + t[19]; i++) { kerb.push(K.of(i)); ids.push(i); } return q; });
  o['g.v'] = join(Uint16Array, v); let top = 0; for (const a of ix) for (const q of a) if (q > top) top = q; o['g.i'] = join(top > 65535 ? Uint32Array : Uint16Array, ix); polylines(o, 'g.kerb', kerb, K.xy?.constructor || Float32Array); o['g.kerbid'] = Uint32Array.from(ids); return head;
}

// ---------- the buildings: a house belongs to the block its middle lies in. The houses next to a block come along as bare outlines, because its walls ask what they stand against
const ring = B.lines('ring'), rings = B.get('rings'), main = B.get('main'), N = main.length, planeAt = B.get('plane.at'), plane = B.get('plane.abc'), shops = B.get('shops'), box = new Map(), partsOf = new Map(), shopsOf = new Map();
for (let i = 0; i < N; i++) { const m = main[i]; let b = box.get(m); if (!b) box.set(m, b = [1e9, 1e9, -1e9, -1e9]); if (!partsOf.has(m)) partsOf.set(m, []); partsOf.get(m).push(i); const r = ring.of(rings[i]); for (let k = 0; k < r.length; k += 2) { b[0] = Math.min(b[0], r[k]); b[1] = Math.min(b[1], r[k + 1]); b[2] = Math.max(b[2], r[k]); b[3] = Math.max(b[3], r[k + 1]); } }
for (let i = 0; i < shops.length; i += 5) { const m = main[shops[i + 3]]; if (!shopsOf.has(m)) shopsOf.set(m, []); shopsOf.get(m).push(i); }
const home = new Map(); for (const [m, b] of box) { const k = key((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); home.set(m, k); at(k).houses.push(m); }
const GR = 64, near = new Map(); for (const [m, b] of box) for (let i = Math.floor(b[0] / GR); i <= Math.floor(b[2] / GR); i++) for (let j = Math.floor(b[1] / GR); j <= Math.floor(b[3] / GR); j++) { const k = i + ',' + j; if (!near.has(k)) near.set(k, []); near.get(k).push(m); }
const PER_PART = Object.entries(B.head.sections).filter(([k, q]) => q[2] === N && !k.includes('.') && k !== 'rings' && k !== 'main').map(([k]) => k), NEEDED = new Set(['h', 'mh', 'base']);
function buildings(b, k, o) {
  const next = new Set(); for (const m of b.houses) { const [x0, z0, x1, z1] = box.get(m); for (let i = Math.floor((x0 - REACH) / GR); i <= Math.floor((x1 + REACH) / GR); i++) for (let j = Math.floor((z0 - REACH) / GR); j <= Math.floor((z1 + REACH) / GR); j++) for (const q of near.get(i + ',' + j) || []) if (home.get(q) !== k && !next.has(q)) { const c = box.get(q); if (c[0] < x1 + REACH && c[2] > x0 - REACH && c[1] < z1 + REACH && c[3] > z0 - REACH) next.add(q); } }
  const own = b.houses.flatMap(m => partsOf.get(m)), all = [...own, ...[...next].flatMap(m => partsOf.get(m))], place = new Map(all.map((p, i) => [p, i])), L = [], from = [0], P = [], pat = [0];
  all.forEach((p, i) => { for (let r = rings[p]; r < (i < own.length ? rings[p + 1] : rings[p] + 1); r++) L.push(ring.of(r)); from.push(L.length); if (i < own.length) P.push(plane.subarray(planeAt[p] * 3, planeAt[p + 1] * 3)); pat.push(pat.at(-1) + (i < own.length ? planeAt[p + 1] - planeAt[p] : 0)); });
  polylines(o, 'b.ring', L); o['b.rings'] = Uint32Array.from(from); o['b.main'] = Uint32Array.from(all, p => place.get(main[p])); o['b.plane.at'] = Uint32Array.from(pat); o['b.plane.abc'] = join(Float32Array, P);
  for (const q of PER_PART) { const a = B.get(q); o['b.' + q] = a.constructor.from(all, (p, i) => i < own.length || NEEDED.has(q) ? a[p] : 0); }
  o['b.shops'] = shops.constructor.from(b.houses.flatMap(m => (shopsOf.get(m) || []).flatMap(i => [...shops.subarray(i, i + 3), place.get(shops[i + 3]), shops[i + 4]]))); return { own: own.length };
}

// ---------- what stands on the streets
const pts = S.get('pts'), up = S.get('ptsup'), kinds = S.head.kinds, TREE = kinds.indexOf('tree'), trees = []; for (let i = 0; i < up.length; i++) { const p = pts.subarray(i * 6, i * 6 + 6); if (p[0] === TREE) trees.push(i); else at(key(p[1], p[2])).pts.push(i); }
const stalls = S.get('stalls'); for (let i = 0; i < stalls.length; i += 4) at(key(stalls[i], stalls[i + 1])).stalls.push(i);
const middle = p => { const n = p.length / 2, k = n >> 1; return n % 2 ? [p[k * 2], p[k * 2 + 1]] : [(p[k * 2 - 2] + p[k * 2]) / 2, (p[k * 2 - 1] + p[k * 2 + 1]) / 2]; };
for (const s of S.head.signs || []) at(key(s[0], s[1])).signs.push(s);
/** Long lines are cut, so that no block holds what lies far away. */
const cut = p => { const out = []; let from = 0, L = 0; for (let k = 2; k < p.length; k += 2) { L += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); if (L > 240 && k + 2 < p.length) { out.push(p.slice(from, k + 2)); from = k; L = 0; } } out.push(p.slice(from)); return out; };
const LINES = { track: ['trackat', 5], hwy: ['hwyat', 3], stair: ['stairat', 3, true], railway: [null, 0], sep: ['sepup', 1], ride: ['rideat', 3, true] };
for (const [name, [also, n, whole]] of Object.entries(LINES)) { const L = S.lines(name), a = also && S.get(also); for (let i = 0; i < L.n; i++) for (const p of whole ? [L.of(i)] : cut(L.of(i))) (at(key(...middle(p))).lines[name] ??= []).push([p, a ? a.subarray(i * n, i * n + n) : null]); }
function street(b, o) {
  const T = pts.constructor; o['s.pts'] = join(T, b.pts.map(i => pts.subarray(i * 6, i * 6 + 6))); o['s.ptsup'] = Uint8Array.from(b.pts, i => up[i]); o['s.ptsid'] = Uint32Array.from(b.pts); o['s.stalls'] = join(stalls.constructor, b.stalls.map(i => stalls.subarray(i, i + 4))); o['s.stallid'] = Uint32Array.from(b.stalls, i => i / 4);
  for (const [name, [also, n]] of Object.entries(LINES)) { const L = b.lines[name] || []; polylines(o, 's.' + name, L.map(q => q[0]), S.get(name + '.xy').constructor); if (also) o['s.' + also] = join(S.get(also).constructor, L.map(q => q[1])); } return { signs: b.signs };
}

// ---------- everywhere
const all = {}, sides = findKerbs(G), per = 29; { const c = new Float32Array(sides.length * per); sides.forEach((q, i) => { c.set([q.x, q.z, q.a, q.w, q.kind], i * per); q.side.forEach((r, j) => { if (r) c.set([1, r.x, r.z, r.tx, r.tz, r.nx, r.nz, r.t, Math.min(99, r.room), r.ramp ? 1 : 0], i * per + 5 + j * 12); }); }); all['g.crossing'] = c; }
Object.assign(all, named('g.', copy(G, ['cstyle', 'stops', 'river.v', 'river.i', 'river.y', 'bank.at', 'bank.xy', 'bank.y', 'rim.at', 'rim.xy', 'rimof', 'pier'])), named('s.', copy(S, ['nodes', 'edges', 'edge.at', 'edge.xy', 'lanes', 'bike', 'upy.at', 'upy.xy', 'ctl', 'trim', 'walk.at', 'walk.xy', 'walkname', 'signals'])));
{ const t = S.get('tree'), T = pts.constructor; all['s.trees'] = join(T, trees.map(i => pts.subarray(i * 6, i * 6 + 6))); all['s.treeid'] = Uint32Array.from(trees); all['s.tree'] = t; const missed = Object.keys(S.head.sections).filter(k => !['pts', 'ptsup', 'stalls'].includes(k) && !Object.keys(LINES).some(l => k.startsWith(l)) && !all['s.' + k]); if (missed.length) console.log('left out of the streets:', missed.join(' ')); const other = Object.entries(G.head.sections).filter(([k, q]) => q[2] && !['v', 'i', 'cross', 'kerb.at', 'kerb.xy'].includes(k) && !all['g.' + k]).map(([k, q]) => k + ' ' + q[2]); if (other.length) console.log('left out of the ground:', other.join(', ')); }
const bin = f => { const b = fs.readFileSync(path.join(BUILT, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
{ const b = bin('ground.bin'), v = new DataView(b), n = v.getUint16(4, true) * v.getUint16(6, true); all['h.ground'] = new Int16Array(b, 24, n); all.h = { cols: v.getUint16(4, true), rows: v.getUint16(6, true), at: [8, 12, 16, 20].map(o => v.getFloat32(o, true)) }; const d = bin('decks.bin'), w = new DataView(d), m = w.getUint32(4, true); all['h.deckat'] = new Uint32Array(d.slice(8, 8 + m * 4)); all['h.deck'] = new Int16Array(d.slice(8 + m * 4, 8 + m * 6)); }
const height = all.h; delete all.h; const g = G.head, out = path.join(DATA, 'b'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const sizes = {}, list = [...blocks].filter(([, b]) => b.tiles.length || b.houses.length || b.pts.length); let left = list.slice(), total = 0; await Promise.all(Array.from({ length: 6 }, async () => { for (let q; q = left.shift();) { const [k, b] = q, o = {}, head = { g: ground(b, o), b: buildings(b, k, o), s: street(b, o) }, z = await write(head, Object.fromEntries(Object.entries(o).filter(([, a]) => a.length))); fs.writeFileSync(path.join(out, k + '.z'), z); sizes[k] = z.length; total += z.length; } }));
const head = { size: SIZE, blocks: list.map(([k]) => [...k.split('_').map(Number), sizes[k]]), height, g: { tile: T, bounds: g.bounds, area: g.area, zero: g.zero, decks: g.decks, wall: g.wall, churches: g.churches }, s: { names: S.head.names, hoods: S.head.hoods, kinds, rows: S.head.rows || [] } }, map = await write(head, all, [1, 2, 3, 4, 8, height.cols]); fs.writeFileSync(path.join(DATA, 'map.z'), map);
const L = Object.values(sizes).sort((a, b) => a - b); console.log(`map.z ${(map.length / 1e6).toFixed(2)} MB; ${list.length} blocks ${(total / 1e6).toFixed(1)} MB, middle one ${(L[L.length >> 1] / 1e3).toFixed(0)} kB, largest ${(L.at(-1) / 1e3).toFixed(0)} kB`);
