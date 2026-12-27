"""Tunnels for bicycles that come out in a hollow with ways, a station or a plaza above and around them (js/underpass.js). On the ride's grid of 4 m the walls of such a hollow would be slopes, so
everything around and above it is a deck, closed below except at the tunnel's two ends: the ground under it lies as low as the tunnel and comes up again out of sight.
Called by next/tools/build_map.py; the heights go to next/tools/ground.mjs, node by node."""
import math, os
import numpy as np, shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import substring, unary_union

ROOM = 12.6      # the ground needs this many metres from the edge of the hollow to come up again (as in build_map.py)
NEAR = 5.7       # every corner of a square of 4 m that something runs through is at most this far from it
SLAB = .5        # how thick the deck is: a guess
flat = lambda pts: [(p[0], p[1]) for p in pts]
def height(pts, p):
    """How far p is from a line of [x, z, height], and the height of the line there"""
    l = LineString(flat(pts)); s = [0]
    for a, b in zip(pts, pts[1:]): s.append(s[-1] + math.dist(a[:2], b[:2]))
    return l.distance(p), float(np.interp(l.project(p), s, [q[2] for q in pts]))
def cut(pts, at):
    """A line of [x, z, height] in two, `at` metres from its start"""
    out = [[], []]; s = 0
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a[:2], b[:2])
        if s <= at < s + l: t = (at - s) / l; m = [u + (v - u) * t for u, v in zip(a, b)]; out[0] += [a, m]; out[1] += [m]
        elif s + l <= at: out[0].append(a)
        else: out[1].append(a)
        s += l
    out[1].append(pts[-1]); return out

def ready(d):
    """Before the lines of the paths are used: the tunnel's lanes go to their place, and every way through it is there. Gives back what has to stay as it is."""
    stay = set()
    for u in d.get('underpasses', []):
        if u.get('base'):
            for w in d['ways']:
                if w['id'] in u['below']: w['pit'] = w['covered'] = 1; stay.add(w['id'])
            continue
        moved = u['moved']
        for w in d['ways']:
            for i, n in enumerate(w['n'] or []):
                if n in moved: w['p'][i] = list(moved[n]); stay.add(w['id'])
            if w['id'] in u['tunnels']: w['pit'] = w['covered'] = 1
        ramp = LineString(flat(u['ramp']))
        stay |= {w['id'] for w in d['ways'] if w['kind'] == 'cycleway' and len(w['p']) > 1 and LineString(w['p']).length > 20 and LineString(w['p']).buffer(.6).contains(ramp.interpolate(.5, normalized=True))}
        k = shapes(u); lawn = surfaces(u, k)[2].buffer(-.8); wrong = unary_union([k['low'].buffer(.8)]).difference(lawn)      # trees of the lists that would stand on the stairs, the ramp or a wall are older than the tunnel
        d["trees"] = [t for t in d['trees'] if not wrong.contains(Point(t[0], t[1]))] + [[x, z, h, wide, 5, 15] for x, z, h, wide in u['trees']]
    return stay

def shapes(u):
    """The hollow, everything as low as it, and the deck around and above"""
    if u.get('base'): return dict(deck=Polygon(u['poly']))
    hole = Polygon(u['open']); axis = LineString(flat(u['axis'])); way = axis.buffer(u['half'] + .2, cap_style=2, join_style=2); front = LineString(flat(u['front']))
    a, b = u['axis'][0], u['axis'][1]; l = math.dist(a[:2], b[:2]); ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l      # into the tunnel
    sweep = lambda r: unary_union([Polygon([p, q, (q[0] + ux * r, q[1] + uz * r), (p[0] + ux * r, p[1] + uz * r)]).buffer(.01) for p, q in zip(front.coords, front.coords[1:])])
    before = sweep(-40); behind = sweep(ROOM)
    deck = unary_union([unary_union([hole, way]).buffer(ROOM, quad_segs=4), behind]).buffer(3, quad_segs=3).buffer(-4, quad_segs=3).buffer(1, quad_segs=3).union(behind).difference(before).difference(hole)
    deck = max(getattr(deck, 'geoms', [deck]), key=lambda q: q.area); deck = Polygon(deck.exterior, [i.coords for i in deck.interiors if Polygon(i).area > 30])
    return dict(hole=hole, low=unary_union([hole, way]), deck=deck, before=before, front=front)

def surfaces(u, k):
    """What one rides and walks on in the hollow: concrete before the tunnel's mouth and the stairs, asphalt up the ramp, lawn everywhere else"""
    hole, island = k['hole'], Polygon(u['island']); m = u['axis'][-1]; ramp = LineString(flat(cut(u['ramp'], u['up'] + 2)[0]))
    tar = ramp.buffer(u['wide'] / 2 + .1).union(substring(ramp, 20, ramp.length).buffer(3.4)).intersection(hole).difference(island)
    floor = unary_union([Point(m[:2]).buffer(7)] + [LineString([a, b]).buffer(2.4) for a, b, *_ in [*u['stairs'], u['landing']]]).intersection(hole).difference(tar)
    lawn = hole.difference(floor).difference(tar); lawn = unary_union([q for q in getattr(lawn.buffer(-.45).buffer(.45), 'geoms', [lawn.buffer(-.45).buffer(.45)]) if q.area > 6]).intersection(lawn)      # no slivers of grass at the foot of a wall
    return hole.difference(tar).difference(lawn), tar, lawn

def nodes(u, k, cache, bounds, terrain, streets, zero):
    """[x, z, how low the ground is there or None, how high the deck or None], for every corner of the ride's grid that the hollow changes. Heights as the ride counts them, zero metres above H0"""
    X0, Z0, X1, Z1 = bounds; g = np.memmap(os.path.join(cache, 'wide/ground.i16'), '<i2', 'r', shape=(int(Z1 - Z0), int(X1 - X0)))
    def survey(x, z):
        a, b = x - X0 - .5, z - Z0 - .5; c, r = int(a), int(b); a -= c; b -= r; q = g[r:r + 2, c:c + 2] / 100.; return float((q[0, 0] * (1 - a) + q[0, 1] * a) * (1 - b) + (q[1, 0] * (1 - a) + q[1, 1] * a) * b)
    raw = open(terrain, 'rb').read(24); gx, gz, cell = (float(v) for v in (lambda q: (q[1], q[2], q[0]))(np.frombuffer(raw, '<f4', 4, 8)))
    if u.get('base'):     # one height above; below, along the passage, the survey's ground (in the ride the tracks would level it), and nothing changes elsewhere
        way = LineString(u['path']); out = []; x0, z0, x1, z1 = k['deck'].buffer(8).bounds
        for c in range(math.ceil((x0 - gx) / cell), int((x1 - gx) / cell) + 1):
            for r in range(math.ceil((z0 - gz) / cell), int((z1 - gz) / cell) + 1):
                x, z = gx + c * cell, gz + r * cell; p = Point(x, z)
                if k['deck'].distance(p) < NEAR: q = way.interpolate(way.project(p)); out.append([x, z, round(survey(q.x, q.y) - zero, 3) if way.distance(p) < u['half'] + 5.7 else None, round(u['top'] - zero, 3), 1])
        return out
    ramp, leg = cut(u['ramp'], u['up'] + 2)[0], cut(u['ramp'], u['up'])[1]; deck, low, front = k['deck'], k['low'], k['front']; edge = unary_union([k['hole'], k['before']])
    x0, z0, x1, z1 = deck.buffer(8).bounds; good = [(x, z, survey(x, z)) for x in np.arange(math.floor(x0), x1) for z in np.arange(math.floor(z0), z1) for p in [Point(x, z)] if deck.contains(p) and edge.distance(p) > 1.6]; G = np.array(good)
    wall = substring(front, 4, front.length - 4); out = []
    for c in range(math.ceil((x0 - gx) / cell), int((x1 - gx) / cell) + 1):
        for r in range(math.ceil((z0 - gz) / cell), int((z1 - gz) / cell) + 1):
            x, z = gx + c * cell, gz + r * cell; p = Point(x, z); under = over = None; ahead = k['before'].contains(p)
            if low.distance(p) < NEAR or wall.distance(p) < (2.5 if ahead else NEAR):
                best = min((lambda q, h: (max(0, q[0] - h), q[1]))(height(l, p), h) for l, h in ((u['axis'], u['half']), (ramp, u['wide'] / 2), (u['front'], 0)) ); under = best[1]
                if k['hole'].contains(p) and height(ramp, p)[0] > 4.5 and height(u['axis'], p)[0] > 5: under = min(max(survey(x, z), under - .1), under + 1.6)      # the lawn in the middle, the bank between the walls
            if deck.distance(p) < 6.9 and not any(l.distance(p) < h for l, h in streets):
                d, y = height(leg, p)
                if d < 4.3: over = y
                elif deck.contains(p) and edge.distance(p) > 2: over = float(np.mean([survey(x + a, z + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]))
                else: w = 1 / (np.hypot(G[:, 0] - x, G[:, 1] - z) + .3) ** 4; over = float((G[:, 2] * w).sum() / w.sum())
                if not deck.contains(p) and edge.distance(p) > 3: over = None      # (beyond the deck's outer edge both levels are the ground)
            if under is not None or over is not None: out.append([x, z, None if under is None else round(under - zero, 3), None if over is None else round(over - zero, 3)])
    return out

def mound(m, terrain, zero):
    """[x, z, height, None] for every corner of the ride's grid on raised ground (MOUNDS in js/underpass.js)"""
    raw = open(terrain, 'rb').read(24); cell, gx, gz = (float(v) for v in np.frombuffer(raw, '<f4', 4, 8)[:3]); fill = Polygon(m['fill']); land = unary_union([LineString(flat(l)).buffer(m['reach']) for l in m['lines']] + [fill]); x0, z0, x1, z1 = land.bounds; out = []
    for c in range(math.ceil((x0 - gx) / cell), int((x1 - gx) / cell) + 1):
        for r in range(math.ceil((z0 - gz) / cell), int((z1 - gz) / cell) + 1):
            x, z = gx + c * cell, gz + r * cell; p = Point(x, z)
            if not land.contains(p): continue
            q = [height(l, p) for l in m['lines']]; w = [1 / (e + .3) ** 2 for e, _ in q]; out.append([x, z, round(sum(a * y for a, (_, y) in zip(w, q)) / sum(w) - zero, 3), None])
    return out

def marks(u):
    """For the ride: where one can pass below the deck's edge, and where its edge has neither curb nor railing (the model brings its own): [x, z, radius]"""
    if u.get('base'): return dict(own=1, mouths=[[*m, u['half'] + .3] for m in u['mouths']], bare=[])
    a, m = u['axis'][0], u['axis'][-1]; f = LineString(flat(u['front'])); n = math.ceil(f.length / 3)
    return dict(mouths=[[a[0], a[1], u['half'] + .02], [m[0], m[1], u['half'] + .02]], bare=[[*map(lambda v: round(v, 1), f.interpolate(i / n, normalized=True).coords[0]), 2.2] for i in range(n + 1)])
