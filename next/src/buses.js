// OC Transpo's buses, where the timetable has them (next/data/buses.z, one day of trips through the map, from tools/fetch-ottawa-buses.py). A trip's way leads over the streets of this ride from
// stop to stop, the shortest way the traffic allows. A bus comes into being where its trip is at this minute, out of sight, then drives like everyone else in
// traffic.js, waits at its stops and shows its line and destination. After its last stop on the map it drives on like any car.
import { openPack } from './data.js';
import { signRow, DOOR } from './models/oc_bus.js';
import { city } from './clock.js';
const REACH = 26, MOST = 7, SPARE = 1.2; // metres a stop may stand from the middle of its street; buses on the road at once; milliseconds of a picture for finding ways

export class Buses {
  constructor(streets) {
    this.s = streets; this.legs = new Map(); this.ways = new Map(); this.out = new Set(); this.t = 0; this.trips = []; this.todo = []; this.ready = openPack('./data/buses.z').then(p => this.begin(p.head)).catch(e => console.warn('no buses', e));
  }
  begin(BUSES) {
    this.data = BUSES; for (const p of BUSES.patterns) { const c = p[2], at = p.at = []; for (let i = 0, t = 0; i < c.length; i += 3) { at.push([c[i], t, t + c[i + 1]]); t += c[i + 1] + (c[i + 2] ?? 0); } } // [stop, arrives, leaves]
    // every trip with its seconds since midnight; those after midnight belong to the start of the day
    for (const p of BUSES.patterns) for (const t of p[3]) { const end = p[2].reduce((s, v, i) => i % 3 ? s + v : s, 0); this.trips.push({ p, from: t % 86400, end: t % 86400 + end, id: this.trips.length }); } this.trips.sort((a, b) => a.from - b.from);
  }
  /** The streets a stop stands beside: [street * 2 + direction, s along that direction, how far off]. The right-hand side first. */
  beside(i) {
    this.spots ??= []; if (this.spots[i]) return this.spots[i]; const S = this.s, [, , x, z] = this.data.stops[i], L = [], seen = new Set(), o = {};
    for (const g of S.grid.near(x, z, REACH + 8)) { const e = S.segs[g][0]; if (seen.has(e) || S.rank[e] > 6 && !S.busway[e]) continue; seen.add(e); const s = S.along(e, x, z); S.at(e, s, o); const d = Math.hypot(o.x - x, o.z - z); if (d > REACH + 8) continue; const right = (x - o.x) * -o.dz + (z - o.z) * o.dx, end = Math.min(s, S.len[e] - s) < .1 && d > S.w[e] / 2 + 6 ? 9 : 0; for (const dir of S.one[e] ? [1] : [1, -1]) L.push([e * 2 + (dir > 0 ? 1 : 0), dir > 0 ? s : S.len[e] - s, d + end + (right * dir > 0 ? 0 : 60)]); }
    L.sort((a, b) => a[2] - b[2]); return this.spots[i] = L.filter(q => q[2] < (L[0]?.[2] ?? 0) + 74).slice(0, 5);
  }
  /** Where a bus may go after street n: [next street, ...]. As drivers do: no way into a one-way street from the wrong end, no turning round. */
  next(n) { this.nx ??= new Map(); let L = this.nx.get(n); if (L) return L; const S = this.s, e = n >> 1, d = n & 1 ? 1 : -1, node = d > 0 ? S.b[e] : S.a[e], h = S.at(e, d > 0 ? S.len[e] - .5 : .5), fx = h.dx * d, fz = h.dz * d; L = []; for (const f of S.adj[node]) { if (f === e || S.rank[f] > 6 && !S.busway[f]) continue; const g = S.a[f] === node ? 1 : -1; if (S.one[f] && g < 0) continue; const o = S.at(f, g > 0 ? .5 : S.len[f] - .5); if ((o.dx * fx + o.dz * fz) * g < -.65) continue; L.push(f * 2 + (g > 0 ? 1 : 0)); } this.nx.set(n, L); return L; }
  /** The shortest drive from stop a to stop b: { from, to, way: [street, ...], m }, or null. first: the street it has to start on. */
  leg(a, b, first) {
    const key = a + '>' + b + '@' + (first ?? ''); if (this.legs.has(key)) return this.legs.get(key); const S = this.s, goal = new Map(this.beside(b).map(q => [q[0], q])), dist = new Map(), prev = new Map(), open = [], start = new Map(), [, , gx, gz] = this.data.stops[b], [, , ax, az] = this.data.stops[a], far = Math.max(3200, Math.hypot(gx - ax, gz - az) * 2.2), left = n => { const v = n & 1 ? S.b[n >> 1] : S.a[n >> 1]; return Math.max(0, Math.hypot(S.nodes[v * 2] - gx, S.nodes[v * 2 + 1] - gz) - REACH - 40); }; let r = null;
    const push = (d, n) => { const e = [d + left(n), n, d]; let i = open.push(e) - 1; while (i) { const p = i - 1 >> 1; if (open[p][0] <= e[0]) break; open[i] = open[p]; i = p; } open[i] = e; }, pop = () => { const o = open[0], e = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= e[0]) break; open[i] = open[c]; i = c; } open[i] = e; } return o; };
    for (const q of this.beside(a)) { if (first !== undefined && q[0] !== first) continue; const g = goal.get(q[0]); if (g && g[1] > q[1] + 5) { const m = g[1] - q[1]; if (!r || m + q[2] < r.c) r = { from: q[1], to: g[1], way: [q[0]], m, c: m + q[2] }; } start.set(q[0], q); dist.set(q[0], S.len[q[0] >> 1] - q[1] + q[2] * 2); prev.set(q[0], -1); push(dist.get(q[0]), q[0]); }
    if (!r) { let end = -1, best = 1e9; const cost = new Map(); while (open.length) { const [f0, n, d] = pop(); if (d > dist.get(n)) continue; if (f0 > far || f0 > best) break; for (const f of this.next(n)) { const g = goal.get(f), nd = d + S.len[f >> 1]; if (g) { const c = d + g[1] + g[2] * 2; if (c < best) { best = c; end = f; cost.set(f, n); } } if (nd < (dist.get(f) ?? 1e9)) { dist.set(f, nd); prev.set(f, n); push(nd, f); } } }
      if (end >= 0) { const way = [end]; for (let n = cost.get(end), i = 0; n >= 0 && i < 400; n = prev.get(n), i++) way.unshift(n); const q = start.get(way[0]); if (q) { let m = -q[1]; for (let i = 0; i < way.length - 1; i++) m += S.len[way[i] >> 1]; r = { from: q[1], to: goal.get(end)[1], way, m: m + goal.get(end)[1] }; } } }
    this.legs.set(key, r); return r;
  }
  /** The way of a course (a list of stops with waiting and driving times): the streets, and where on them it stops and when. */
  way(course) { if (!this.ways.has(course)) for (const _ of this.search(course)); return this.ways.get(course); }
  /** The same leg by leg, so that no picture has to wait for a whole line. */
  *search(course) {
    const T = []; for (let i = 0, t = 0; i < course.length; i += 3) { T.push([course[i], t, t + course[i + 1]]); t += course[i + 1] + (course[i + 2] ?? 0); }
    const W = { way: [], stops: [], missed: 0 }, H = [] /* how things stood before each leg */; let i = 0, back = 0; while (i < T.length && !this.beside(T[i][0]).length) { i++; W.missed++; }
    let from = i, m = 0; for (let j = i + 1; j < T.length;) { let l = null, to = j; for (; to < Math.min(T.length, j + 3) && !l; to++) { l = this.leg(T[from][0], T[to][0], W.way.length ? W.way.at(-1) : undefined); yield; if (l) break; } if (!l && back < 4 && (H.length || !W.way.length)) { /* the last stop led into a street with no way on: do without it */ back++; W.missed++; const h = H.pop(); if (h) { W.way.length = h.way; W.stops.length = h.stops; m = h.m; from = h.from; } else from = j++; continue; } if (!l) { W.missed += T.length - j; break; } back = 0; H.push({ from, way: W.way.length, stops: W.stops.length, m }); W.missed += to - j; if (!W.way.length) { W.way.push(...l.way); W.stops.push({ k: 0, s: l.from, m: 0, at: T[from][1], go: T[from][2] }); } else W.way.push(...l.way.slice(1)); m += l.m; W.stops.push({ k: W.way.length - 1, s: l.to, m, at: T[to][1], go: T[to][2] }); from = to; j = to + 1; }
    this.ways.set(course, W.way.length ? W : null);
  }
  /** Where a trip is `t` seconds after it set out: the index of its street, the metres along it, and its next stop. Null before it starts or once it is through. */
  where(W, t) { const P = W.stops; if (t < P[0].at || t > P.at(-1).go) return null; let i = 0; while (i < P.length - 1 && P[i + 1].at <= t) i++; const a = P[i], b = P[i + 1]; if (t <= a.go || !b) return { k: a.k, s: Math.max(1, a.s - DOOR), next: i }; let m = (t - a.go) / Math.max(1, b.at - a.go) * (b.m - a.m), k = a.k, s = a.s + m; while (k < b.k && s > this.s.len[W.way[k] >> 1]) s -= this.s.len[W.way[k++] >> 1]; return { k, s, next: i + 1 }; }
  /** Could a trip that set out t seconds ago be within sight? Only then is its way worth finding. */
  close(at, t, B) { let i = 0; while (i < at.length - 1 && at[i + 1][1] <= t) i++; const S = this.data.stops, a = S[at[i][0]], b = S[at[Math.min(at.length - 1, i + 1)][0]], dx = b[2] - a[2], dz = b[3] - a[3], l2 = dx * dx + dz * dz, k = l2 ? Math.max(0, Math.min(1, ((B.x - a[2]) * dx + (B.z - a[3]) * dz) / l2)) : 0; return Math.hypot(a[2] + dx * k - B.x, a[3] + dz * k - B.z) < 330 + .4 * Math.sqrt(l2); }
  /** Puts the trips on the road that should be passing nearby. `road` is the traffic. */
  update(dt, road, B, on) {
    if (!on) return; if (this.todo.length) { const t = performance.now(); do { const J = this.todo[0]; if (J.next().done) this.todo.shift(); } while (this.todo.length && performance.now() - t < SPARE); } if ((this.t -= dt) > 0) return; const cold = !this.warm; this.warm = 1; this.t = cold ? 0 : .5; const S = this.s, now = city.now, t0 = performance.now(); let n = 0; for (const v of road.v) if (v.line || road.types[v.t].id === 'oc_bus') n++; for (const T of this.trips) {
      if (n >= MOST) break; for (const t of [now - T.from, now + 86400 - T.from]) { if (t < 0 || t > T.end - T.from || this.out.has(T.id)) continue; if (!this.close(T.p.at, t, B)) continue; const c = T.p[2]; if (!this.ways.has(c)) { if (cold && performance.now() - t0 < 60) this.way(c); else { if (!c.sought) { c.sought = true; this.todo.push(this.search(c)); } continue; } } const W = this.ways.get(c); if (!W) continue; const q = this.where(W, t); if (!q) continue; const e = W.way[q.k] >> 1, dir = W.way[q.k] & 1 ? 1 : -1, o = S.at(e, dir > 0 ? q.s : S.len[e] - q.s), d = Math.hypot(o.x - B.x, o.z - B.z); if (d > 240 || d < (cold ? 24 : 70) || (!cold && !road.unseen(o, B))) continue;
        const v = road.put('oc_bus', e, q.s, dir, { line: { T, W, k: q.k, next: q.next, wait: 0 }, lane: .99 }); if (!v) continue; const [line, sign] = T.p; v.color = signRow(this.data.lines[line], this.data.signs[sign].replace(' ~ ', ' / ')); this.out.add(T.id); n++; } }
  }
  /** The next street of a bus on its line; undefined once the line has left the map. */
  after(v) { const l = v.line, k = l.k + v.way.length + 1; return l.W.way[k]; }
  /** Metres from the front door to the next stop, or 99 when there is none ahead. */
  ahead(v) { const l = v.line, q = l.W.stops[l.next]; if (!q) return 99; if (q.k < l.k) { l.next++; return 99; } let m = q.s - v.s - DOOR; for (let k = l.k; k < q.k; k++) m += this.s.len[l.W.way[k] >> 1]; if (m < -4) { l.next++; l.wait = 0; return 99; } return m; }
  /** At a stop: the doors stay open for a while, and until the bus is due to leave if that is soon. True once it may go. */
  serve(v, dt) { const l = v.line, q = l.W.stops[l.next], due = l.T.from + q.go - city.now; l.wait += dt; if (l.wait < 7 || (l.wait < 25 && due > 0 && due < 60)) return false; l.next++; l.wait = 0; return true; }
  gone(v) { this.out.delete(v.line.T.id); }
}
