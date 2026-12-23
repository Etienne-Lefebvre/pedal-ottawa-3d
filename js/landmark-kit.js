// Building blocks for the hand-built landmarks (js/landmark-*.js): walls, roofs, windows, turrets and spires, written
// as plain arrays of triangles, one set per material. No three.js here, so the models can be tested in Node.
//
// A model works in its building's own axes: x to the right along the main front, z towards the viewer in front of it,
// y in world heights (metres above FRAME.H0). `frame` places it in the world: { ox, oz } is the origin and (ux, uz) the
// direction of the x axis. Outlines are lists of [x, z]; their order doesn't matter.
//
// Every vertex carries: position, normal, uv (metres along and up the face; 0..1 across a window), aColor and aData:
//   stone    [course height, block length, floodlight at night 0..1, smoothness 0..1 (how alike its blocks are)], or
//            [panel height, distance between the ribs, floodlight, 2]: upright ribs (concrete or metal)
//   copper   [distance between the seams, 0, floodlight, 0]
//   plain    [roughness, metalness, floodlight, 0]
//   glass    [pane width, pane height, 0, light inside at night 0..1]
//   window   [width, height, WINDOW style + a random fraction, number of lights (+ 0.5: under an arch of red stone)]
// The window material also draws flat ornament, cut out along its shape: LATTICE (pierced stone panels), LANCETS (as many
// separate pointed windows as it has lights), and strips that repeat `lights` times: BALUSTERS, CRESTING (ironwork along
// a roof) and CORBELS (little arches under a projecting parapet).

export const WINDOW = { RECT: 0, POINTED: 1, LOUVRE: 2, DOOR: 3, ROUND: 4, CASEMENT: 5, CLOCK: 6, ROSE: 7, BLIND: 8, SHOPFRONT: 9, LATTICE: 10, LANCETS: 11, BALUSTERS: 12, CRESTING: 13, CORBELS: 14, PORTAL: 15, SEGMENTAL: 16 };

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const area = (poly) => poly.reduce((s, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return s + x * w - u * z; }, 0) / 2;
/** The outline in the order that makes its walls face outwards */
export const outward = (poly) => (area(poly) > 0 ? [...poly].reverse() : poly);
export const rect = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
export const ngon = (cx, cz, r, n, phase = 0) => Array.from({ length: n }, (_, i) => { const a = phase - (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
export const mirrorX = (poly) => poly.map(([x, z]) => [-x, z]);

/** The outline moved inwards by `d` (every edge parallel to itself) */
export function inset(poly, d) {
  const p = outward(poly), n = p.length;
  const line = (i) => { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % n], L = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / L, nz = -(bx - ax) / L; return { x: ax + nx * d, z: az + nz * d, dx: (bx - ax) / L, dz: (bz - az) / L }; };
  return p.map((_, i) => {
    const a = line((i + n - 1) % n), b = line(i), det = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(det) < 1e-4) return [b.x, b.z];
    const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / det;
    return [a.x + a.dx * t, a.z + a.dz * t];
  });
}

/** Triangles (index triples, in the outline's own order) covering a simple outline */
export function triangulate(poly) {
  const sign = Math.sign(area(poly)) || 1, left = poly.map((_, i) => i), out = [];
  const turn = (a, b, c) => ((poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0])) * sign;
  let guard = poly.length * poly.length;
  while (left.length > 3 && guard-- > 0) {
    let done = false;
    for (let i = 0; i < left.length && !done; i++) {
      const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length], t = turn(a, b, c);
      if (t < -1e-9) continue;
      if (t > 1e-9 && left.some((k) => k !== a && k !== b && k !== c && turn(a, b, k) > 1e-9 && turn(b, c, k) > 1e-9 && turn(c, a, k) > 1e-9)) continue;
      if (t > 1e-9) out.push([a, b, c]);
      left.splice(i, 1); done = true;
    }
    if (!done) break;
  }
  if (left.length === 3) out.push([...left]);
  return out;
}

export class LandmarkModel {
  constructor(name, { ox, oz, ux, uz }) {
    const L = Math.hypot(ux, uz);
    this.name = name;
    this.frame = { ox, oz, ux: ux / L, uz: uz / L };
    this.parts = new Map();
    this.colliders = [];
    this.windowCount = 0;
    // What the next faces are made of, unless they say otherwise
    this.style = { stone: { color: [0.5, 0.45, 0.36], data: [0.42, 0.95, 0, 0] }, copper: { color: [0.27, 0.43, 0.36], data: [0.6, 0, 0, 0] }, plain: { color: [0.4, 0.4, 0.4], data: [0.8, 0, 0, 0] }, glass: { color: [0.03, 0.038, 0.042], data: [1.5, 1.5, 0, 0.8] }, trim: [0.62, 0.57, 0.47] };
  }

  world(x, z) { const { ox, oz, ux, uz } = this.frame; return [ox + ux * x - uz * z, oz + uz * x + ux * z]; }
  local(x, z) { const { ox, oz, ux, uz } = this.frame, dx = x - ox, dz = z - oz; return [dx * ux + dz * uz, -dx * uz + dz * ux]; }

  part(kind) {
    if (!this.parts.has(kind)) this.parts.set(kind, { position: [], normal: [], uv: [], aColor: [], aData: [] });
    return this.parts.get(kind);
  }

  /** One triangle, its front seen counter-clockwise. uvs: per corner, else metres along and up the face; normals: per
   *  corner, for rounded shapes */
  tri(kind, a, b, c, { color, data, uvs, normals } = {}) {
    const n0 = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n0) < 1e-7) return;
    const n = unit(n0), t = this.part(kind), style = this.style[kind] || this.style.plain;
    const flat = Math.hypot(n[0], n[2]) < 0.05;
    const along = flat ? [1, 0, 0] : unit([n[2], 0, -n[0]]), up = flat ? [0, 0, -1] : cross(n, along);
    const col = color || style.color, dat = data || style.data, { ux, uz } = this.frame;
    [a, b, c].forEach((p, i) => {
      const [wx, wz] = this.world(p[0], p[2]);
      t.position.push(wx, p[1], wz);
      const q = normals ? normals[i] : n;
      t.normal.push(ux * q[0] - uz * q[2], q[1], uz * q[0] + ux * q[2]);
      if (uvs) t.uv.push(uvs[i][0], uvs[i][1]); else t.uv.push(dot(p, along), dot(p, up));
      t.aColor.push(...col); t.aData.push(...dat);
    });
  }

  quad(kind, a, b, c, d, o = {}) {
    const { uvs, normals } = o, pick = (...k) => (uvs || normals ? { ...o, uvs: uvs && k.map((i) => uvs[i]), normals: normals && k.map((i) => normals[i]) } : o);
    this.tri(kind, a, b, c, pick(0, 1, 2));
    this.tri(kind, a, c, d, pick(0, 2, 3));
  }

  /** A wall from A to B; seen from outside, A is on the left */
  wall(A, B, y0, y1, o = {}) {
    this.quad(o.kind || 'stone', [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], o);
  }

  flat(poly, y, o = {}) {
    const p = outward(poly);
    for (const [a, b, c] of triangulate(p)) this.tri(o.kind || 'plain', [p[a][0], y, p[a][1]], [p[b][0], y, p[b][1]], [p[c][0], y, p[c][1]], o);
  }

  /** Walls around an outline, with a flat top (top: false for none, or the options of the top's surface) */
  prism(poly, y0, y1, { top = {}, ...o } = {}) {
    const p = outward(poly);
    p.forEach((A, i) => this.wall(A, p[(i + 1) % p.length], y0, y1, o));
    if (top) this.flat(p, y1, { kind: o.kind || 'stone', color: o.color, data: o.data, ...top });
  }

  /** A sloping skin between an outline and another with as many corners above it; `cap`: the options of a flat top;
   *  `paint`: the colour of the side facing (nx, nz) */
  slope(poly, y0, poly2, y1, { kind = 'copper', cap = null, paint = null, ...o } = {}) {
    const flip = area(poly) > 0, top = area(poly2), p = flip ? [...poly].reverse() : poly;
    const q = (Math.abs(top) > 1e-6 ? top > 0 : flip) ? [...poly2].reverse() : poly2; // (inset() may have turned it round already)
    p.forEach((A, i) => { const j = (i + 1) % p.length, B = p[j], C = q[j], D = q[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; this.quad(kind, [A[0], y0, A[1]], [B[0], y0, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], paint ? { ...o, color: paint(-(B[1] - A[1]) / L, (B[0] - A[0]) / L) } : o); });
    if (cap) this.flat(q, y1, { kind, ...o, ...cap });
  }

  /** A mansard: steep slopes `run` metres in, then flat (or rising to a second height over a second run) */
  mansard(poly, y0, run, y1, o = {}) { this.slope(poly, y0, inset(poly, run), y1, { cap: { color: o.capColor || [0.3, 0.33, 0.31] }, ...o }); }

  /** A pitched roof over a four-cornered outline, its ridge at y1 from R to S ([x, z]).
   *  gable: 'both', 'start', 'end' closes the ends with upright stone triangles where the ridge reaches the wall */
  roof(poly, y0, R, S, y1, { kind = 'copper', gables = '', ...o } = {}) {
    // (which corner is A: the turn of the outline that puts R's end of the ridge by A and D, S's by B and C)
    const p = outward(poly), off = (P, Q, E) => Math.hypot((P[0] + Q[0]) / 2 - E[0], (P[1] + Q[1]) / 2 - E[1]);
    const turned = [0, 1, 2, 3].map((k) => [0, 1, 2, 3].map((i) => p[(i + k) % 4])).sort((a, b) => off(a[0], a[3], R) + off(a[1], a[2], S) - off(b[0], b[3], R) - off(b[1], b[2], S));
    const [A, B, C, D] = turned[0];
    const P = ([x, z], y) => [x, y, z];
    this.quad(kind, P(A, y0), P(B, y0), P(S, y1), P(R, y1), o);
    this.quad(kind, P(C, y0), P(D, y0), P(R, y1), P(S, y1), o);
    this.tri(/both|end/.test(gables) ? 'stone' : kind, P(B, y0), P(C, y0), P(S, y1), /both|end/.test(gables) ? {} : o);
    this.tri(/both|start/.test(gables) ? 'stone' : kind, P(D, y0), P(A, y0), P(R, y1), /both|start/.test(gables) ? {} : o);
  }

  /** Rings of an n-sided tower or spire: profile [[radius, y], …] from the bottom up. smooth: round, without edges */
  lathe(cx, cz, profile, n, { kind = 'stone', phase = 0, smooth = false, ...o } = {}) {
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1];
      if (smooth) {
        const at = (r, y, i) => { const a = phase - (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)]; }, out = (i) => { const a = phase - (i / n) * Math.PI * 2; return unit([(y1 - y0) * Math.cos(a), r0 - r1, (y1 - y0) * Math.sin(a)]); };
        for (let i = 0; i < n; i++) this.quad(kind, at(r0, y0, i), at(r0, y0, i + 1), at(r1, y1, i + 1), at(r1, y1, i), { ...o, normals: [out(i), out(i + 1), out(i + 1), out(i)] });
        continue;
      }
      this.slope(ngon(cx, cz, Math.max(r0, 1e-4), n, phase), y0, ngon(cx, cz, Math.max(r1, 1e-4), n, phase), y1, { kind, ...o });
    }
  }

  /** A wall from A to B, `t` thick, open under flat arches: holes [{ at (metres from A), w, spring, rise }], from the left.
   *  back: false leaves out the far side */
  arcade(A, B, y0, y1, holes, { t = 0.6, back = true, steps = 8, soffit, ...o } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, P = (s, y, d) => [A[0] + ux * s + uz * d, y, A[1] + uz * s - ux * d];
    const face = (s0, s1, ya, yb) => { this.quad('stone', P(s0, ya, 0), P(s1, yb, 0), P(s1, y1, 0), P(s0, y1, 0), o); if (back) this.quad('stone', P(s1, yb, t), P(s0, ya, t), P(s0, y1, t), P(s1, y1, t), o); }, inner = { ...o, color: soffit || o.color };
    let from = 0;
    for (const { at, w, spring, rise } of holes) {
      const a = at - w / 2, b = at + w / 2, R = (w * w / 4 + rise * rise) / (2 * rise), top = (s) => spring + rise - R + Math.sqrt(Math.max(0, R * R - (s - at) ** 2));
      face(from, a, y0, y0);
      this.quad('stone', P(a, y0, 0), P(a, y0, t), P(a, spring, t), P(a, spring, 0), inner);
      this.quad('stone', P(b, y0, t), P(b, y0, 0), P(b, spring, 0), P(b, spring, t), inner);
      for (let i = 0; i < steps; i++) { const s = a + (w * i) / steps, e = a + (w * (i + 1)) / steps; face(s, e, top(s), top(e)); this.quad('stone', P(s, top(s), 0), P(s, top(s), t), P(e, top(e), t), P(e, top(e), 0), inner); }
      from = b;
    }
    face(from, L, y0, y0);
  }

  /** An upright box (rot: radians, turning x towards z) */
  box(cx, cz, hx, hz, y0, y1, { rot = 0, bottom = false, ...o } = {}) {
    const c = Math.cos(rot), s = Math.sin(rot), at = (u, w) => [cx + c * u - s * w, cz + s * u + c * w];
    const p = [at(-hx, hz), at(hx, hz), at(hx, -hz), at(-hx, -hz)];
    this.prism(p, y0, y1, { kind: 'stone', ...o });
    if (bottom) this.quad(o.kind || 'stone', ...[3, 2, 1, 0].map((i) => [p[i][0], y0, p[i][1]]), o);
  }

  /** A square bar from a to b ([x, y, z]), w wide and h high */
  beam(a, b, w, h, { kind = 'plain', ...o } = {}) {
    const d = unit(sub(b, a)), side = Math.hypot(d[0], d[2]) < 1e-3 ? [1, 0, 0] : unit([-d[2], 0, d[0]]), up = unit(cross(side, d));
    const at = (p, i, j) => [0, 1, 2].map((k) => p[k] + side[k] * i * w / 2 + up[k] * j * h / 2);
    const A = [at(a, -1, -1), at(a, 1, -1), at(a, 1, 1), at(a, -1, 1)], B = [at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1)];
    const face = (p, q, r, s) => { const m = cross(sub(q, p), sub(r, p)), mid = [0, 1, 2].map((k) => (p[k] + r[k]) / 2 - (a[k] + b[k]) / 2); dot(m, mid) > 0 ? this.quad(kind, p, q, r, s, o) : this.quad(kind, s, r, q, p, o); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(A[i], A[j], B[j], B[i]); }
    face(...A); face(...B);
  }

  /** A rounded limb along a path of [x, y, z], with a radius (or [across, along the depth]) at each point: figures, horses,
   *  wheels' rims, anything not built of flat sides. Its ends are closed. */
  tube(path, radii, n = 8, { kind = 'plain', up = [0, 1, 0], ...o } = {}) {
    let side = null;
    const rings = path.map((p, i) => {
      const d = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      const from = side || (Math.abs(dot(d, up)) > 0.95 ? [1, 0, 0] : cross(up, d)), flat = dot(from, d);
      side = unit([0, 1, 2].map((k) => from[k] - d[k] * flat));
      const v = cross(d, side), [a, b] = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]];
      return Array.from({ length: n }, (_, j) => { const t = (j / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return { at: [0, 1, 2].map((k) => p[k] + side[k] * a * c + v[k] * b * s), normal: unit([0, 1, 2].map((k) => side[k] * c / Math.max(a, 1e-3) + v[k] * s / Math.max(b, 1e-3))) }; });
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      this.quad(kind, ...q.map((e) => e.at), { ...o, normals: q.map((e) => e.normal) });
    }
    for (const [ring, p, turn] of [[rings[0], path[0], true], [rings[rings.length - 1], path[path.length - 1], false]]) for (let j = 0; j < n; j++) { const a = ring[j].at, b = ring[(j + 1) % n].at; this.tri(kind, p, turn ? b : a, turn ? a : b, o); }
  }

  /** A square pier with a pyramid on top */
  pinnacle(x, z, y0, y1, tip, half, { rot = 0, spire = 'stone', color, data } = {}) {
    this.box(x, z, half, half, y0, y1, { rot, top: false, color, data });
    this.lathe(x, z, [[half * Math.SQRT2 * 1.15, y1], [0, tip]], 4, { kind: spire, phase: Math.PI / 4 + rot, ...(spire === 'stone' ? { color, data } : {}) });
  }

  /** The points of n (or one every `pitch` metres) evenly spaced bays along a wall, `margin` in from its ends */
  bays(A, B, { n, pitch = 4, margin = 0 } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1e-6, free = L - 2 * margin, ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
    const count = n ?? Math.max(free > pitch * 0.6 ? 1 : 0, Math.floor(free / pitch + 0.25));
    return Array.from({ length: count }, (_, i) => { const t = margin + (free * (i + 0.5)) / count; return { x: A[0] + ux * t, z: A[1] + uz * t, nx: -uz, nz: ux, width: free / count, rot: Math.atan2(uz, ux) }; });
  }

  /** A window (or door, clock, …) on a wall: centred at x, z, the wall facing (nx, nz), from y up, w wide and h high */
  window(x, z, nx, nz, y, w, h, style = WINDOW.RECT, { lights = 2, color, out = 0.06, lit, red = false } = {}) {
    const tx = nz, tz = -nx, cx = x + nx * out, cz = z + nz * out;
    // (a repeatable random fraction per window: which ones are lit at night; `lit: false` never, true always)
    const r = Math.sin(this.windowCount++ * 12.9898 + x * 3.17 + y * 7.31) * 43758.5453, seed = lit === true ? 0.01 : lit === false ? 0.99 : 0.02 + (r - Math.floor(r)) * 0.96;
    const at = (u, v) => [cx + tx * w * (u - 0.5), y + h * v, cz + tz * w * (u - 0.5)];
    this.quad('window', at(0, 0), at(1, 0), at(1, 1), at(0, 1), { uvs: [[0, 0], [1, 0], [1, 1], [0, 1]], color: color || this.style.trim, data: [w, h, style + seed, lights + (red ? 0.75 : 0.25)] });
  }

  /** A strip of flat ornament (see WINDOW) above the line from A to B; `both`: seen from behind too */
  strip(A, B, y, h, style, { out = 0, both = false, pitch = 0.5, ...o } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.3) return;
    const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2, lights = Math.max(1, Math.round(L / pitch));
    this.window(x, z, nx, nz, y, L, h, style, { lights, out, lit: false, ...o });
    if (both) this.window(x, z, -nx, -nz, y, L, h, style, { lights, out: -out, lit: false, ...o });
  }
  /** Ironwork along the ridges and edges of a roof; ends: taller posts at the corners */
  cresting(points, y, h = 0.9, { closed = true, posts = 1.6, color = [0.035, 0.036, 0.034], pitch = 0.55 } = {}) {
    const p = closed ? outward(points) : points, metal = { kind: 'plain', color, data: [0.5, 0.5, 0, 0] };
    for (let i = 0; i < (closed ? p.length : p.length - 1); i++) this.strip(p[i], p[(i + 1) % p.length], y, h, WINDOW.CRESTING, { both: true, color, pitch });
    if (posts) for (const [x, z] of p) { this.box(x, z, 0.05, 0.05, y, y + h * posts, metal); this.box(x, z, 0.16, 0.16, y + h * posts * 0.72, y + h * posts * 0.8, { ...metal, bottom: true }); }
  }
  /** A stone balustrade from A to B, with a rail and piers */
  balustrade(A, B, y, { h = 1.05, t = 0.3, pitch = 4.2, color = this.style.trim, data } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.6) return;
    const rot = Math.atan2(B[1] - A[1], B[0] - A[0]), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, o = { rot, color, data, bottom: true }, n = Math.max(1, Math.round(L / pitch));
    this.strip(A, B, y + 0.08, h - 0.2, WINDOW.BALUSTERS, { both: true, color, pitch: 0.34 });
    this.box(mx, mz, L / 2, t / 2, y, y + 0.12, o);
    this.box(mx, mz, L / 2, t / 2 + 0.05, y + h - 0.16, y + h, o);
    for (let i = 0; i <= n; i++) this.box(A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n, 0.24, t / 2 + 0.07, y, y + h + 0.04, o);
  }
  /** A parapet carried on little arches along the top of a wall from A to B: it stands `d` out, from y to y + h */
  corbels(A, B, y, { h = 1.2, d = 0.4, pitch = 0.9, color = this.style.stone.color, trim = this.style.trim, data = this.style.stone.data } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.4) return;
    const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, rot = Math.atan2(B[1] - A[1], B[0] - A[0]), arches = h * 0.5;
    this.strip(A, B, y, arches, WINDOW.CORBELS, { out: d - 0.02, pitch, color: trim });
    this.box((A[0] + B[0]) / 2 + nx * d / 2, (A[1] + B[1]) / 2 + nz * d / 2, L / 2 + d / 2, d / 2, y + arches, y + h, { rot, bottom: true, color, data, top: { color: trim } });
  }
  /** A chimney stack with its cap and pots */
  chimney(x, z, hx, hz, y0, y1, { rot = 0, pots = 2, color, data } = {}) {
    const o = { rot, color, data }, c = Math.cos(rot), s = Math.sin(rot);
    this.box(x, z, hx, hz, y0, y1 - 0.75, { ...o, top: false });
    this.box(x, z, hx + 0.14, hz + 0.14, y1 - 0.75, y1 - 0.45, { ...o, color: this.style.trim, bottom: true });
    this.box(x, z, hx, hz, y1 - 0.45, y1, o);
    for (let i = 0; i < pots; i++) { const u = pots > 1 ? (i / (pots - 1) - 0.5) * 1.2 * Math.max(hx, hz) : 0, [a, b] = hx > hz ? [u, 0] : [0, u]; this.lathe(x + c * a - s * b, z + s * a + c * b, [[0.17, y1], [0.13, y1 + 0.55]], 6, { kind: 'plain', color: [0.16, 0.075, 0.045], data: [0.9, 0, 0, 0] }); }
  }
  /** A lamp standard with `globes` white globes (one on top, the others around it) */
  lamp(x, z, y, { h = 3.6, globes = 5, r = 0.2 } = {}) {
    const iron = { kind: 'plain', color: [0.02, 0.022, 0.022], data: [0.5, 0.4, 0, 0] }, white = { kind: 'plain', color: [0.72, 0.7, 0.64], data: [0.4, 0, 4, 0] };
    this.lathe(x, z, [[0.2, y], [0.2, y + 0.35], [0.1, y + 0.55], [0.06, y + h - 0.2], [0.09, y + h]], 8, { ...iron, smooth: true });
    const globe = (gx, gz, gy) => this.lathe(gx, gz, [[0, gy - r], [r * 0.72, gy - r * 0.7], [r, gy], [r * 0.72, gy + r * 0.7], [0, gy + r]], 8, { ...white, smooth: true });
    globe(x, z, y + h + r);
    for (let i = 0; i + 1 < globes; i++) { const a = (i / (globes - 1)) * Math.PI * 2 + 0.4, gx = x + Math.cos(a) * 0.48, gz = z + Math.sin(a) * 0.48; this.beam([x, y + h - 0.65, z], [gx, y + h - 0.42, gz], 0.05, 0.05, iron); globe(gx, gz, y + h - 0.4 + r); }
  }

  /**
   * A wall with storeys of windows: rows [{ y, h, w, style, lights, every }], string courses at the heights `strings`,
   * and buttresses { w, d, y } between the bays.
   */
  facade(A, B, y0, y1, { rows = [], strings = [], buttress = null, pitch = 4, n, margin = 0.6, ...o } = {}) {
    this.wall(A, B, y0, y1, o);
    const bays = this.bays(A, B, { n, pitch, margin });
    for (const b of bays) for (const r of rows) if (r.y > y0 - 0.5 && r.y + r.h < y1 + 0.1) this.window(b.x, b.z, b.nx, b.nz, r.y, Math.min(r.w, b.width * 0.9), r.h, r.style, r);
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
    if (L < 0.3) return bays;
    const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, rot = Math.atan2(B[1] - A[1], B[0] - A[0]);
    for (const s of strings) { const [y, h = 0.35, d = 0.18] = Array.isArray(s) ? s : [s]; this.box(mx + nx * d * 0.5, mz + nz * d * 0.5, L / 2 + d * 0.5, d, y, y + h, { rot, bottom: true, color: this.style.trim, data: o.data }); }
    if (buttress && bays.length) {
      const w = bays[0].width, ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
      for (let i = 0; i <= bays.length; i++) {
        const t = Math.min(L - buttress.w / 2, Math.max(buttress.w / 2, margin + i * w)), x = A[0] + ux * t, z = A[1] + uz * t, { d } = buttress;
        const mid = y0 + (buttress.y - y0) * 0.62;
        this.box(x + nx * d * 0.5, z + nz * d * 0.5, buttress.w / 2, d * 0.5 + 0.1, y0, mid, { rot, top: false, ...o });
        const p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + ux * u * buttress.w / 2 + nx * (v > 0 ? d : 0), z + uz * u * buttress.w / 2 + nz * (v > 0 ? d : 0)]);
        const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + ux * u * buttress.w / 2 + nx * (v > 0 ? d * 0.55 : 0), z + uz * u * buttress.w / 2 + nz * (v > 0 ? d * 0.55 : 0)]);
        const e = q.map(([a, c], k) => (k < 2 ? [a - nx * d * 0.5, c - nz * d * 0.5] : [a, c]));
        this.slope(p, mid, q, mid + d * 0.7, { kind: 'stone', color: this.style.trim, data: o.data });
        this.slope(q, mid + d * 0.7, q, buttress.y, { kind: 'stone', ...o });
        this.slope(q, buttress.y, e, buttress.y + d * 0.9, { kind: 'stone', color: this.style.trim, data: o.data });
      }
    }
    return bays;
  }

  /** facade() around a whole outline; `skip`: the edges (by number, in the outward order) left out */
  facades(poly, y0, y1, o = {}) { const p = outward(poly); p.forEach((A, i) => { if (!o.skip?.includes(i)) this.facade(A, p[(i + 1) % p.length], y0, y1, o); }); }

  /** A small dormer all of metal under a hipped roof, as on the dark roofs of Centre Block */
  hipDormer(x, z, nx, nz, y0, w, h, rise, depth, { style = WINDOW.RECT, lights = 1, color, trim } = {}) {
    const tx = nz, tz = -nx, at = (u, y, d) => [x + tx * u - nx * d, y, z + tz * u - nz * d], a = w / 2, e = 0.14, y1 = y0 + h, o = { color };
    this.quad('copper', at(-a, y0, 0), at(a, y0, 0), at(a, y1, 0), at(-a, y1, 0), o);
    this.quad('copper', at(a, y0, 0), at(a, y0, depth), at(a, y1, depth), at(a, y1, 0), o);
    this.quad('copper', at(-a, y0, depth), at(-a, y0, 0), at(-a, y1, 0), at(-a, y1, depth), o);
    const P = at(0, y1 + rise, w * 0.45), Q = at(0, y1 + rise, depth);
    this.tri('copper', at(-a - e, y1, -e), at(a + e, y1, -e), P, o);
    this.quad('copper', at(a + e, y1, -e), at(a + e, y1, depth), Q, P, o);
    this.quad('copper', at(-a - e, y1, depth), at(-a - e, y1, -e), P, Q, o);
    this.window(x, z, nx, nz, y0 + h * 0.08, w * 0.8, h * 0.88, style, { lights, color: trim || color });
  }

  /** A gabled dormer standing on a roof: its front at x, z facing (nx, nz), running `depth` back into the roof
   *  (style: null for no window) */
  dormer(x, z, nx, nz, y0, w, h, rise, depth, { style = WINDOW.RECT, lights = 2, kind = 'copper', finial = 0, sides = 'stone', roof, front, red } = {}) {
    const tx = nz, tz = -nx, at = (u, y, d) => [x + tx * u - nx * d, y, z + tz * u - nz * d], a = w / 2, y1 = y0 + h, o = { color: front || this.style.trim, data: this.style.stone.data }, cover = roof ? { color: roof } : {};
    this.quad('stone', at(-a, y0, 0), at(a, y0, 0), at(a, y1, 0), at(-a, y1, 0), o);
    this.tri('stone', at(-a, y1, 0), at(a, y1, 0), at(0, y1 + rise, 0), o);
    this.quad(sides, at(a, y0, 0), at(a, y0, depth), at(a, y1, depth), at(a, y1, 0), sides === 'copper' ? cover : {});
    this.quad(sides, at(-a, y0, depth), at(-a, y0, 0), at(-a, y1, 0), at(-a, y1, depth), sides === 'copper' ? cover : {});
    const e = 0.15;
    this.quad(kind, at(a + e, y1 - e, -e), at(a + e, y1 - e, depth), at(0, y1 + rise + 0.08, depth), at(0, y1 + rise + 0.08, -e), cover);
    this.quad(kind, at(-a - e, y1 - e, depth), at(-a - e, y1 - e, -e), at(0, y1 + rise + 0.08, -e), at(0, y1 + rise + 0.08, depth), cover);
    if (style !== null) this.window(x, z, nx, nz, y0 + h * 0.12, w * 0.68, h * 0.84, style, { lights, red });
    if (finial) this.lathe(x, z, [[0.16, y1 + rise], [0.1, y1 + rise + finial * 0.6], [0, y1 + rise + finial]], 4, { kind: roof ? 'stone' : 'copper', ...(roof ? o : {}) });
  }

  /** A low wall with gaps (battlements) along the top of a wall */
  battlement(A, B, y, { h = 0.9, t = 0.35, pitch = 2.2, low = 0.45, ...o } = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.5) return;
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, rot = Math.atan2(uz, ux), ix = uz * t / 2, iz = -ux * t / 2;
    this.box((A[0] + B[0]) / 2 + ix, (A[1] + B[1]) / 2 + iz, L / 2, t / 2, y, y + low, { rot, ...o });
    const n = Math.max(1, Math.round(L / pitch));
    for (let i = 0; i < n; i++) { const s = (L * (i + 0.5)) / n; this.box(A[0] + ux * s + ix, A[1] + uz * s + iz, (L / n) * 0.29, t / 2, y + low, y + h, { rot, ...o }); }
  }
  battlements(poly, y, o = {}) { const p = outward(poly); p.forEach((A, i) => { if (!o.skip?.includes(i)) this.battlement(A, p[(i + 1) % p.length], y, o); }); }

  /** A plain parapet around a flat roof at y: `h` high, `t` thick, with a coping in the trim colour */
  parapet(poly, y, h = 0.9, t = 0.4, o = {}) {
    const p = outward(poly), q = inset(p, t);
    p.forEach((A, i) => {
      const j = (i + 1) % p.length, B = p[j], C = q[j], D = q[i];
      this.wall(A, B, y, y + h, o);
      this.wall(C, D, y, y + h, o);
      this.quad(o.kind || 'stone', [A[0], y + h, A[1]], [B[0], y + h, B[1]], [C[0], y + h, C[1]], [D[0], y + h, D[1]], { ...o, color: o.coping || this.style.trim });
    });
  }

  // --- Solid for the player ---
  /** Thin upright boxes along the edges of an outline given in WORLD coordinates (flat [x, z, …], as in the map data) */
  solidRing(ring, y0, y1) {
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.solidWall(ring[i * 2], ring[i * 2 + 1], ring[j * 2], ring[j * 2 + 1], y0, y1); }
  }
  solidWall(ax, az, bx, bz, y0, y1, half = 0.22) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) return;
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, cs = (bx - ax) / L, sn = -(bz - az) / L, hx = L / 2, hz = half;
    const ex = Math.abs(cs) * hx + Math.abs(sn) * hz, ez = Math.abs(sn) * hx + Math.abs(cs) * hz;
    this.colliders.push({ minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, baseY: y0, minY: y0, maxY: y1, obb: { cx, cz, hx, hz, cs, sn } });
  }

  get triangles() { let n = 0; for (const p of this.parts.values()) n += p.position.length / 9; return n; }
}
