// The proof only (?bridge): Mortimer Street is lowered by six metres where it crosses Great Portland Street, which stays level and becomes a bridge.
// It answers one question before Ottawa's real bridges are built: can the rider and the cars use two levels at one place?
// Numbers only here; what is drawn is in dip-shapes.js. s runs along the lowered street from the crossing, t across it.
export const BRIDGE = typeof location !== 'undefined' && /[?&]bridge/.test(location.search);
export const X = -936.69, Z = -1068.07, DX = .95945, DZ = -.28189; // the crossing, and which way the lowered street runs
export const HALF = 3.9, DECK = 11.2, LEN = 66, DEEP = 6, SLAB = .95; // half the width between the walls, half the bridge, half the length of the dip, its depth, the thickness of the bridge
const ROUND = 8, RISE = DEEP / (LEN - DECK - ROUND); // the ramps start and end in a curve
export const EDGES = [4245, 7970]; // the two pieces of the lowered street that met at the crossing

/** How deep the lowered street lies at s. */
export function depth(s) { const q = LEN - Math.abs(s), L = LEN - DECK; if (q <= 0) return 0; if (q >= L) return DEEP; return q < ROUND ? RISE * q * q / (2 * ROUND) : q > L - ROUND ? DEEP - RISE * (L - q) ** 2 / (2 * ROUND) : RISE * (q - ROUND / 2); }
const Q = [0, 0];
/** The place [s, t] in the dip, or null outside. */
export function spot(x, z, wide = HALF) { const a = x - X, b = z - Z, s = a * DX + b * DZ; if (s > LEN || s < -LEN) return null; const t = b * DX - a * DZ; if (t > wide || t < -wide) return null; Q[0] = s; Q[1] = t; return Q; }
/** How far the ground lies under the old street level. Under the bridge there are two answers: low picks the lower one. */
export const dig = (x, z, low) => { const q = spot(x, z); return !q || (!low && q[0] < DECK && q[0] > -DECK) ? 0 : depth(q[0]); };
/** Which level somebody is on: in the open ramps there is only one, and under or on the bridge it stays what it was. */
export const levelAt = (x, z, low) => { const q = BRIDGE && spot(x, z); return !q ? 0 : Math.abs(q[0]) >= DECK ? 1 : low ? 1 : 0; };
/** Is this place in the open part of the dip, where nothing of the old street is left? */
export const gone = (x, z, more = 0) => { const q = BRIDGE && spot(x, z, HALF + more); return !!q && Math.abs(q[0]) >= DECK - more; };

/** The streets of the dip no longer meet the one above; walls on each side, and railings on the bridge for those on top. */
export function dipStreets(S) {
  if (!BRIDGE) return; const [a, b] = EDGES, v = S.b[a], w = S.adj.length; if (S.a[b] !== v) throw new Error('dip: other map'); const n = new Float32Array(w * 2 + 2); n.set(S.nodes); n[w * 2] = S.nodes[v * 2]; n[w * 2 + 1] = S.nodes[v * 2 + 1]; S.nodes = n;
  S.adj[v] = S.adj[v].filter(e => e !== a && e !== b); S.adj.push([a, b]); S.b[a] = S.a[b] = w; const near = (e, k) => { const o = S.at(e, k.s); return spot(o.x, o.z, 20); }; for (const e of EDGES) S.w[e] = Math.min(S.w[e], HALF * 2 - .4), S.sig.set(e, (S.sig.get(e) || []).filter(k => !near(e, k)));
  const at = (s, t) => [X + DX * s - DZ * t, Z + DZ * s + DX * t], wall = (s, t, u, v, who) => { S.band.set(S.ns, who); S.wall(...at(s, t), ...at(u, v)); };
  for (const t of [-HALF, HALF]) { for (const k of [-1, 1]) wall(k * DECK, t, k * LEN, t, 0); wall(-DECK, t, DECK, t, 2); } for (const k of [-1, 1]) wall(k * DECK, -HALF, k * DECK, HALF, 1); // 0 stops everybody, 1 those on top, 2 those below
}
/** Is a driver on street e, at x, z, on the lower level? */
export const lowOn = (e, x, z) => BRIDGE && (e === EDGES[0] || e === EDGES[1]) && spot(x, z, HALF + 2) ? 1 : 0;

const f = v => v.toFixed(5);
/** For lit fragments. under(): turns a height below the street into one above the lowered street, and returns how much of the sky is left down there. */
export const DIP_F = BRIDGE ? `float under(inout vec3 g) { float d = -g.y; if (d < .1) return 1.; vec2 q = g.xz - vec2(${f(X)}, ${f(Z)}); float s = q.x * ${f(DX)} + q.y * ${f(DZ)}, t = q.y * ${f(DX)} - q.x * ${f(DZ)}; if (abs(s) > ${f(LEN)} || abs(t) > ${f(HALF + .5)}) return 1.; g.y = 0.;
  t = clamp(t, ${f(-HALF + .2)}, ${f(HALF - .2)}); float a = ${f(HALF)} - t, b = ${f(HALF)} + t, h = max(d - ${f(SLAB)}, .3), u = abs(s) - ${f(DECK)}, v = -abs(s) - ${f(DECK)}; // the strip of sky between the walls, and what the bridge takes from it
  return .5 * (a / sqrt(a * a + d * d) + b / sqrt(b * b + d * d)) * (1. + .5 * u / sqrt(u * u + h * h) + .5 * v / sqrt(v * v + h * h)); }` : 'float under(inout vec3 g) { return 1.; }';
/** For vertex shaders: how deep the lowered street lies at xz. */
export const DIP_V = BRIDGE ? `float dipY(vec2 p) { float q = ${f(LEN)} - abs((p.x - ${f(X)}) * ${f(DX)} + (p.y - ${f(Z)}) * ${f(DZ)}), L = ${f(LEN - DECK)}; q = clamp(q, 0., L); return q < ${f(ROUND)} ? ${f(RISE)} * q * q / ${f(2 * ROUND)} : q > L - ${f(ROUND)} ? ${f(DEEP)} - ${f(RISE)} * (L - q) * (L - q) / ${f(2 * ROUND)} : ${f(RISE)} * (q - ${f(ROUND / 2)}); }` : 'float dipY(vec2 p) { return 0.; }';
