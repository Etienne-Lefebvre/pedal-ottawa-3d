"""Sports fields, playgrounds and open roofs, for build_map.py. Where they are, their outline and their sport come from OpenStreetMap; the lines have the sizes the rules of each sport give. Drawn by src/road/play.js.

A court is one line [x, z, x, z] down its middle, from end to end, and three numbers: its kind (KINDS), its width in decimetres, and one more, see below. A playground and a roof are their outline; 'posts' are the feet of a roof's posts."""
import math, re
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

KINDS = ['', 'tennis', 'pickleball', 'basketball', 'halfcourt', 'soccer', 'football', 'baseball', 'volleyball', 'playground', 'roof', 'badminton', 'posts',
    'hydrant', 'flagpole', 'postbox', 'mailboxes', 'board', 'liftgate', 'charger', 'pool', 'splash', 'flowers', 'fountain', 'bleachers', 'figure', 'bust', 'cross', 'slab', 'boulder', 'hump', 'dock', 'boat', 'floodlight', 'mast', 'chimney']; K = {k: i for i, k in enumerate(KINDS)}
SAND = re.compile('sand|gravel|dirt|earth|ground')

def box_of(g):
    """The middle, the long axis, the length and the width of the smallest rectangle round a shape, and how much of it the shape fills"""
    r = g.minimum_rotated_rectangle
    if r.geom_type != 'Polygon': return None
    c = np.asarray(r.exterior.coords)[:4]; a, b = c[1] - c[0], c[2] - c[1]; la, lb = np.hypot(*a), np.hypot(*b)
    if min(la, lb) < 1: return None
    u, L, W = (a / la, la, lb) if la >= lb else (b / lb, lb, la); return c.mean(0), u, L, W, g.area / (L * W)

def home_plate(g):
    """A baseball field is a fan: where its two longest straight sides meet at about a right angle is the home plate. [the corner, the way to second base, how far the shorter side goes]"""
    p = np.asarray(g.simplify(1.2).exterior.coords)[:-1]; n = len(p); best = None
    for i in range(n):
        a, b = p[i - 1] - p[i], p[(i + 1) % n] - p[i]; la, lb = np.hypot(*a), np.hypot(*b); turn = math.degrees(math.acos(max(-1, min(1, float(a @ b) / (la * lb or 1)))))
        if 74 < turn < 108 and (best is None or min(la, lb) > best[2]): m = a / la + b / lb; best = p[i], m / np.hypot(*m), min(la, lb)
    return best if best and best[2] > 14 else None

def sandy(p):
    """whether a whole pitch is sand or gravel: not a baseball field, where only the infield is"""
    return p['kind'] == 'pitch' and bool(SAND.search(p['surface'])) and not re.search('baseball|softball', p['sport'])

def feet(g, fuel, taken):
    """Where a roof's posts stand: over gas pumps in a row down its middle, otherwise along its edge, and never on a street or a path. How many there are is assumed."""
    b = box_of(g)
    if b is None: return []
    c, u, L, W, _ = b; v = np.array([-u[1], u[0]])
    if fuel: n = max(2, round((L - 5) / 8) + 1); rows = [-W / 4, W / 4] if W > 15 else [0]; return [tuple(c + u * (L - 5) * (i / (n - 1) - .5) + v * r) for r in rows for i in range(n) if g.contains(Point(c + u * (L - 5) * (i / (n - 1) - .5) + v * r))]
    q = g.buffer(-(.35 if W < 5 else .7)); q = max(getattr(q, 'geoms', [q]), key=lambda h: h.area, default=q)
    if q.is_empty: return []
    r = np.asarray(q.simplify(.3).exterior.coords); out = []
    for a, e in zip(r, r[1:]): n = max(1, round(math.dist(a, e) / 7)); out += [tuple(a + (e - a) * i / n) for i in range(n)]
    return [p for p in out if not taken(Point(p))]

def fields(parks, roofs, area, above, taken, houses, shelters):
    """[(kind, points, width, more)], the bare ground of the baseball diamonds, and the high nets behind their home plates. above(shape): how high something stands over the ground there; taken(point): whether a street or a path is there; houses: an STRtree; shelters: bus stops that already get one."""
    out, dirt, nets, left = [], [], [], 0
    for p in parks:
        g = Polygon(p['ring'], p['holes'])
        if not g.is_valid: g = g.buffer(0)
        if g.geom_type != 'Polygon' or g.is_empty or not area.contains(g): continue
        if p['kind'] == 'playground': out.append(('playground', list(g.simplify(.3).exterior.coords)[:-1], 0, 0)); continue
        if p['kind'] != 'pitch': continue
        b = box_of(g); sport = p['sport'].split(';'); has = lambda *k: any(q in k for q in sport)
        if b is None: continue
        c, u, L, W, full = b; v = np.array([-u[1], u[0]]); court = lambda kind, m, d, l, w, more=0: out.append((kind, [tuple(m - d * l / 2), tuple(m + d * l / 2)], w, more))
        if has('baseball', 'softball'):
            h = home_plate(g)
            if h is None: left += 1; continue
            q, d, side = h; far = max(math.dist(q, e) for e in g.exterior.coords); base = 27.43 if far > 82 else 18.29 if side > 20 else 15; k = base / 18.29; mid = q + d * 14 * k; wedge = Polygon([q - d * 2.5, *(q + 4 * base * np.array([d[0] * math.cos(t) - d[1] * math.sin(t), d[0] * math.sin(t) + d[1] * math.cos(t)]) for t in np.linspace(-.86, .86, 9))])
            dirt.append(unary_union([Point(mid).buffer(18.3 * k).intersection(wedge), Point(q).buffer(4)]).intersection(g.buffer(2.5))); out.append(('baseball', [tuple(q), tuple(q + d * base * math.sqrt(2))], base, 0)); s = np.array([-d[1], d[0]]); e = q - d * 5
            nets.append((4.8, LineString([e - s * 7 + d * 6, e - s * 2.8, e + s * 2.8, e + s * 7 + d * 6])))
        elif has('tennis', 'pickleball', 'badminton', 'volleyball', 'beachvolleyball'):
            kind = 'tennis' if has('tennis') else 'pickleball' if has('pickleball') else 'badminton' if has('badminton') else 'volleyball'; l, w, l1, w1 = dict(tennis=(23.77, 10.97, 32, 14.6), pickleball=(13.41, 6.1, 16.4, 8.6), badminton=(13.4, 6.1, 16, 8), volleyball=(16, 8, 20.5, 12))[kind]
            if full < .8 or L < l * .8 or W < w * .8: left += 1; continue
            more = (2 if p['surface'] == 'clay' else 1 if p['surface'] == 'acrylic' else 0) if kind == 'tennis' else 1 if p['surface'] == 'acrylic' else 3 if 'sand' in p['surface'] else 0
            # several courts are often drawn as one outline: as many as fit, side by side
            ways = [(max(1, int(L // a)), max(1, int(W // b_)), d) for a, b_, d in ((l1, w1, u), (w1, l1, v)) if L >= (l if d is u else w) * .8 and W >= (w if d is u else l) * .8]; n, m, d = max(ways, key=lambda q: (q[0] * q[1], q[2] is u))
            for i in range(n):
                for j in range(m): court(kind, c + u * L * ((i + .5) / n - .5) + v * W * ((j + .5) / m - .5), d, l, w, more)
        elif has('basketball'):
            if full < .75 or W < 7 or L > 70: left += 1; continue
            if L > 40 and W > 24 and L * W > 900: n = 2; court('basketball', c - u * L / 4, v, min(W - 1, 28.7), min(L / 2 - 2, 15.2)); court('basketball', c + u * L / 4, v, min(W - 1, 28.7), min(L / 2 - 2, 15.2))
            elif L >= 19.5 and L > 1.25 * W: court('basketball', c, u, min(L - .6, 28.7), min(W - .6, 15.2))
            else: court('halfcourt', c, u, min(L - .6, 14.3), min(W - .6, 15.2))
        elif has('soccer', 'multi', 'american_football', 'canadian_football', 'ultimate', 'field_hockey', 'rugby') and full > .8 and L > 24 and W > 14:
            if has('american_football', 'canadian_football') and L > 90: court('football', c, u, L, W, 1 if 'soccer' in sport else 0)
            elif has('soccer') or 'canadian_football' in sport or 'american_football' in sport: court('soccer', c, u, L, W, 1 if 'turf' in p['surface'] else 0)
        else: left += 1
    n = kept = 0
    for r in roofs:
        g = Polygon(r['ring'])
        if not g.is_valid or g.area < 5 or not area.contains(g): continue
        if sum(houses.geometries[i].intersection(g).area for i in houses.query(g)) > .3 * g.area or r['use'] != 'glass' and g.area < 30 and any(g.distance(Point(s)) < 9 for s in shelters): continue
        h = above(g)
        if h is None: h = 4.6 if r['use'] == 'fuel' else 2.9
        else: n += 1
        h = min(14, max(2.5, h)); kept += 1; out.append(('roof', list(shapely.geometry.polygon.orient(g.simplify(.15)).exterior.coords)[:-1], h, 1 if r['use'] == 'fuel' else 2 if r['use'] == 'glass' else 0)); p = feet(g, r['use'] == 'fuel', taken) if r['use'] != 'glass' else []
        if len(p) > 1: out.append(('posts', p, h, 2 if r['use'] == 'fuel' else 1 if g.area > 60 else 0))
    return out, dirt, nets, dict(pitches_without_lines=left, roofs=kept, of_them_measured=n)


RINGS = {'pool', 'flowers', 'splash', 'bleachers'}
def things(details, area, line_at, street_at, houses, fuel, lake, tall, fields_at):
    """The small things of the streets and parks (gather.mjs, `details`) as lines for the ride. A thing that is one point becomes [x, z, x, z]: where it stands, and one metre towards the nearest street or path. line_at(point): that
    street or path as (line, half its width); street_at(x, z): (its direction, the middle of the street there, its width) for a hump. Things in the middle of a path step to its edge, those inside a building are left out.
    lake(shape): how much of a dock lies on water, and the level of that water; fields_at: the sports fields, which floodlights turn to; tall(point, r): how high the survey has something there. A dock that is a line has its width, a mast without a measured height is left out."""
    out, lost, moved, docks = [], 0, 0, []; courts = [np.mean(p, 0) for p in fields_at]
    for k, pts, a, b in details:
        q = Point(pts[0]) if len(pts) == 1 else LineString(pts).buffer(a / 2, cap_style=2, join_style=2) if k == 'dock' and a else Polygon(pts)
        if not q.is_valid or not area.contains(q): lost += 1; continue
        if k == 'dock':
            on, level = lake(q)
            if q.geom_type != 'Polygon' or on < .4 * q.area: lost += 1; continue
            q = shapely.geometry.polygon.orient(q.simplify(.08)); out.append((k, list(q.exterior.coords)[:-1], level + 100, 0)); docks.append((q, level + 100, b)); continue       # + 100: the ride reads whole numbers from 0 on
        if k in ('mast', 'chimney', 'floodlight'):
            r = max(.5, math.sqrt(q.area / math.pi)); c = q.centroid; h = tall(c, r + 1.5) or (15 if k == 'floodlight' else None)
            if h is None or k != 'mast' and any(houses.geometries[i].contains(c) for i in houses.query(c, 'intersects')): lost += 1; continue
            d = min(((m - np.array([c.x, c.y])) for m in courts), key=lambda v: np.hypot(*v), default=np.array([1., 0.])) if k == 'floodlight' else np.array([1., 0.]); d = d / (np.hypot(*d) or 1)
            out.append((k, [(c.x, c.y), (c.x + d[0], c.y + d[1])], min(h, 150), int(r * 100))); continue
        if q.geom_type == 'Polygon':
            if q.area < 2 or sum(houses.geometries[i].intersection(q).area for i in houses.query(q, 'intersects')) > .15 * q.area: lost += 1; continue
            out.append((k, list(shapely.geometry.polygon.orient(q.simplify(.08)).exterior.coords)[:-1], a, b)); continue
        if k == 'hump':
            at = street_at(q.x, q.y)
            if at is None: lost += 1; continue
            t, x, z, w = at; l = 2.6 if b == 2 else 2.1 if b == 0 else .3; c, s = math.cos(t) * l, math.sin(t) * l; out.append((k, [(x - c, z - s), (x + c, z + s)], w, b)); continue
        near = line_at(q); ux, uz = 1.0, 0.0
        if near:
            l, half = near; f = l.interpolate(l.project(q)); d = f.distance(q)
            if d < .05: g = l.interpolate(min(l.length, l.project(q) + .5)); h = l.interpolate(max(0, l.project(q) - .5)); n = math.hypot(g.x - h.x, g.y - h.y) or 1; ux, uz = (g.y - h.y) / n, -(g.x - h.x) / n
            else: ux, uz = (f.x - q.x) / d, (f.y - q.y) / d
            if d < half + .45 and k not in ('fountain', 'figure', 'bust', 'cross', 'slab'): q = Point(f.x - ux * (half + .6), f.y - uz * (half + .6)); moved += 1
        if any(houses.geometries[i].contains(q) for i in houses.query(q, 'intersects')) or any(g.buffer(1).contains(q) for g in fuel): lost += 1; continue
        out.append((k, [(q.x, q.y), (q.x + ux, q.y + uz)], a, b))
    # boats, with their stern away from the dock: wherever there is water enough, and a third of the places empty
    all_, taken = unary_union([q for q, _, _ in docks]).buffer(.15), []
    for q, level, b in docks:
        if not b: continue
        c = np.asarray(q.exterior.coords); long, wide, every = (5.6, 2.1, 3.1) if b == 1 else (4.8, .9, 1.5)
        for a, e in zip(c, c[1:]):
            L = math.dist(a, e)
            if L < 6: continue
            u = (e - a) / L; v = np.array([u[1], -u[0]])       # the outline runs so that the water lies on this side
            if q.contains(Point((a + e) / 2 + v * .05)): v = -v
            for i in range(int(L // every)):
                m = a + u * every * (i + .5); bow, stern = m + v * .35, m + v * (.35 + long); boat = LineString([bow, stern]).buffer(wide / 2, cap_style=2); n = int(abs(m[0] * 7.3 + m[1] * 3.1) * 10) % 97
                if n < 34 or boat.intersects(all_) or lake(boat)[0] < .995 * boat.area or any(boat.intersects(t) for t in taken): continue
                taken.append(boat.buffer(.25)); out.append(('boat', [tuple(stern), tuple(bow)], level, (b - 1) * 8 + n % 5))
    return out, lost, moved
