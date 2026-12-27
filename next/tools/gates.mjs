// Where a path or sidewalk crosses the edge of a bridge, the ground outside and the deck inside have to be equally high there, or a rider hits a step. On squares of 4 m they often aren't, by 10 to 60 cm.
// Called by next/tools/ground.mjs once everything else is in place.
import { ours } from './ours.mjs';
const { gridHeight } = await ours('js/terrain-grid.js');
const LEAST = .08, MOST = 1.2 /* a higher step has another cause: a bridge that ends at a lift or stairs, or one measured wrong */, REACH = 6, STEP = .5, HOLD = .05 /* how much a corner of the grid wants to stay */, LOWER = 1.6 /* a corner this much lower or higher belongs to something else */;

/** The way w from the gate on, as points every half metre: along the way, and straight on where it ends too soon. sign: 1 leaves the bridge, -1 goes onto it. */
export function follow(g, sign, onDeck) {
  const P = g.w.p, S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const at = s => { let k = 1; while (k < P.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / (S[k] - S[k - 1] || 1); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t]; };
  let here = 0, best = 1e9; for (let s = 0; s <= S.at(-1); s += .1) { const [x, z] = at(s), d = Math.hypot(x - g.x, z - g.z); if (d < best) { best = d; here = s; } }
  const ahead = at(Math.min(S.at(-1), here + .3)), back = at(Math.max(0, here - .3)), way = ((ahead[0] - back[0]) * g.ox + (ahead[1] - back[1]) * g.oz) * sign >= 0 ? 1 : -1, out = [];
  for (let d = STEP / 2; d <= REACH; d += STEP) { const s = here + way * d, p = s >= 0 && s <= S.at(-1) ? at(s) : [g.x + g.ox * sign * d, g.z + g.oz * sign * d]; if (!!onDeck(...p) !== sign < 0) break; out.push(p); }
  return out;
}

/** The highest step across the width of the path. */
export function stepAt(g, ground, deck) {
  let most = 0; for (const u of [-.8, 0, .8]) { const x = g.x - g.oz * g.hw * u, z = g.z + g.ox * g.hw * u; most = Math.max(most, Math.abs(gridHeight(deck, x - g.ox * .1, z - g.oz * .1) - gridHeight(ground, x + g.ox * .1, z + g.oz * .1))); } return most;
}

/** ground: the grid, deck: the heights of the upper level on the same grid, both changed in place. keep(i, up): corners that must stay. Gives back { gates: what was done where, most: the highest step before }. */
export function mendGates({ gates, ground, deck, onDeck, keep = () => false, skip = () => false }) {
  const { cols, cell, minX, minZ, heights: low } = ground, N = low.length, over = { ...ground, heights: deck }, said = []; let most = 0;
  const shares = ([x, z]) => { const u = (x - minX) / cell, v = (z - minZ) / cell, c = Math.floor(u), r = Math.floor(v), i = r * cols + c, fu = u - c, fv = v - r; return fu >= fv ? [[i, 1 - fu], [i + 1, fu - fv], [i + cols + 1, fv]] : [[i, 1 - fv], [i + cols, fv - fu], [i + cols + 1, fu]]; };
  for (const g of gates) {
    if (skip(g)) continue; const was = stepAt(g, ground, over); if (was < LEAST || was > MOST) continue; const out = follow(g, 1, onDeck), inn = follow(g, -1, onDeck); if (out.length < 3 || inn.length < 3) continue;
    const yo = gridHeight(ground, ...out.at(-1)), yi = gridHeight(over, ...inn.at(-1)), L = out.length + inn.length, mid = yi + (yo - yi) * inn.length / L, twin = i => Math.abs(deck[i] - low[i]) < .01, id = (i, up) => up && !twin(i) ? i + N : i, get = k => k < N ? low[k] : deck[k - N];
    const free = k => { const i = k % N; return !keep(i, k >= N) && !(k < N && twin(i) && keep(i, true)) && Math.abs(get(k) - mid) < LOWER; }, rows = [], row = (p, up, y, w) => rows.push([shares(p).map(([i, s]) => [id(i, up), s]), y, w]);
    for (const [list, sign, up] of [[out, 1, false], [inn, -1, true]]) list.forEach(([x, z], k) => { const [a, b] = [list[Math.max(0, k - 1)], list[Math.min(list.length - 1, k + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, y = mid + ((up ? yi : yo) - mid) * (k + .5) / list.length;
      for (const u of [-.8, 0, .8]) { const p = [x + nx * g.hw * u, z + nz * g.hw * u]; if (!!onDeck(...p) !== up) continue; row(p, up, y, 1); if (up && k < 2) row(p, false, y, .3); /* and the ground goes on below the edge, so that nobody slips under the bridge */ } });
    const num = new Map(); for (const [m] of rows) for (const [k] of m) if (free(k) && !num.has(k)) num.set(k, num.size); const n = num.size; if (!n) continue; const A = Array.from({ length: n }, () => new Float64Array(n + 1)), keys = [...num.keys()];
    keys.forEach((k, i) => { A[i][i] = HOLD; A[i][n] = HOLD * get(k); }); for (const [m, y, w] of rows) { let rest = y; for (const [k, s] of m) if (!num.has(k)) rest -= s * get(k); for (const [k, s] of m) if (num.has(k)) { const i = num.get(k); A[i][n] += w * s * rest; for (const [q, t] of m) if (num.has(q)) A[i][num.get(q)] += w * s * t; } }
    for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } } const y = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let c = i + 1; c < n; c++) s -= A[i][c] * y[c]; y[i] = s / A[i][i]; }
    const old = keys.map(k => [k, get(k), k < N && twin(k)]); keys.forEach((k, i) => { if (k >= N) deck[k - N] = y[i]; else { const t = twin(k); low[k] = y[i]; if (t) deck[k] = y[i]; } });
    const now = stepAt(g, ground, over); if (now > was - .02) { for (const [k, v, t] of old) if (k >= N) deck[k - N] = v; else { low[k] = v; if (t) deck[k] = v; } said.push(`${was.toFixed(2)} stays at ${Math.round(g.x)},${Math.round(g.z)}`); continue; }
    most = Math.max(most, was); said.push(`${was.toFixed(2)} to ${now.toFixed(2)} at ${Math.round(g.x)},${Math.round(g.z)}`);
  }
  return { gates: said, most };
}
