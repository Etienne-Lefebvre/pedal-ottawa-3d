// The proof only: London cut down to Ottawa's size (?small), without its landmarks and its horizon, to see what a town of 4.7 km² costs.
import { BRIDGE, spot, HALF, EDGES } from './dip.js';
export const small = typeof location !== 'undefined' && /[?&]small/.test(location.search);
export const BOX = [-1792, -1792, 256, 512]; // 2.0 x 2.3 km from Marylebone to Whitehall, without the Thames; whole squares of 256 m
export const inside = (x, z) => !small || x > BOX[0] && z > BOX[1] && x < BOX[2] && z < BOX[3];
const lines = (L, keep) => { const l = []; for (let i = 0; i < L.n; i++) { const p = L.of(i); if (keep(p)) l.push(p); } return { n: l.length, of: i => l[i], at: null, xy: null }; };
const near = p => { for (let k = 0; k < p.length; k += 2) if (inside(p[k], p[k + 1])) return true; return false; };

/** The ground, without the squares outside. */
export function cutGround(gp) {
  if (!small) return gp; const T = gp.head.tile, made = {}, inTile = t => inside((t[0] + .5) * T, (t[1] + .5) * T);
  for (const k of ['river', 'pond', 'bridge', 'rail']) { const v = gp.get(k + '.v'), ix = gp.get(k + '.i'), o = []; for (let i = 0; i < ix.length; i += 3) if (inside((v[ix[i] * 2] + v[ix[i + 1] * 2] + v[ix[i + 2] * 2]) / 3, (v[ix[i] * 2 + 1] + v[ix[i + 1] * 2 + 1] + v[ix[i + 2] * 2 + 1]) / 3)) o.push(ix[i], ix[i + 1], ix[i + 2]); made[k + '.i'] = new Uint32Array(o); }
  const C = gp.get('cross'), cross = []; for (let i = 0; i < C.length; i += 5) if (inside(C[i], C[i + 1])) cross.push(...C.subarray(i, i + 5)); made.cross = new Float32Array(cross);
  const cl = gp.lines('centre'), ck = gp.get('ckind'), kept = []; for (let i = 0; i < cl.n; i++) if (near(cl.of(i))) kept.push(ck[i]); made.ckind = new Uint8Array(kept);
  return { head: { ...gp.head, tiles: gp.head.tiles.filter(inTile), bounds: BOX, area: undefined }, get: k => made[k] ?? gp.get(k), lines: k => ['kerb', 'yellow'].includes(k) ? gp.lines(k) : lines(gp.lines(k), near) };
}
/** The buildings that stand inside, numbered afresh. */
export function cutBuildings(bp) {
  if (!small) return bp; const ring = bp.lines('ring'), rings = bp.get('rings'), n = bp.get('h').length, keep = [], R = [], at = [0]; let c = 0;
  for (let i = 0; i < n; i++) { const p = ring.of(rings[i]); if (!inside(p[0], p[1])) continue; keep.push(i); for (let j = rings[i]; j < rings[i + 1]; j++) { const q = ring.of(j); R.push(q); c += q.length / 2; } at.push(R.length); }
  const xy = new Float32Array(c * 2), ra = new Uint32Array(R.length + 1); let o = 0; R.forEach((q, i) => { xy.set(q, o * 2); o += q.length / 2; ra[i + 1] = o; });
  const made = { rings: Uint32Array.from(at), 'ring.at': ra, 'ring.xy': xy }, get = k => made[k] ??= (a => { const b = new a.constructor(keep.length); keep.forEach((i, j) => b[j] = a[i]); return b; })(bp.get(k));
  console.info(`${keep.length} of ${n} buildings`); return { head: bp.head, get, lines: k => ({ n: ra.length - 1, at: ra, xy, of: i => xy.subarray(ra[i] * 2, ra[i + 1] * 2) }) };
}
/** The open land between the houses. */
export const cutOpen = o => !small || !o ? o : { ...o, lawns: o.lawns.filter(r => near(r[0])), gravel: o.gravel.filter(r => near(r[0])), fields: o.fields.filter(f => inside(f[0], f[1])), trees: o.trees.filter(q => inside(q[0], q[1])), plants: o.plants.filter(q => inside(q[1], q[2])), beds: o.beds.filter(q => inside(q[0], q[1])), things: Object.fromEntries(Object.entries(o.things).map(([k, L]) => [k, L.filter(q => inside(q[0], q[1]))])) };
const out = q => BRIDGE && !!spot(q.x, q.z, HALF + 1);
/** Lists of places in the layout; rows of parked cars go by the middle of their street. */
export function cutLayout(L, S) {
  if (!small) return L; const f = l => l.filter(q => inside(q.x, q.z) && !out(q)); const o = {}; for (const k in L) o[k] = k === 'docks' ? L.docks : k === 'rows' ? L.rows.filter(r => { if (BRIDGE && EDGES.includes(r[0])) return false; const q = S.at(r[0], S.len[r[0]] / 2); return inside(q.x, q.z); }) : k === 'things' ? Object.fromEntries(Object.entries(L.things).map(([i, l]) => [i, f(l)])) : k === 'plaque' ? L.plaque : f(L[k]); return o;
}
