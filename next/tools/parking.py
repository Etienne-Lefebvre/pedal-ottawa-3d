# Where cars stand: in the parking lots that OpenStreetMap maps, in stalls along their aisles, and at the curb of the few streets it says so of. Nothing else:
# there is no data on where people park in the other streets. How many stalls are taken is an assumption (parking.js).
import math
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
DEEP, WIDE, AISLE = 5.0, 2.7, 6.0      # metres: a stall, and the way between two rows

def lines(g): return [q for p in (g.geoms if hasattr(g, 'geoms') else [g]) for q in ([p] if p.geom_type == 'LineString' else [])]
def stall(x, z, a, deep=DEEP, wide=WIDE):     # a: the way the car points
    c, s = math.cos(a), math.sin(a); u, v = deep / 2, wide / 2; return Polygon([(x + c * i * u - s * j * v, z + s * i * u + c * j * v) for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1))])

def stalls(lots, ways, obstacles):
    """[x, z, the way a car points, 1 where the stall is at the curb of a street]"""
    tree = STRtree(obstacles); drive = [w for w in ways if w['line'] is not None and w['on'] and not w['up'] and w['kind'] in ('service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street')]; dtree = STRtree([w['line'] for w in drive]); out = []
    for ring, side in lots:
        if ring.is_empty or ring.area < 12: continue
        free = ring.buffer(.35, join_style=2); hit = [obstacles[i] for i in tree.query(free)]; near = [drive[i] for i in dtree.query(ring.buffer(1))]
        free = free.difference(unary_union(hit)) if hit else free; taken = []
        lanes = [] if side else [w for w in near if w['line'].intersection(ring).length > 4]
        if not side: free = free.difference(unary_union([w['line'].buffer(2.7, cap_style=2) for w in lanes])) if lanes else free
        else: free = free.difference(unary_union([w['line'].buffer(1.6, cap_style=2) for w in near])) if near else free
        def put(x, z, a, deep=DEEP, wide=WIDE, tight=.12):
            q = stall(x, z, a, deep - tight, wide - tight)
            if not free.contains(q) or any(q.intersects(t) for t in taken): return False
            taken.append(q); out.append((x, z, a, 1 if side else 0)); return True
        for w in lanes:         # stalls on both sides of every aisle
            for l in lines(w['line'].intersection(ring.buffer(1))):
                for s in (1, -1):
                    d = 1.4
                    while d < l.length - 1:
                        p, q = l.interpolate(d), l.interpolate(min(l.length, d + .5)); a = math.atan2(q.y - p.y, q.x - p.x); off = 3 + DEEP / 2
                        d += WIDE if put(p.x - math.sin(a) * off * s, p.y + math.cos(a) * off * s, a + s * math.pi / 2) else .45
        r = ring.minimum_rotated_rectangle; c = list(r.exterior.coords)
        if len(c) < 4: continue
        e = [(math.dist(c[i], c[i + 1]), i) for i in (0, 1)]; long, i = max(e); short = min(e)[0]; a = math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]); ox, oz = c[i]; ux, uz = math.cos(a), math.sin(a); m = c[(i + 2) % 4]; vx, vz = -uz, ux
        if (m[0] - ox) * vx + (m[1] - oz) * vz < 0: vx, vz = -vx, -vz
        if short < 3.6: rows = [(short / 2, a, 6.2, 5.6, 2.1)]      # in line with the curb
        elif lanes: rows = []
        else:           # no aisle on the map: rows across the lot, an aisle between two of them
            rows, v = [], DEEP / 2 + .1
            while v + DEEP / 2 <= short + .5: rows.append((v, a + math.pi / 2, WIDE, DEEP, WIDE)); v += AISLE + DEEP if len(rows) % 2 else DEEP
        for v, yaw, step, deep, wide in rows:
            d = step / 2
            while d < long - step / 2 + .2: d += step if put(ox + ux * d + vx * v, oz + uz * d + vz * v, yaw, deep, wide) else .5
    return out

MOUTH = 1.4     # metres left free on each side of a path that comes out onto the street
def mouths(l, half, paths, ptree):
    """Where paths and crossings reach a street or cross it: from, to, in metres along it. A path beside the street that never touches it has no mouth."""
    out = []; core, reach = l.buffer(.6), l.buffer(half + .5, cap_style=2)
    for i in ptree.query(core, 'intersects'):
        p, w = paths[i]
        for q in lines(p.intersection(reach)):
            if q.length < .5 or not q.intersects(core): continue
            at = [l.project(Point(c)) for c in q.coords]; a, b = min(at), max(at)
            if b - a < 25: out.append((a - max(w / 2, .75) - MOUTH, b + max(w / 2, .75) + MOUTH))
    return out
def curbs(edges, dl, sides, keep_off, busy, paths=()):
    """Rows at the curb: [street, 1 right or -1 left of it as it is drawn, from, to]. sides: per street what the map says of its left and right side. paths: [line, width] of what walkers and bikes use: nobody parks across it."""
    rows = []; tree = STRtree([Point(*p) for p, _ in keep_off]) if keep_off else None; ptree = STRtree([p for p, _ in paths])
    for e, (l, both) in enumerate(zip(dl, sides)):
        for sd, on in ((-1, both[0]), (1, both[1])):
            if not on: continue
            half = edges[e][5] / 20; lo, hi = (8 if busy[edges[e][0]] > 2 else .5), l.length - (8 if busy[edges[e][1]] > 2 else .5); cut = []
            for i in tree.query(l.buffer(half + 6)) if tree else []:
                p, r = keep_off[i]; q = Point(*p)
                if q.distance(l) < half + 6: s = l.project(q); cut.append((s - r, s + r))
            if paths: cut += mouths(l, half, paths, ptree)
            at = lo
            for a, b in sorted(cut) + [(hi, hi)]:
                if min(a, hi) - at > 6: rows.append((e, sd, round(at, 1), round(min(a, hi), 1)))
                at = max(at, b)
    return rows
