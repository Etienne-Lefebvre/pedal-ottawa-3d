// tools/street-widths.mjs — curb-to-curb street widths measured between the City of Ottawa's sidewalk outlines
// (tools/data/cache/ottawa_sidewalks.json, from tools/fetch-ottawa-sidewalks.py), for tools/build-ottawa-geodata.mjs.
const CELL = 16, REACH = 22; // m: index cells, and the furthest curb looked for from the centreline
const median = (a) => a.sort((p, q) => p - q)[a.length >> 1];

/** A width this street could have: its lanes at 2.7 m or more, up to 3.5 m each with parking or bike lanes beside them */
const plausible = (w, lanes) => w >= Math.max(5, lanes * 2.7) && w <= lanes * 3.5 + 6.5;

/**
 * Sets `width` on every street of `ways` ({ id, name, pts: [[x, z], ...], kind, lanes, oneway }) and returns how many were
 * measured and how many took a usual one: that of the same street's measured pieces with as many lanes, else the typical
 * width of their kind and lanes. A `bridge` first takes the width of the streets it joins: the outlines near it are often
 * those of the paths under it. `rings`: sidewalk outlines [[x, z], ...].
 */
export function measureWidths(ways, rings) {
  const grid = new Map();
  const add = (seg) => {
    for (let i = Math.floor(Math.min(seg[0], seg[2]) / CELL); i <= Math.floor(Math.max(seg[0], seg[2]) / CELL); i++) {
      for (let j = Math.floor(Math.min(seg[1], seg[3]) / CELL); j <= Math.floor(Math.max(seg[1], seg[3]) / CELL); j++) {
        const k = `${i},${j}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(seg);
      }
    }
  };
  for (const r of rings) for (let i = 1; i < r.length; i++) add([...r[i - 1], ...r[i], null]);
  for (const w of ways) for (let i = 1; i < w.pts.length; i++) add([...w.pts[i - 1], ...w.pts[i], w.id]);
  // The first thing to one side of the centreline: a curb (its distance), or another street, i.e. a median (null)
  const curb = (x, z, dx, dz, id) => {
    let best = REACH, hit = null;
    for (let t = 0; t <= REACH; t += CELL / 2) {
      const ci = Math.floor((x + dx * t) / CELL), cj = Math.floor((z + dz * t) / CELL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of grid.get(`${ci + a},${cj + b}`) || []) {
        if (s[4] === id) continue;
        const ex = s[2] - s[0], ez = s[3] - s[1], d = dx * ez - dz * ex;
        if (Math.abs(d) < 1e-9) continue;
        const u = ((s[0] - x) * ez - (s[1] - z) * ex) / d, v = ((s[0] - x) * dz - (s[1] - z) * dx) / d;
        if (u > 0.3 && u < best && v >= 0 && v <= 1) { best = u; hit = s; }
      }
    }
    return { curb: hit && hit[4] === null ? best : null, street: !!hit && hit[4] !== null };
  };
  const typical = new Map(), key = (w) => `${w.kind.replace(/_link$/, '')} ${w.lanes}`;
  const own = new Map(), ownKey = (w) => `${w.name} ${w.lanes} ${w.oneway}`; // [width, length] of a named street's pieces
  const length = (w) => w.pts.reduce((L, p, i) => (i ? L + Math.hypot(p[0] - w.pts[i - 1][0], p[1] - w.pts[i - 1][1]) : 0), 0);
  let measured = 0, usual = 0;
  const open = [];
  const ends = new Map(), end = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`; // a way's end point -> the ways ending there
  for (const w of ways) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) ends.set(end(p), [...(ends.get(end(p)) || []), w]);
  // The mean width of the measured streets at both ends of a chain of bridge pieces with as many lanes
  const joinedWidth = (bridge) => {
    const chain = new Set([bridge]), found = new Set();
    for (const w of chain) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) for (const o of ends.get(end(p))) {
      if (o.lanes !== w.lanes || o.oneway !== w.oneway) continue;
      if (o.bridge) chain.add(o); else if (o.width) found.add(o);
    }
    return found.size ? [...found].reduce((sum, w) => sum + w.width, 0) / found.size : NaN;
  };
  for (const w of ways) {
    const both = [], one = [];
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, az] = w.pts[i - 1], L = Math.hypot(w.pts[i][0] - ax, w.pts[i][1] - az);
      if (L < 1) continue;
      const ux = (w.pts[i][0] - ax) / L, uz = (w.pts[i][1] - az) / L;
      for (let s = 2; s < L; s += 4) {
        const l = curb(ax + ux * s, az + uz * s, uz, -ux, w.id), r = curb(ax + ux * s, az + uz * s, -uz, ux, w.id);
        if (l.curb && r.curb) both.push(l.curb + r.curb);
        // one carriageway of a divided street: twice the distance from its centreline to its own curb
        else if (w.oneway && l.curb && r.street) one.push(2 * l.curb);
        else if (w.oneway && r.curb && l.street) one.push(2 * r.curb);
      }
    }
    const width = both.length >= 3 ? median(both) : one.length >= 3 ? median(one) : NaN;
    if (!plausible(width, w.lanes) || w.bridge) { open.push(w); w.seen = plausible(width, w.lanes) ? width : NaN; continue; }
    w.width = width; measured++;
    if (!typical.has(key(w))) typical.set(key(w), []);
    typical.get(key(w)).push(width);
    if (w.name) own.set(ownKey(w), [...(own.get(ownKey(w)) || []), [width, length(w)]]);
  }
  const joins = new Map(open.filter((w) => w.bridge).map((w) => [w, joinedWidth(w)]));
  for (const w of open) {
    const { seen } = w;
    delete w.seen;
    if (joins.get(w)) { w.width = joins.get(w); usual++; continue; }
    if (seen) { w.width = seen; measured++; continue; }
    const same = w.name && own.get(ownKey(w));
    if (same) { w.width = same.reduce((a, [m, L]) => a + m * L, 0) / same.reduce((a, [, L]) => a + L, 0); usual++; continue; }
    const like = typical.get(key(w));
    if (like && like.length >= 3) { w.width = median(like.slice()); usual++; }
  }
  return { measured, usual, unknown: ways.length - measured - usual };
}
