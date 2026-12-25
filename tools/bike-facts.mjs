// tools/bike-facts.mjs — what the map knows about riding a bike besides the lanes themselves, for next/tools/gather.mjs: railings, fences, walls and hedges, what separates a lane from the
// traffic, which paths are cleared in winter, and the things put up for people on bikes. How OpenStreetMap says it in Ottawa follows Bike Ottawa's tagging guide (github.com/BikeOttawa/OSM-Bike-Ottawa-Tagging-Guide).
import { Squares } from './sources.mjs';

/** The kinds of barriers, by their place in this list (next/src/road/fences.js draws them) */
export const BARRIERS = ['canal', 'rail', 'mesh', 'wood', 'guard', 'wall', 'stone', 'retaining', 'hedge', 'bars'];
const num = (v) => { const m = /\d+(\.\d+)?/.exec(v ?? ''); return m ? +m[0] : 0; };
/** [kind, height in metres] of a mapped barrier, or null for what isn't one. Where the map doesn't say what a fence is made of, it is wire mesh, as most of those are whose kind is known; a height nobody recorded is the usual one of its kind */
export function barrierOf(t) {
  const b = t.barrier, f = t.fence_type || t.material || '', h = num(t.height), as = (k, usual) => [k, h > 0.2 && h < 6 ? h : usual];
  if (b === 'fence') return /wood|split_rail|picket|board/.test(f) ? as('wood', /split_rail/.test(f) ? 1.1 : 1.6) : /railing|pole|pipe/.test(f) ? as('rail', 1.1) : /^(bars|metal|iron|steel|wrought_iron|metal_bars)/.test(f) ? as('bars', 1.4) : /wire|chain|net/.test(f) || !f ? as('mesh', 1.5) : as('mesh', 1.5);
  if (b === 'handrail' || b === 'railing') return as('rail', 1.05);
  if (b === 'guard_rail' || b === 'cable_barrier') return as('guard', 0.75);
  if (b === 'jersey_barrier') return as('wall', 0.8);
  if (b === 'wall') return /stone/.test(`${t.wall || ''} ${t.material || ''}`) ? as('stone', 1.1) : as('wall', 1.1);
  if (b === 'retaining_wall') return as('retaining', 0);
  if (b === 'hedge') return as('hedge', 1.3);
  return null;
}

/** Metres along a polyline, and the points of it every `step` metres: [[x, z, dx, dz], ...] */
const walk = (p, step) => { const out = []; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue; const n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * (k + 0.5) / n, az + (bz - az) * (k + 0.5) / n, (bx - ax) / L, (bz - az) / L]); } return out; };
/** Lines by squares: near(x, z, r, dx, dz) gives the closest one that runs the same way */
class Lines {
  constructor() { this.s = new Squares(32); }
  add(what, p) { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; this.s.add([what, a, b], Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])); } }
  near(x, z, r, dx, dz) { let best = null, least = r; for (const [what, a, b] of this.s.near(x, z, r)) { const ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez || 1; if (Math.abs(ex * dx + ez * dz) < 0.8 * Math.sqrt(l)) continue; const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l)), d = Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z); if (d < least) { least = d; best = what; } } return best; }
}

/** What the City calls each of our bike lanes: a function from a line to '' (not known), 'curb' (a barrier on the street: its "Segregated Bike Lane"), or 'track' (raised beside it: its "Cycle Track") */
export function laneKinds(network, toWorld) {
  const L = new Lines(); for (const [kind, p] of network) { if (!/^(Segregated Bike Lane|Cycle Track|Path)$/.test(kind)) continue; const q = []; for (let i = 0; i < p.length; i += 2) { const w = toWorld(p[i], p[i + 1]); q.push([w.x, w.z]); } L.add(kind, q); }
  return (p) => { const n = {}; for (const [x, z, dx, dz] of walk(p, 6)) { const k = L.near(x, z, 9, dx, dz) || ''; n[k] = (n[k] || 0) + 1; } const [k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['']; return k === 'Segregated Bike Lane' ? 'curb' : k === 'Cycle Track' ? 'track' : ''; };
}
