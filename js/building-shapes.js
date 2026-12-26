// The shape of a building as a few upright parts, each under a roof of flat faces (pure geometry: tools/fit-roofs.mjs
// and tools/mapped-parts.mjs describe the buildings with it, js/buildings.js draws them, tests/building-shapes.test.mjs).
//
// A part: { r: [x, z, ...] its outline, h: [[x, z, ...], ...] holes, y: the height it starts at (0: the ground),
//   p: [[a, b, c], ...] the planes of its roof, m: 1 for a mansard }. Heights are metres above the building's ground. A plane's height at
//   (x, z) is a + b·(x - r[0]) + c·(z - r[1]), and the roof is the LOWEST of its planes: one level plane is a flat
//   roof, two make a gable, four a hipped roof, and one more level plane cuts its top off.

const planeAt = (part, [a, b, c], x, z) => a + b * (x - part.r[0]) + c * (z - part.r[1]);

/** Height of a part's roof over (x, z) */
export function roofAt(part, x, z) {
  let y = Infinity;
  for (const p of part.p) y = Math.min(y, planeAt(part, p, x, z));
  return y;
}

export const isFlat = (part) => part.p.length === 1 && !part.p[0][1] && !part.p[0][2];

/**
 * A part whose roof was fitted too steep, so that it comes down to the ground or below it: the same roof, as high and with
 * its ridge in the same place, but with eaves that leave room for the storey under them. Other parts come back as they are.
 */
export function liftEaves(part) {
  if (part.y || isFlat(part)) return part;
  const P = pairs(part.r), xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); let low = Infinity, high = -Infinity;
  for (const [x, z] of P) { const h = roofAt(part, x, z); low = Math.min(low, h); high = Math.max(high, h); }
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.5) if (inRings([P], x, z)) high = Math.max(high, roofAt(part, x, z));
  if (low >= 2.2 || high < 4.2) return part;
  const k = (high - Math.max(2.4, high * 0.45)) / (high - low), cut = (v) => Math.round(v * 1000) / 1000;
  return { ...part, p: part.p.map(([a, b, c]) => [cut(high - (high - a) * k), cut(b * k), cut(c * k)]) };
}

/** Signed area of a list of [x, z] */
export const signedArea = (ring) => { let s = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]; return s / 2; };
export const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);

/** An outline with its holes as one list of rings: outlines have a positive area, holes a negative one */
export function toRings(outline, holes = []) {
  const turn = (ring, sign) => (Math.sign(signedArea(ring)) === sign ? ring : [...ring].reverse());
  return [turn(outline, 1), ...holes.map((h) => turn(h, -1))];
}

/**
 * The side a·x + b·z + c >= 0 of a set of rings (toRings), cut along the line. Works for hollow and concave outlines and
 * for outlines that fall into several pieces.
 */
export function cutRings(rings, a, b, c) {
  const out = [], chains = [], L = Math.hypot(a, b);
  if (L < 1e-9) return c >= 0 ? rings : [];
  for (const ring of rings) {
    // (a corner on the line counts as just inside, so that every crossing is a real one)
    const d = ring.map(([x, z]) => { const v = (a * x + b * z + c) / L; return Math.abs(v) < 1e-6 ? 1e-6 : v; });
    if (d.every((v) => v > 0)) { out.push(ring); continue; }
    if (d.every((v) => v < 0)) continue;
    const n = ring.length, first = d.findIndex((v, i) => v < 0 && d[(i + 1) % n] > 0);
    let chain = null;
    for (let k = 0; k < n; k++) {
      const i = (first + k) % n, j = (i + 1) % n;
      if (d[i] > 0 === d[j] > 0) { if (chain) chain.push(ring[j]); continue; }
      const t = d[i] / (d[i] - d[j]), p = [ring[i][0] + (ring[j][0] - ring[i][0]) * t, ring[i][1] + (ring[j][1] - ring[i][1]) * t];
      if (d[j] > 0) chain = [p, ring[j]];
      else { chain.push(p); chains.push(chain); chain = null; }
    }
  }
  if (!chains.length) return out;
  // The cut runs inside the outline between every odd crossing and the next: join the pieces along it
  const ends = [];
  chains.forEach((chain, k) => { for (const [p, start] of [[chain[0], true], [chain[chain.length - 1], false]]) ends.push({ k, start, s: (b * p[0] - a * p[1]) / L }); });
  ends.sort((p, q) => p.s - q.s || (p.start ? 1 : -1));
  const next = new Map();
  for (let i = 0; i + 1 < ends.length; i += 2) { const [p, q] = [ends[i], ends[i + 1]]; if (p.start === q.start) continue; const [from, to] = p.start ? [q, p] : [p, q]; next.set(from.k, to.k); }
  const used = new Set();
  for (let k = 0; k < chains.length; k++) {
    if (used.has(k)) continue;
    const ring = [];
    for (let at = k; at !== undefined && !used.has(at); at = next.get(at)) { used.add(at); ring.push(...chains[at]); }
    const clean = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
    if (clean.length >= 3 && Math.abs(signedArea(clean)) > 1e-3) out.push(clean);
  }
  return out;
}

/**
 * Rings that touch along their edges as one set of rings, without the lines between them. Returns null where that doesn't
 * work out (the area has to stay the same).
 */
export function joinRings(rings) {
  const key = ([x, z]) => `${Math.round(x * 500)},${Math.round(z * 500)}`, corners = new Map();
  for (const ring of rings) for (const p of ring) if (!corners.has(key(p))) corners.set(key(p), p);
  const all = [...corners.values()], edges = new Map();
  for (const ring of rings) ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
    if (L < 1e-3) return;
    // (corners of its neighbours cut an edge)
    const on = all.map((c) => { const t = ((c[0] - p[0]) * dx + (c[1] - p[1]) * dz) / L; return t > 0.003 && t < L - 0.003 && Math.abs((c[0] - p[0]) * dz - (c[1] - p[1]) * dx) / L < 0.004 ? [t, c] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
    const line = [p, ...on, q].map(key);
    for (let k = 0; k + 1 < line.length; k++) {
      if (line[k] === line[k + 1]) continue;
      const back = `${line[k + 1]}|${line[k]}`;
      if (edges.has(back)) edges.delete(back); else edges.set(`${line[k]}|${line[k + 1]}`, [line[k], line[k + 1]]);
    }
  });
  const from = new Map();
  for (const [a, b] of edges.values()) from.set(a, [...(from.get(a) || []), b]);
  const out = [];
  for (const start of from.keys()) while (from.get(start).length) {
    const ring = [];
    let at = start, last = null;
    do {
      const ways = from.get(at);
      if (!ways?.length) return null;
      const [x, z] = corners.get(at);
      // (where two outlines touch in a corner, turn as sharply as possible: that keeps them apart)
      let best = 0;
      if (last && ways.length > 1) { const back = Math.atan2(last[1] - z, last[0] - x), turn = (b) => { const [u, w] = corners.get(b); return (Math.atan2(w - z, u - x) - back + Math.PI * 4) % (Math.PI * 2); }; ways.forEach((b, i) => { if (turn(b) > turn(ways[best])) best = i; }); }
      ring.push(corners.get(at)); last = corners.get(at);
      at = ways.splice(best, 1)[0];
    } while (at !== start && ring.length <= edges.size);
    const clean = ring.filter((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 0.004 * Math.hypot(b[0] - a[0], b[1] - a[1]); });
    if (clean.length >= 3) out.push(clean);
  }
  const sum = (list) => list.reduce((s, r) => s + signedArea(r), 0);
  return Math.abs(sum(out) - sum(rings)) < 0.02 + sum(rings) * 1e-3 ? out : null;
}

export const inRings = (rings, x, z) => {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
};

/** Rings sorted into outlines with their holes: [{ outline, holes }] */
export function toPolygons(rings) {
  const outlines = rings.filter((r) => signedArea(r) > 0).map((outline) => ({ outline, holes: [] }));
  for (const hole of rings) if (signedArea(hole) < 0) (outlines.find((o) => inRings([o.outline], ...hole[0])) || outlines[0])?.holes.push(hole);
  return outlines;
}

/** The faces of a part's roof: [{ plane, polygons: [{ outline, holes }] }] */
export function roofFaces(part) {
  const rings = toRings(pairs(part.r), (part.h || []).map(pairs)), [x0, z0] = part.r;
  return part.p.map((plane, i) => {
    let left = rings;
    part.p.forEach((other, j) => {
      if (i === j || !left.length) return;
      const b = other[1] - plane[1], c = other[2] - plane[2], a = other[0] - plane[0] - b * x0 - c * z0;
      // (of two equal planes, the first one gets the face)
      if (Math.hypot(b, c) < 1e-9) { if (a < 0 || (a === 0 && j < i)) left = []; } else left = cutRings(left, b, c, a);
    });
    return { plane, polygons: toPolygons(left) };
  }).filter((f) => f.polygons.length);
}

/** The top of the wall under a roof's edge from (ax, az) to (bx, bz): [[t, height], ...] with t from 0 to 1 */
export function wallTop(part, ax, az, bx, bz) {
  const ends = part.p.map((p) => [planeAt(part, p, ax, az), planeAt(part, p, bx, bz)]), ts = new Set([0, 1]);
  for (let i = 0; i < ends.length; i++) for (let j = 0; j < i; j++) {
    const d0 = ends[i][0] - ends[j][0], d1 = ends[i][1] - ends[j][1];
    if (d0 * d1 < 0) ts.add(d0 / (d0 - d1));
  }
  const top = [...ts].sort((p, q) => p - q).map((t) => [t, Math.min(...ends.map(([h0, h1]) => h0 + (h1 - h0) * t))]);
  // (only the corners where the top really bends)
  return top.filter(([t, y], i) => { if (!i || i === top.length - 1) return true; const [t0, y0] = top[i - 1], [t1, y1] = top[i + 1]; return Math.abs(y0 + ((y1 - y0) * (t - t0)) / (t1 - t0) - y) > 0.02; });
}

const insidePart = (part, x, z) => {
  if (x < part.box[0] || z < part.box[1] || x > part.box[2] || z > part.box[3]) return false;
  let inside = false;
  for (const r of part.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
  return inside;
};

/**
 * The walls that show of a building's parts: [{ part (index), a: [x, z], b: [x, z], from, top: [[t, height], ...] }],
 * the inside of the building on the left of a → b. Where a wall borders on a lower part it starts at that part's roof;
 * where a higher one stands against it there is none.
 */
export function wallsBetween(parts) {
  const NEAR = 0.35, OUT = 0.25, SHORT = 0.2;
  const all = parts.map((part) => {
    const rings = toRings(pairs(part.r), (part.h || []).map(pairs)), xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]);
    return { part, rings, base: part.y || 0, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const out = [];
  all.forEach((own, index) => {
    const { part, rings, base, box } = own, others = all.filter((o) => o !== own && o.box[0] < box[2] + 1 && o.box[2] > box[0] - 1 && o.box[1] < box[3] + 1 && o.box[3] > box[1] - 1);
    for (const ring of rings) ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) return;
      const ux = dx / L, uz = dz / L, cuts = [0, L]; // (outside: to the right, (uz, -ux))
      for (const o of others) for (const r of o.rings) for (let k = 0, j = r.length - 1; k < r.length; j = k++) {
        const s0 = (r[j][0] - a[0]) * ux + (r[j][1] - a[1]) * uz, s1 = (r[k][0] - a[0]) * ux + (r[k][1] - a[1]) * uz, d0 = (r[j][0] - a[0]) * uz - (r[j][1] - a[1]) * ux, d1 = (r[k][0] - a[0]) * uz - (r[k][1] - a[1]) * ux;
        if (Math.abs(d1) < NEAR) cuts.push(s1);
        if (d0 * d1 < 0 && Math.max(Math.abs(d0), Math.abs(d1)) > NEAR) cuts.push(s0 + ((s1 - s0) * d0) / (d0 - d1));
      }
      const at = cuts.filter((s) => s >= 0 && s <= L).sort((p, q) => p - q).filter((s, k, l) => !k || s - l[k - 1] > SHORT || s === L);
      if (at.length > 1 && at[at.length - 1] - at[at.length - 2] <= SHORT) at.splice(-2, at.length > 2 ? 1 : 0);
      for (let k = 0; k + 1 < at.length; k++) {
        const s0 = at[k], s1 = at[k + 1], mid = (s0 + s1) / 2, point = (s, out_) => [a[0] + ux * s + uz * out_, a[1] + uz * s - ux * out_];
        const [ox, oz] = point(mid, OUT), [ix, iz] = point(mid, -OUT), mine = roofAt(part, ix, iz);
        let from = base, hidden = false;
        // (two slopes of one roof meet here: no wall between them)
        const along = [s0 + 0.05, mid, s1 - 0.05], covers = (o) => o.base <= base + 0.5 && insidePart(o, ox, oz) && along.every((s) => roofAt(o.part, ...point(s, OUT)) > roofAt(part, ...point(s, 0)) - 0.35) && along.every((s) => roofAt(o.part, ...point(s, 0)) > roofAt(part, ...point(s, 0)) - 0.08);
        if (others.some(covers)) continue;
        for (const o of others) {
          if (o.base <= base + 0.5 && insidePart(o, ix, iz)) { const y = roofAt(o.part, ix, iz); if (y > mine + 0.02 || (Math.abs(y - mine) <= 0.02 && all.indexOf(o) < index)) { hidden = true; break; } }
          if (o.base <= from + 0.5 && insidePart(o, ox, oz)) from = Math.max(from, Math.min(...along.map((s) => roofAt(o.part, ...point(s, OUT)))));
        }
        if (hidden) continue;
        const p = point(s0, 0), q = point(s1, 0), top = wallTop(part, ...p, ...q);
        if (Math.max(...top.map(([, y]) => y)) > from + 0.05) out.push({ part: index, a: p, b: q, from, top });
      }
    });
  });
  // One wall instead of two pieces in line that start and end alike
  for (let i = 0; i + 1 < out.length; i++) {
    const p = out[i], q = out[i + 1], ends = [...p.top, ...q.top].map(([, y]) => y);
    if (p.part !== q.part || Math.hypot(p.b[0] - q.a[0], p.b[1] - q.a[1]) > 0.01 || Math.abs(p.from - q.from) > 0.05 || Math.max(...ends) - Math.min(...ends) > 0.05) continue;
    const dx = q.b[0] - p.a[0], dz = q.b[1] - p.a[1];
    if (Math.abs((p.b[0] - p.a[0]) * dz - (p.b[1] - p.a[1]) * dx) > 0.02 * Math.hypot(dx, dz)) continue;
    p.b = q.b; p.top = [p.top[0], [1, q.top[q.top.length - 1][1]]]; out.splice(i + 1, 1); i--;
  }
  return out;
}

/** A part whose outline is `by` metres wider all round, under the same roof: the overhang of its eaves */
export function widen(part, by) {
  const wider = (flat, sign) => {
    const ring = pairs(flat), turn = Math.sign(signedArea(ring)) * sign;
    return ring.flatMap(([x, z], i) => {
      const [px, pz] = ring[(i + ring.length - 1) % ring.length], [qx, qz] = ring[(i + 1) % ring.length], n = Math.hypot(x - px, z - pz) || 1, m = Math.hypot(qx - x, qz - z) || 1;
      const ax = ((z - pz) / n) * turn, az = (-(x - px) / n) * turn, bx = ((qz - z) / m) * turn, bz = (-(qx - x) / m) * turn, k = by / Math.max(0.5, 1 + ax * bx + az * bz);
      return [x + (ax + bx) * k, z + (az + bz) * k];
    });
  };
  const r = wider(part.r, 1), dx = r[0] - part.r[0], dz = r[1] - part.r[1];
  return { ...part, r, ...(part.h && { h: part.h.map((h) => wider(h, -1)) }), p: part.p.map(([a, b, c]) => [a + b * dx + c * dz, b, c]) };
}

/**
 * The walls of a building with parts, in the form js/buildings.js gives the walls of a plain one: each piece takes what is
 * known of the outline's wall it lies on ({ road, court }), and says which part it belongs to and where it starts and ends.
 */
export function piecesOf(parts, walls) {
  return wallsBetween(parts).map(({ part, a: [ax, az], b: [bx, bz], from, top }) => {
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz), x = (ax + bx) / 2, z = (az + bz) / 2, nx = dz / length, nz = -dx / length;
    let on = null, best = 0.7;
    if (from < 0.5) for (const w of walls) {
      if (Math.abs(w.dx * dz - w.dz * dx) > 0.2 * w.length * length) continue;
      const t = Math.max(0, Math.min(1, ((x - w.a.x) * w.dx + (z - w.a.z) * w.dz) / (w.length * w.length))), far = Math.hypot(w.a.x + w.dx * t - x, w.a.z + w.dz * t - z);
      if (far < best) { best = far; on = w; }
    }
    return { a: { x: ax, z: az }, b: { x: bx, z: bz }, dx, dz, length, x, z, nx, nz, road: on?.road ?? null, street: !!on?.road, court: on?.court ?? from < 0.5, shops: [], part, from, top };
  });
}

/** Height of the walls of a building's main part, the one with the most in it: its storeys are laid out by that */
export function mainHeight(parts) {
  let best = 0, most = 0;
  for (const part of parts) {
    if (part.y || part.n) continue;
    const corners = pairs(part.r), low = Math.min(...corners.map(([x, z]) => roofAt(part, x, z))), size = Math.abs(signedArea(corners)) * low;
    if (size > most) { most = size; best = low; }
  }
  return Math.max(2.5, best);
}
