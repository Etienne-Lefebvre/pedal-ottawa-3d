"""The middle of the bike paths and protected lanes. Their lines come from OpenStreetMap, the asphalt of the paths from the City's survey, the curbs from the streets' widths, and these are up to a metre or two apart:
the yellow line would lie beside the middle, and a lane would be narrow in one block and wide in the next. Here the lines move to the middle of what one sees.
- A path: the middle of its asphalt in the City's outlines. Along the canal these reach under the concrete edge of the wall: there the asphalt begins behind that edge, and it is 3.2 m wide,
  as measured on three photographs against the posts of the railing (tools/data/landmark-photos.md). The survey has 3.0 to 3.1 m.
- A lane inside a street: beside the curb, as wide as it is mapped. The street leaves it that room."""
import math, re
from collections import defaultdict
import numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

CANAL_WIDE, RIM, STEP, MOST = 3.2, .6, 4, 2.4      # metres: the asphalt by the canal; the concrete edge from the water to behind its posts (EDGE in next/src/road/fences.js); between two looks at a path; the most a line may move
OUTWARD, INWARD, BLEND = 1.35, 1.7, 9      # how far a lane may move to the curb or off it (one mapped further away has something between it and the curb); over how many metres a line goes over into a point that stays
SEPARATOR = .45      # SEPARATOR in tools/bike-lanes.mjs: the strip that the curb between lane and traffic stands on
NAMED = re.compile(r'Rideau Canal (Eastern|Western) Pathway'); PATHS = ('cycleway', 'path', 'footway', 'steps', 'pedestrian'); STREETS = ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street')

def spans(g, q, nx, nz):
    """what a line across a path has of g: [(from, to)] in metres to the right of q"""
    out = []
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type == 'LineString' and p.length > .2: u = [(x - q.x) * nx + (z - q.y) * nz for x, z in p.coords]; out.append((min(u), max(u)))
    return out

def length(p): return sum(math.dist(a, b) for a, b in zip(p, p[1:]))

def centre(ways, outlines, canal, crossrides, leave, ground):
    """Moves the lines of the bike paths ('p' and 'n', and the ends of the paths that begin at them), the painted crossings that go on from them, and the room that streets leave to lanes ('bike').
    leave: ways that stay as they are. ground(x, z): how high the survey is there. Returns the asphalt to add along the canal, the moved lines by id, and what was done."""
    tree = STRtree(outlines); shapely.prepare(canal); shore = canal.buffer(8); shapely.prepare(shore); streets = [w for w in ways if w['kind'] in STREETS and not w['bridge'] and not w['tunnel'] and len(w['p']) > 1]; lines = [LineString(w['p']) for w in streets]; st = STRtree(lines)
    fixed = lambda w: w['bridge'] or w['tunnel'] or w['gate'] >= 0 or w['area'] or w['id'] in leave
    mine = [w for w in ways if w['kind'] == 'cycleway' and not fixed(w) and length(w['p']) > 1]; done = {w['id'] for w in mine}
    held = {n for w in ways if fixed(w) or w['walk'] == 'crossing' and w['kind'] != 'cycleway' for n in w['n']}; street = {n for w in ways if w['kind'] not in PATHS and not fixed(w) for n in w['n']}      # points that others hold on to
    free = {n for w in mine if w['inStreet'] for n in w['n'] if n in street and n not in held}; still = held | (street - free)      # (a lane goes straight on through a junction, so its point there is its own)
    looks, at_node, by_canal, taken = {}, defaultdict(list), set(), defaultdict(lambda: ([], []))
    for w in mine:
        l = LineString(w['p']); wet = l.intersection(shore).length / l.length if shore.intersects(l) else 0
        if not w['inStreet'] and (NAMED.search(w['name']) or wet > .6 and w['w'] >= 2.5): by_canal.add(w['id']); w['w'] = max(w['w'], CANAL_WIDE)
        pts, ids = [], []      # the corners of the line, and a point every few metres between them
        for i, (a, n) in enumerate(zip(w['p'], w['n'])):
            pts.append(a); ids.append(n + '~' if n in free else n)
            if i + 1 < len(w['p']): b = w['p'][i + 1]; m = int(math.dist(a, b) / STEP); pts += [[a[0] + (b[0] - a[0]) * k / (m + 1), a[1] + (b[1] - a[1]) * k / (m + 1)] for k in range(1, m + 1)]; ids += [None] * m
        c = np.asarray(pts, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; off, side = np.full(len(c), np.nan), np.zeros((len(c), 2)); beside = []
        for i in range(len(c)):
            a, b = l.interpolate(max(0, s[i] - 1.5)), l.interpolate(min(l.length, s[i] + 1.5)); L = a.distance(b)
            if L < .3: continue
            ux, uz = (b.x - a.x) / L, (b.y - a.y) / L; nx, nz = -uz, ux; side[i] = nx, nz; q = Point(*c[i]); lo = hi = None
            if w['inStreet']:      # beside the curb of the street that runs along with it
                best = None
                for j in st.query(q.buffer(14), 'intersects'):
                    t = lines[j].project(q); e, f = lines[j].interpolate(max(0, t - 1)), lines[j].interpolate(min(lines[j].length, t + 1)); g = e.distance(f) or 1; dx, dz = (f.x - e.x) / g, (f.y - e.y) / g; m = lines[j].interpolate(t); o = (q.x - m.x) * -dz + (q.y - m.y) * dx      # to the street's right
                    if abs(dx * ux + dz * uz) > .9 and m.distance(q) < abs(o) + .3 and (best is None or abs(o) < abs(best[0])): best = o, j, dx * ux + dz * uz
                if best is None: continue
                o, j, along = best; go = streets[j]['w'] / 2 - w['w'] / 2 - abs(o)      # outwards
                if -INWARD < go < OUTWARD and abs(o) > w['w'] / 2: off[i] = go * (1 if (o > 0) == (along > 0) else -1); beside.append((j, o > 0))
                continue
            X = LineString([(q.x - nx * 9, q.y - nz * 9), (q.x + nx * 9, q.y + nz * 9)]); hit = [outlines[k] for k in tree.query(X, 'intersects')]; have = spans(shapely.union_all([X.intersection(g) for g in hit]), q, nx, nz) if hit else []; joined = []
            for u, v in sorted(have):
                if joined and u - joined[-1][1] < .05: joined[-1][1] = max(v, joined[-1][1])
                else: joined.append([u, v])
            best = min(joined, key=lambda e: max(0, e[0], -e[1]), default=None)
            if best and max(0, best[0], -best[1]) < 1.5: lo, hi = best
            if w['id'] in by_canal and shore.contains(q):
                water = spans(X.intersection(canal), q, nx, nz); d, k = min(((max(0, e[0]) if e[1] > 0 else -e[1], 1 if e[0] + e[1] > 0 else -1) for e in water), default=(99, 1))      # how far the water is, and on which side
                if lo is None or hi - lo > 6: lo, hi = -w['w'] / 2, w['w'] / 2
                near, far = (hi, -lo) if k > 0 else (-lo, hi); rim = d - RIM
                if near > rim - .9:      # the asphalt goes up to the concrete edge, and from there inland as far as it is mapped, or as it is wide
                    inland = max(far, w['w'] - rim)
                    for j in st.query(q.buffer(12), 'intersects'): inland = min(inland, max(2.4 - rim, lines[j].distance(q) - streets[j]['w'] / 2 - .4))      # beside a street there may be less room
                    off[i] = k * (rim - inland) / 2; continue
            if lo is not None and 1.6 < hi - lo < 6: off[i] = (lo + hi) / 2
        off[np.abs(off) > MOST] = np.nan; known = np.flatnonzero(~np.isnan(off)); v = np.zeros(len(c))
        if len(known):
            f = np.array([np.median(off[[j for j in known if abs(s[j] - s[i]) < 13]]) for i in known]); v = np.interp(s, s[known], f); gap = np.min(np.abs(s[:, None] - s[known][None]), axis=1); v *= np.clip(1 - (gap - 12) / 12, 0, 1)      # where nothing is known nearby it stays
            v = np.array([np.average(v[k], weights=9.01 - abs(s - s[i])[k]) for i in range(len(c)) for k in [abs(s - s[i]) < 9]])
        if not w['inStreet'] and w['id'] not in by_canal:      # at the foot of a cliff or a bank the line moves only as far as the ground stays as level across it as it was
            reach = max(1.2, w['w'] / 2 + .2); tilt = lambda q, n: max(abs(ground(*(q + n * k)) - ground(*q)) for k in (-reach, -reach / 2, reach / 2, reach)); f = np.ones(len(c))
            for i in np.flatnonzero(np.abs(v) > .1): was_ = tilt(c[i], side[i]); f[i] = next((k for k in (1, .75, .5, .25) if tilt(c[i] + side[i] * v[i] * k, side[i]) < was_ + .12), 0)
            if f.min() < 1: f = np.array([f[abs(s - s[i]) < 5].min() for i in range(len(c))]); v = v * np.array([np.average(f[k], weights=9.01 - abs(s - s[i])[k]) for i in range(len(c)) for k in [abs(s - s[i]) < 9]])
        for j, right in beside: taken[j][right].append(w['w'])
        v = v[:, None] * side; looks[w['id']] = w, c, ids, s, v
        for i, n in enumerate(ids):
            if n: at_node[n].append(v[i])
    go = {n: np.zeros(2) if n in still else np.mean(v, axis=0) for n, v in at_node.items()}; moved, lines_, was, shift = [], {}, [], []
    for w, c, ids, s, v in looks.values():
        ends = [i for i, n in enumerate(ids) if n]; add = {i: go[ids[i]] - v[i] for i in ends}; new = v.copy()
        for a, b in zip(ends, ends[1:]):      # near a point that it shares with others, the line goes over into where that one went
            R = min(BLEND, s[b] - s[a]) or 1
            for i in range(a, b): new[i] = v[i] + add[a] * max(0, 1 - (s[i] - s[a]) / R) + add[b] * max(0, 1 - (s[b] - s[i]) / R)
        new[-1] = go[ids[-1]]; moved += list(np.hypot(*new.T)); was += list(c); shift += list(new); c = c + new; p, n = [], []
        for a, b in zip(ends, ends[1:]):      # only the points that the line needs
            keep = LineString(c[a:b + 1]).simplify(.05).coords[:-1] if s[b] - s[a] > .02 else [tuple(c[a])]; p += keep; n += [ids[a]] + [f"{ids[a]}>{w['id']}.{k}" for k in range(1, len(keep))]
        p.append(tuple(c[-1])); n.append(ids[-1]); w['p'] = [[round(float(x), 2), round(float(z), 2)] for x, z in p]; w['n'] = n; lines_[w['id']] = w
    for w in ways:      # the paths, stairs and sidewalks that begin at one of these
        if w['id'] in done or w['kind'] not in PATHS or fixed(w): continue
        for i, n in enumerate(w['n']):
            if n in go and n not in still and go[n].any(): w['p'][i] = [round(w['p'][i][0] + float(go[n][0]), 2), round(w['p'][i][1] + float(go[n][1]), 2)]; lines_[w['id']] = w
    near = STRtree([Point(*q) for q in was]); drawn = 0
    for c in crossrides:      # the painted crossings between them
        q = np.asarray(c['pts'], float).reshape(-1, 2); t = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; e = [near.query_nearest(Point(*q[k]), max_distance=1, all_matches=False) for k in (0, -1)]; e = [shift[int(k[0])] if len(k) else None for k in e]
        if e[0] is None and e[1] is None: continue
        a, b = e[0] if e[0] is not None else e[1], e[1] if e[1] is not None else e[0]; f = (t / (t[-1] or 1))[:, None]; c['pts'] = [round(float(x), 2) for x in (q + a * (1 - f) + b * f).ravel()]; drawn += 1
    room = 0
    for j, sides in taken.items():
        for right, wide in enumerate(sides):
            if wide and streets[j]['bike'][right] > 0 and len(wide) * STEP > .3 * lines[j].length: streets[j]['bike'] = [round(float(np.median(wide)) + SEPARATOR, 1) if i == right else v for i, v in enumerate(streets[j]['bike'])]; room += 1
    strips = [LineString(w['p']).buffer(w['w'] / 2, cap_style=1, quad_segs=2) for w in mine if w['id'] in by_canal and (w['surface'] == 'asphalt' or not w['surface'])]; m = np.array(moved)
    return strips, {i: {'p': w['p'], 'n': w['n'], 'w': w['w']} for i, w in lines_.items()}, '%d bike paths and lanes, moved by %.2f m (middle), %.2f (a tenth more), %.2f (most); %d along the canal, %.1f km; %d crossings; %d sides of streets with their room for a lane' % (len(mine), np.median(m), np.percentile(m, 90), m.max(), len(by_canal), sum(length(w['p']) for w in mine if w['id'] in by_canal) / 1000, drawn, room)
