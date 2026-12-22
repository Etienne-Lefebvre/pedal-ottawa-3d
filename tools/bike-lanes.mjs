// tools/bike-lanes.mjs — where the separate bike tracks (OpenStreetMap highway=cycleway) lie in the streets they run
// along, for tools/build-ottawa-geodata.mjs. OpenStreetMap does not say what separates a track from the traffic, so a
// track drawn inside a street's curbs is taken to be a protected lane: js/cycling.js stands a curb and posts beside it.
export const STREET = /^(trunk|primary|secondary|tertiary)(_link)?$|^(residential|unclassified|living_street)$/;
export const SEPARATOR = 0.45; // m, the strip the curb and the posts stand on
const PAINTED = 1.6; // m from the curb to a painted lane's line
const CELL = 24;
const r1 = (v) => Math.round(v * 10) / 10;
const median = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];
const segments = (pts) => { const out = []; for (let i = 2; i < pts.length; i += 2) out.push(pts.slice(i - 2, i + 2)); return out; };

/** Splits [0, length] into the stretches outside every [from, to] of `gaps`, at least `min` long */
export function outside(length, gaps, min = 4) {
  const out = [];
  let s = 0;
  for (const [a, b] of gaps.slice().sort((p, q) => p[0] - q[0])) {
    if (Math.min(a, length) - s >= min) out.push([s, Math.min(a, length)]);
    s = Math.max(s, b);
  }
  if (length - s >= min) out.push([s, length]);
  return out;
}

/**
 * `roads`: the build's street records ({ kind, pts: flat [x, z, …], width, bridge, tunnel, cyc }); `crossings`: what a
 * separator must leave open besides the streets, i.e. crosswalks ({ pts: flat, half }). Sets
 *  - on a cycleway: `street`, true where most of it runs inside a street's curbs, and `sep`, its separators
 *    [[from, to, side], …] in metres along it, on its right (1) or left (-1);
 *  - on a street: `bike` [left, right], the metres from each curb that traffic leaves to bikes (of its drawing direction).
 */
export function layBikeLanes(roads, crossings = []) {
  const streets = new Map(), ways = new Map();
  const index = (grid, [ax, az, bx, bz], item) => {
    for (let i = Math.floor(Math.min(ax, bx) / CELL) - 1; i <= Math.floor(Math.max(ax, bx) / CELL) + 1; i++) {
      for (let j = Math.floor(Math.min(az, bz) / CELL) - 1; j <= Math.floor(Math.max(az, bz) / CELL) + 1; j++) {
        const k = `${i},${j}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(item);
      }
    }
  };
  const near = (grid, x, z) => grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) || [];
  for (const r of roads) {
    if (r.tunnel) continue;
    const street = STREET.test(r.kind);
    if (!street && r.kind !== 'service') continue;
    for (const s of segments(r.pts)) {
      if (street) index(streets, s, { r, s });
      index(ways, s, { r, s, half: r.width / 2 + (street ? 3 : 1) });
    }
  }
  for (const c of crossings) for (const s of segments(c.pts)) index(ways, s, { r: null, s, half: c.half });

  const taken = new Map(); // street -> { left: [inner edges], right: [...] }, a sample per metre of track
  const ends = new Map(); // a track's end point -> the tracks ending there
  const key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
  const tracks = roads.filter((r) => r.kind === 'cycleway' && !r.tunnel);
  for (const c of tracks) for (const i of [0, c.pts.length - 2]) { const k = key(c.pts[i], c.pts[i + 1]); ends.set(k, (ends.get(k) || 0) + 1); }
  let metres = 0, separators = 0;
  for (const c of tracks) {
    const gaps = [], sides = [];
    let s0 = 0, inside = 0, last = null;
    const runs = []; // [from, to, side] inside a street's curbs
    for (const [ax, az, bx, bz] of segments(c.pts)) {
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.max(1, Math.round(L));
      for (let k = 0; k < n; k++) {
        const s = (L * (k + 0.5)) / n, x = ax + ux * s, z = az + uz * s;
        let best = null;
        for (const { r, s: [px, pz, qx, qz] } of near(streets, x, z)) {
          if (!!r.bridge !== !!c.bridge) continue;
          const dx = qx - px, dz = qz - pz, l = Math.hypot(dx, dz) || 1e-9;
          if (Math.abs(dx * ux + dz * uz) / l < 0.9) continue;
          const t = ((x - px) * dx + (z - pz) * dz) / (l * l);
          if (t < 0 || t > 1) continue;
          const o = ((x - px) * -dz + (z - pz) * dx) / l; // to the street's right
          if (!best || Math.abs(o) < Math.abs(best.o)) best = { r, o, along: dx * ux + dz * uz };
        }
        const inner = best ? Math.abs(best.o) - c.width / 2 : Infinity, half = best ? best.r.width / 2 : 0;
        if (inner < half - 0.3 && inner > 0.5) {
          if (!taken.has(best.r)) taken.set(best.r, { left: [], right: [] });
          taken.get(best.r)[best.o > 0 ? 'right' : 'left'].push(inner);
        }
        // the traffic is on the side of the street's centreline
        const side = best && inner > 0.5 && Math.abs(best.o) < half - 0.15 ? (best.o > 0) === (best.along > 0) ? -1 : 1 : 0;
        if (side) inside += L / n;
        if (side && last && last[2] === side && s0 + s - L / n / 2 - last[1] < 0.1) last[1] = s0 + s + L / n / 2;
        else if (side) runs.push((last = [s0 + s - L / n / 2, s0 + s + L / n / 2, side]));
      }
      // the streets, driveways and crosswalks across this piece
      const seen = new Set();
      for (let s = 0; s <= L; s += CELL / 2) for (const w of near(ways, ax + ux * s, az + uz * s)) {
        if (seen.has(w) || (w.r && !!w.r.bridge !== !!c.bridge)) continue;
        seen.add(w);
        const [px, pz, qx, qz] = w.s, ex = qx - px, ez = qz - pz, l = Math.hypot(ex, ez), d = ux * ez - uz * ex;
        if (l < 0.01 || Math.abs(d) / l < 0.35) continue;
        const t = ((px - ax) * ez - (pz - az) * ex) / d, v = ((px - ax) * uz - (pz - az) * ux) / d;
        if (t < -w.half || t > L + w.half || v < 0 || v > 1) continue;
        const reach = (w.half * l) / Math.abs(d);
        gaps.push([s0 + t - reach, s0 + t + reach]);
      }
      s0 += L;
    }
    if (inside > s0 / 2) c.street = true;
    // open at its ends too, unless the track goes on
    [[0, 0, 2], [c.pts.length - 2, s0 - 2, s0]].forEach(([i, a, b]) => { if (ends.get(key(c.pts[i], c.pts[i + 1])) < 2) gaps.push([a, b]); });
    const sep = [];
    for (const [a, b, side] of runs) {
      for (const [p, q] of outside(b - a, gaps.map(([g, h]) => [g - a, h - a]).filter(([, h]) => h > 0))) sep.push([a + p, Math.min(b, a + q), side]);
    }
    if (sep.length) { c.sep = sep.map(([a, b, side]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10, side]); separators += sep.reduce((m, [a, b]) => m + b - a, 0); }
    metres += inside;
  }
  let streetsWith = 0;
  for (const r of roads) {
    if (!STREET.test(r.kind) || r.tunnel) continue;
    let length = 0;
    for (const [ax, az, bx, bz] of segments(r.pts)) length += Math.hypot(bx - ax, bz - az);
    const t = taken.get(r) || { left: [], right: [] };
    const bike = ['left', 'right'].map((side, i) => {
      if (t[side].length >= Math.min(15, length * 0.3) && t[side].length) return Math.round((r.width / 2 - median(t[side]) + SEPARATOR) * 10) / 10;
      return r.cyc && /[LlA]/.test(r.cyc[i]) ? PAINTED : 0;
    });
    if (bike[0] || bike[1]) { r.bike = bike; streetsWith++; }
  }
  return { metres: Math.round(metres), separators: Math.round(separators), streets: streetsWith };
}

/** Cuts polylines to the parts of them on the streets: a function from flat points to [flat points, …] */
export function streetClipper(roads) {
  const grid = new Map();
  for (const r of roads) if ((STREET.test(r.kind) || r.kind === 'service') && !r.tunnel && !r.bridge) for (const s of segments(r.pts)) {
    for (let i = Math.floor(Math.min(s[0], s[2]) / CELL) - 1; i <= Math.floor(Math.max(s[0], s[2]) / CELL) + 1; i++) {
      for (let j = Math.floor(Math.min(s[1], s[3]) / CELL) - 1; j <= Math.floor(Math.max(s[1], s[3]) / CELL) + 1; j++) {
        const k = `${i},${j}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push([...s, r.width / 2]);
      }
    }
  }
  const on = (x, z) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) || []).some(([ax, az, bx, bz, half]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
    return Math.hypot(ax + t * dx - x, az + t * dz - z) <= half;
  });
  return (pts) => {
    const out = [];
    let run = null;
    for (const [ax, az, bx, bz] of segments(pts)) {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.25));
      for (let k = run ? 1 : 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        if (!on(x, z)) { run = null; continue; }
        if (!run) out.push((run = { pts: [x, z], dx: 0, dz: 0 }));
        else {
          // (one straight piece until the way bends)
          const p = run.pts, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
          if (p.length > 2 && ux * run.dx + uz * run.dz > 0.9999) p.splice(-2);
          p.push(x, z); run.dx = ux; run.dz = uz;
        }
      }
    }
    return out.map((r) => r.pts.map(r1)).filter((p) => p.length >= 4 && segments(p).reduce((L, [ax, az, bx, bz]) => L + Math.hypot(bx - ax, bz - az), 0) > 2);
  };
}

/**
 * Where cars drive on a street with bike lanes, for js/road-network.js: lane centres to the right of its centreline,
 * [along it, against it] (the second to the right of that direction). `dir`: 1 one-way along it, -1 against, 0 both ways.
 */
export function carLanes({ width, lanes, dir, bike: [left, right] }) {
  const lo = left - width / 2, hi = width / 2 - right, LANE = 3, CAR = 1.3;
  const fit = (room, most) => Math.max(1, Math.min(most, Math.floor(room / LANE)));
  if (dir) {
    const n = fit(hi - lo, Math.max(1, lanes)), w = Math.min(3.6, (hi - lo) / n), mid = (lo + hi) / 2;
    const at = Array.from({ length: n }, (_, k) => mid + (k - (n - 1) / 2) * w);
    return dir > 0 ? [at.map(r1), []] : [[], at.map((o) => r1(-o)).reverse()];
  }
  const half = (room) => {
    const n = fit(room, Math.max(1, Math.round(lanes / 2)));
    if (n > 1) return Array.from({ length: n }, (_, k) => r1(Math.min(3.6, room / n) * (k + 0.5)));
    return [r1(Math.max(CAR, Math.min(1.8, room - CAR)))];
  };
  return [half(hi), half(-lo)];
}
