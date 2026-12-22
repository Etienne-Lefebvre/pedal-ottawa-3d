// The shape of a building as a few upright parts, each under a roof of flat faces (pure geometry: tools/fit-roofs.mjs
// and tools/mapped-parts.mjs describe the buildings with it, js/buildings.js draws them, tests/building-shapes.test.mjs).
//
// A part: { r: [x, z, ...] its outline, h: [[x, z, ...], ...] holes, y: the height it starts at (0: the ground),
//   p: [[a, b, c], ...] the planes of its roof }. Heights are metres above the building's ground. A plane's height at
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
