// tools/mapped-parts.mjs — the buildings somebody has already modelled in OpenStreetMap ("Simple 3D Buildings":
// building:part with its own height and roof), as parts for js/building-shapes.js.
// https://wiki.openstreetmap.org/wiki/Simple_3D_Buildings
import { signedArea } from '../js/building-shapes.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
/** A number of metres, or null */
export const metres = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const COLOURS = { grey: '#808080', gray: '#808080', lightgrey: '#d3d3d3', lightgray: '#d3d3d3', white: '#f0efea', black: '#2b2b2b', brown: '#6b4733', red: '#7c453a', green: '#5d7a66', beige: '#cbb592' };
/** A colour as #rrggbb, or null */
export const hex = (v) => { const name = v?.trim().toLowerCase() ?? ''; return COLOURS[name] ?? (/^#[0-9a-f]{6}$/.test(name) ? name : null); };

const DEGREES = { N: 0, NNE: 22.5, NE: 45, ENE: 67.5, E: 90, ESE: 112.5, SE: 135, SSE: 157.5, S: 180, SSW: 202.5, SW: 225, WSW: 247.5, W: 270, WNW: 292.5, NW: 315, NNW: 337.5 };
// compass bearing to a direction in the world (x east, z south)
const bearing = (v) => { const d = DEGREES[String(v).trim().toUpperCase()] ?? metres(v); return d === null ? null : [Math.sin((d * Math.PI) / 180), -Math.cos((d * Math.PI) / 180)]; };

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...half(p), ...half(p.reverse())];
}

/** The smallest box around an outline: { c: centre, l: direction of its long side, w: across, L, W: half lengths } */
function smallestBox(ring) {
  const h = hull(ring);
  let best = null;
  h.forEach(([x, z], i) => {
    const [u, w] = h[(i + 1) % h.length], n = Math.hypot(u - x, w - z);
    if (n < 0.05) return;
    const d = [(u - x) / n, (w - z) / n], e = [-d[1], d[0]], a = h.map((p) => p[0] * d[0] + p[1] * d[1]), b = h.map((p) => p[0] * e[0] + p[1] * e[1]);
    const a0 = Math.min(...a), a1 = Math.max(...a), b0 = Math.min(...b), b1 = Math.max(...b), area = (a1 - a0) * (b1 - b0);
    if (best && area > best.area - 1e-6) return;
    const c = [((a0 + a1) * d[0] + (b0 + b1) * e[0]) / 2, ((a0 + a1) * d[1] + (b0 + b1) * e[1]) / 2], long = a1 - a0 >= b1 - b0;
    best = { area, c, l: long ? d : e, w: long ? e : d, L: Math.max(a1 - a0, b1 - b0) / 2, W: Math.min(a1 - a0, b1 - b0) / 2 };
  });
  return best;
}

/**
 * The planes of a tagged roof over an outline [[x, z], ...] as [height at (0, 0), slope in x, slope in z]: the walls are
 * `eave` high and the roof rises `rise` above them.
 */
export function roofPlanes(ring, { shape = 'flat', direction, orientation }, eave, rise) {
  const level = [[eave + rise, 0, 0]];
  if (!(rise > 0.05)) return level;
  // the plane through the line at distance `far` from p along the outward normal n, rising k per metre inwards
  const from = ([px, pz], n, far, k, y = eave) => [y + k * (px * n[0] + pz * n[1] + far), -k * n[0], -k * n[1]];
  const box = smallestBox(ring), { c } = box, minus = ([a, b]) => [-a, -b];
  let { l, w, L, W } = box;
  if (shape === 'skillion') {
    const d = bearing(direction) ?? w, s = ring.map(([x, z]) => x * d[0] + z * d[1]), far = Math.max(...s), k = rise / (far - Math.min(...s) || 1);
    return [[eave + k * far, -k * d[0], -k * d[1]]];
  }
  if (shape === 'pyramidal' || shape === 'dome' || shape === 'cone' || shape === 'round') {
    const h = hull(ring), sides = h.map(([x, z], i) => { const [u, v] = h[(i + 1) % h.length], n = Math.hypot(u - x, v - z), o = [(v - z) / n, -(u - x) / n]; return { n: o, far: (x - c[0]) * o[0] + (z - c[1]) * o[1], long: n }; }).filter((s) => s.long > 0.05 && s.far > 0.05);
    if (shape !== 'dome') return sides.map(({ n, far }) => from(c, n, far, rise / far));
    // (a dome is round upwards as well: planes that touch it at a few heights)
    return [...sides.flatMap(({ n, far }) => [12, 32, 52, 72].map((deg) => { const a = (deg * Math.PI) / 180, k = (rise / far) * (Math.cos(a) / Math.sin(a)); return from(c, n, far * Math.cos(a), k, eave + rise * Math.sin(a)); })), ...level];
  }
  if (/^(gabled|hipped|half-hipped|gambrel|saltbox)$/.test(shape)) {
    const d = shape === 'gabled' ? bearing(direction) : null;
    if (orientation === 'across' || (d && Math.abs(d[0] * w[0] + d[1] * w[1]) < 0.7)) [l, w, L, W] = [w, l, W, L];
    const k = rise / W, sides = [from(c, w, W, k), from(c, minus(w), W, k)];
    return shape === 'hipped' ? [...sides, from(c, l, L, k), from(c, minus(l), L, k)] : sides;
  }
  const around = [[w, W], [minus(w), W], [l, L], [minus(l), L]];
  if (shape === 'quadruple_saltbox') { const k = rise / Math.min(rise, W * 0.6); return [...around.map(([n, far]) => from(c, n, far, k)), ...level]; }
  if (shape === 'mansard') return [...around.map(([n, far]) => from(c, n, far, (rise * 0.75) / (W * 0.3))), ...around.map(([n, far]) => from(c, n, far - W * 0.3, (rise * 0.25) / (W * 0.7), eave + rise * 0.75))];
  return level;
}

/**
 * One mapped part as { r, h, y, p } plus how it looks: g: glass walls, n: no windows, w: wall colour, t: roof colour or
 * 'glass' or 'copper'. `surveyed(ring)`: the survey's height of what stands there, for parts with no height of their own.
 */
export function mappedPart({ ring, holes = [], tags }, surveyed = () => null) {
  const levels = metres(tags['building:levels']), under = metres(tags['building:min_level']) ?? 0, storey = 3.2;
  const tagged = metres(tags.height), top = tagged ?? surveyed(ring) ?? (levels ? levels * storey : null);
  // (a part that is only a roof, such as a cornice or a canopy, has no walls below it: a slab 0.9 m thick)
  const slab = tags['building:part'] === 'roof' && top !== null ? Math.max(0, top - (metres(tags['roof:height']) ?? 0) - 0.9) : 0;
  const base = metres(tags.min_height) ?? (under ? under * storey : slab);
  if (top === null || !(top > base + 0.05)) return null;
  const outline = signedArea(ring) < 0 ? [...ring].reverse() : ring;
  const shape = (tags['roof:shape'] || 'flat').toLowerCase(), rise = shape === 'flat' ? 0 : Math.min(top - base, metres(tags['roof:height']) ?? (metres(tags['roof:levels']) ?? 1) * 3);
  const planes = roofPlanes(outline, { shape, direction: tags['roof:direction'], orientation: tags['roof:orientation'] }, top - rise, rise);
  const [x0, z0] = outline[0].map(r2), flat = (r) => r.flatMap(([x, z]) => [r2(x), r2(z)]);
  const kind = tags['building:part'], roof = tags['roof:material'];
  const t = roof === 'glass' || roof === 'copper' ? roof : hex(tags['roof:colour']) ?? { metal: '#a9adae', sandstone: '#c9b692', stone: '#b9b2a3' }[roof];
  const w = hex(tags['building:colour']);
  return {
    r: flat(outline), ...(holes.length && { h: holes.map(flat) }), ...(base > 0.05 && { y: r2(base) }),
    p: planes.map(([a, b, c]) => [r2(a + b * x0 + c * z0), r3(b), r3(c)]),
    ...(tags['building:material'] === 'glass' && { g: 1 }), ...((/^(steps|column|roof|balcony)$/.test(kind) || tags.historic) && { n: 1 }), ...(w && { w }), ...(t && { t })
  };
}
