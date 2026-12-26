// tools/register-roofs.mjs — roofs of the kind the City's Heritage Register names (js/heritage-roofs.js), at the heights the federal 1 m survey shows.
//
// The survey alone is too coarse for a house eight metres wide: it blurs a gable into a flat roof. The register says what kind of roof a house has and how many
// storeys, so only the measures are left to find: where the main block ends and the porch and the tail begin, how high the eaves are and how steep it is.
// Each is tried in turn, and the one that agrees best with the survey stays. next/tools/gather.mjs puts these parts (js/building-shapes.js) in place of the fitted ones.
import { cutRings, inRings, roofAt, signedArea, toRings, pairs } from '../js/building-shapes.js';
import { upright } from '../js/heritage-roofs.js';
import { mainAxis } from './fit-roofs.mjs';
import { withMansard } from './shape-buildings.mjs';

const CAP = 2.5, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
/** Letters of js/heritage-roofs.js: gable to the street, gable to the sides, hipped, hipped with its top cut off, gambrel, mansard, flat, and sloping in a way the register calls irregular */
export const KINDS = { G: 'front gable', S: 'side gable', H: 'hipped', T: 'truncated hip', B: 'gambrel', M: 'mansard', F: 'flat', A: 'another' };
const BINS = new Float64Array(1200);
/** The middle of some heights, each with its weight (to 5 cm: counted in bins, because it is asked for a million times) */
const median = (list, h, w = (c) => c.w) => { let all = 0, lo = 1199, hi = 0; list.forEach((c, i) => { const k = Math.max(0, Math.min(1199, Math.round((h(c, i) + 10) * 20))); BINS[k] += w(c); all += w(c); if (k < lo) lo = k; if (k > hi) hi = k; }); let s = 0, out = 0, found = false; for (let k = lo; k <= hi; k++) { s += BINS[k]; BINS[k] = 0; if (!found && s >= all / 2) { out = k / 20 - 10; found = true; } } return out; };

/** Which kind of roof a building's parts give it: a letter of KINDS, G for any gable, or '' for something else */
export function kindOf(b) {
  if (!b.parts?.length) return 'F'; if (b.parts.some((p) => p.m)) return 'M';
  const main = [...b.parts].sort((p, q) => Math.abs(signedArea(pairs(q.r))) - Math.abs(signedArea(pairs(p.r))))[0], steep = main.p.filter((p) => Math.hypot(p[1], p[2]) > 0.15).length;
  return steep === 0 ? 'F' : steep === 2 ? 'G' : steep > 2 ? main.p.length > steep ? 'T' : 'H' : '';
}

/** The slopes that make up a roof: how far in from which sides, how steep, and where it is cut off. sides: which of [left, right, back, front] stand free. */
function shapes(kind, W, D, free) {
  const out = [], pick = (list) => list.filter((i) => free[i]);
  if (kind === 'F') return [{ sides: [], cap: 0, price: 0 }];
  if (kind === 'A') return ['G', 'S', 'H', 'T'].flatMap((k) => shapes(k, W, D, free).map((m) => ({ ...m, price: m.price + (k === 'T' ? 0.5 : 0) }))).sort((p, q) => p.S - q.S); // (whichever agrees best with the survey)
  if (kind === 'G') { const s = pick([0, 1]); if (s.length === 1) for (const S of [0.75, 0.95, 1.2]) out.push({ sides: [0, 1], S, price: 0 }); /* (half a double house has either its own gable or half of a common one) */ for (const S of [0.6, 0.75, 0.9, 1.05, 1.25, 1.45]) out.push({ sides: s.length ? s : [0, 1], S, price: 0 }, { sides: [2, 3], S, price: 1 }); }
  if (kind === 'S') for (const S of [0.45, 0.6, 0.75, 0.9, 1.1]) out.push({ sides: [2, 3], S, price: 0 }, { sides: free[0] && free[1] ? [0, 1] : [2, 3], S, price: 1 });
  if (kind === 'H' || kind === 'T') { const s = pick([0, 1, 2, 3]), half = Math.min(s.includes(0) && s.includes(1) ? W / 2 : W, D / 2); for (const S of [0.45, 0.6, 0.75, 0.95, 1.2]) for (const q of kind === 'T' ? [0.45, 0.6, 0.75] : [0]) out.push({ sides: s, S, cap: q ? half * q * S : 0, price: 0 }); }
  if (kind === 'B') for (const [a, b, price] of [[0, 1, 0], [2, 3, 1.5]]) for (const run of [0.13, 0.19]) for (const S of [1.4, 1.8, 2.3]) { const L = a ? D : W, s = [a, b]; out.push({ sides: s.length ? s : [a, b], S, bend: L * run, S2: 0.5, price }); }
  return out;
}
const rise = (m, d) => { if (!m.sides.length) return 0; let v = Infinity; for (const i of m.sides) v = Math.min(v, d[i] * m.S); if (m.bend && v > m.bend * m.S) v = m.bend * m.S + (v / m.S - m.bend) * m.S2; return m.cap ? Math.min(v, m.cap) : v; };

/**
 * The parts of a house under the roof it is said to have, or null where the survey has too little of it.
 * ring: [[x, z], …]; storeys: as the register counts them (2.5: two and a room under the roof); street: [x, z] a point of the street in front;
 * porch: is it known to have one? A low strip in front of it is left out then: the ride draws a porch there. bay: does part of the front have a gable of its own?
 * at(x, z): height in the survey above the ground, NaN where it has none; shared(x, z): does another building stand there?
 */
export function registeredRoof({ ring, kind, storeys = 0, street, at, shared = () => false, porch = false, bay = false }) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  // (v towards the street, u along it)
  let a = mainAxis(ring), best = -Infinity, turn = 0; for (let k = 0; k < 4; k++) { const q = a + k * Math.PI / 2, d = Math.cos(q) * (street[0] - cx) + Math.sin(q) * (street[1] - cz); if (d > best) { best = d; turn = q; } }
  const vx = Math.cos(turn), vz = Math.sin(turn), ux = vz, uz = -vx, toLocal = ([x, z]) => [(x - cx) * ux + (z - cz) * uz, (x - cx) * vx + (z - cz) * vz], toWorld = ([u, v]) => [cx + u * ux + v * vx, cz + u * uz + v * vz];
  const rings = toRings(ring.map(toLocal)), us = rings[0].map((p) => p[0]), vs = rings[0].map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), W = u1 - u0, D = v1 - v0;
  if (W < 3.5 || D < 5) return null;
  const edge = (u, v) => { let d = Infinity; const r = rings[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, az] = r[j], dx = r[i][0] - ax, dz = r[i][1] - az, t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - u, az + dz * t - v)); } return d; };
  const cells = [], rim = []; for (let u = u0 - 1.5; u < u1 + 1.5; u += 1) for (let v = v0 - 1.5; v < v1 + 1.5; v += 1) { const d = edge(u, v); if (inRings(rings, u, v)) cells.push({ u, v, d }); else if (d > 0.4 && d < 2) rim.push({ u, v }); }
  const height = (u, v) => at(...toWorld([u, v])), first = cells.map((c) => height(c.u, c.v)).filter(Number.isFinite).sort((p, q) => p - q); if (first.length < cells.length * 0.6 || first.length < 12) return null;
  const usual = first[first.length >> 1]; if (usual < 2.4) return null;
  // Where the outline really lies on the survey: outlines are up to 3 m off (as in tools/fit-roofs.mjs)
  let shift = [0, 0], most = -Infinity; const mean = (list, du, dv) => { let s = 0, n = 0; for (const p of list) { const h = height(p.u + du, p.v + dv); if (Number.isFinite(h)) { s += Math.min(h, usual); n++; } } return n ? s / n : 0; };
  for (let du = -3; du <= 3; du++) for (let dv = -3; dv <= 3; dv++) { const off = Math.hypot(du, dv); if (off > 3.2) continue; const s = mean(cells, du, dv) * 1.6 - mean(rim, du, dv) - off * usual * 0.03; if (s > most) { most = s; shift = [du, dv]; } }
  for (const c of cells) { c.h = height(c.u + shift[0], c.v + shift[1]); c.w = Number.isFinite(c.h) ? c.d < 0.8 ? 0.15 : c.d < 1.6 ? 0.6 : 1 : 0; if (!c.w) c.h = 0; }
  const total = cells.reduce((s, c) => s + c.w, 0); if (total < 8) return null;

  // Does the main block stand free on its left and right? At the back and the front it always does.
  const beside = (u, out) => [0.3, 0.5, 0.7].filter((t) => shared(...toWorld([u + out * 0.35, v0 + D * t]))).length >= 2, free = [!beside(u0, -1), !beside(u1, 1), true, true];
  // The lines the main block may end at: the outline's own walls, and every metre at the front (a porch) and the back (a tail)
  const walls = (k) => rings[0].flatMap((p, i) => { const q = rings[0][(i + 1) % rings[0].length]; return Math.abs(p[k] - q[k]) < 0.5 && Math.abs(p[1 - k] - q[1 - k]) > 1.2 ? [(p[k] + q[k]) / 2] : []; }), some = (list, step = 0.7, way = 1) => { const out = []; for (const v of list.sort((p, q) => (p - q) * way)) if (!out.length || Math.abs(v - out[out.length - 1]) > step) out.push(v); return out; }; // (from the outside in: the outermost one always stays)
  const wu = walls(0), wv = walls(1), left = some([u0, ...wu.filter((u) => u < u0 + W * 0.4)]), right = some([u1, ...wu.filter((u) => u > u1 - W * 0.4)], 0.7, -1);
  const front = some([v1, v1 - 1.5, v1 - 2.3, ...wv.filter((v) => v > v1 - D * 0.35)], 0.7, -1), back = [v0]; for (let v = v0 + 2; v < v1 - Math.max(5, D * 0.4); v += 1) back.push(v); const rear = some([...back, ...wv.filter((v) => v < v0 + D * 0.55)], 0.5);
  const full = upright(kind, storeys), lowest = full ? full * 2.5 + 0.2 : 2.6, highest = full ? full * 3.35 + 1.8 + (full === 1 ? 0.8 : 0) : 14, wide = (list) => { let a = Infinity, b = -Infinity; for (const c of list) { a = Math.min(a, c.u); b = Math.max(b, c.u); } return b - a + 1; }; let pick = null;
  const found = [];
  const strips = (l, r, b, f) => [[-Infinity, Infinity, f, Infinity], [-Infinity, Infinity, -Infinity, b], [-Infinity, l, b, f], [r, Infinity, b, f]];
  for (const l of left) for (const r of right) for (const f of front) for (const b of rear) {
    if (r - l < 3.5 || f - b < 4.5) continue; const main = [], rest = [[], [], [], []];
    for (const c of cells) if (c.w) { if (c.v > f) rest[0].push(c); else if (c.v < b) rest[1].push(c); else if (c.u < l) rest[2].push(c); else if (c.u > r) rest[3].push(c); else main.push(c); }
    let inside = 0; for (const c of main) inside += c.w; if (inside < total * 0.42) continue;
    let other = 0; const low = rest.map((list) => { if (!list.length) return 0; const h = Math.max(2.6, median(list, (c) => c.h)); for (const c of list) other += Math.min(Math.abs(c.h - h), CAP) * c.w; other += total * 0.025; return h; });
    found.push({ l, r, f, b, main, low, other, tall: rest[0].length > 0 && wide(rest[0]) > (r - l) * 0.72 });
  }
  // Every place for the main block with an ordinary slope first, then the best of them with every slope
  const measure = ({ l, r, f, b, main, low, other, tall }, list) => { let least = Infinity; for (const m of list) {
      const e = main.map((c) => rise(m, [c.u - l, r - c.u, c.v - b, f - c.v])), E = Math.max(lowest, Math.min(kind === 'F' || kind === 'M' ? Math.max(highest, storeys * 3.7 + 1.5) : highest, median(main, (c, i) => c.h - e[i])));
      let loss = other + (m.price + (kind === 'G' ? 0.3 * Math.abs(m.S - 0.9) : 0)) * total * 0.12; main.forEach((c, i) => { loss += Math.min(Math.abs(c.h - E - e[i]), CAP) * c.w; }); if (low.some((h) => h > E + 1.2)) loss += total * 0.2; for (const i of [2, 3]) if (low[i] > E - 1.2) loss += total * 0.22; /* (as high as the house: its roof goes on over it) */ if (tall && low[0] > E - 1.5) loss += total * 0.5; /* (as high as the house and as wide: that is its front wall, not a porch) */
      if (loss < least) least = loss; if (!pick || loss < pick.loss) pick = { loss, m, E, l, r, b, f, low };
    } return least; };
  for (const q of found) { const all = shapes(kind === 'M' ? 'F' : kind, q.r - q.l, q.f - q.b, free); q.all = all; const k = all.length >> 1; q.first = measure(q, all.slice(k, k + 2)); }
  found.sort((p, q) => p.first - q.first); for (const q of found.slice(0, 14)) measure(q, q.all);
  if (!pick) return null; const { m, E, l, r, b, f, low } = pick, cut = (R, a1, b1, c1) => (R.length ? cutRings(R, a1, b1, c1) : R), box = ([p, q, s, t]) => { let R = rings; if (p > -Infinity) R = cut(R, 1, 0, -p); if (q < Infinity) R = cut(R, -1, 0, q); if (s > -Infinity) R = cut(R, 0, 1, -s); if (t < Infinity) R = cut(R, 0, -1, t); return R.filter((x) => signedArea(x) > 0.6); };
  const flat = (R) => R.flatMap((p) => toWorld(p).map(r2)), parts = [];
  // (a side's distance d = n·p + k, as a plane over world coordinates from the part's first corner)
  const lines = [[1, 0, -l], [-1, 0, r], [0, 1, -b], [0, -1, f]], plane = (i, S, up, first2) => { const [nu, nv, k] = lines[i], [u, v] = first2; return [r2(E + up + S * (nu * u + nv * v + k)), r3(S * (nu * ux + nv * vx)), r3(S * (nu * uz + nv * vz))]; };
  for (const R of box([l, r, b, f])) { const p = []; for (const i of m.sides) { p.push(plane(i, m.S, 0, R[0])); if (m.bend) p.push(plane(i, m.S2, m.bend * (m.S - m.S2), R[0])); } if (m.cap || !m.sides.length) p.push([r2(E + (m.cap || 0)), 0, 0]); parts.push({ r: flat(R), p }); }
  const most_ = m.cap || (m.sides.length ? Math.max(...cells.filter((c) => c.w && c.u > l && c.u < r && c.v > b && c.v < f).map((c) => rise(m, [c.u - l, r - c.u, c.v - b, f - c.v]))) : 0);
  strips(l, r, b, f).forEach((s, i) => { if (low[i]) for (const R of box(s)) {
    if (!i && low[0] <= E - 1.5 && porch) continue;
    // A bay as high as the house gets a roof of its own that runs back into the big one: a gable, or slopes like the others
    if (!i && low[0] > E - 1.5 && m.sides.length) {
      const us2 = R.map((p) => p[0]), p0 = Math.min(...us2), p1 = Math.max(...us2), half = (p1 - p0) / 2, S = bay ? Math.min(1.15, (most_ - 0.1) / half) : m.S; if (half > 0.9 && S > 0.2) {
        const own = [[1, 0, -p0], [-1, 0, p1], ...(bay ? [] : [[0, -1, Math.max(...R.map((p) => p[1]))]])], P = (q) => own.map(([nu, nv, k]) => [r2(E + S * (nu * q[0] + nv * q[1] + k)), r3(S * (nu * ux + nv * vx)), r3(S * (nu * uz + nv * vz))]), back = Math.max(b, f - (S * half) / m.S - 0.3), behind = [[p0, back], [p1, back], [p1, f], [p0, f]];
        parts.push({ r: flat(R), p: P(R[0]) }, { r: flat(behind), p: P(behind[0]) }); continue;
      }
    }
    parts.push({ r: flat(R), p: [[r2(Math.min(low[i], low[i] > E - 1.5 ? E : low[i])), 0, 0]] }); } });
  if (!parts.length) return null; const lossOf = (P) => { const list = P.map((p) => [p, toRings(pairs(p.r))]); let s = 0; for (const c of cells) if (c.w) { const [x, z] = toWorld([c.u, c.v]); let y = 0; for (const [p, R] of list) if (inRings(R, x, z)) y = Math.max(y, roofAt(p, x, z)); s += Math.min(Math.abs(y - c.h), CAP) * c.w; } return s / total; };
  if (kind === 'M') { const block = parts.filter((p) => p.p[0][0] === r2(E)); return { parts: [...block.flatMap((p) => withMansard([p], pairs(p.r), [E > 8.5 ? 3 : 2.6, 0.95], shared)), ...parts.filter((p) => !block.includes(p))], off: lossOf(parts), lossOf, E, m }; }
  return { parts, off: lossOf(parts), lossOf, E, m };
}

const CELL = 60, areaOf = (p) => Math.abs(signedArea(p)), STREET = /foot|path|cycle|steps|service|track|pedestrian/;
/**
 * New parts for the houses of the register whose roof the survey alone got wrong, by id. buildings, roads: the city's data; roofs: js/heritage-roofs.js;
 * at: the survey; leave(b): is this building's shape known from somewhere better? A roof stays as it was where the register's kind agrees clearly worse with the
 * survey (the house may have changed), and where the survey already found that kind.
 */
export function registeredRoofs({ buildings, roads, roofs, at, leave = () => false, front = () => null }) {
  const squares = new Map(), near = (x, z) => { const out = [], a = Math.floor(x / CELL), c = Math.floor(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) out.push(...(squares.get((a + i) + ',' + (c + j)) || [])); return out; };
  for (const b of buildings) { if (!(b.ring?.length >= 6)) continue; const k = Math.floor(b.ring[0] / CELL) + ',' + Math.floor(b.ring[1] / CELL); if (!squares.has(k)) squares.set(k, []); squares.get(k).push([b, toRings(pairs(b.ring))]); }
  const streets = roads.filter((r) => !STREET.test(r.kind)), towards = (x, z) => { let best = [Infinity]; for (const { pts: p } of streets) { if (Math.abs(p[0] - x) > 900 || Math.abs(p[1] - z) > 900) continue; for (let i = 0; i + 3 < p.length; i += 2) { if (Math.abs(p[i] - x) > 250 || Math.abs(p[i + 1] - z) > 250) continue; const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))), a = p[i] + dx * t, c = p[i + 1] + dz * t, d = Math.hypot(a - x, c - z); if (d < best[0]) best = [d, a, c]; } } return best[0] < Infinity ? [best[1], best[2]] : null; };
  const out = new Map(), tally = { new: 0, better: 0, kept: 0, unlike: 0, none: 0 };
  for (const b of buildings) {
    const want = roofs.get(b.id); if (!want || leave(b)) continue; const ring = pairs(b.ring); if (areaOf(ring) > 420) continue;
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length, others = near(x, z).filter(([o]) => o !== b), own = front(b), street = own ? [own.x, own.z] : towards(x, z); if (!street) continue;
    const fit = registeredRoof({ ring, kind: want.kind, storeys: want.storeys, street, at, porch: want.porch, bay: want.bay, shared: (px, pz) => others.some(([, r]) => inRings(r, px, pz)) }); if (!fit) { tally.none++; continue; }
    const was = fit.lossOf(b.parts?.length ? b.parts : [{ r: b.ring, p: [[b.h, 0, 0]] }]), had = kindOf(b), same = had === want.kind || (had === 'G' && want.kind === 'S') || (want.kind === 'A' && had !== 'F');
    if (same ? want.kind === 'F' || fit.off > was - 0.05 : fit.off > was + 0.45) { tally[same ? 'kept' : 'unlike']++; continue; }
    tally[same ? 'better' : 'new']++; out.set(b.id, fit.parts);
  }
  return { parts: out, tally };
}
