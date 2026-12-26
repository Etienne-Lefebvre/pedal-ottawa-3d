// tools/missing-blocks.mjs — towers and wings that tools/fit-roofs.mjs left out. It stops after a few blocks, and a roof full of machines is too rough for it, so some large buildings kept
// only their low base. This looks where the federal survey is far above what the ride draws, and puts upright blocks there. next/tools/gather.mjs uses it for the larger map.
//
// Trees are never over 28 m here: above that everything counts as a building, below only what is level.
import { mainAxis, within, without } from './fit-roofs.mjs';
import { inRings, joinRings, pairs, roofAt, signedArea, toPolygons, toRings } from '../js/building-shapes.js';

const TREES = 29, FAR = 5, CAP = 10, LEAST = 350, SIDE = 4, MOST = 9, r2 = (v) => Math.round(v * 100) / 100;

// The rectangle of grid cells with the greatest sum
function bestRectangle(gain, nu, nv) {
  let best = { sum: 0 }; const col = new Float64Array(nu);
  for (let j0 = 0; j0 < nv; j0++) { col.fill(0); for (let j1 = j0; j1 < nv; j1++) { let s = 0, from = 0; for (let i = 0; i < nu; i++) { col[i] += gain[j1 * nu + i]; if (s <= 0) { s = 0; from = i; } s += col[i]; if (s > best.sum) best = { sum: s, i0: from, i1: i, j0, j1 }; } } }
  return best;
}

/**
 * The blocks a building lacks, as parts to add to its own (js/building-shapes.js), or an empty list. at: the federal survey, other(x, z): how high the other buildings are drawn there, for a
 * tower that is a building of its own on this one's roof.
 */
export function missingBlocks({ ring, holes = [], parts, h }, at, other = () => 0) {
  const outline = pairs(ring), angle = mainAxis(outline), cs = Math.cos(angle), sn = Math.sin(angle), toLocal = ([x, z]) => [x * cs + z * sn, -x * sn + z * cs], toWorld = ([u, v]) => [u * cs - v * sn, u * sn + v * cs];
  const rings = toRings(outline.map(toLocal), (holes || []).map((q) => pairs(q).map(toLocal))), own = parts?.length ? parts.map((p) => ({ p, rings: toRings(pairs(p.r), (p.h || []).map(pairs)) })) : null;
  const us = rings[0].map((p) => p[0]), vs = rings[0].map((p) => p[1]), u0 = Math.min(...us), v0 = Math.min(...vs), nu = Math.ceil(Math.max(...us) - u0), nv = Math.ceil(Math.max(...vs) - v0), cells = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = u0 + i + 0.5, v = v0 + j + 0.5; if (!inRings(rings, u, v)) continue;
    const [x, z] = toWorld([u, v]), y = at(x, z); let d = own ? 0 : h; if (own) for (const o of own) if (inRings(o.rings, x, z)) d = Math.max(d, roofAt(o.p, x, z));
    const level = () => [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([p, q]) => Math.abs(at(x + p, z + q) - y) < 0.7), base = d; d = Math.max(d, other(x, z));
    cells.push({ i, j, y, d, base, lacks: y > d + FAR && (y > TREES || level()) });
  }
  // (built since the survey, which still has what stood there before)
  if (cells.filter((c) => c.y < c.d - 4).length > cells.length * 0.3) return [];
  const added = [], gain = new Float64Array(nu * nv);
  while (added.length < MOST) {
    const open = cells.filter((c) => c.lacks && Math.abs(c.y - c.d) > FAR); if (open.length < SIDE * SIDE * 2) break;
    const bins = new Map(); for (const c of open) { const b = Math.round(c.y / 2); bins.set(b, (bins.get(b) || 0) + 1); }
    let best = null;
    for (const [b] of [...bins].sort((p, q) => q[1] - p[1]).slice(0, 7)) {
      let top = b * 2, r = null;
      for (let round = 0; round < 3; round++) {
        gain.fill(-CAP); for (const c of cells) gain[c.j * nu + c.i] = !Number.isFinite(c.y) ? -1 : c.y > c.d + FAR && !c.lacks ? -2 : c.d > top - FAR ? -0.4 : Math.min(Math.abs(c.y - c.d), CAP) - Math.min(Math.abs(c.y - top), CAP);
        r = bestRectangle(gain, nu, nv); if (r.sum < LEAST) break;
        const inside = cells.filter((c) => c.i >= r.i0 && c.i <= r.i1 && c.j >= r.j0 && c.j <= r.j1 && Number.isFinite(c.y) && c.d <= top - FAR), ys = inside.map((c) => c.y).sort((p, q) => p - q); r.inside = inside; r.fits = ys.filter((y) => Math.abs(y - top) < 4).length / ys.length;
        if (round < 2) top = ys[Math.floor(ys.length * 0.55)];
      }
      if (r.sum < LEAST || r.fits < 0.5 || r.inside.filter((c) => c.lacks).length < r.inside.length * 0.45 || r.i1 - r.i0 + 1 < SIDE || r.j1 - r.j0 + 1 < SIDE) continue;
      if (!best || r.sum > best.sum) best = { ...r, top };
    }
    if (!best) break;
    // (walls that stand on the outline stay on it: the survey is blurred there, and up to 3 m off)
    const near = (v, list) => { let to = v, d = 2.6; for (const q of list) if (Math.abs(q - v) < d) { d = Math.abs(q - v); to = q; } return to; };
    const lines = (k) => rings.flatMap((r) => r.filter((p, i) => { const q = r[(i + 1) % r.length]; return Math.abs(p[k] - q[k]) < 0.6 && Math.abs(p[1 - k] - q[1 - k]) > 3; }).map((p) => p[k])), U = lines(0), V = lines(1);
    const rect = [near(u0 + best.i0, U), near(u0 + best.i1 + 1, U), near(v0 + best.j0, V), near(v0 + best.j1 + 1, V)]; if (rect[1] - rect[0] < SIDE - 1 || rect[3] - rect[2] < SIDE - 1) break;
    added.push({ rect, top: best.top, sits: Math.min(...best.inside.map((c) => c.base)), area: best.inside.length }); for (const c of best.inside) { c.d = best.top; c.lacks = false; }
  }
  // Roofs at nearly the same height are one roof
  const tops = [...added].sort((a, b) => a.top - b.top); for (let i = 1; i < tops.length; i++) if (tops[i].top - tops[i - 1].top < 1.8) tops[i].top = tops[i - 1].top;
  const roofs = new Map();
  added.forEach((b, i) => { let left = [within(rings, b.rect)]; for (const { rect } of added.slice(i + 1)) left = left.flatMap((r) => without(r, rect)); const k = `${r2(b.top)}`; if (!roofs.has(k)) roofs.set(k, { top: b.top, sits: Infinity, left: [] }); const o = roofs.get(k); o.sits = Math.min(o.sits, b.sits); o.left.push(...left); });
  const out = [], flat = (r) => r.map(toWorld).map(([x, z]) => [r2(x), r2(z)]).filter(([x, z], i, all) => { const [u, w] = all[(i + 1) % all.length]; return x !== u || z !== w; }).flat();
  for (const { top, sits, left } of roofs.values()) { if (top < sits + 3.5) continue; const joined = left.length > 1 && joinRings(left.flat()); for (const r of joined ? [joined] : left) for (const { outline: o, holes: inner } of toPolygons(r)) if (signedArea(o) > 25) out.push({ r: flat(o), ...(inner.length && { h: inner.map(flat) }), ...(sits > 0.5 && { y: r2(Math.max(0, sits)) }), p: [[r2(top), 0, 0]] }); }
  return out;
}
