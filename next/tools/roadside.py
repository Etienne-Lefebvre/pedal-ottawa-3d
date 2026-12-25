"""What stands along the streets and paths for the people on them: railings, fences, walls and hedges, and which kind of lamp each mapped lamp is.
Where they are is mapped (tools/fetch-wide-osm.mjs, "bike"). Here they are put where they can stand: a railing of the canal on the edge of its wall, a fence off the asphalt of a path,
with an opening wherever a way goes through."""
import math, re
import numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely.ops import nearest_points, unary_union
from shapely.strtree import STRtree

KINDS = ['canal', 'rail', 'mesh', 'wood', 'guard', 'wall', 'stone', 'retaining', 'hedge', 'bars']      # (BARRIERS in tools/bike-facts.mjs; next/src/road/fences.js draws them)
CANAL = re.compile("Rideau Canal|Dow's Lake|Patterson"); COPING, REACH, HIGH = .4, 4.5, 1.08      # metres from the water to the middle of its railing (photos: on a concrete edge about half a metre wide), how far off the mapped line may be, and how high the railing is

def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def dense(l, step):
    """the corners of a line, and a point every few metres between them"""
    c = np.asarray(l.coords); out = [c[0]]
    for a, b in zip(c[:-1], c[1:]):
        n = max(1, int(math.ceil(np.hypot(*(b - a)) / step))); out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return np.array(out)

def fences(barriers, canal, below, streets, paths, houses, water, area):
    """[(kind, height in metres, line)]. canal: its water; below: the decks of the bridges; streets, paths: (line, half its width)"""
    out = []; moved = 0; cutaway = 0.0; shore = canal.boundary.buffer(REACH, quad_segs=2) if not canal.is_empty else canal; edge = canal.buffer(COPING, join_style=1, quad_segs=2).boundary; shapely.prepare(shore); shapely.prepare(area); shapely.prepare(canal)
    st, pt, ht = STRtree([l for l, _ in streets]), STRtree([l for l, _ in paths]), STRtree(houses)
    for b in barriers:
        l = LineString(b['p'])
        if l.length < 1 or not area.intersects(l): continue
        l = l.intersection(area) if not area.contains(l) else l; todo = []
        for l in lines(l):
            # Along the canal the railing is mapped as a fence, without its kind. Photos show the same one everywhere: three pipes between concrete posts, right at the water
            along = l.intersection(shore).length if b['k'] in ('mesh', 'rail') and not b['said'] or b['k'] == 'rail' else 0
            if along > .5 * l.length: todo.append(('canal', l))
            elif along > 25: todo += [('canal', q) for q in lines(l.intersection(shore)) if q.length > 6] + [(b['k'], q) for q in lines(l.difference(shore)) if q.length > 2]
            else: todo.append((b['k'], l))
        for k, l in todo:
            c = dense(l, 3 if k == 'canal' else 4); new = c.copy()
            for i, p in enumerate(c):
                q = Point(*p)
                if k == 'canal':
                    e = edge.interpolate(edge.project(q)) if edge.geom_type == 'LineString' else nearest_points(edge, q)[0]
                    if e.distance(q) < REACH: new[i] = e.x, e.y; continue
                # a mapped line and a mapped path are both a metre off now and then: what runs along on the asphalt steps to its edge
                j = pt.query_nearest(q, max_distance=6, all_matches=False)
                if len(j):
                    pl, half = paths[int(j[0])]; e = pl.interpolate(pl.project(q)); r = e.distance(q)
                    if .25 < r < half + .3: new[i] = e.x + (q.x - e.x) * (half + .3) / r, e.y + (q.y - e.y) * (half + .3) / r; moved += 1
            m = LineString(new)
            if k == 'canal':      # no hooks where the edge has a corner the mapped line doesn't have
                keep = [0]
                for i in range(1, len(new)):
                    if np.hypot(*(new[i] - new[keep[-1]])) > .3: keep.append(i)
                m = LineString(new[keep]) if len(keep) > 1 else None
            if m is None or m.length < .8: continue
            l = m.simplify(.06); full = l.length; cut = []
            for j in pt.query(l):
                pl, half = paths[j]
                if pl.intersects(l): cut.append(pl.buffer(half + .35, cap_style=2))
            for j in st.query(l.buffer(9)):
                sl, half = streets[j]; q = sl.buffer(half + (.3 if sl.intersects(l) else -.1), cap_style=2)
                if q.intersects(l): cut.append(q)
            cut += [houses[j] for j in ht.query(l)]
            if k != 'canal': cut += [below.buffer(.5)] if below.intersects(l) else []; cut += [water.buffer(-1)] if k in ('mesh', 'wood', 'hedge') and water.intersects(l) else []
            for q in lines(l.difference(unary_union(cut)) if cut else l):
                if q.length > (.8 if k in ('hedge', 'wood') else 1.5): out.append((k, HIGH if k == 'canal' else b['h'], q)); cutaway -= q.length
            cutaway += full
    return out, moved, cutaway

LAMPS = dict(street=0, path=1, wall=3, canal=4, black=5, four=6, five=7, double=8)
def lamp(mount, h, arms, street, path, canal, gatineau):
    """Which lamp the ride puts up, and its height in decimetres (0: not known). street, path: how far their edges are, in metres; canal: how far its water is.
    The canal's have a globe on a concrete post, those along Gatineau's paths a globe on a black one, the ones of Confederation Boulevard four or five globes (photos in tools/data/landmark-photos.md)."""
    low = 0 < h <= 6 or h <= 0 and mount != 'bent_mast' and (street > 6 or path < 3 < street or mount == 'straight_mast')
    if mount == 'wall': k = 'wall'
    elif arms >= 3 and h <= 7: k = 'five' if arms >= 5 else 'four'
    elif arms == 2 and (h >= 8 or h <= 0 and mount == 'bent_mast'): k = 'double'
    elif mount == 'bent_mast' and not 0 < h <= 5 or not low: k = 'street'
    elif canal < 16 and h <= 5: k = 'canal'
    elif gatineau and path < 5 and h <= 5: k = 'black'
    else: k = 'path'
    return LAMPS[k] + 10 * int(round(h * 10))
