// tools/fit-roofs.mjs — reads the shape of a building's roof from the federal 1 m survey: a base and a few taller or
// lower blocks on it, square with the building, each under a flat, sloping, gabled or hipped roof (js/building-shapes.js).
//
// A survey cell counts at most CAP metres of error, so a tree, a chimney or a crane can't pull a roof up. A block is only
// added where it explains the survey clearly better than the building without it.
import { cutRings, joinRings, pairs, roofAt, signedArea, toPolygons, toRings } from '../js/building-shapes.js';

const CAP = 2.5;
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;

/** The direction most of an outline's walls follow (radians, 0 to a quarter turn) */
export function mainAxis(ring) {
  let c = 0, s = 0;
  ring.forEach(([x, z], i) => { const [u, w] = ring[(i + 1) % ring.length], L = Math.hypot(u - x, w - z), a = Math.atan2(w - z, u - x) * 4; c += L * L * Math.cos(a); s += L * L * Math.sin(a); });
  return Math.atan2(s, c) / 4;
}

// --- Roof models, in the building's own axes (u, v): height(u, v) ----------------------------------------------------
// flat:  T                                    shed:  T + S·c        (c: u or v)
// ridge: min(C, T − S·max(|c − m|, n0 − o, o − n1))   (c across the ridge, o along it, sloping ends beyond n0 and n1:
//        both infinite make a gable; C: a flat top)
const evaluate = (m, u, v) => {
  if (m.kind === 'flat') return m.T;
  const c = m.across === 'u' ? u : v;
  if (m.kind === 'shed') return m.T + m.S * c;
  const o = m.across === 'u' ? v : u;
  return Math.min(m.C, m.T - m.S * Math.max(Math.abs(c - m.m), m.n0 - o, o - m.n1));
};

const lossOf = (m, cells) => { let s = 0; for (const { u, v, h, w } of cells) s += Math.min(Math.abs(h - evaluate(m, u, v)), CAP) * w; return s; };

function weightedAt(sorted, total, share) { let s = 0; for (const c of sorted) { s += c.w; if (s >= total * share) return c.h; } return sorted[sorted.length - 1].h; }

/** The heights that occur most, the lowest first: [[height, weight], ...] for the `n` strongest */
function commonHeights(cells, n) {
  const bins = new Map();
  for (const { h, w } of cells) for (const [k, f] of [[Math.floor(h), 1], [Math.floor(h) + 1, 0.5], [Math.floor(h) - 1, 0.5]]) bins.set(k, (bins.get(k) || 0) + w * f);
  const peaks = [...bins].filter(([k, w]) => w >= (bins.get(k - 1) || 0) && w > (bins.get(k + 1) || 0)).sort((a, b) => b[1] - a[1]).slice(0, n);
  return peaks.map(([k, w]) => { const near = cells.filter((c) => c.w && Math.abs(c.h - k - 0.5) < 1.2).sort((a, b) => a.h - b.h); return [near.length ? near[near.length >> 1].h : k + 0.5, w]; }).sort((a, b) => a[0] - b[0]);
}

/** h = T − S·e by least squares, cells far off the line counting less (three rounds) */
function line(cells, e, keep = null) {
  let T = 0, S = 0;
  for (let round = 0; round < 4; round++) {
    let n = 0, se = 0, sh = 0, see = 0, seh = 0;
    for (let i = 0; i < cells.length; i++) {
      if (keep && !keep[i]) continue;
      const { h, w: w0 } = cells[i], r = round ? Math.abs(h - (T - S * e[i])) : 0, w = w0 * (r > 0.6 ? 0.6 / r : 1) * (r > 3 ? 0.1 : 1);
      n += w; se += w * e[i]; sh += w * h; see += w * e[i] * e[i]; seh += w * e[i] * h;
    }
    const det = n * see - se * se;
    if (n < 4 || Math.abs(det) < 1e-6) return null;
    S = -(n * seh - se * sh) / det; T = (sh + S * se) / n;
  }
  return { T, S };
}

/** The roof model that explains the cells best. `pitched`: may it slope? */
export function fitModel(cells, { pitched = true } = {}) {
  const sorted = [...cells].sort((a, b) => a.h - b.h), total = cells.reduce((s, c) => s + c.w, 0);
  let best = null;
  const fits = (m, list) => { let n = 0, all = 0; for (const { u, v, h, w } of list) { all += w; if (Math.abs(h - evaluate(m, u, v)) < 1) n += w; } return n >= all * 0.6; };
  const consider = (m, price) => {
    const loss = lossOf(m, cells);
    if (best && loss + price >= best.loss + best.price) return;
    // (a slope has to be there: not a wall, nor the crown of a tree)
    if (m.kind !== 'flat' && (!fits(m, cells) || (m.C < Infinity && !fits(m, cells.filter((c) => c.h < m.C - 1))))) return;
    best = { ...m, loss, price };
  };
  for (const share of [0.3, 0.5, 0.65, 0.8]) consider({ kind: 'flat', T: weightedAt(sorted, total, share) }, 0);
  for (const [T] of commonHeights(cells, 3)) consider({ kind: 'flat', T }, 0);
  if (!pitched || cells.length < 14) return best;
  const price = Math.max(4, total * 0.09);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const { u, v } of cells) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const caps = [Infinity, weightedAt(sorted, total, 0.75), weightedAt(sorted, total, 0.9)];
  for (const across of ['u', 'v']) {
    const [c0, c1, o0, o1] = across === 'u' ? [u0, u1, v0, v1] : [v0, v1, u0, u1], W = c1 - c0 + 1, L = o1 - o0 + 1;
    if (W < 4 || L < 3) continue;
    const c = cells.map((k) => k[across]), o = cells.map((k) => (across === 'u' ? k.v : k.u));
    const shed = line(cells, c.map((q) => -q));
    if (shed && Math.abs(shed.S) > 0.2 && Math.abs(shed.S) < 1.6 && Math.abs(shed.S) * W > 1.4) consider({ kind: 'shed', across, T: shed.T, S: shed.S }, price);
    const steps = Math.min(11, Math.max(3, Math.round(W * 0.5)));
    for (let k = 0; k < steps; k++) {
      const m = c0 + W * (0.25 + (0.5 * (k + 0.5)) / steps) - 0.5, middle = Math.abs(m - (c0 + c1) / 2) < W * 0.13;
      const start = Math.min((o0 + o1) / 2, o0 + W / 2), end = Math.max((o0 + o1) / 2, o1 - W / 2), square = L < W * 1.1;
      for (const [n0, n1] of L >= W * 0.95 && middle ? (square ? [[-Infinity, Infinity], [start, end]] : [[-Infinity, Infinity], [start, end], [start, Infinity], [-Infinity, end]]) : [[-Infinity, Infinity]]) {
        const hipped = n0 > -Infinity || n1 < Infinity, e = c.map((q, i) => Math.max(Math.abs(q - m), n0 - o[i], o[i] - n1));
        for (const C of middle ? caps : [Infinity]) {
          const keep = C === Infinity ? null : cells.map((k2) => k2.h < C - 0.6);
          const f = line(cells, e, keep);
          if (!f || f.S < 0.27 || f.S > (square && hipped ? 7 : 3.2)) continue;
          // (a wall is blurred into a steep slope 2 or 3 m wide: a roof with its top cut off has to be longer and flatter)
          if (C !== Infinity && (f.T < C + 0.5 || f.S > 1.6 || W / 2 - (f.T - C) / f.S < 3 || keep.filter(Boolean).length < 8)) continue;
          if (Math.min(C, f.T) - (f.T - f.S * W / 2) < 1.2) continue;
          consider({ kind: 'ridge', across, T: f.T, S: f.S, m, n0, n1, C }, price + (C === Infinity ? 0 : 3) + (hipped ? 1 : 0));
        }
      }
    }
  }
  // (the ridge to a quarter of a metre)
  for (const by of [0.5, 0.25]) if (best.kind === 'ridge') {
    const { across, n0, n1, C, price, m } = best, keep = C === Infinity ? null : cells.map((k) => k.h < C - 0.6);
    for (const to of [m - by, m + by]) {
      const f = line(cells, cells.map((k) => { const o = across === 'u' ? k.v : k.u; return Math.max(Math.abs(k[across] - to), n0 - o, o - n1); }), keep);
      if (f && f.S > 0.27 && f.S < Math.max(3.2, best.S * 1.1) && (C === Infinity || f.T > C + 0.5)) consider({ kind: 'ridge', across, T: f.T, S: f.S, m: to, n0, n1, C }, price);
    }
  }
  return best;
}

// The rectangle of grid cells with the greatest sum (Kadane over every pair of rows)
function bestRectangle(gain, nu, nv) {
  let best = { sum: 0 };
  const col = new Float64Array(nu);
  for (let j0 = 0; j0 < nv; j0++) {
    col.fill(0);
    for (let j1 = j0; j1 < nv; j1++) {
      let s = 0, from = 0;
      for (let i = 0; i < nu; i++) {
        col[i] += gain[j1 * nu + i];
        if (s <= 0) { s = 0; from = i; }
        s += col[i];
        if (s > best.sum) best = { sum: s, i0: from, i1: i, j0, j1 };
      }
    }
  }
  return best;
}

/**
 * The parts of a building, or null where one flat roof is all there is to say. `heightAt(x, z)`: the survey, NaN where it
 * has nothing. `cap`: the building's highest point where known (anything above it is a tree). `pitched`: may roofs slope?
 * `fine`: look for smaller blocks too (the towers and aisles of churches).
 */
export function fitRoofs({ ring, holes = [], heightAt, cap = Infinity, pitched = true, fine = false, most = fine ? 10 : 7 }) {
  const angle = mainAxis(ring), cs = Math.cos(angle), sn = Math.sin(angle);
  const toLocal = ([x, z]) => [x * cs + z * sn, -x * sn + z * cs], toWorld = ([u, v]) => [u * cs - v * sn, u * sn + v * cs];
  const rings = toRings(ring.map(toLocal), holes.map((h) => h.map(toLocal)));
  const area = rings.reduce((s, r) => s + signedArea(r), 0);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [u, v] of rings[0]) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const g = area > 9000 ? 2 : 1, nu = Math.ceil((u1 - u0) / g - 0.01), nv = Math.ceil((v1 - v0) / g - 0.01), offU = (u1 - u0 - nu * g) / 2, offV = (v1 - v0 - nv * g) / 2;

  // Where the outline really lies on the survey: OpenStreetMap's outlines are up to 3 m off. The shift with the most
  // roof inside the outline and the least just outside it.
  const edge = (u, v) => { let d = Infinity; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, az] = r[j], dx = r[i][0] - ax, dz = r[i][1] - az, t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - u, az + dz * t - v)); } return d; };
  const inside = (u, v) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > v) !== (r[j][1] > v) && u < ((r[j][0] - r[i][0]) * (v - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const grid = new Array(nu * nv).fill(null), rim = [];
  for (let j = -2; j < nv + 2; j++) for (let i = -2; i < nu + 2; i++) {
    const u = u0 + offU + (i + 0.5) * g, v = v0 + offV + (j + 0.5) * g, d = edge(u, v), within = inside(u, v);
    if (within && i >= 0 && j >= 0 && i < nu && j < nv) grid[j * nu + i] = { u, v, d, i, j };
    else if (!within && d < 1.6 + g / 2 && d > 0.4) rim.push([u, v]);
  }
  const cells = grid.filter(Boolean);
  if (cells.length < 6) return null;
  const at = (u, v) => { const h = heightAt(...toWorld([u, v])); return h > cap + 0.5 ? cap : h; };
  const first = cells.map((c) => at(c.u, c.v)).filter(Number.isFinite).sort((a, b) => a - b);
  if (first.length < cells.length * 0.5) return null;
  const usual = first[Math.floor(first.length / 2)];
  let shift = [0, 0], bestScore = -Infinity;
  const mean = (list, du, dv) => { let s = 0, n = 0; for (const p of list) { const h = at((p.u ?? p[0]) + du, (p.v ?? p[1]) + dv); if (Number.isFinite(h)) { s += Math.min(h, usual); n++; } } return n ? s / n : 0; };
  for (let du = -3; du <= 3; du++) for (let dv = -3; dv <= 3; dv++) {
    const off = Math.hypot(du, dv);
    if (off > 3.2) continue;
    const score = mean(cells, du, dv) * 1.6 - mean(rim, du, dv) - off * usual * 0.03;
    if (score > bestScore) { bestScore = score; shift = [du, dv]; }
  }
  for (const c of cells) {
    c.h = at(c.u + shift[0], c.v + shift[1]);
    // (the survey is blurred along the walls)
    c.w = Number.isFinite(c.h) ? (c.d < 0.8 ? (fine ? 0.3 : 0.06) : c.d < 1.6 ? (fine ? 0.8 : 0.4) : 1) * g * g : 0;
    if (!c.w) c.h = 0;
  }
  // (but a cell as high as the one further in lies on a level roof, such as the low base around a tower)
  const level = cells.filter((c) => c.w && c.d < 1.6 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => { const n = c.i + di >= 0 && c.i + di < nu && c.j + dj >= 0 && c.j + dj < nv && grid[(c.j + dj) * nu + c.i + di]; return n && n.w && n.d > c.d + 0.5 * g && Math.abs(n.h - c.h) < 0.5; }));
  for (const c of level) c.w = Math.max(c.w, 0.8 * g * g);

  // (terraces step, but each is smooth; the crown of a tree is rough everywhere)
  for (const c of cells) c.smooth = [[1, 0], [0, 1]].every(([di, dj]) => { const n = c.i + di < nu && c.j + dj < nv && grid[(c.j + dj) * nu + c.i + di]; return !n || Math.abs(n.h - c.h) < 0.6 * g; });

  // The base, then one block after another where it helps the most
  const before = lossOf({ kind: 'flat', T: usual }, cells), wanted = (area < 250 ? 13 : Math.min(60, 14 + area * 0.012)) * (fine ? 0.45 : 1);
  const baseU = [u0, u1], baseV = [v0, v1];
  for (const r of rings) r.forEach(([u, v], i) => { const [p, q] = r[(i + 1) % r.length]; if (Math.abs(p - u) < 0.6 && Math.abs(q - v) > 1.5) baseU.push(u); if (Math.abs(q - v) < 0.6 && Math.abs(p - u) > 1.5) baseV.push(v); });
  const snap = (value, list, reach) => { let best = value, d = reach; for (const s of list) if (Math.abs(s - value) < d) { d = Math.abs(s - value); best = s; } return best; };
  const gainGrid = new Float64Array(nu * nv);
  const rectangle = (model, now) => {
    gainGrid.fill(0);
    cells.forEach((c, k) => { gainGrid[c.j * nu + c.i] = now[k] - Math.min(Math.abs(c.h - evaluate(model, c.u, c.v)), CAP) * c.w; });
    return bestRectangle(gainGrid, nu, nv);
  };
  const covered = (r) => cells.filter((c) => c.i >= r.i0 && c.i <= r.i1 && c.j >= r.j0 && c.j <= r.j1);
  const grow = (model) => {
    const parts = [{ rect: null, model }], snapU = [...baseU], snapV = [...baseV], owner = new Array(cells.length).fill(0);
  const errors = () => cells.map((c, k) => Math.min(Math.abs(c.h - evaluate(parts[owner[k]].model, c.u, c.v)), CAP) * c.w);
  if (area > 45) while (parts.length <= most) {
    const now = errors();
    // the heights where much is still unexplained
    const bins = new Map();
    cells.forEach((c, k) => { if (now[k] > 0.7 * c.w) { const b = Math.round(c.h / 1.2); bins.set(b, (bins.get(b) || 0) + now[k]); } });
    let best = null;
    for (const [b] of [...bins].sort((p, q) => q[1] - p[1]).slice(0, 7)) {
      // (as it is, then twice fitted to the cells it covers: that may take it to the block next to it)
      let model = { kind: 'flat', T: b * 1.2 }, r = rectangle(model, now);
      for (let round = 0; round < 3 && r.sum > 4; round++) {
      if (round) {
        const own = covered(r).filter((c) => c.w);
        if (own.length < 5) break;
        model = fitModel(own, { pitched: pitched && Math.min(r.i1 - r.i0, r.j1 - r.j0) * g >= 3 });
        r = rectangle(model, now);
      }
      if (!(r.sum > 4) || (r.i1 - r.i0 + 1) * g < 2.5 || (r.j1 - r.j0 + 1) * g < 2.5) continue;
      const own = covered(r).filter((c) => c.w);
      if (own.length < 6) continue;
      // (a crown of leaves is rough: a block has to fit most of its own cells well, those along its blurred edges aside)
      const core = own.filter((c) => c.i > r.i0 && c.i < r.i1 && c.j > r.j0 && c.j < r.j1), judged = core.length >= 4 ? core : own;
      const share = (test) => judged.filter(test).length / judged.length, off = (c) => Math.abs(c.h - evaluate(model, c.u, c.v));
      if (share((c) => off(c) < (fine ? 1.6 : 0.9)) < 0.55 && !(share((c) => c.smooth) > 0.4 && share((c) => off(c) < CAP * 2.5) > 0.7)) continue;
      const gain = r.sum - (model.price || 0);
      if (!best || gain > best.gain) best = { gain, r, model };
      }
    }
    if (!best || best.gain < wanted) break;
    const { r, model } = best, reach = 1.4 * g;
    const rect = [snap(u0 + offU + r.i0 * g, snapU, reach), snap(u0 + offU + (r.i1 + 1) * g, snapU, reach), snap(v0 + offV + r.j0 * g, snapV, reach), snap(v0 + offV + (r.j1 + 1) * g, snapV, reach)];
    if (rect[1] - rect[0] < 2 || rect[3] - rect[2] < 2) break;
    snapU.push(rect[0], rect[1]); snapV.push(rect[2], rect[3]);
    parts.push({ rect, model });
    cells.forEach((c, k) => { if (c.u > rect[0] && c.u < rect[1] && c.v > rect[2] && c.v < rect[3]) owner[k] = parts.length - 1; });
    // everything again, on the cells it has kept
    parts.forEach((p, i) => { const own = cells.filter((c, k) => owner[k] === i && c.w); if (own.length >= 6) p.model = fitModel(own, { pitched }); });
  }
  const error = errors().reduce((s, e) => s + e, 0);
  return { parts, error, cost: error + parts.length * wanted + parts.reduce((s, p) => s + (p.model.price || 0), 0) };
  };
  let result = grow(fitModel(cells, { pitched }));
  if (area > 200) {
    const [lowest] = commonHeights(cells.filter((c) => c.d >= 0.8), 5).filter(([h, w]) => h > 2.5 && w > area * 0.03);
    if (lowest && lowest[0] < usual - 2.5) { const low = grow({ kind: 'flat', T: lowest[0] }); if (low.cost < result.cost) result = low; }
  }
  const { parts } = result;
  // Flat roofs at nearly the same height are one roof
  const flats = parts.filter((p) => p.model.kind === 'flat').sort((a, b) => a.model.T - b.model.T);
  for (let i = 1; i < flats.length; i++) if (flats[i].model.T - flats[i - 1].model.T < 0.8) flats[i].model.T = flats[i - 1].model.T;

  // From rectangles to outlines: each block cuts its place out of the blocks before it
  const pieces = [], roofs = new Map();
  parts.forEach((part, i) => {
    let left = [part.rect ? within(rings, part.rect) : rings];
    for (const { rect } of parts.slice(i + 1)) left = left.flatMap((r) => without(r, rect));
    const same = part.model.kind === 'flat' ? part.model.T : part;
    if (!roofs.has(same)) roofs.set(same, { model: part.model, left: [] });
    roofs.get(same).left.push(...left);
  });
  for (const { model, left } of roofs.values()) {
    const joined = left.length > 1 && joinRings(left.flat());
    for (const r of joined ? [joined] : left) for (const { outline, holes: inner } of toPolygons(r)) if (signedArea(outline) > 1.2) pieces.push(toPart(model, outline, inner, toWorld, cs, sn));
  }
  const after = result.error, total = cells.reduce((s, c) => s + c.w, 0);
  return { parts: pieces, before: before / total, after: after / total, shift, blocks: parts.length, area, models: parts.map((p) => p.model.kind) };
}

export const within = (rings, [u0, u1, v0, v1]) => cutRings(cutRings(cutRings(cutRings(rings, 1, 0, -u0), -1, 0, u1), 0, 1, -v0), 0, -1, v1);
export const without = (rings, [u0, u1, v0, v1]) => [
  cutRings(rings, -1, 0, u0), cutRings(rings, 1, 0, -u1),
  cutRings(cutRings(cutRings(rings, 1, 0, -u0), -1, 0, u1), 0, -1, v0), cutRings(cutRings(cutRings(rings, 1, 0, -u0), -1, 0, u1), 0, 1, -v1)
].filter((r) => r.length);

function toPart(m, outline, holes, toWorld, cs, sn) {
  const world = outline.map(toWorld), [x0, z0] = world[0].map(r2);
  // a plane T + p·u + q·v, seen from the part's first corner
  const plane = (T, p, q) => { const b = p * cs - q * sn, c = p * sn + q * cs; return [r2(T + b * x0 + c * z0), r3(b), r3(c)]; };
  const side = (axis, T, S) => (axis === 'u' ? plane(T, S, 0) : plane(T, 0, S));
  let p;
  if (m.kind === 'flat') p = [[r2(m.T), 0, 0]];
  else if (m.kind === 'shed') p = [side(m.across, m.T, m.S)];
  else {
    const along = m.across === 'u' ? 'v' : 'u';
    p = [side(m.across, m.T - m.S * m.m, m.S), side(m.across, m.T + m.S * m.m, -m.S)];
    if (m.n0 > -Infinity) p.push(side(along, m.T - m.S * m.n0, m.S));
    if (m.n1 < Infinity) p.push(side(along, m.T + m.S * m.n1, -m.S));
    if (m.C !== Infinity) p.push([r2(m.C), 0, 0]);
  }
  const flat = (r) => r.map(([x, z]) => [r2(x), r2(z)]).filter(([x, z], i, all) => { const [u, w] = all[(i + 1) % all.length]; return x !== u || z !== w; }).flat();
  return { r: flat(world), ...(holes.length && { h: holes.map((h) => flat(h.map(toWorld))) }), p };
}

export { roofAt, pairs };
