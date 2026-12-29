"""Highway 417 and its ramps the way they are: how many lanes, where they begin and end, the barrier between the two directions, the walls beside them and the signs above them.
What is known where:
- OpenStreetMap (tools/data/q_highway.overpassql) has the lines, the number of lanes, which lane leaves or joins at a ramp, the numbers of the exits and what their signs name.
- The survey of 1 m (tools/fetch-wide-heights.py) shows the barrier in the middle, the walls along the sides and the frames of the signs as thin lines, and the surface of every bridge.
So the lanes start at the measured barrier and are as many as the map says; a ramp leaves from the outermost lane and joins it again.
Metres, x east, z south. An offset is a distance to the right of the line in the direction of travel. The highways of Gatineau stay as build_map.py makes them.
  python next/tools/highway.py <folder>      draws what was found over the survey, to look at"""
import json, math, os, sys
from collections import defaultdict
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

LANE, SOLO = 3.65, 4.6      # how wide a lane is, and the single lane of a ramp
FIRST = {'east': 'w76691485', 'west': 'w520332934'}      # where each direction begins on the map
LEFT, RIGHT = 1.6, 1.7      # the usual paved strip beside the lanes: to the barrier in the middle, and on the right
SOUTH = -300      # everything south of the river
DROP = 2.4      # a street this much lower beside the lanes, metres: they stand on a wall
BANK = 7      # how far the bridges reach onto their banks, metres

class Survey:
    """The surface (with all that stands on it) and the bare ground, in metres above the ride's zero"""
    def __init__(s, wide, bounds, zero):
        X0, Z0, X1, Z1 = bounds; s.x, s.z, s.w, s.h, s.zero = X0, Z0, int(X1 - X0), int(Z1 - Z0), zero; s.low, s.over = (np.memmap(os.path.join(wide, f), '<i2', 'r', shape=(s.h, s.w)) for f in ('ground.i16', 'above.i16'))
    def at(s, x, z):
        i, j = np.clip(np.floor(np.asarray(x) - s.x).astype(int), 0, s.w - 1), np.clip(np.floor(np.asarray(z) - s.z).astype(int), 0, s.h - 1); g = s.low[j, i] / 100. - s.zero; return g + np.maximum(0, s.over[j, i] / 100.), g

def ease(v, r, times=2):
    """a running mean over 2 r + 1 values, whose ends stay where they are"""
    v = np.asarray(v, float)
    for _ in range(times):
        k = np.pad(v, [(r, r)] + [(0, 0)] * (v.ndim - 1), mode='reflect', reflect_type='odd'); c = np.cumsum(np.concatenate([np.zeros((1, *v.shape[1:])), k]), 0); v = (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
    return v
def middle(v, r):
    v = np.pad(np.asarray(v, float), r, mode='edge'); return np.median(np.lib.stride_tricks.sliding_window_view(v, 2 * r + 1), 1)
def runs(on, least=1, gap=0):
    """[(first, after the last)] of the true values; gaps up to so many are closed"""
    e = np.flatnonzero(np.diff(np.concatenate([[0], np.asarray(on, int), [0]]))).reshape(-1, 2).tolist(); out = []
    for a, b in e:
        if out and a - out[-1][1] <= gap: out[-1][1] = b
        else: out.append([a, b])
    return [(a, b) for a, b in out if b - a >= least]

class Road:
    """A carriageway or a ramp: a point every metre"""
    def __init__(s, ways, tags, soft=9):
        p, at = [ways[0]['p'][0]], [0.0]; s.ways = ways; s.spans = []
        for w in ways:
            a = at[-1]
            for q in w['p'][1:]:
                l = math.dist(q, p[-1])
                if l > 1e-6: p.append(q); at.append(at[-1] + l)
            s.spans.append((a, at[-1], w, tags.get(w['id'], {})))
        L = at[-1]; s.n = max(2, int(round(L)) + 1); s.s = np.linspace(0, L, s.n); p = np.array(p, float); s.q = np.stack([np.interp(s.s, at, p[:, k]) for k in (0, 1)], 1); s.nodes = {}
        for a, b, w, _ in s.spans: s.nodes[w['n'][0]] = int(round(a / L * (s.n - 1))); s.nodes[w['n'][-1]] = int(round(b / L * (s.n - 1)))
        if s.n > 4 * soft: s.q = ease(s.q, soft)
        s.turn()
    def turn(s):
        u = np.gradient(s.q, axis=0); s.u = u / np.maximum(1e-9, np.hypot(*u.T))[:, None]; s.line = LineString(s.q)
    def index(s, m): return int(np.clip(round(m / s.s[-1] * (s.n - 1)), 0, s.n - 1))
    def spot(s, i, o): i = np.asarray(i); o = np.asarray(o, float); return np.stack([s.q[i, 0] - s.u[i, 1] * o, s.q[i, 1] + s.u[i, 0] * o], -1)
    def tagged(s, f):
        """one value for every metre from the tags of the ways"""
        out = np.zeros(s.n)
        for a, b, w, t in s.spans: out[s.index(a):s.index(b) + 1] = f(w, t)
        return out
    def beside(s, survey, o):
        """the surface at these offsets, metres above the road: one row for each"""
        p = s.spot(np.arange(s.n)[None, :], np.asarray(o, float)[:, None]); return survey.at(p[..., 0], p[..., 1])[0] - s.y[None]
    def gone(s, o, e):
        """the metre of this line beside metre e of another"""
        return s.project(o.q[[e]])[0][0]
    def project(s, p):
        """[(metre, offset)] of points"""
        i = np.round(shapely.line_locate_point(s.line, shapely.points(p)) / max(1e-9, s.line.length) * (s.n - 1)).astype(int); d = np.asarray(p) - s.q[i]; return i, -d[:, 0] * s.u[i, 1] + d[:, 1] * s.u[i, 0]

def heights(r, survey, side=3):
    """How high the road lies: on its bridges and on the ground, without the cars, the signs and the bridges above it"""
    o = np.arange(-side, side + 1); p = r.spot(np.arange(r.n)[None, :], o[:, None].astype(float)); top, low = survey.at(p[..., 0], p[..., 1]); top, low = np.percentile(top, 40, 0), np.median(low, 0); r.up = r.tagged(lambda w, t: bool(w['bridge'])) > 0
    Y = np.stack([top, low], 1); cost = np.stack([np.zeros(r.n), np.where(r.up, 1e3, np.minimum(3, np.maximum(0, top - low - .4)) * .1)], 1); best, back = cost[0].copy(), np.zeros((r.n, 2), int)
    for i in range(1, r.n): m = best[:, None] + np.maximum(0, abs(Y[i - 1][:, None] - Y[i][None]) - .06); back[i] = m.argmin(0); best = m.min(0) + cost[i]
    k = int(best.argmin()); y = np.zeros(r.n)
    for i in range(r.n - 1, -1, -1): y[i] = Y[i, k]; k = back[i, k]
    r.y = ease(middle(y, 12), 8) if r.n > 60 else middle(y, 5)

def barrier(r, survey, lo=-16, hi=-4):
    """The barrier in the middle: the line on the left that is .4 to 2 m high almost everywhere, and how sure that is"""
    O = np.arange(lo, hi + .1, .5); R = r.beside(survey, O); hit = ((R > .38) & (R < 2)).astype(float); X = np.arange(0, r.n, 5); k = np.cumsum(np.pad(hit, ((0, 0), (1, 0))), 1); a, b = np.maximum(0, X - 12), np.minimum(r.n, X + 13); score = (k[:, b] - k[:, a]) / (b - a); far = abs(O[:, None] - O[None]) * .3
    best, back = 1 - score[:, 0], np.zeros((len(O), len(X)), int)
    for i in range(1, len(X)): m = best[:, None] + far; back[:, i] = m.argmin(0); best = m.min(0) + 1 - score[:, i]
    j = int(best.argmin()); path = np.zeros(len(X), int)
    for i in range(len(X) - 1, -1, -1): path[i] = j; j = back[j, i]
    return np.interp(np.arange(r.n), X, O[path]), np.interp(np.arange(r.n), X, score[path, np.arange(len(X))])

class Highway:
    def __init__(s, ways, wide, bounds, zero):
        H = json.load(open(os.path.join(wide, 'osm_highway.json'), encoding='utf-8'))['elements']; s.told = ''; s.tags = {'w%d' % e['id']: e.get('tags', {}) for e in H if e['type'] == 'way'}; s.points = {str(e['id']): e for e in H if e['type'] == 'node'}; s.elements = H; s.survey = Survey(wide, bounds, zero)
        W = [w for w in ways if w['kind'] == 'motorway' and len(w['p']) > 1 and w['p'][0][1] > SOUTH]; by = {}
        for w in W: by.setdefault(w['n'][0], []).append(w)
        s.isramp = lambda w: s.tags.get(w['id'], {}).get('highway') == 'motorway_link'; used = set()
        def chain(w, ramp):
            c = [w]; used.add(w['id'])
            while n := [q for q in by.get(c[-1]['n'][-1], []) if s.isramp(q) == ramp and q['id'] not in used]:
                if ramp and any(not s.isramp(q) for q in by.get(c[-1]['n'][-1], [])): break      # it has joined the highway
                c.append(max(n, key=lambda q: q['w'])); used.add(c[-1]['id'])
            return c
        s.main = {k: Road(chain(next(w for w in W if w['id'] == i), False), s.tags, 22) for k, i in FIRST.items()}; s.ramps = []; ends = {w['n'][-1] for w in W if s.isramp(w)}
        for w in sorted((w for w in W if s.isramp(w)), key=lambda w: w['n'][0] in ends):
            if w['id'] not in used: s.ramps.append(Road(chain(w, True), s.tags, 4))
        for r in s.main.values(): heights(r, s.survey)
        for r in s.ramps: heights(r, s.survey, 2)
        s.roads = [*s.main.values(), *s.ramps]; s.lanes(); s.middle(); s.edges(); s.join()
    # ---- how many lanes, and where they begin and end
    def lanes(s):
        for r in s.main.values():
            r.count = r.tagged(lambda w, t: int(t.get('lanes', 3))).astype(int); r.wide = r.count.astype(float); r.steps = []
            for i in np.flatnonzero(np.diff(r.count)) + 1:
                a, b = r.count[i - 1], r.count[i]; at = [n for n, k in r.nodes.items() if abs(k - i) < 3]; off = [q for q in s.ramps if q.ways[0]['n'][0] in at]; on = [q for q in s.ramps if q.ways[-1]['n'][-1] in at]; mine = off if b < a else on; many = min(abs(b - a), sum(int(q.spans[0 if b < a else -1][3].get('lanes', 1)) for q in mine)); r.steps.append((i, a, b, many))
                rest = abs(b - a) - many      # what no ramp brings or takes widens or narrows over 50 m
                if rest: k = np.arange(max(0, i - 50), i) if b > a else np.arange(i, min(r.n, i + 60)); t = np.linspace(0, 1, len(k)); r.wide[k] = np.maximum(r.wide[k], a + rest * t if b > a else b + rest * (1 - t))
        for r in s.ramps: r.count = r.tagged(lambda w, t: int(t.get('lanes', 1))).astype(int); r.wide = np.where(r.count == 1, SOLO, r.count * LANE)
        for r in s.ramps:
            if r.n > 60: r.wide = ease(middle(r.wide, 6), 12)
    # ---- the barrier in the middle. Where one barrier serves both directions, both take it from the same place
    def middle(s):
        for r in s.main.values(): r.bar, r.sure = barrier(r, s.survey)
        e, w = s.main['east'], s.main['west']
        for r, o in ((e, w), (w, e)):
            i, off = o.project(r.q); r.gap = np.hypot(*(r.q - o.q[i]).T); r.other = i; theirs = o.bar[i]; own, their = np.maximum(.05, r.sure) ** 3, np.maximum(.05, o.sure[i]) ** 3; one = (r.gap < 26) & ((abs(r.gap + r.bar + theirs) < 3.4) | (np.minimum(r.sure, o.sure[i]) < .5)); r.fresh = np.where(one, (r.bar * own + (-r.gap - theirs) * their) / (own + their), r.bar); r.one = middle(one, 25) > .5
        for r in (e, w): r.bar = ease(middle(r.fresh, 25), 15)
    def edges(s):
        for r in s.main.values():
            half = r.wide * LANE / 2; r.yellow = ease(middle(np.clip(-half, r.bar + 1.1, r.bar + 4.2), 60), 25); r.white = r.yellow + r.wide * LANE
            O = np.arange(4, 24.1, .5); R = r.beside(s.survey, O); k = np.array([middle(v, 8) for v in R]); lie = abs(k) > .3; lie[O[:, None] < (r.white + .6)[None]] = False; first = np.where(lie.any(0), O[lie.argmax(0)], 99); r.paved = ease(middle(np.clip(first, r.white + 1, r.white + 3), 15), 10); r.lip = first
    # ---- the ramps start in the outermost lane and end in it
    def join(s):
        ends = [(r, k, end) for r in s.ramps for end in (0, -1) for k in [next((k for k, m in s.main.items() if r.ways[end]['n'][end] in m.nodes), None)]]
        for r, k, end in ends:
            r.__dict__.setdefault('ties', {})[end] = None
            if not k: continue
            m = s.main[k]; node = m.nodes[r.ways[end]['n'][end]]; i, o = m.project(r.q); many = int(r.count[end]); side = node - 6 if end == 0 else node + 6; full = max(m.wide[max(0, side)], m.wide[min(m.n - 1, side)]); lane = m.yellow + (full - many / 2) * LANE; want = lane[i]      # (the middle of the lanes that leave or join)
            seq = range(r.n) if end == 0 else range(r.n - 1, -1, -1); t = next((j for j in seq if o[j] >= want[j] and abs(i[j] - node) > 3), None)
            if t is None or abs(i[t] - node) > 400: print('a ramp that never leaves the highway', r.ways[0]['id'], k, end); continue
            r.ties[end] = dict(main=k, node=node, at=int(i[t]), t=t, full=float(full), many=many)
            j = np.arange(0, t) if end == 0 else np.arange(t + 1, r.n); r.q[j] = m.spot(i[j], lane[i[j]])
        for r in s.ramps:
            if r.n > 40: r.q = ease(r.q, 9)
            r.turn(); r.stop = 0      # (how far before a street with lights its cars wait: build_map.py knows)
        for r in s.ramps:      # free: where it has pavement of its own; tail: where it is on its way out of the lanes or into them; whole: from the node of the map on
            t, u = r.ties.get(0), r.ties.get(-1); r.free = (s.nose(r, 0)[0] if t else 0, s.nose(r, -1)[0] if u else r.n - 1); r.tail = (t['t'] if t else 0, u['t'] if u else r.n - 1); r.whole = (max(0, r.tail[0] - abs(t['at'] - t['node']) - 1) if t else 0, min(r.n - 1, r.tail[1] + abs(u['at'] - u['node']) + 1) if u else r.n - 1)
        s.near = unary_union([r.line for r in (*s.main.values(), *s.ramps)]).buffer(40)
    # ---- what build_map.py takes from here: a new line, width and outline for every way of the highway
    def place(s):
        """The bridges reach 7 m onto their banks, because the ride's ground, a grid of 4 m, starts to fall before the bridge does"""
        for k, r in enumerate(s.roads):
            lo, hi = (r.bar, r.paved) if k < 2 else (-r.wide / 2 - .9, r.wide / 2 + 1.3); r.lo, r.hi = np.broadcast_to(lo, r.n), np.broadcast_to(hi, r.n); mid = (r.lo + r.hi) / 2
            for a, b, w, _ in r.spans:
                i, j = r.index(a), r.index(b); L = [0.0]
                for p, q in zip(w['p'], w['p'][1:]): L.append(L[-1] + math.dist(p, q))
                at = [r.index(a + l) for l in L]; w['p'] = [[float(v) for v in r.spot(m, mid[m])] for m in at]; w['w'] = float(np.mean(r.hi[i:j + 1] - r.lo[i:j + 1])); w['strip'] = k      # (its outline comes in outline())
                if w['bridge']: w['ys'] = [float(r.y[m]) for m in at]
    def beneath(s, ways):
        """for every road, metre by metre: does a street lie so close beside or below it, and so much lower, that the ground's grid of 4 m can't hold both?"""
        Q, R, Y, K = [], [], [], []; s.sides = []
        for w in ways:
            if w['bridge'] or w.get('tunnel') or len(w['p']) < 2 or w['kind'] in ('cycleway', 'path', 'footway', 'steps', 'pedestrian', 'track'): continue
            l = LineString(w['p'])
            if not s.near.intersects(l): continue
            p = np.array([l.interpolate(m).coords[0] for m in np.arange(0, l.length + 1.5, 3)]); k = w.get('strip'); Q.append(p); R.append(np.full(len(p), w['w'] / 2 + 6.5)); K.append(np.full(len(p), -1 if k is None else k)); Y.append(s.survey.at(p[:, 0], p[:, 1])[1] if k is None else s.roads[k].y[s.roads[k].project(p)[0]])
        Q, R, Y, K = (np.concatenate(v) for v in (Q, R, Y, K)); T = STRtree(shapely.buffer(shapely.points(Q), R, quad_segs=3)); out = []
        for k, r in enumerate(s.roads):
            m = np.repeat(np.arange(r.n), 7); o = (r.lo[:, None] + (r.hi - r.lo)[:, None] * np.linspace(0, 1, 7)).ravel(); a, b = T.query(shapely.points(r.spot(m, o)), 'intersects'); hit = (K[b] != k) & (Y[b] < r.y[m[a]] - 1.2); v = np.zeros(r.n); np.maximum.at(v, m[a[hit]], (r.y[m[a]] - Y[b])[hit]); out.append(v); side = np.zeros(r.n); np.add.at(side, m[a[hit]], ((o - (r.lo[m] + r.hi[m]) / 2) / (r.hi[m] - r.lo[m]))[a[hit]]); s.sides.append(side)      # (by how much, in metres, and on which side)
        return out
    def outline(s, ways):
        """The pavement of every piece, once build_map.py has cut the ways where paths pass below them"""
        mine = defaultdict(list); s.high = []; s.spans = []; falls = s.beneath(ways); close = s.close = [v > 0 for v in falls]; longer = []; walled = []
        for w in ways:
            if w.get('strip') is not None: r = s.roads[w['strip']]; m = r.project(np.array([w['p'][0], w['p'][-1]], float))[0]; mine[w['strip']].append((int(min(m)), int(max(m)), w))
        for k, r in enumerate(s.roads):
            on = np.zeros(r.n, bool)
            for i, j, w in mine[k]: on[i:j + 1] |= bool(w['bridge'])
            r.decks = [(max(0, a - BANK), min(r.n - 1, b - 1 + BANK)) for a, b in runs(on, 1, 14)]; r.high = np.zeros(r.n, bool)
            for q, (a, b) in enumerate(r.decks):      # a street close to the end of a bridge: the bridge reaches on until there is room for a bank
                for side in (-1, 1):
                    e = m = a if side < 0 else b
                    while 0 < m < r.n - 1 and abs(m - e) < 44 and close[k][max(0, min(m + side, m + 6 * side)):max(m + side, m + 6 * side) + 1].any(): m += side
                    if m == e: continue
                    longer.append((k, e, abs(m - e))); m = e if abs(m - e) >= 44 else m; r.decks[q] = (m, r.decks[q][1]) if side < 0 else (r.decks[q][0], m)
            r.decks = [(a, b) for a, b in runs(np.any([(np.arange(r.n) >= a) & (np.arange(r.n) <= b) for a, b in r.decks], axis=0) if r.decks else np.zeros(r.n, bool), 1, 14)]; r.decks = [(a, b - 1) for a, b in r.decks]
        for _ in range(2):      # where both directions share a barrier their bridges begin and end side by side: otherwise there would be a step along it
            for r, o in (s.roads[:2], s.roads[1::-1]):
                for q, (a, b) in enumerate(o.decks):
                    for e, end in ((a, 1), (b, 0)):      # (they run in opposite directions)
                        near = [(abs(int(r.gone(o, e)) - d[end]), n) for n, d in enumerate(r.decks)]
                        if not o.one[e] or not near or min(near)[0] > 44: continue
                        d = r.decks[min(near)[1]]; j = int(r.gone(o, e)); r.decks[min(near)[1]] = (d[0], max(d[1], j)) if end else (min(d[0], j), d[1])
        for k, r in enumerate(s.roads):
            wing = []; own = np.zeros(r.n, bool)
            for a, b in r.decks: own[max(0, a - 8):b + 9] = True
            for end in (0, -1):      # and so does a ramp that starts or ends beside such a bridge
                if k < 2 or not r.ties.get(end): continue
                m = s.main[r.ties[end]['main']]; j, o = m.project(r.q); by = m.spanned[j] & (o + r.lo - m.hi[j] < 6) & (o > 0) & (np.convolve(close[k], np.ones(11), 'same') > 0)
                for a, b in runs(by, 1, 6):
                    if not own[a:b].any() and b - a < 90: wing.append((a, b - 1, m)); own[max(0, a - 8):b + 9] = True
            r.decks += [(a, b) for a, b, _ in wing]
            for a, b in r.decks: r.high[a:b + 1] = True
            # where such a street runs along beside the lanes there is no room for a bank: they stand on a wall, a bridge that is closed below. From one bridge to the next, if it is near
            r.spanned = r.high.copy(); free = ~r.high
            if k > 1:      # (as long as a ramp is a lane of the highway it has no wall of its own, but stands on the highway's)
                free[:r.tail[0] if r.ties.get(0) else 0] = False; free[r.tail[1] + 1 if r.ties.get(-1) else r.n:] = False
                for end, part in ((0, np.arange(0, r.tail[0])), (-1, np.arange(r.tail[1] + 1, r.n))):
                    if r.ties.get(end) and len(part): n = r.ties[end]['main']; j = s.main[n].project(r.q[part])[0]; r.high[part] |= np.any([(j >= a) & (j <= b) for q, a, b in walled if s.roads[q] is s.main[n]] or [np.zeros(len(part), bool)], axis=0)
            for a, b in runs(close[k] & free, 10, 12):
                a, b = max(0, a - 3), min(r.n - 1, b + 2)
                if np.percentile(falls[k][a:b + 1], 60) < DROP: continue
                for a, b in runs(free & (np.arange(r.n) >= a) & (np.arange(r.n) <= b), 10):
                    if r.high[max(0, a - 12):a].any(): a = int(np.flatnonzero(r.high[:a])[-1]) + 1
                    if r.high[b:b + 12].any(): b += int(np.argmax(r.high[b:b + 12]))
                    if not r.high[max(0, a - 1)]: a -= int(np.argmin(np.r_[(free & ~r.high)[max(0, a - 9):a][::-1], False]))      # and 9 m on, where the bank has room again
                    if not r.high[min(r.n - 1, b + 1)]: b += int(np.argmin(np.r_[(free & ~r.high)[b + 1:b + 10], False]))
                    b = min(b, r.n - 1); walled.append((k, a, b)); r.high[a:b + 1] = True
            for i, j, w in mine[k]:
                if w['bridge']: w['strip'] = s.piece(r, i, j) if j > i else Polygon()
                else: w['strip'] = unary_union([s.piece(r, max(0, max(i, p) - (2 if p >= i else 0)), min(r.n - 1, min(j, q) + (2 if q <= j else 0))) for p, q in runs(~r.high, 1) if min(j, q) - max(i, p) >= 1] or [Polygon()])      # (it reaches 2 m under the bridge)
            # each bridge as a whole, with its 7 m on both banks, belongs to the longest of its ways
            for a, b in r.decks:
                over = [(j - i, n) for n, (i, j, w) in enumerate(mine[k]) if w['bridge'] and i <= b and j >= a]
                for m in [m for c, d, m in wing if (c, d) == (a, b)]:
                    j = m.project(r.q[[a, b]])[0]; w, had = max(((w, h) for w, h, c, d in s.spans if h is m), key=lambda t: t[0]['strip'].intersection(s.piece(r, a, b).buffer(3)).area); w['strip'] = unary_union([w['strip'], s.piece(r, a, b)]).buffer(.5, join_style=2).buffer(-.5, join_style=2); s.high.append(s.piece(r, a, b)); w['ends'] += [[round(float(v), 1) for v in r.spot(e, o)] + [2.4] for e in (a, b) if 0 < e < r.n - 1 for o in np.arange(r.lo[e], r.hi[e] + 1.4, 3)]; longer.append((k, a, b - a))
                if over: w = mine[k][max(over)[1]][2]; w['strip'] = s.piece(r, a, b); s.spans.append((w, r, a, b)); s.high.append(w['strip']); w['ends'] = [[round(float(v), 1) for v in r.spot(m, o)] + [2.4] for m in (a, b) if 0 < m < r.n - 1 for o in np.arange(r.lo[m], r.hi[m] + 1.4, 3)] + [[round(float(v), 1) for v in r.spot(m, r.lo[m])] + [1.6, 1] for m in range(a, b + 1, 2) if k < 2 and r.one[m]]      # (there the bridge has neither curb nor wall. A 1 at the end: along the barrier in the middle)
        s.longer = longer      # (44: too long, left as it was)
        s.walled = walled; p = unary_union([s.piece(s.roads[k], max(0, a - 1), min(s.roads[k].n - 1, b + 1)) for k, a, b in walled]).buffer(1.4, join_style=2).buffer(-1.4, join_style=2).difference(unary_union(s.high).buffer(.02)).difference(unary_union([LineString(w['p']).buffer(w['w'] / 2 + .1, cap_style=2) for w in ways if not w['bridge'] and not w.get('tunnel') and 'strip' not in w and len(w['p']) > 1 and w['kind'] in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service')])); s.walls_ = [q for q in polys(p) if q.area > 20]; s.high += s.walls_
        s.wall_ends = [[round(float(v), 1) for v in r.spot(m, o)] + [2.4] for k, a, b in walled for r in [s.roads[k]] for m in (a, b) if 0 < m < r.n - 1 for o in np.arange(r.lo[m], r.hi[m] + 1.4, 3)]
        s.wall_ends += [[round(float(v), 1) for v in r.spot(m, (r.lo if s.sides[k][a:b].sum() > 0 else r.hi)[m])] + [1.6, 1] for k, a, b in walled for r in [s.roads[k]] for m in range(a, b + 1, 2)]      # (only towards the street it has a wall)
        # between a ramp and the lanes it leaves the pavement goes on until there is room for grass
        flat = [w['strip'] for L in mine.values() for _, _, w in L if not w['bridge'] and not w['strip'].is_empty]; whole = unary_union(flat); s.gores = [g for g in polys(whole.buffer(1.4, join_style=2).buffer(-1.4, join_style=2).difference(whole.buffer(.01))) if g.area > .6]; s.area = unary_union([whole, *s.gores]); s.high = unary_union(s.high); shapely.prepare(s.area); shapely.prepare(s.high)
    def piece(s, r, a, b, lo=None, hi=None):
        i = np.unique(np.r_[np.arange(a, b, 4), b]); lo, hi = r.lo if lo is None else lo, r.hi if hi is None else hi; return Polygon(np.concatenate([r.spot(i, lo[i]), r.spot(i, hi[i])[::-1]])).buffer(0)
    def cut(s, r, a, b, o, step=4, least=2):
        """a line at this offset from metre a to b, in pieces on the ground and on the bridges: [(up, points, metres)]"""
        a, b = int(max(0, a)), int(min(r.n - 1, b)); out = []
        if b - a < least: return out
        o = np.broadcast_to(np.asarray(o, float), r.n); e = [a, *(int(i) for i in np.flatnonzero(np.diff(r.high[a:b + 1].astype(int))) + a + 1), b]; jump = np.abs(np.diff(o)) > .7
        for p, q in zip(e, e[1:]):
            for u, v in [(u + p, v + p) for u, v in runs(~jump[p:q], 1)]: i = np.unique(np.r_[np.arange(u, v, step), v]); out.append((int(r.high[p]), r.spot(i, o[i]), i))      # (where a lane begins or ends the offset jumps)
        return out
    def nose(s, r, end):
        """where a ramp has left the lanes beside it: (metre of the ramp, metre of the highway), .4 m of room between the two lines"""
        t = r.ties[end]; m = s.main[t['main']]; i, o = m.project(r.spot(np.arange(r.n), -r.wide / 2)); free = o - m.white[i] > .4; seq = range(t['t'], r.n) if end == 0 else range(t['t'], -1, -1); k = next((j for j in seq if free[j]), seq[-1]); return k, int(i[k])
    # ---- the lines on the pavement: (style, on a bridge, points). 0 yellow, 1 white, 2 dashes between lanes, 3 the short wide ones beside a lane that leaves or ends, 4 strokes between a ramp and the lanes, 5 where a ramp's cars stop
    def paint(s):
        out = []; put = lambda style, r, a, b, o: out.extend((style, u, p) for u, p, _ in s.cut(r, a, b, o))
        for k, r in s.main.items():
            put(0, r, 0, r.n - 1, r.yellow + .25); off = []      # where ramps lie beside the lanes instead of a white line
            for q in s.ramps:
                for end, t in q.ties.items():
                    if t and t['main'] == k: rk, mk = s.nose(q, end); off.append((min(t['node'], mk), max(t['node'], mk)))
            at = 0
            for a, b in sorted(off) + [(r.n - 1, r.n - 1)]: put(1, r, at, a, r.white - .2); at = max(at, b)
            for a, b in off: put(3, r, a, b, r.white)
            wide = np.zeros((9, r.n), bool)      # the line on the left of a lane that leaves at a ramp or came from one
            for i, a, b, many in r.steps:
                lanes = range(min(a, b), max(a, b)); near = slice(max(0, i - 170), i) if b < a else slice(i, min(r.n, i + 110)); run = r.count[near] == max(a, b)
                for l in lanes: wide[l, near] = run
            for l in range(1, 8):
                on = r.wide >= l + .55
                for mask, style in ((on & ~wide[l], 2), (on & wide[l], 3)):
                    for a, b in runs(mask, 6): put(style, r, a, b, r.yellow + l * LANE)
        lanes = [s.piece(r, 0, r.n - 1, -r.wide / 2 + .4, r.wide / 2 - .4) for r in s.ramps]; high = out
        for k, r in enumerate(s.ramps):
            out = []; put = lambda style, r, a, b, o: out.extend((style, u, p) for u, p, _ in s.cut(r, a, b, o)); (a, b), (A, B) = r.free, r.whole; ends = [0 if r.ties.get(0) else 9, 0 if r.ties.get(-1) else 9]      # (its lines stop before the street)
            put(0, r, a + ends[0], b - ends[1], -r.wide / 2 + .15); put(1, r, A + ends[0], B - ends[1], r.wide / 2 - .15)
            for l in (1, 2, 3):
                for p, q in runs(r.wide > (l + .8) * LANE, 8): put(2, r, max(p, A), min(q, B - ends[1]), -r.wide / 2 + l * r.wide / np.maximum(1, np.round(r.wide / LANE)))
            for end in (0, -1):
                t = r.ties.get(end)
                if not t: continue
                m = s.main[t['main']]; k0, m0 = s.nose(r, end); sign = 1 if end == 0 else -1
                for d in range(6, 46, 5):      # strokes that point to where the two part
                    k = k0 + sign * d
                    if not 0 <= k < r.n: break
                    p = r.spot(k, -r.wide[k] / 2 - .35); i, _ = m.project(p[None]); i = int(i[0]); q = m.spot(i, m.white[i] + .35); gap = math.dist(p, q)
                    if gap < 1.2 or gap > 7: continue
                    c = (p + q) / 2 - sign * m.u[i] * gap * .45; up = int(r.high[k] and m.high[i])
                    if r.high[k] != m.high[i]: continue
                    out += [(4, up, np.array([q, c])), (4, up, np.array([c, p]))]
            if r.stop: j = max(0, r.n - 1 - int(r.stop)); out.append((5, int(r.high[j]), r.spot(np.array([j, j]), [-r.wide[j] / 2 + .3, r.wide[j] / 2 - .3])))
            # where two ramps become one, neither has a line across the lanes of the other. (One that passes above or below does.)
            meets = unary_union([g for j, g in enumerate(lanes) if j != k and {w['n'][e] for w in s.ramps[j].ways for e in (0, -1)} & {n for w in r.ways for n in w['n']}])
            for style, up, p in out: high += [(style, up, np.array(g.coords)) for g in ([LineString(p)] if meets.is_empty or not LineString(p).intersects(meets) else lines(LineString(p).difference(meets))) if g.length > .8]
        return high
    # ---- what stands beside and above the lanes
    def solids(s, ways, houses):
        """barriers and walls: (kind, on a bridge, [[x, z, height of the top as the ride counts it], ...]). 0 the concrete barrier in the middle, 1 one at the edge, 2 a steel guide rail, 3 a noise wall. The rails are an assumption: wherever the bank falls more than 2 m and the survey shows no wall"""
        out = []; e = s.main['east']; add = lambda kind, r, a, b, o, h, step=4: out.extend((kind, u, np.column_stack([p, (r.y + h)[i]])) for u, p, i in s.cut(r, a, b, o, step))
        for k, r in s.main.items():
            for a, b in runs(r.one if k == 'east' else np.zeros(r.n, bool), 8): add(0, r, a, b, r.bar, 1.07)
            for a, b in runs(~r.one, 8): add(1, r, a, b, r.bar + .1, .9)
        tree = STRtree(houses); streets = unary_union([w['line'].buffer(w['w'] / 2) for w in ways if not w['up'] and 'strip' not in w and not w['tunnel'] and w['line'] is not None and w['kind'] in ('residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'service') and s.near.intersects(w['line'])]); shapely.prepare(streets)
        for r in (*s.main.values(), *s.ramps):
            main = r in s.main.values(); a0, b0 = (0, r.n - 1) if main else r.free; i = np.arange(r.n); edge = r.hi; ramp = np.zeros(r.n, bool)      # (where a ramp lies beside the lanes nothing stands between)
            if main:
                for q in s.ramps:
                    for end, t in q.ties.items():
                        if t and s.main[t['main']] is r: m = sorted((t['node'], t['at'], s.nose(q, end)[1] + (25 if end == 0 else -25))); ramp[max(0, m[0] - 3):m[-1] + 4] = True
            else: ramp[:] = True; ramp[max(0, r.tail[0]):r.tail[1] + 1] = False
            for a, b, o, h in s.walls(r, edge, tree):
                keep = ~ramp[a:b] & ~r.high[a:b]; v = np.zeros(r.n); v[a:b] = edge[a:b] + np.maximum(.35, o); H = np.zeros(r.n); H[a:b] = h
                for p, q in runs(keep, 12): add(3, r, a + p, a + q - 1, v, H, 3); ramp[max(0, a + p - 2):a + q + 2] = True
            for side in ((1,) if main else (1, -1)):
                base = edge if side > 0 else r.lo; O = np.arange(-.5, 2.6, .5); p = r.spot(i[None], base[None] + side * O[:, None]); R = s.survey.at(p[..., 0], p[..., 1])[0] - r.y; hit = ((R > .45) & (R < 1.6)).any(0) & (R.max(0) < 2.2); lowish = np.min([s.survey.at(*r.spot(i, base + side * v).T)[1] for v in (5, 7, 9)], 0) - r.y; free = ~ramp & ~r.high; free[:a0] = free[b0:] = False
                if side < 0: free[:min(r.n, r.free[0] + 25)] &= not r.ties.get(0); free[max(0, r.free[1] - 25):] &= not r.ties.get(-1)
                ends = [0 if main or r.ties.get(0) else 14, 0 if main or r.ties.get(-1) else 14]; free[:ends[0]] = False; free[r.n - ends[1]:] = False; con = middle(hit, 10) > .5
                if main: con |= np.convolve(shapely.distance(streets, shapely.points(r.spot(i, base + side * .3))) < 2, np.ones(17), 'same') > 0      # a street that ends or runs right beside the lanes: something has to stand between them (an assumption where the survey shows nothing)
                rail = (middle(lowish < -2, 8) > .5) & ~con
                for mask, kind, h in ((con, 1, .9), (rail, 2, .78)):
                    for a, b in runs(mask & free, 16, 8):
                        if r.high[max(0, a - 1)] and a > 3: a -= 3      # (3 m along the wall of a bridge)
                        if r.high[min(r.n - 1, b)] and b < r.n - 3: b += 3
                        add(kind, r, a, b - 1, base + side * np.where(r.high, -.15, .25), h)
        # a path that crosses a ramp stays open. (A street that only ends there doesn't cross it)
        ends = lambda w: w['kind'] in ('residential', 'unclassified', 'service') and not any(r.line.intersects(w['line']) for r in (*s.main.values(), *s.ramps))
        through = [w['line'].buffer(max(.8, w['w'] / 2) + .8, cap_style=2) for w in ways if not ends(w) and w.get('on') and not w['up'] and 'strip' not in w and not w['tunnel'] and w['line'] is not None and s.near.intersects(w['line'])]; T = STRtree(through); done = []
        for kind, up, p in out:
            l = LineString(p[:, :2]); hit = [] if up else [through[j] for j in T.query(l, 'intersects')] + ([s.area] if kind > 1 and s.area.intersects(l) else [])
            if not hit: done.append((kind, up, p)); continue
            at = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
            for g in lines(l.difference(unary_union(hit))):
                if g.length < (10 if kind == 3 else 2): continue
                c = np.array(g.coords); done.append((kind, up, np.column_stack([c, np.interp([l.project(Point(q)) for q in c], at, p[:, 2])])))
        return done
    def walls(s, r, edge, houses, reach=13):
        """The noise walls: straight ridges of an even height beside the lanes, from 1.7 to 6 m high: [(from, to, offsets from the edge, heights)]"""
        n, k, i = r.n, 8, np.arange(r.n); O = np.arange(-1, reach, .5); p = r.spot(i[None], edge[None] + O[:, None]); S = s.survey.at(p[..., 0], p[..., 1])[0] - r.y
        if n < 40: return []
        win = lambda v: np.lib.stride_tricks.sliding_window_view(np.pad(v, ((0, 0), (k, k)), mode='edge'), 2 * k + 1, axis=1); top = np.maximum(S, np.maximum(np.roll(S, 1, 0), np.roll(S, -1, 0))); w = win(top); med = np.median(w, 2); spread = np.percentile(w, 80, 2) - np.percentile(w, 20, 2); inner = np.median(win(np.roll(S, 4, 0)), 2); inner[:4] = 0; outer = np.median(win(np.roll(S, -5, 0)), 2)
        ok = (med > 1.7) & (med < 6) & (spread < .55) & (med - inner > 1.3) & (med - outer > 1); best = np.where(ok, spread + O[:, None] * .02, 9).argmin(0); on = ok[best, i]; off, high = O[best], med[best, i]
        # or where trees stand right behind it: the first thing higher than 1.5 m keeps its distance from the lanes, and its lowest parts one height
        tall = S > 1.5; first = np.where(tall.any(0), tall.argmax(0), 0); fo = np.where(tall.any(0), O[first], 99.); W = win(fo[None])[0]; steady = np.percentile(W, 85, 1) - np.percentile(W, 15, 1); fh = win(S[first, i][None])[0]; lowest, half = np.percentile(fh, 15, 1), np.percentile(fh, 45, 1); two = (steady <= .5) & (np.median(W, 1) < 5) & (lowest > 1.6) & (half < 5) & (half - lowest < .7) & ~on; on = on | two; off = np.where(two, np.median(W, 1), off); high = np.where(two, half, high); out = []
        leap = np.zeros(n, bool); j = np.flatnonzero(on); leap[j[1:]] = np.abs(np.diff(off[j])) > 1.6      # (another wall, further away)
        for a, b in [q for a, b in runs(on, 18, 14) for e in [[a, *(int(v) for v in np.flatnonzero(leap[a:b]) + a if v > a), b]] for q in zip(e, e[1:]) if q[1] - q[0] >= 18]:
            j = np.flatnonzero(on[a:b]) + a; o, h = middle(np.interp(np.arange(a, b), j, off[j]), 8), middle(np.interp(np.arange(a, b), j, high[j]), 8); line = LineString(r.spot(np.arange(a, b), edge[a:b] + o))
            if sum(line.intersection(houses.geometries[q].buffer(1.2)).length for q in houses.query(line.buffer(1.2), 'intersects')) > .3 * line.length: continue      # (the wall of a house)
            out.append((a, b, ease(o, 5), ease(h, 5)))
        return out
    def lamps(s, spots):
        """The masts on the barrier in the middle: [x, z, x and z of the way the road runs, height, on a bridge]. They are the survey's peaks there; where it has none, those of the map"""
        out = []; over = s.over
        for k, r in s.main.items():
            i = np.arange(r.n); O = np.arange(-1.5, 1.6, .5); p = r.spot(i[None], r.bar[None] + O[:, None]); m = (s.survey.at(p[..., 0], p[..., 1])[0] - r.y).max(0); peaks = [(a + int(m[a:b].argmax()), float(m[a:b].max())) for a, b in runs(m > 3.5, 1, 2) if b - a <= 6]; peaks = [(a, h) for a, h in peaks if 8.5 < h < 15]; j, o = r.project(spots); mapped = sorted(int(a) for a, v in zip(j, o) if abs(v - r.bar[a]) < 3 and 5 < a < r.n - 5 and not (r.up[max(0, a - 7)] or r.up[min(r.n - 1, a + 7)] or r.up[a])); at = [a for a, _ in peaks]
            for a in mapped:
                if min([abs(a - q) for q in at] or [99]) > 45 and not any(abs(a - (g[0] + g[1]) / 2) < 6 for g in s.across[k]): peaks.append((a, 11.5)); at.append(a)
            for a, h in sorted(peaks):
                if any(g[0] - 3 < a < g[1] + 3 for g in s.across[k]) or any(over.geometries[q].contains(Point(r.spot(a, r.bar[a]))) for q in over.query(Point(r.spot(a, r.bar[a])))): continue
                x, z = r.spot(a, r.bar[a])
                if all(math.hypot(x - q[0], z - q[1]) > 20 for q in out): out.append((float(x), float(z), float(r.u[a, 0]), float(r.u[a, 1]), round(h, 1), int(r.high[a])))
        return out
    def frames(s, ways):
        """What reaches across the lanes 4 to 13 m above them: the frames of the signs. Bridges are longer, or on the map"""
        s.over = STRtree([w['line'].buffer(w['w'] / 2 + 3) for w in ways if w['bridge'] and 'strip' not in w and w['line'] is not None and s.near.intersects(w['line'])]); s.across = {}; out = []
        for k, r in s.main.items():
            t = np.linspace(0, 1, 40); i = np.arange(r.n); p = r.spot(i[None], (r.bar + 1)[None] * (1 - t[:, None]) + (r.paved + 2)[None] * t[:, None]); R = s.survey.at(p[..., 0], p[..., 1])[0] - r.y; hit = (R > 4) & (R < 13); s.across[k] = [(a, b) for a, b in runs(hit.mean(0) > .5, 1, 1)]
            for a, b in s.across[k]:
                m = (a + b) // 2; line = LineString([r.spot(m, r.bar[m]), r.spot(m, r.paved[m])])
                if b - a > 6 or b - a < 2 or hit[:, a:b].mean(0).max() < .85 or any(s.over.geometries[q].intersects(line) for q in s.over.query(line)): continue
                j = a + int(hit[:, a:b].mean(0).argmax()); v = R[:, j][hit[:, j]]
                if np.percentile(v, 80) - np.percentile(v, 20) > 3.5: continue
                out.append(dict(main=k, at=int(j), top=round(float(np.clip(np.percentile(v, 70), 6.5, 9.5)), 1)))
        return out
    # ---- the exits and what their signs say. The names and numbers are the map's; how they are set out follows photographs, and the distances are measured along the road
    def exits(s):
        out = {k: [] for k in s.main}
        for r in s.ramps:
            t = r.ties.get(0)
            if not t: continue
            n = r.ways[0]['n'][0]; g = s.points.get(str(n), {}).get('tags', {}); names, refs = [], []
            for _, _, w, q in r.spans[:3]:
                for f in ('destination:street', 'destination'):
                    for v in q.get(f, '').split(';'):
                        v = v.strip()
                        if v and sign_name(v) not in names and len(names) < 2 and not v.startswith(('Rue ', 'Avenue ', 'Promenade ')): names.append(sign_name(v))
                refs += [v for v in q.get('destination:ref', '').split(';') if v == '5' and v not in refs]
            if g.get('ref'): out[t['main']].append(dict(at=t['node'], ref=g['ref'], names=names, to=refs, ramp=s.ramps.index(r)))
        for v in out.values(): v.sort(key=lambda e: e['at'])
        return out
    def signs(s, frames):
        """What hangs on each frame: [its middle, metres to the right of the middle of the frame; width, height, kind, exit, names, distance, other highways]. 0: ahead, 1: here"""
        E = s.exits()
        for f in frames:
            r = s.main[f['main']]; m = f['at']; ahead = [e for e in E[f['main']] if e['at'] > m - 15][:3]; f['signs'] = []; lo, hi = r.yellow[m], r.white[m]; right = hi + .6
            for k, e in enumerate(ahead):
                d = e['at'] - m; far = min((250, 500, 750, 1000, 1500, 2000), key=lambda v: abs(v - d))
                if d > 2300 or k and d < 200: continue
                w = max(3.6, .36 * max([len(n) for n in e['names']] + [8]) + 1.1); c = right - w / 2
                if c - w / 2 < lo + 1: break
                f['signs'].append([round(float(c - (r.bar[m] + r.paved[m]) / 2), 2), round(w, 2), 2.1 + .62 * max(1, len(e['names'])), int(d < 160), e['ref'], e['names'], int(far), e['to']]); right = c - w / 2 - .7
        return E
    def limit(s, ways):
        """How far one may ride: round the lanes and ramps, but not over a path or street that crosses a ramp, and open for the last metres before a street"""
        ends = [Point(r.q[e]).buffer(13) for r in s.ramps for e in (0, -1) if not r.ties.get(e)]; cross = [w['line'].buffer(max(.8, w['w'] / 2) + .7, cap_style=2) for w in ways if w.get('on') and not w['up'] and 'strip' not in w and not w['tunnel'] and w['line'] is not None and s.near.intersects(w['line'])]
        return [np.array(q.coords) for g in polys(s.area.buffer(.9, join_style=2).difference(unary_union(ends + cross))) if g.area > 40 for q in (g.exterior, *g.interiors) for q in [q.simplify(.12)] if q.length > 12]
    def posts(s, exits):
        """Small signs beside the lanes: (x, z, x and z of the way the traffic comes from, kind, on a bridge, text). 0 the number of an exit where its ramp leaves, 1 the way onto the highway, 2 no bikes and nobody on foot, 3 no way in. That they stand there is Ontario's rule, where exactly is an assumption"""
        out = []; put = lambda p, u, kind, up, text='': out.append([round(float(p[0]), 2), round(float(p[1]), 2), round(float(u[0]), 3), round(float(u[1]), 3), kind, int(up), text])
        for k, L in exits.items():
            m = s.main[k]
            for e in L:
                r = s.ramps[e['ramp']]; a, b = s.nose(r, 0)
                for d in range(4, 60, 2):
                    if a + d >= r.n: break
                    p = r.spot(a + d, -r.wide[a + d] / 2 - .4); i, _ = m.project(p[None]); q = m.spot(int(i[0]), m.white[i[0]] + .4)
                    if math.dist(p, q) > 3: put((p + q) / 2, -m.u[i[0]], 0, r.high[a + d], e['ref']); break
        for r in s.ramps:
            if r.n < 60: continue
            if r.ties.get(-1) and not r.ties.get(0): put(r.spot(17, r.wide[17] / 2 + 1.5), -r.u[17], 1, r.high[17], r.ties[-1]['main']); put(r.spot(13, -r.wide[13] / 2 - 1.2), -r.u[13], 2, r.high[13])
            if r.ties.get(0) and not r.ties.get(-1): j = r.n - 13; put(r.spot(j, -r.wide[j] / 2 - 1.2), r.u[j], 3, r.high[j])
        return out
    def stand(s, ways, houses):
        """everything beside and above the lanes, for build_map.py and for the ride"""
        from pyproj import Transformer
        near = s.near.buffer(60); shapely.prepare(near); houses = [g for g in houses if near.intersects(g)]; to = Transformer.from_crs(4326, 32618, always_xy=True); at = np.array([to.transform(e['lon'], e['lat']) for e in s.elements if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'street_lamp' and e['tags'].get('lamp_mount') != 'wall'])
        F = s.frames(ways); E = s.signs(F); lamps = s.lamps(np.column_stack([at[:, 0] - 445776, 5029957 - at[:, 1]])); solids = s.solids(ways, houses); r2 = lambda v: round(float(v), 2); frames = []
        for f in F: r = s.main[f['main']]; m = f['at']; a, b = r.spot(m, r.bar[m]), r.spot(m, r.paved[m] + .9); frames.append(dict(a=[r2(v) for v in a], b=[r2(v) for v in b], u=[round(float(v), 4) for v in r.u[m]], top=f['top'], up=int(r.high[m]), way=f['main'], signs=f['signs']))
        long = lambda k: round(sum(LineString(p[:, :2]).length for q, _, p in solids if q == k)); s.told = 'frames %d, masts %d, barrier in the middle %d m, at the edge %d m, rails %d m, noise walls %d m' % (len(frames), len(lamps), long(0), long(1), long(2), long(3))
        return dict(solids=solids, lamps=lamps, out=dict(solids=[[k, up, *(r2(v) for q in p for v in q)] for k, up, p in solids], lamps=[[r2(q[0]), r2(q[1]), round(q[2], 3), round(q[3], 3), *q[4:]] for q in lamps], frames=frames, posts=s.posts(E), limit=[[r2(v) for q in p for v in q] for p in s.limit(ways)]))
    # ---- the ground under the lanes (next/tools/ground.mjs) and the lanes themselves (next/src/highway.js)
    def bed(s):
        """pieces for the heights: (points, half the width, on a bridge, [metres, height, ...])"""
        out = []
        for r in (*s.main.values(), *s.ramps):
            a, b = (0, r.n - 1) if r in s.main.values() else (max(0, r.tail[0] - (20 if r.ties.get(0) else 0)), min(r.n - 1, r.tail[1] + (20 if r.ties.get(-1) else 0))); mid = (r.lo + r.hi) / 2; cuts = [a, *(int(i) for i in np.flatnonzero(np.diff(r.high[a:b + 1].astype(int))) + a + 1), b]
            for p, q in zip(cuts, cuts[1:]):
                n = max(1, round((q - p) / 110)); e = np.round(np.linspace(p, q, n + 1)).astype(int)
                for u, v in zip(e, e[1:]):
                    if v - u < 1: continue
                    i = np.unique(np.r_[np.arange(u, v, 4), v]); c = r.spot(i, mid[i]); l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; out.append((c, float(np.mean(r.hi[u:v + 1] - r.lo[u:v + 1])) / 2, int(r.high[u]), [float(x) for t in zip(l, r.y[i]) for x in t] if r.high[u] else []))
        return out
    def drive(s, street):
        """What the cars need: along each direction the yellow line every 5 m with the number of lanes, and the ramps between a metre of the highway and a point on a street"""
        main = {}
        for k, r in s.main.items():
            i = np.arange(0, r.n, 5); p = r.spot(i, r.yellow[i]); main[k] = dict(p=[round(float(v), 2) for q in p for v in q], n=[int(v) for v in r.count[i]], up=[[int(a), int(b - 1)] for a, b in runs(r.high)], steps=[[int(a), int(b), int(c), int(d)] for a, b, c, d in r.steps])
        ramps = []
        for r in s.ramps:
            A, B = r.whole; i = np.unique(np.r_[np.arange(A, B, 4), B]); tie = lambda e: dict(main=r.ties[e]['main'], at=int(r.ties[e]['at'] - (r.ties[e]['t'] - A) if e == 0 else r.ties[e]['at'] + (B - r.ties[e]['t'])), many=r.ties[e]['many'], full=int(round(r.ties[e]['full']))) if r.ties.get(e) else street(r.q[0 if e == 0 else -1], r, e)
            ramps.append(dict(p=[round(float(v), 2) for q in r.q[i] for v in q], n=[int(v) for v in r.count[i]], w=[round(float(v), 2) for v in r.wide[i]], up=[[int(max(0, a - A)), int(b - 1 - A)] for a, b in runs(r.high) if b - 1 > A and a < B], speed=int(r.spans[0][3].get('maxspeed:advisory', 60)), start=tie(0), end=tie(-1)))
        return dict(main=main, ramps=ramps)
TYPE = {'Avenue': ('Av.', 'Ave.'), 'Street': ('Rue', 'St.'), 'Drive': ('Prom.', 'Dr.'), 'Parkway': ('Prom.', 'Pkwy.'), 'Road': ('Ch.', 'Rd.'), 'Boulevard': ('Boul.', 'Blvd.')}
def sign_name(n):
    """'Vanier Parkway' as Ontario's signs in Ottawa have it: 'Prom. Vanier Pkwy.' (photographs)"""
    n = n.replace(' North', '').replace(' South', '').strip(); a, _, b = n.rpartition(' '); return f'{TYPE[b][0]} {a} {TYPE[b][1]}' if b in TYPE else n
def polys(g): return [] if g.is_empty else [g] if g.geom_type == 'Polygon' else [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g): return [] if g.is_empty else [g] if g.geom_type == 'LineString' else [p for q in getattr(g, 'geoms', []) for p in lines(q)]

if __name__ == '__main__':
    from PIL import Image, ImageDraw
    cache = os.environ.get('OTTAWA_CACHE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools/data/cache'); wide = os.path.join(cache, 'wide'); d = json.load(open(os.path.join(wide, 'ottawa.json'), encoding='utf-8')); H = Highway(d['ways'], wide, d['bounds'], d['zero']); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for k, r in H.main.items(): print(k, r.n, 'm; barrier', np.percentile(r.bar, [5, 50, 95]).round(1), 'one barrier for both on', round(r.one.mean() * 100), '%; steps', r.steps)
    for r in H.ramps: print(r.ways[0]['id'], r.n, 'm', 'lanes', r.count[0], r.count[-1], {k: v and (v['main'], v['node'], v['at'], v['full']) for k, v in r.ties.items()})
    PX = 2
    for n, (x0, z0, x1, z1) in enumerate([(-3300, 2700, -2400, 3300), (-2950, 2300, -2050, 2900), (-2100, 1850, -1200, 2300), (-1300, 1650, -400, 2100), (-500, 1150, 400, 1750), (200, 750, 1100, 1300), (900, 250, 1800, 900), (1600, 300, 2500, 700), (2300, 200, 3200, 700), (3000, 50, 3900, 450)]):
        X, Z = np.meshgrid(np.arange(x0, x1, 1 / PX), np.arange(z0, z1, 1 / PX)); top, low = H.survey.at(X, Z); gz, gx = np.gradient(top); g = np.clip(120 + (gx + gz) * 90, 30, 215); im = Image.fromarray(g.astype('uint8')).convert('RGB'); D = ImageDraw.Draw(im); P = lambda q: [((x - x0) * PX, (z - z0) * PX) for x, z in q]
        for r in H.main.values():
            i = np.arange(r.n); D.line(P(r.spot(i, r.bar)), fill=(255, 60, 60)); D.line(P(r.spot(i, r.yellow)), fill=(255, 220, 0)); D.line(P(r.spot(i, r.white)), fill=(255, 255, 255)); D.line(P(r.spot(i, r.paved)), fill=(0, 200, 255))
            for j in range(0, r.n, 100): D.text(P([r.spot(j, 0)])[0], str(j), fill=(255, 160, 255))
        for r in H.ramps:
            i = np.arange(r.n); D.line(P(r.spot(i, -r.wide / 2)), fill=(255, 190, 0)); D.line(P(r.spot(i, r.wide / 2)), fill=(180, 255, 180))
            for e, t in r.ties.items():
                if t: q = P([r.q[t['t']]])[0]; D.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], outline=(0, 255, 0))
        im.save(os.path.join(out, 'plan%d.png' % n))
