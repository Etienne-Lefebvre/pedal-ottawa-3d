"""Ottawa's streets, sidewalks, lawns, water and buildings as the compact world files the engine reads.
Adapted from tools/build_map.py of Boris Bikes (MIT, (c) 2026 Terminum Labs, see next/LICENSE-boris-bikes). What is new is where everything comes from
(next/tools/gather.mjs), widths and sidewalks that were surveyed, and nothing that is not mapped.
usage: .venv/Scripts/python.exe next/tools/build_map.py      reads tools/data/cache/next/ottawa.json, writes next/data/{ground,buildings,streets}.json
With OTTAWA_MAP=wide: the whole map, from tools/data/cache/wide/ottawa.json to tools/data/cache/wide/built/{ground,buildings,streets}.bin (then next/tools/split.mjs)
World axes: x = metres east, z = metres south of Laurier and Elgin. Heights in these files are above the street, but water levels and building bases are above H0.
"""
import json, math, os, re, sys, time
from collections import Counter, defaultdict
from multiprocessing import Pool
import numpy as np, shapely
from shapely.geometry import LineString, MultiLineString, MultiPoint, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
import mapbox_earcut as earcut
import fields, highway, parking, pathways, roadside, underpass      # next/tools/fields.py, highway.py, parking.py, pathways.py, roadside.py, underpass.py

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); CACHE = os.environ.get('OTTAWA_CACHE') or os.path.join(ROOT, 'tools/data/cache'); WIDE = os.environ.get('OTTAWA_MAP') != 'small'
SRC = os.path.join(CACHE, 'wide/ottawa.json' if WIDE else 'next/ottawa.json'); OUT = os.path.join(CACHE, 'wide/built' if WIDE else 'next/built'); TERRAIN = os.path.join(CACHE, 'wide/terrain.bin') if WIDE else os.path.join(ROOT, 'data/ottawa-terrain.bin')
PAST = 250      # the city goes on this far past the outline of the whole map, metres (MARGIN in tools/sources.mjs is a little more)
TILE, T0 = 256.0, time.time(); sys.stdout.reconfigure(encoding='utf-8', errors='replace')      # (names such as Kichi Zībī)
def log(*a): print('%5.1fs' % (time.time() - T0), *a, flush=True)
RANK = {k: i for i, k in enumerate(['motorway', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'cycleway', 'footway', 'path'])}; DRIVES = {k for k, r in RANK.items() if r <= 7}
PLANTED = {'w103438401'}   # the War Museum: grass grows on its roof, which rises out of the ground (warmuseum.ca, fact sheet "1 Vimy Place")
DWELL = {'house', 'detached', 'semidetached_house', 'terrace', 'residential', 'residence', 'apartments', 'bungalow', 'duplex'}
HARD = re.compile(r'^(paving_stones|concrete|asphalt|sett|paved|acrylic|tartan)')
LOOSE = re.compile(r'^(gravel|fine_gravel|dirt|ground|unpaved|compacted|woodchips|earth|mud|sand|grass)')

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [g]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def poly(ring, holes=()):
    p = Polygon(ring, [h for h in holes if len(h) > 2]); return p if p.is_valid else p.buffer(0)

# ---------------------------------------------------------------- tile worker (as in the original, with real sidewalks and yards)
G = {}
def init(d): G.update(d)
def tri(g, ox, oz):
    vs, ix, base = [], [], 0
    for p in polys(g):
        if p.area < .02: continue
        rings = [np.asarray(p.exterior.coords)[:-1, :2]] + [np.asarray(i.coords)[:-1, :2] for i in p.interiors]; v = np.concatenate(rings)
        t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32))
        if not len(t): continue
        t = np.asarray(t, np.uint32).reshape(-1, 3); a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); t[cr > 0] = t[cr > 0][:, ::-1]     # face up in a y-up, z-south frame
        vs.append(np.round((v - [ox, oz]) * 100 + 2000).clip(0, 65535).astype(np.uint16)); ix.append(t + base); base += len(v)
    if not vs: return np.zeros((0, 2), np.uint16), np.zeros(0, np.uint32)
    return np.concatenate(vs), np.concatenate(ix).ravel().astype(np.uint32)
def near(key, b): return G['here'][key]
GRID = [.01]
def clean(g):
    """snap to a 1 cm grid: keeps GEOS away from near-degenerate slivers"""
    g = shapely.set_precision(g if g.is_valid else shapely.make_valid(g), GRID[0]); p = polys(g)
    return Polygon() if not p else p[0] if len(p) == 1 else g if g.geom_type == 'MultiPolygon' else unary_union(p)
def buf(g, d, **k):
    for kw in (k, dict(join_style=1, quad_segs=2), dict(join_style=3)):
        try: return g.buffer(d, **kw)
        except shapely.errors.GEOSException: g = shapely.set_precision(g, .02)
    return unary_union([p.buffer(d, quad_segs=1) for p in polys(g)])
def bike_sides(w):
    """what a street leaves to bikes on its left and right, in tenths of a metre, and what is painted there: 0 nothing, 1 a lane along the street, 2 a lane against it, 3 and 4 arrows in the car lane"""
    out = [int(round(v * 10)) for v in w['bike']]
    for right, c in enumerate(w['cyc'] or '--'):
        along = (right or w['one']) == (not c.islower()); out.append(0 if c not in 'LlS' or (c != 'S' and out[right] < 8) else (1 if along else 2) + (2 if c == 'S' else 0))
    return out
GUARD = {'': 0, 'curb': 1, 'track': 2}      # what separates a lane in the street from the traffic: not known, a barrier on the street, or its own level beside it (the City's cycling network)
def played(s, d):
    """sports fields, playgrounds and open roofs: next/tools/fields.py"""
    s.polylines('court', [np.asarray(p, np.float32) for _, p, _, _ in d['play']]); s.add('courtat', [v for k, _, w, m in d['play'] for v in (fields.K[k], int(round(w * 10)), m)], np.uint16)
def cycling(s, d):
    """the bike paths and protected lanes, the curbs between those lanes and the traffic, and where bikes cross a street"""
    T = [w for w in d['ways'] if w['kind'] == 'cycleway' and w['on'] and w['line'].length > 4]; s.polylines('track', [np.asarray(w['p'], np.float32) for w in T]); s.add('trackat', [v for w in T for v in (int(round(w['w'] * 10)), w['one'], w['centre'], w['inStreet'], 1 if w['up'] else 0, GUARD[w['guard']], w['plow'])], np.uint8)
    s.polylines('snowed', d['snowed'])
    s.polylines('fence', [np.asarray(l.coords, np.float32) for _, _, l in d['fences']]); s.add('fenceat', [v for k, h, _ in d['fences'] for v in (roadside.KINDS.index(k), int(round(h * 10)))], np.uint8)
    # the lines on the highways: those of the 417 by next/tools/highway.py; Gatineau's are drawn along their middle as wide as they are
    M = list(d['road'].paint()) if d.get('road') else []
    for w in d['ways']:
        if w['kind'] != 'motorway' or not w['on'] or w.get('strip') is not None: continue
        for l in ([w['line']] if w['up'] else lines(w['line'].difference(d['below']))):
            if l.length < 8: continue
            half, n = w['w'] / 2 - .55, w['lanes'] or 1; lane = min(3.7, 2 * half / n)
            M += [(k, 1 if w['up'] else 0, np.asarray(q.coords)) for k, o in [(0, -half), (1, half)] + [(2, (i - n / 2) * lane) for i in range(1, n)] for q in (lines(l.offset_curve(o)) if abs(o) > .01 else [l]) if q.length > 1]
    s.polylines('hwy', [np.asarray(p, np.float32) for _, _, p in M]); s.add('hwyat', [v for k, up, _ in M for v in (k, up)], np.uint8)
    F = [w for w in d['ways'] if w['kind'] == 'steps' and w['on'] and not w['up'] and w['line'].length > .8]; along = [w for w in T if not w['inStreet'] and not w['up']]; atree = STRtree([w['line'] for w in along])
    def flight(l):      # stairs are mapped to the middle of the pathway they lead to: the first step is at its edge
        cut = [along[i]['line'].buffer(along[i]['w'] / 2 + .15, quad_segs=2) for i in atree.query(l.buffer(3))]; rest = max(lines(l.difference(unary_union(cut))), key=lambda q: q.length, default=l) if cut else l; return rest if rest.length > .5 * l.length and rest.length > .8 else l
    s.polylines('stair', [np.asarray(flight(w['line']).coords, np.float32) for w in F]); s.add('stairat', [v for w in F for v in (int(round(max(1.2, w['w']) * 10)), min(255, w['steps']), w['rail'])], np.uint8)
    K = [k for k in d['rails'] if not k['tunnel'] and not k['bridge']]; s.polylines('railway', [np.asarray(k['p'], np.float32) for k in K]); log('highway %d pieces, stairs %d (%d with their steps counted, %d with a handrail), rails %.0f m' % (len(M), len(F), sum(w['steps'] > 0 for w in F), sum(w['rail'] for w in F), sum(LineString(k['p']).length for k in K)))
    curbs, up = [], []       # up: 1 on a bridge, plus twice what separates the lane
    for w in T:
        for a, b, side in w['sep']:
            for l in lines(shapely.ops.substring(w['line'], a, b).offset_curve(side * (w['w'] / 2 + .22))): curbs.append(np.asarray(l.coords, np.float32)); up.append((1 if w['up'] else 0) + 2 * GUARD[w['guard']])
    s.polylines('sep', curbs); s.add('sepup', up, np.uint8); X = d['crossrides']; s.polylines('ride', [np.asarray(c['pts'], np.float32).reshape(-1, 2) for c in X]); s.add('rideat', [v for c in X for v in (int(round(c['width'] * 10)), 1 if c.get('dashes') else 0, 1 if c.get('centre') else 0, c.get('green', 0))], np.uint8)
    log('bike paths %.1f km, in the street %.1f km, curbs %.1f km, crossings %d' % (sum(w['line'].length for w in T) / 1000, sum(w['line'].length for w in T if w['inStreet']) / 1000, sum(float(np.hypot(*np.diff(c, axis=0).T).sum()) for c in curbs) / 1000, len(X)))
def split_walks(walk, trails):
    """The City outlines sidewalks and asphalt pathways alike. Where a pathway of asphalt runs along inside an outline, that part is asphalt; where it only crosses one, the sidewalk goes on."""
    along, wide = STRtree([l for l, _ in trails]), [l.buffer(h + 1.8, quad_segs=2) for l, h in trails]; stay, black = [], []
    for g in walk:
        close = [i for i in along.query(g.buffer(.5)) if wide[i].intersects(g)]; mine = []
        for p in polys(g.intersection(unary_union([wide[i] for i in close]))) if close else []:
            room = p.buffer(.5); run = sum(trails[i][0].intersection(room).length for i in close)      # metres of pathway inside this piece
            if (run > 9 or run > 2 and p.area > .7 * g.area) and p.buffer(-.6).area > .2 * p.area: mine.append(p)      # (a short outline that lies wholly under the pathway is a piece of it)
        if not mine: stay.append(g); continue
        m = unary_union(mine); rest = g.difference(m); thick = rest.buffer(-.45).buffer(.5).intersection(rest); black += polys(g.difference(thick)); stay += [p for p in polys(thick) if p.area > 1]
    done = STRtree(black) if black else None
    for l, h in trails:
        p = l.buffer(h, cap_style=1, quad_segs=2); hit = [black[i] for i in done.query(p.buffer(4)) if black[i].intersects(p.buffer(4))] if done is not None else []
        if hit:     # the City's outline shows it better: no second strip beside it
            u = unary_union(hit); p = p.difference(u); beside = p.intersection(u.buffer(4, quad_segs=2)); p = p.difference(u.buffer(4, quad_segs=2)).union(beside.buffer(-.62 * h).buffer(.62 * h + .03))
        black += [q for q in polys(p) if q.area > .3]
    return stay, black
def around(tx, tz): return box(tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE).buffer(12, join_style=2)
def tile(job):
    tx, tz = job; b = box(tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE); big = around(tx, tz); b = b.intersection(G['edge'])
    U = lambda k: clean(unary_union([g.intersection(big) for g in near(k, big)])) if G['here'][k] else Polygon()
    bld = U('bld'); water = U('water'); solid = clean(big.difference(water)); walk = U('walk')
    lot = U('lots').difference(walk).difference(bld.buffer(.5, join_style=2)); street = U('roads').difference(bld.buffer(.9, join_style=2)).union(U('passages')).union(U('corners').difference(walk))
    road = clean(street.union(lot).intersection(solid)); road = clean(buf(buf(buf(road, -.4, quad_segs=3), .9, quad_segs=3), -.5, quad_segs=3).simplify(.06))
    pav = clean(solid.difference(road)); pav = clean(buf(buf(pav, -.4, join_style=2), .4, join_style=2)).intersection(solid); road = clean(solid.difference(pav))     # no slivers of sidewalk too thin for a curb
    # (the paving around larger buildings is an assumption: it ends before a bank, whose squares of 4 m would leave a row of teeth of it)
    square = U('hard').difference(U('steep')); tar = U('tar').difference(walk).difference(U('paths')); hard = clean(unary_union([walk, U('paths'), square, tar, road.buffer(.35)])); loose = U('loose').difference(hard)
    park = U('grass').union(U('steep')).difference(square); town = U('town'); steep_ = U('steep'); town = town if steep_.is_empty else clean(town.difference(steep_.buffer(4.5, join_style=2))); yard = clean(solid.difference(park).difference(town)); grass = clean(park.union(yard).difference(hard).difference(loose).intersection(pav))
    grass = clean(buf(buf(grass, -.25, join_style=2), .25, join_style=2).simplify(.08)); grass = clean(grass.intersection(pav)); gravel = clean(clean(loose.intersection(pav)).difference(grass)); pave = clean(clean(pav.difference(grass)).difference(gravel)); trail = clean(clean(tar.difference(road.buffer(.35))).intersection(pave)); pave = clean(pav.difference(buf(clean(grass.union(gravel).union(trail)), -.1, join_style=2)))     # the paving reaches 10 cm under the edge of a lawn, which lies 2 cm higher: no gap to look through
    ox, oz = tx * TILE, tz * TILE; deck = U('decks').intersection(b); layers = dict(road=road, pave=pave, grass=grass, gravel=gravel, path=trail); cut = lambda gs: {k: tri(g, ox, oz) for k, g in gs.items()}
    if deck.is_empty: out = cut({k: g.intersection(b) for k, g in layers.items()}); under = over = None
    else:       # the ground beside a bridge, the ground below it (bare earth, no lawn), and the bridge itself
        out = cut({k: g.intersection(b).difference(deck) for k, g in layers.items()}); earth = clean(grass.union(gravel).union(pave.difference(U('paths').union(walk).union(square)))); low = dict(road=road, pave=clean(pave.difference(earth)), grass=Polygon(), gravel=earth, path=trail)
        low = {k: clean(g.intersection(deck)) for k, g in low.items()}; under = cut(low); street = clean(U('aloft').intersection(deck)); street = clean(buf(buf(street, .3, quad_segs=2), -.3, quad_segs=2).intersection(deck)); path = clean(U('asphalt').intersection(deck).difference(street))
        lawn = clean(buf(buf(clean(U('lids').intersection(deck).difference(street.buffer(.3)).difference(path).difference(U('lidwalk')).difference(town)), -.25, join_style=2), .25, join_style=2))      # over a tunnel the lawn goes on
        over = cut(dict(road=street, pave=clean(deck.difference(street).difference(path).difference(lawn if lawn.is_empty else buf(lawn, -.1, join_style=2))), grass=lawn, gravel=Polygon(), path=path)); rim = deck.boundary.buffer(.2)
        over = over, [np.asarray(l.coords, np.float32) for l in lines(street.boundary.difference(rim)) if l.length > .4] if not street.is_empty else []
    line = LineString() if road.is_empty else road.boundary.intersection(b); line = line if water.is_empty else line.difference(water.boundary.buffer(.3)); line = line.difference(G['edge'].boundary.buffer(.2))
    if under: under = under, [np.asarray(l.coords, np.float32) for l in lines(line.intersection(deck)) if l.length > .4]; line = line.difference(deck)
    kerb = [np.asarray(l.coords, np.float32) for l in lines(line) if l.length > .4]
    pts = []; rb = road.boundary if not road.is_empty else None; pr = shapely.prepared.prep(road); pb = shapely.prepared.prep(bld.buffer(.12)); ps = shapely.prepared.prep(solid)
    for i, (x, z, k) in G['here']['pts']:
        q = Point(x, z)
        if pr.contains(q):   # slide to the curb
            c = rb.interpolate(rb.project(q)); d = c.distance(q)
            if d < 9 and d > 1e-6: x, z = c.x + (c.x - x) / d * .55, c.y + (c.y - z) / d * .55
        q = Point(x, z)
        if ps.contains(q) and not pb.contains(q) and not pr.contains(q): pts.append((i, x, z))
    areas = {k: g.intersection(b).area for k, g in dict(road=road, pave=pave, grass=grass, gravel=gravel, path=trail).items()}
    return job, out, kerb, areas, pts, under, over
def safe_tile(work):
    import traceback
    job, G['here'] = work
    for grid in (.01, .02, .03, .05):       # a coarser snap settles the rare tile GEOS cannot close
        GRID[0] = grid
        try: return tile(job)
        except Exception: bad = traceback.format_exc()
        finally: GRID[0] = .01
    return job, bad

class Pack:
    def __init__(s): s.head, s.data, s.off = {}, [], 0
    def add(s, name, arr, dtype=None):
        arr = np.ascontiguousarray(np.asarray(arr, dtype) if dtype else arr); b = arr.tobytes(); pad = -len(b) % 8
        s.head[name] = [arr.dtype.name, s.off, int(arr.size)]; s.data.append(b + b'\0' * pad); s.off += len(b) + pad
    def polylines(s, name, ls, dtype=np.float32):
        s.add(name + '.at', np.cumsum([0] + [len(l) for l in ls]).astype(np.uint32)); s.add(name + '.xy', (np.concatenate(ls) if ls else np.zeros((0, 2))).astype(dtype).ravel())
    def save(s, name, extra=None):
        h = json.dumps(dict(sections=s.head, **(extra or {})), ensure_ascii=False, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 8) % 8)
        raw = b'LDN1' + len(h).to_bytes(4, 'little') + h + b''.join(s.data); path = os.path.join(OUT, name.replace('.json', '.pack')); os.makedirs(OUT, exist_ok=True); open(path, 'wb').write(raw); log(path, len(raw) // 1024, 'KB')
def mesh(g):
    v, t, n = [], [], 0
    for p in polys(g):
        r = [np.asarray(p.exterior.coords)[:-1]] + [np.asarray(q.coords)[:-1] for q in p.interiors]; vv = np.concatenate(r); ii = np.asarray(earcut.triangulate_float64(vv, np.cumsum([len(q) for q in r]).astype(np.uint32)), np.uint32).reshape(-1, 3)
        a, b, c = vv[ii[:, 0]], vv[ii[:, 1]], vv[ii[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); ii[cr > 0] = ii[cr > 0][:, ::-1]; v.append(vv); t.append(ii.ravel() + n); n += len(vv)
    return (np.concatenate(v).astype(np.float32), np.concatenate(t).astype(np.uint32)) if v else (np.zeros((0, 2), np.float32), np.zeros(0, np.uint32))

def levels(d, AREA):
    """The whole map's water: [(polygon, its level, or a function (x, z) -> level where it falls)]. The survey has every river and pond at the height of its surface."""
    x0, z0, x1, z1 = d['bounds']; W, H = int(x1 - x0), int(z1 - z0); ground = np.memmap(os.path.join(CACHE, 'wide/ground.i16'), '<i2', 'r', shape=(H, W)); chambers = [(poly(c['ring']), c['level']) for c in d['chambers']]; flight = unary_union([c for c, _ in chambers]); canal = chambers[0][1]
    out, falls = [], []; done = None
    for w in sorted(d['water'], key=lambda w: -poly(w['ring'], w['holes']).area):
        g = poly(w['ring'], w['holes']).intersection(AREA)
        if g.is_empty or g.area < 20: continue
        locks = g.intersection(flight).area > .5 * g.area; tr = STRtree([q for q, _ in out]) if out else None
        for i in tr.query(g) if tr else []: g = g.difference(out[i][0])
        if g.area < 20: continue
        if locks:
            for c, level in chambers:
                q = g.intersection(c)
                if q.area > 1: out.append((q, level))
            continue
        a, b, c, e = g.bounds; s = max(1.0, math.sqrt((c - a) * (e - b)) / 260); X, Z = np.meshgrid(np.arange(a + s / 2, c, s), np.arange(b + s / 2, e, s)); core = g.buffer(-1.5); core = core if core.area > .3 * g.area else g; on = shapely.contains_xy(core, X, Z); X, Z = X[on], Z[on]
        if not len(X): X, Z = np.array([g.representative_point().x]), np.array([g.representative_point().y])
        r, k = np.clip((Z - z0).astype(int), 0, H - 1), np.clip((X - x0).astype(int), 0, W - 1); h = ground[r, k] / 100 - d['zero']; lo, mid, hi = np.percentile(h, (4, 50, 96)); name = w['name'] or ''
        # from the Ottawa Locks to Hartwells the canal is one level. The survey was flown on different days: south of Pretoria Bridge it shows it a metre lower
        if abs(mid - canal) < 1.4 and re.search("Rideau Canal|Dow|Patterson", name): log('canal', name, 'at', round(float(mid), 2), 'from', round(float(lo), 2), 'to', round(float(hi), 2)); out.append((g, canal)); continue
        if hi - lo < .4 or g.area < 600: out.append((g, float(mid if g.area > 600 else np.percentile(h, 25)))); continue
        # it falls on its way: a level for every spot, the middle one of the survey's within 14 m
        cell = defaultdict(list)
        for x, z, v in zip(X, Z, h): cell[int(x // 14), int(z // 14)].append((x, z, v))
        cell = {k: np.array(v) for k, v in cell.items()}
        def level(x, z, cell=cell, mid=float(mid)):
            for r in (1, 2, 4, 8):
                q = [cell[i, j] for i in range(int(x // 14) - r, int(x // 14) + r + 1) for j in range(int(z // 14) - r, int(z // 14) + r + 1) if (i, j) in cell]
                if q: q = np.concatenate(q); dd = np.hypot(q[:, 0] - x, q[:, 1] - z); m = q[dd < max(14, dd.min() + 6)]; return float(np.median(m[:, 2]))
            return mid
        out.append((g, level)); falls.append('%s %.1f to %.1f' % (name or w['id'], lo, hi))
    log('water that falls:', ', '.join(falls)); return out
def level_mesh(g, level, step=24.0):
    """A polygon of falling water in squares, with the level of every corner"""
    vs, ts, ys, n, at = [], [], [], 0, {}
    x0, z0, x1, z1 = g.bounds; shapely.prepare(g)
    for i in range(int(x0 // step), int(x1 // step) + 1):
        for j in range(int(z0 // step), int(z1 // step) + 1):
            c = box(i * step, j * step, (i + 1) * step, (j + 1) * step)
            if not g.intersects(c): continue
            a, b = mesh(c if g.contains(c) else g.intersection(c))
            if not len(a): continue
            y = [at.setdefault((round(float(x), 1), round(float(z), 1)), None) or at.__setitem__((round(float(x), 1), round(float(z), 1)), level(float(x), float(z))) or at[round(float(x), 1), round(float(z), 1)] for x, z in a]
            vs.append(a); ts.append(b + n); ys.append(np.array(y, np.float32)); n += len(a)
    return np.concatenate(vs), np.concatenate(ts), np.concatenate(ys)
def steep(limit=.36, least=60):
    """Ground nobody paves: the cliffs of Parliament Hill and the banks of the canal, from the terrain grid (js/terrain-grid.js)."""
    raw = open(TERRAIN, 'rb').read(); cols, rows = np.frombuffer(raw, '<u2', 2, 4); cell, x0, z0, k = np.frombuffer(raw, '<f4', 4, 8); h = np.frombuffer(raw, '<i2', int(cols) * int(rows), 24).reshape(rows, cols) * k
    gz, gx = np.gradient(h, cell); on = np.hypot(gx, gz) > limit; cells = [box(x0 + (c - .5) * cell, z0 + (r - .5) * cell, x0 + (c + .5) * cell, z0 + (r + .5) * cell) for r, c in zip(*np.nonzero(on))]
    terrace = Polygon([off_wall(*q) for q in ((-7, 3), (78, 2), (78, 16), (-7, 16))]);       # (the grid smears the wall beside the National Arts Centre over the paved terrace at its foot)
    out = [p for p in polys(unary_union(cells).buffer(3).buffer(-3).simplify(1).difference(terrace)) if p.area > least]; log('steep ground %.0f m2' % sum(p.area for p in out)); return out + [BANK_LAWN]

# short bridges the terrain shows as solid ground, and nothing to ride on below them
AT_GRADE = {'w402845970', 'w638313810', 'w681186040'}
# footways that bicycles use although they lead through a building: Pimisi station, and the footbridge building over Rue de l'Hôtel-de-Ville in Gatineau
THROUGH = {'w725237389', 'w792771405', 'w815761556'}
def longer(l, d):
    """The line with d metres more at each end, straight on."""
    p = list(l.coords); out = []
    for (x, z), (a, b) in ((p[0], p[1]), (p[-1], p[-2])): n = math.hypot(x - a, z - b) or 1; out.append((x + (x - a) / n * d, z + (z - b) / n * d))
    return LineString([out[0], *p[1:-1], out[1]])
# walkways across the lock gates (they come with the gates) and passages between buildings
NOT_DECKS = AT_GRADE | {'w656873511', 'w741090572', 'w741090573', 'w741090574', 'w741090575', 'w741090576', 'w741090577', 'w458620320', 'w337986843', 'w89174127', 'w1543904990'}
def deck_heights(w, seg):
    """The surveyed height of a deck every 2 m along a piece of one of its streets: [metres along the piece, height, ...]"""
    l, L, ys = LineString(seg), w['line'].length, w['ys']; n = max(1, math.ceil(l.length / 2)); out = []
    for k in range(n + 1):
        q = l.interpolate(l.length * k / n); t = min(1, max(0, w['line'].project(q) / L)) * (len(ys) - 1); a = min(len(ys) - 1, int(t)); out += [l.length * k / n, ys[a] + (ys[min(len(ys) - 1, a + 1)] - ys[a]) * (t - a)]
    return out
def open_beside(l, below):
    """A tunnel that is longer than the bridge over it: is it open to the sky beside the bridge? Then the survey shows no hill over it there."""
    a, b = (ground_at(*l.coords[k]) for k in (0, -1)); L = l.length; out = [q for k in range(int(L) + 1) for q in [l.interpolate(k)] if not below.contains(q)]
    return max((ground_at(q.x, q.y) - a - (b - a) * l.project(q) / L for q in out), default=9) < .8
PIER = {}
def make_piers(k, water, ways, RANK):
    """Where a deck stands on the ground: nobody recorded that, so it is a guess that keeps every street, path and, where it can, the water free. [x, z, angle of the bridge, half the width]"""
    if k.get('closed'): return []      # (it stands on walls)
    p = k['poly']; axis = max(k['road'] or k['ways'], key=lambda w: w['line'].length)['line']; main = [w['line'] for w in (k['road'] or k['ways'])]
    a, b = np.asarray(axis.coords[0]), np.asarray(axis.coords[-1]); u = (b - a) / (np.hypot(*(b - a)) or 1); v = np.array([-u[1], u[0]])
    if k['plaza'] or k.get('closed') or 'pit' in k or k.get('own'): return []
    c = np.asarray(p.exterior.coords); s, t = (c - a) @ u, (c - a) @ v; s0, s1 = s.min(), s.max()
    if s1 - s0 < 30: return []
    if k['name'] in STANDS: return [(x, z, math.atan2(u[1], u[0]), LineString([np.array([x, z]) + v * (t.min() - 2 - (np.array([x, z]) - a) @ v), np.array([x, z]) + v * (t.max() + 2 - (np.array([x, z]) - a) @ v)]).intersection(p).length / 2 - .5) for x, z in STANDS[k['name']]]
    if 'tree' not in PIER: PIER['ways'] = [w for w in ways if w['on'] and not w['up']]; PIER['tree'] = STRtree([w['line'] for w in PIER['ways']])
    busy = unary_union([w['line'].buffer(w['w'] / 2 + 1.4, cap_style=2) for w in (PIER['ways'][i] for i in sorted(PIER['tree'].query(p, 'intersects')))]); out, last = [], s0
    # none stands in the canal or a creek that one span can cross: it would leave no room to skate
    narrow = [((np.asarray(l.coords[0]) - a) @ u, (np.asarray(l.coords[-1]) - a) @ u) for l in lines(LineString([a + u * s0, a + u * s1]).intersection(water)) if l.length < 24]
    solid = [(np.asarray(q[:2]) - a) @ u for q in k.get('shut', [])]
    while s1 - last > 34:
        best = None
        for q in np.arange(last + 14, min(last + 46, s1 - 9), 1):
            if solid and min(solid) - 9 < q < max(solid) + 9: continue      # (between its walls it needs none)
            cut = LineString([a + u * q + v * (t.min() - 2), a + u * q + v * (t.max() + 2)]).intersection(p)
            for l in lines(cut):
                if l.length < 2: continue
                bad = l.intersection(busy).length > .1; wet = l.intersection(water).length > .1; cost = abs(q - last - 24) + 200 * bad + (160 if any(min(e) - 1 < q < max(e) + 1 for e in narrow) else 26 * wet)
                if best is None or cost < best[0]: best = (cost, q, cut)
        if best is None and solid and last < max(solid): last = max(solid); continue
        if best is None: break
        if best[0] < 150:
            for l in lines(best[2]):
                if l.length > 2 and l.intersection(busy).length < .1: m = l.interpolate(.5, normalized=True); out.append((m.x, m.y, math.atan2(u[1], u[0]), l.length / 2 - .5))
        last = best[1]
    return out
# bridges that OpenStreetMap ends too early: [the bridge, the street after it, metres]. Colonel By Drive passes under the last metres of the first one
LONGER = [('w76424504', 'w514434475', 9)] + ([('w76730376', 'w1182202912', 13), ('w680262319', 'w680262320', 10), ('w680262523', 'w680262321', 10), ('w1182202914', 'w1182202918', 13), ('w1182202915', 'w1182202919', 13), ('w76443947', 'w76445665', 14), ('w76445161', 'w76443800', 14), ('w76422130', 'w76423892', 22), ('w76422130', 'w76424046', 20), ('w76423955', 'w103438397', 22), ('w76423955', 'w76422511', 20)] if WIDE else [])   # Bank Street over Colonel By Drive, Nicholas Street over Greenfield Avenue
# where next/check-bridges.mjs found a jolt because a bridge ends right beside a street, a path or water below it
BESIDE = [(3291, 319), (-2004, 1532), (-1604, -871), (361, 4341), (1833, 2433), (-1584, -732), (-1617, -725), (-244, 2956), (2148, 2004), (-275, 3041), (-1882, 1486), (-1574, -863), (1883, 403), (786, 1038), (2179, 1924), (-1614, 736), (-2024, -137), (1188, -1860), (-1976, 1504), (-2822, -1288), (1155, 279), (856, 1457), (845, 1443), (373, 4333), (-262, 2962), (-5050, 1338), (1838, 3149), (1833, 3161), (-5532, 938), (-5302, 2784), (-5288, 2778),
          (2849, 430), (2857, 428), (2846.5, 373.5), (2854.5, 370)]      # the last four: Riverside Drive over the 417, whose ramps pass right below its ends
# and where a path passes below at such an angle that one side of the street would still fall away before the bridge: so many metres more
ASLANT = {'w76434940': 4, 'w680115857': 4}
def early(ways):
    """A bridge that ends right beside something lower. On the ride's grid of 4 m the ground cannot fall that fast, so such a bridge starts some metres earlier: [the bridge, the way after it, metres]"""
    by = defaultdict(list); out = []
    for w in ways:
        if len(w['p']) > 1:
            for i in set(w['n']): by[i].append(w)
    below = [w for w in ways if len(w['p']) > 1 and not w['bridge'] and w['kind'] != 'steps' and w['gate'] < 0 and not w['inStreet'] and not re.search('sidewalk|crossing', w['walk'] or '')]; ls = [LineString(w['p']) for w in below]; tree = STRtree(ls); done = {(a, b) for a, b, _ in LONGER}
    for a in ways:
        if not a['bridge'] or a['kind'] in ('steps', 'motorway') or a['tunnel'] or a['id'] in AT_GRADE or a['id'] in AS_IT_IS or len(a['p']) < 2 or not a['ys']: continue
        for end in (0, -1):
            n, P, Q = a['n'][end], a['p'][end], a['p'][1 if end == 0 else -2]
            if min(math.dist(P, q) for q in BESIDE) > 24: continue
            next_ = sorted((w for w in by[n] if w is not a), key=lambda w: (w['name'] != a['name'], -w['w'])); y = a['ys'][end]     # (a slip road or a path may begin there too: `lengthen` takes it along)
            if not next_ or any(w['bridge'] or w['tunnel'] or w['kind'] in ('steps', 'motorway') or n not in (w['n'][0], w['n'][-1]) or w['n'][0] == w['n'][-1] for w in next_): continue
            b = next_[0]
            if any(LineString(w['p']).length < 40 for w in next_[1:]): continue
            if (a['id'], b['id']) in done: continue
            if n not in (b['n'][0], b['n'][-1]) or b['n'][0] == b['n'][-1]: continue
            p, ids = (b['p'], b['n']) if b['n'][0] == n else (b['p'][::-1], b['n'][::-1]); free = 0
            for k in range(1, len(p)):
                free += math.dist(p[k - 1], p[k])
                if len(by[ids[k]]) > 1: break
            l = math.dist(P, Q) or 1; u = ((P[0] - Q[0]) / l, (P[1] - Q[1]) / l); line = LineString(p); far = line.interpolate(min(10, line.length)); l = math.hypot(far.x - P[0], far.y - P[1]) or 1
            if ((far.x - P[0]) * u[0] + (far.y - P[1]) * u[1]) / l < .9 or free < 4: continue
            hw = a['w'] / 2; head = lambda m: (lambda q: LineString([(q.x - u[1] * hw, q.y + u[0] * hw), (q.x + u[1] * hw, q.y - u[0] * hw)]))(line.interpolate(m)); low = []
            for i in tree.query(head(0).buffer(14)):
                w = below[i]
                if w is b or n in w['n']: continue
                s = ls[i].project(Point(P)); deep = [q for q in (ls[i].interpolate(s + k) for k in range(-40, 41, 2) if 0 <= s + k <= ls[i].length)]; at = [k for k, q in enumerate(deep) if ground_at(q.x, q.y) < y - 1.5]; deep = deep[at[0]:at[-1] + 1] if at else []     # (only as far as it runs lower: a path may climb beside the bridge. Between two such places the survey may show a hump that the bridge left)
                if deep and min(q.distance(Point(P)) for q in deep) < 20: small = w['kind'] in ('footway', 'path', 'cycleway'); low.append((MultiPoint(deep), w['w'] / 2 + (6.5 if small else 9), .4 if small else 1))
            lack = lambda m: sum(max(0, d - head(m).distance(g)) * k for g, d, k in low)     # how much too close it is
            m = 4 if not low else next((m for m in range(3, 27) if lack(m) < .1), None) or min(range(3, 17), key=lambda m: lack(m) + m * .1); m = min(m + ASLANT.get(a['id'], 0), free - 1.5)
            out.append((a['id'], b['id'], m, P, u, free - 1.5))
    # the carriageways, sidewalks and bike paths of one bridge start side by side
    wide = [(a, b, min(f, max(o[2] for o in out if math.dist(o[3], P) < 16 and o[4][0] * u[0] + o[4][1] * u[1] > .9))) for a, b, m, P, u, f in out]
    return [q for q in wide if q[2] >= 2]
def lengthen(ways):
    by = {w['id']: w for w in ways}; more = early(ways) if WIDE else []; more = [q for q in more if q[:2] not in {r[:2] for r in RAISED}] + [r for r in RAISED if r[:2] not in {q[:2] for q in LONGER}] + ([('w85093130', 'w88431294', 4)] if WIDE else []); log('bridges that start a little earlier', len(more))
    for a, b, m in LONGER + more:
        a, b = by[a], by[b]; auto = m if (a['id'], b['id'], m) in more else 0
        # a runs towards b, and b away from it, whichever way they are drawn
        flip_a = a['n'][0] in (b['n'][0], b['n'][-1]); flip_b = b['n'][-1] in (a['n'][0], a['n'][-1])
        for w, flip in ((a, flip_a), (b, flip_b)):
            if flip: w['p'].reverse(); w['n'].reverse(); w['ys'].reverse()
        assert a['n'][-1] == b['n'][0] and len(b['p']) > 1, 'the map changed: ' + a['id']
        long = LineString(b['p']).length
        while len(b['p']) > 2 and math.dist(b['p'][0], b['p'][1]) <= m + 2: del b['p'][1], b['n'][1]     # (a bend so close to the bridge is straightened)
        (x, z), (X, Z) = b['p'][0], b['p'][1]; L = math.hypot(X - x, Z - z); m = min(m, max(L - 1.5, L / 2)); assert auto or m > 7, 'too short to lengthen the bridge before it: ' + b['id']
        p = [x + (X - x) * m / L, z + (Z - z) * m / L]; La = sum(math.dist(p, q) for p, q in zip(a['p'], a['p'][1:])); rise = (a['ys'][-1] - a['ys'][0]) / La * m if a['id'] not in PROFILES else (a['ys'][-1] - a['ys'][-3]) * (len(a['ys']) - 1) / 2 / La * m
        if auto: g = ground_at(*p); rise = g - a['ys'][-1] if abs(g - a['ys'][-1] - rise) < .5 else rise
        n = max(1, round(m / La * (len(a['ys']) - 1))); a['ys'] = [a['ys'][0] + (a['ys'][-1] + rise - a['ys'][0]) * k / 40 for k in range(41)] if len(a['ys']) == 2 else a['ys'] + [a['ys'][-1] + rise * k / n for k in range(1, n + 1)]
        n = b['n'][0]; a['p'].append(p); a['n'].append('end of ' + a['id'] + ' ' * flip_a); b['p'][0] = p; b['n'][0] = a['n'][-1]
        for w in ways if auto else []:     # what else begins there begins at the new end
            if w is a or w is b or len(w['p']) < 2 or n not in (w['n'][0], w['n'][-1]): continue
            back = w['n'][-1] == n
            if back: w['p'].reverse(); w['n'].reverse()
            while len(w['p']) > 2 and ((w['p'][1][0] - p[0]) * (X - x) + (w['p'][1][1] - p[1]) * (Z - z)) / L < 2: del w['p'][1], w['n'][1]
            w['p'][0] = p; w['n'][0] = b['n'][0]
            if back: w['p'].reverse(); w['n'].reverse()
        cut, long = long - LineString(b['p']).length, LineString(b['p']).length; b['sep'] = [q for q in ([max(0, s - (0 if flip_b else cut)), min(long, t - (0 if flip_b else cut)), side] for s, t, side in b['sep']) if q[1] - q[0] > 1]     # (the curbs of its bike lanes, in metres along it)
        for w, flip in ((a, flip_a), (b, flip_b)):
            if flip: w['p'].reverse(); w['n'].reverse(); w['ys'].reverse()

# The slope of long bridges between their ends, which OpenStreetMap doesn't have: heights at even steps along each way, from the federal 1 m survey (tools/deck-profiles.py)
PROFILES = json.load(open(os.path.join(ROOT, 'next/tools/deck-profiles.json'), encoding='utf8'))
# Two footbridges that end high above the ground, where OpenStreetMap has ramps but not that they are ramps. Heights every few metres, evenly spaced along each way, from the federal 1 m survey (its surface, railings taken off).
# A ramp that turns back beside itself is too narrow for the ride's grid of 4 m: only its upper half is one here, and comes down to the ground where the real one turns.
HIGH = {'w609026626': [1.7, 2.4, 3.1, 3.8, 4.2, 4.4, 4.5, 4.5, 4.4, 4.3, 4.1, 4.0, 3.9, 3.8], 'w372418156': [1.9, 2.1, 2.2, 2.1, 1.8, 1.3], 'w372418154': [-2.6, -1.8, -1.1, -.5, .3, 1.3],      # Flora, Max Keeping and its southern ramp
        # the boardwalk of the Voyageurs Pathway opened in 2024, after the survey, which shows the cliff and the trees there; the two walkways of Bayview station lie on its upper floor at both ends, where stairs lead up to them
        'w39660296': [-23.3, -21.9], 'w747008267': [-3.9, -3.5], 'w747008266': [-4.3, -3.9]}
HIGH |= {'w76422130': [-8.2, -7.6], 'w76423955': [-7.2, -8.1]}      # Kichi Zībī Parkway over the path near Tunney's Pasture: the survey, without bridges, follows the bank down on both sides, so these are the heights of the parkway before it falls
# Footbridges that the survey had too low at their ends, because it leaves bridges out and follows the bank down there. These heights are its surface (the deck itself, between the railings), read every few metres:
# the two bridges of Hampton Park over the Transitway, the one of Tunney's Pasture station with its landings, and the one over Brewery Creek north of the museum. At Riverside station a roof hides the deck: it is level
# with the ground at the doors on both sides, which the survey shows
DECKS = {'w107431867': [-4.5, -4.6, -4.6, -4.7, -4.7, -4.7, -4.8, -4.8], 'w403898274': [-4.7, -4.6, -4.5, -4.5], 'w46141911': [-12.1, -12.1], 'w307087153': [-2.8, -2.8],
         'w751751633': [-13.2, -13.2], 'w751751632': [-13.2, -13.2], 'w551942816': [-13.2, -13.2, -13.2, -13.1, -12.9],      # the footbridge beside Chaudière Private
         'w1146095701': [-7.4, -6.5],      # the sidewalk beside the Transitway at -3490,1995: newer than the survey, so it runs from the ground at one end to the ground at the other
         'w1334530416': [-6.6, -6.1, -5.8, -5.6, -5.5, -5.5],      # the bridge of City Centre Avenue beside Somerset Street West
         **{i: [-7, -7] for i in ('w76692025', 'w1574801999', 'w1574801996', 'w1574802000', 'w1574801998', 'w132569999')}}
# Somerset Street West between its bridges over the O-Train and City Centre Avenue: OpenStreetMap has the street on the ground there, but it runs on level with the bridges, street and both sidewalks, and falls 3 to 5 m at both
# edges. The survey took that for a bridge and left it out of its ground, which gave the street a dip of 3 m. So it is one deck with the bridges, as high as the survey's surface every 10 m from a to b. `shut`: from here to
# there, in metres, it stands on solid ground between walls (an assumption: nothing passes below, and OpenStreetMap has no bridge). `ways`: what lies up there, with new points (None: this end stays) and a width where needed
RAISED_STREETS = [dict(a=(-2004.3, 1531.8), b=(-1883.9, 1481.7), ys=[-3, -3, -3.1, -3.3, -3.5, -3.8, -4.2, -4.5, -4.9, -5.35, -5.8, -6.2, -6.6, -6.95], shut=(20, 124), ways={
    'w76423261': {}, 'w679515342': dict(w=3), 'w679514930': dict(p=[None, (-1890, 1477.4), (-1998.2, 1522.1), None], w=3.2)}),
    # Booth Street from its bridge at Pimisi station down to Fleet Street: the same fault, 7 m deep. The survey's surface falls evenly over 141 m, with a wall of up to 7 m on both sides; there its ground and its surface meet, and what goes on from there is
    # split off (`cut`). `reach`: how far the ground around the axis rises with it. `trees`: those of the City's list on the ramp stand on it
    dict(a=(-1606.7, 733.3), b=(-1658.7, 602.3), ys=[-6.55, -6.88, -7.15, -7.55, -7.95, -8.27, -8.62, -8.97, -9.32, -9.67, -10.02, -10.37, -10.72, -11.06, -11.43], shut=(0, 141), reach=16, cut=1, trees=1, ways=dict.fromkeys(
        ('w107602622', 'w668486969', 'w76419470', 'w668486970', 'w195133884', 'w680383854', 'w680383855', 'w680383856', 'w680384094', 'w680383857'), {}))]
def split_at(w, a, b):
    """Cuts a way where it passes b, square to the line from a: the way keeps what lies on this side of it, and what goes on beyond comes back as a way of its own (None: nothing does)"""
    u = np.subtract(b, a); u = u / np.hypot(*u); at = [float(np.subtract(p, b) @ u) for p in w['p']]; k = next((k for k in range(1, len(at)) if (at[k - 1] > 0) != (at[k] > 0)), None)
    if k is None: return None
    p, q = w['p'][k - 1], w['p'][k]; t = at[k - 1] / (at[k - 1] - at[k]); mid = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; n = 'end of ' + w['id']; s = LineString(w['p'][:k] + [mid]).length
    halves = [(w['p'][:k] + [mid], w['n'][:k] + [n], [[f, min(g, s), o] for f, g, o in w['sep'] if min(g, s) - f > 1]), ([mid] + w['p'][k:], [n] + w['n'][k:], [[max(0, f - s), g - s, o] for f, g, o in w['sep'] if g - max(f, s) > 1])]
    if at[0] > 0: halves.reverse()
    (w['p'], w['n'], w['sep']), (P, N, sep) = halves; return dict(w, id=w['id'] + '+', p=P, n=N, sep=sep)
def raised_streets(ways, went):
    """Puts them on the level of the bridges; gives back the middles of the stretches between walls, with the reach of each and whether trees stand there: [x, z, m, 0 or 1]"""
    out = []
    for r in RAISED_STREETS:
        axis = LineString([r['a'], r['b']]); high = lambda q: float(np.interp(axis.project(Point(q)), np.linspace(0, axis.length, len(r['ys'])), r['ys'])); left = set(r['ways'])
        for w in ways:
            if w['id'] not in r['ways'] or len(w['p']) < 2: continue
            k = r['ways'][w['id']]; left.discard(w['id'])
            if r.get('cut') and (rest := split_at(w, r['a'], r['b'])): ways.append(rest); went[rest['id']] = {'of': w['id'], **{k: rest[k] for k in ('p', 'n', 'w', 'bridge', 'layer', 'ys', 'sep')}}
            if 'p' in k: w['p'] = [w['p'][0], *map(list, k['p'][1:-1]), w['p'][-1]]; w['n'] = [w['n'][0], *('%s.%d' % (w['id'], i) for i in range(1, len(k['p']) - 1)), w['n'][-1]]
            l = LineString(w['p']); n = max(1, round(l.length / 10)); w.update(w=k.get('w', w['w']), bridge=1, layer=1, ys=[high(l.interpolate(i / n, normalized=True).coords[0]) for i in range(n + 1)]); went[w['id']] = {k: w[k] for k in ('p', 'n', 'w', 'bridge', 'layer', 'ys', 'sep')}
        assert not left, 'the map changed: ' + ' '.join(left)
        a, b = r['shut']; m = r.get('reach', 13); e = round(m * .7); out += [[round(v, 1) for v in axis.interpolate(s).coords[0]] + [m, r.get('trees', 0)] for s in np.linspace(a + e, b - e, round((b - a - 2 * e) / 6) + 1)]
    return out
# The lane beside RCGT Park, where the northern ramp of Max Keeping Bridge comes down: its line is mapped 1 m from the ramp's wall. The survey shows level ground from there to a curb 9 m away, so the lane runs in the middle of
# that. The points of its line that move, by number, and `w` for its width
LANES = {'w504494541': {1: (3085.8, 211.1), 2: (3082.5, 210.4), 3: (3079.8, 208.6), 4: (3074.3, 206.6), 5: (3069.5, 204.9), 6: (3010.4, 183.4), 7: (2999.8, 180.4), 8: (2999.2, 180.1), 9: (2996, 179.3), 10: (2993, 178)},
         # the ramp of City Centre Avenue beside Somerset Street West: the survey's surface shows it 1.3 m further from the street. Its bridge begins 8 m earlier than mapped (an assumption), so that the ground can fall to the path below
         'w1110377572': {1: (-1990, 1509.9)}, 'w1334530416': {0: (-1990, 1509.9), 1: (-2002.2, 1514.7), 'w': 4.4},
         # Alexandra Bridge: two lanes and the boardwalk run between and beside its steel trusses, which the survey shows; mapped, all three touch them. The joints of their lines move by a metre at most, and the widths are what fits there
         'w4651824': {1: (-836.24, -1001.5), 'w': 5.8}, 'w406523335': {0: (-836.24, -1001.5), 'w': 5.8}, 'w39571207': {0: (-835.99, -1009.01), 1: (-1081.19, -1140.43), 'w': 4.8}, 'w406523334': {1: (-835.99, -1009.01), 'w': 4.8},
         'w499525368': {1: (-1195.51, -1187.84), 2: (-1192.3, -1185.57), 3: (-1191.64, -1185.11)}, 'w499523461': {0: (-1191.64, -1185.11), 1: (-837.53, -994.82), 'w': 4.2}, 'w684883242': {0: (-837.53, -994.82), 1: (-708.99, -925.58), 'w': 4.2}, 'w733764875': {0: (-708.99, -925.58), 'w': 4.2},
         # the Minto bridge on Union Street: 6.4 m between its trusses, and the path outside of them
         'w76449861': {'w': 6.4}, 'w586764485': {0: (11.4, -1882.1), 1: (17.2, -1938.3)}, 'w586764486': {1: (11.4, -1882.1)}, 'w255400626': {0: (17.2, -1938.3)}}
DOORS = {'w1339655290'}      # OpenStreetMap calls it a tunnel, but it is the door of Riverside station onto the footbridge, on its level: no path has to dive below the bridge there
OWN_DECK = {'w1334530416': [((-1990, 1509.9), -6.6), ((-1982, 1506.5), -7.1)]}      # a bridge so close beside a higher one that both would become one deck; and how the street goes on from it, so that its last metres don't lean up to the other
OWN = {}      # footbridges with a model of their own: it brings the railings and what the deck stands on
AS_IT_IS = {'w39660296', 'w1334530416'}      # these start where they are mapped: a little earlier the first would touch the sidewalk of the bridge above it, and the second, of City Centre Avenue, Somerset Street's wall
TURN = {'w699658664': (None, 3.8), 'w292267994': (1.9, None)}       # Flora's ramp, Max Keeping's northern one: the height at the end that meets the bridge
# steps beside those ramps: the ride draws steps on the ground, and these climb to the bridge
NO_STEPS = {'w699658665', 'w372418158'}
# Bridges over Brewery Creek below a bridge of the motorway, and a path below Pooley's Bridge. The ride has two levels, not three, so these lie on the ground
LOW = {'w738043074', 'w12373708', 'w39451263', 'w763259024', 'w792937320', 'w39451267', 'w1443116716'}
# Chaudière Bridge between two of its spans, and the bike path of Portage Bridge above the channel at Victoria Island: a structure too (OpenStreetMap only says layer 1), but the survey shows the ground 6 m below it. It lies level with its neighbours. The closed lane that leaves it halfway is left out
BETWEEN = {'w1443605502', 'w712429707', 'w22908206', 'w1271820570', 'w1271820572', 'w1272607530'}; NO_STEPS |= {'w107644901'}
RAISED = []      # bridges that start earlier because their end was raised: [the bridge, the way after it, metres]
def straight_on(a, end, on):
    """Which of the ways at the end of a goes on most nearly straight: (the way, 0 or -1 for the end it is met at)"""
    u = np.subtract(a['p'][end], a['p'][1 if end == 0 else -2]); best = None
    for w, k in on:
        v = np.subtract(w['p'][1 if k == 0 else -2], w['p'][k]); c = float(u @ v / ((np.hypot(*u) * np.hypot(*v)) or 1))
        if c > .3 and (best is None or c > best[0]): best = (c, w, k)
    return best and best[1:]
def raise_ends(ways):
    """A bridge ends on a bank, and a survey without bridges falls there a metre or two too early: then its end was measured too low. The street or path that goes on from it says better how high it lies, a few metres further on."""
    by = defaultdict(list); told = []; RAISED.clear()
    for w in ways:
        if len(w['p']) > 1 and not w['tunnel'] and w['kind'] != 'steps' and not w['area']:
            for k in (0, -1): by[w['n'][k]].append((w, k))
    for a in ways:
        if a['id'] in DECKS: a['ys'] = [float(y) for y in DECKS[a['id']]]
        if not a['bridge'] or a['kind'] == 'steps' or len(a['ys']) < 2 or len(a['p']) < 2 or a['id'] in HIGH or a['id'] in LOW: continue
        for end in (0, -1):
            on = [(w, k) for w, k in by[a['n'][end]] if w is not a]; out = []
            if any(w['bridge'] for w, _ in on): continue
            for w, k in on:
                l = LineString(w['p'][::-1] if k else w['p']); g = [ground_at(*l.interpolate(m).coords[0]) for m in range(5, 11) if m <= l.length]
                if g: out.append(float(np.median(g)) - .3)
            known = a['id'] in DECKS
            if not known and (not out or min(out) < a['ys'][end] + .5 or min(out) > a['ys'][end] + 6): continue
            y = a['ys'][end] if known else min(out); go = straight_on(a, end, on)
            if not known: told.append('%s %.1f' % (a['id'], y - a['ys'][end]))
            if go and len(go[0]['p']) > 1:      # and it starts where that street or path is as high as the bridge
                l = LineString(go[0]['p'][::-1] if go[1] else go[0]['p']); m = next((m for m in range(1, 13) if m < l.length - 2 and ground_at(*l.interpolate(m).coords[0]) > y - .4), None)
                if m and m > 2: RAISED.append((a['id'], go[0]['id'], m + 1))
            if known: continue
            L = LineString(a['p']).length; n = len(a['ys']) - 1; a['ys'][end] = y
            a['ys'] = [v if n == 1 else max(v, y - .1 * L * (n - i if end else i) / n) for i, v in enumerate(a['ys'])]
    log('ends of bridges the survey has too low:', len(told), ', '.join(told))
def footbridges(ways):
    by = {w['id']: w for w in ways}; heads = {n: y for w in ways if w['bridge'] and w['ys'] and len(w['p']) > 1 for n, y in ((w['n'][0], w['ys'][0]), (w['n'][-1], w['ys'][-1]))}
    for i in BETWEEN & by.keys(): w = by[i]; w['bridge'] = 1; w['layer'] = 1; w['ys'] = [heads[w['n'][k]] if w['n'][k] in heads else ground_at(*w['p'][k]) for k in (0, -1)]
    for i, ys in HIGH.items(): w = by[i]; w['bridge'] = 1; w['ys'] = list(ys)
    for i, (first, last) in TURN.items():
        w = by[i]; far = w['p'][0] if first is not None else w['p'][-1]; k = max(range(len(w['p'])), key=lambda k: math.dist(w['p'][k], far)); rest = dict(w, id=i + '+', p=w['p'][k:], n=w['n'][k:]); w['p'] = w['p'][:k + 1]; w['n'] = w['n'][:k + 1]; ways.append(rest)
        up = w if first is not None else rest; low = ground_at(*(up['p'][-1] if first is not None else up['p'][0])); up['bridge'] = 1; up['ys'] = [first, low] if first is not None else [low, last]
    for i in LOW: by[i]['bridge'] = 0; by[i]['ys'] = []; by[i]['layer'] = 0
    ways[:] = [w for w in ways if w['id'] not in NO_STEPS]
    w = by['w39660296']; l = LineString(w['p']); s = 7; k = next(k for k, p in enumerate(w['p']) if l.project(Point(p)) > s + .5); q = list(l.interpolate(s).coords[0])      # the boardwalk starts 7 m on: at its mapped end it would share a square of the ride's grid with the bridge high above
    ways.append(dict(w, id=w['id'] + '+', p=w['p'][:k] + [q], n=w['n'][:k] + ['start of the boardwalk'], bridge=0, layer=0, ys=[])); w['p'] = [q] + w['p'][k:]; w['n'] = ['start of the boardwalk'] + w['n'][k:]
def ground_at(x, z, grid=[]):
    """The height of the survey's 4 m grid"""
    if not grid: raw = open(TERRAIN, 'rb').read(); cols, rows = (int(v) for v in np.frombuffer(raw, '<u2', 2, 4)); grid[:] = [np.frombuffer(raw, '<i2', cols * rows, 24).reshape(rows, cols), *np.frombuffer(raw, '<f4', 4, 8)]
    H, cell, x0, z0, k = grid; return float(H[min(max(round((z - z0) / cell), 0), H.shape[0] - 1), min(max(round((x - x0) / cell), 0), H.shape[1] - 1)] * k) - ZERO
def ground_on(x, z):
    """The same between its squares, as smooth as the ride has it"""
    ground_at(x, z); H, cell, x0, z0, k = ground_at.__defaults__[0]; u, v = min(max((x - x0) / cell, 0), H.shape[1] - 1.001), min(max((z - z0) / cell, 0), H.shape[0] - 1.001); c, r = int(u), int(v); u -= c; v -= r
    return float((H[r, c] * (1 - u) + H[r, c + 1] * u) * (1 - v) + (H[r + 1, c] * (1 - u) + H[r + 1, c + 1] * u) * v) * k - ZERO
BANK = 7        # the short bridges of the highway reach this far onto their banks, metres: the survey, which leaves bridges out, starts to fall before the bridge does
def reach_banks(ways):
    for w in ways:
        if w['kind'] != 'motorway' or not w['bridge'] or not w['ys'] or len(w['p']) < 2 or 'strip' in w: continue
        L = sum(math.dist(p, q) for p, q in zip(w['p'], w['p'][1:]))
        if L > 60: continue
        rise = (w['ys'][-1] - w['ys'][0]) / L * BANK
        for end, step, sign in ((0, 1, -1), (-1, -1, 1)):
            a = w['p'][end]; b = next(q for q in w['p'][::step] if math.dist(q, a) > 1); l = math.dist(a, b); w['p'][end] = [a[0] + (a[0] - b[0]) / l * BANK, a[1] + (a[1] - b[1]) / l * BANK]; w['ys'][end] += rise * sign
# Lawrence Freiman Lane beside the National Arts Centre stands on a wall 3.6 m above the canal's path, and comes down to it at the end: the federal 1 m terrain shows both, a photo (tools/data/landmark-photos.md)
# openings in the wall. On the ride's grid of 4 m that would be a slope, so the lane is a deck, closed below. o, u: an axis along the lane; rim: metres along it and towards the canal; foot: the terrace below
WALL = dict(o=(14.8, -294.5), u=(26.7, 13.7), whole=['w747456620'], split=[('w275380870', '2800146819', 1), ('w275380830', '6473453134', 0)], rim=[(-12.5, 4.2), (16, 4.1), (44, 3.8), (49, 3.2), (72, 3), (72, -4.4), (-12.5, -4.4)],
    lane=[(-14, -.28), (-10, .07), (-6, .21), (42, .21), (46, -.08), (50, -.53), (54, -.98), (58, -1.35), (62, -1.78), (66, -2.19), (70, -2.51), (72, -2.59)], planters=[6, 14, 22, 30, 38],
    foot=[(-14, -3.43), (66, -3.43), (70, -3.13), (72, -3.01), (76, -2.93)])
def on_wall(q, W=WALL):
    L = math.hypot(*W['u']); a, b = W['u'][0] / L, W['u'][1] / L; return (q[0] - W['o'][0]) * a + (q[1] - W['o'][1]) * b, (q[0] - W['o'][0]) * b - (q[1] - W['o'][1]) * a
def off_wall(s, d, W=WALL):
    L = math.hypot(*W['u']); a, b = W['u'][0] / L, W['u'][1] / L; return W['o'][0] + a * s + b * d, W['o'][1] + b * s - a * d
def wall_ways(ways):
    """The pieces of the lane that stand on the wall become ways of their own, marked as a bridge."""
    by = {w['id']: w for w in ways}; mine = [by[i] for i in WALL['whole']]
    for i, node, after in WALL['split']:
        w = by[i]; k = w['n'].index(node); assert 0 < k < len(w['n']) - 1, 'the map changed: ' + i
        rest = dict(w, id=i + '+', p=w['p'][k:], n=w['n'][k:]); w['p'] = w['p'][:k + 1]; w['n'] = w['n'][:k + 1]; ways.append(rest); mine.append(rest if after else w)
    for w in mine:
        l = LineString(w['p']); n = max(1, math.ceil(l.length / 2)); w['bridge'] = w['wall'] = 1; w['ys'] = [float(np.interp(on_wall(l.interpolate(k / n, normalized=True).coords[0])[0], *zip(*WALL['lane']))) for k in range(n + 1)]
BANK_LAWN = Polygon([off_wall(*q) for q in ((-26, 1), (-12.7, 1), (-12.7, 4.3), (-7, 4.3), (-7, 6.4), (-26, 6.4))])       # where the wall ends, a lawn comes down to the terrace (photo)
# ---- what a path runs below
CARRIED = {'w727299176': (104, 999), 'w712429706': (0, 999)}      # the sidewalks of Portage Bridge: OpenStreetMap has the street on a bridge there, not them. [from, to], metres along them
GOES_DOWN = {'w39613004'}      # leads down from a bridge at once, whatever the survey shows beside it
ROOM = 12.6      # on the ride's grid of 4 m the ground needs this many metres beside the middle of a path to come up to the street again
def covers(d):
    """Where a path for bicycles runs below a street, that street is a bridge for as far as the path needs room, whatever OpenStreetMap calls it. The Ottawa River Pathway below Wellington Street has no bridge there at all, and others only a short one. The survey
    decides: a tunnel counts where the ground over it is higher than the path at both its ends. Gives back the ground over the tunnels, as shapes; a tunnel without anything over it becomes a plain path (w['open'])."""
    ways = d['ways']; L_ = [w for w in ways if len(w['p']) > 1 and LineString(w['p']).length > .2]; ln = [LineString(w['p']) for w in L_]; tree = STRtree(ln); spans = [i for i, w in enumerate(L_) if w['bridge'] and w['ys'] and w['kind'] != 'steps']; stree = STRtree([ln[i] for i in spans])
    heads = {n: y for i in spans for n, y in ((L_[i]['n'][0], L_[i]['ys'][0]), (L_[i]['n'][-1], L_[i]['ys'][-1]))}; zones, lids, opened = [], [], []
    after = defaultdict(list)      # the ways that go on from a bridge: OpenStreetMap often ends one right beside the path that passes below
    for j, w in enumerate(L_):
        if w['bridge'] or w['tunnel'] or w['kind'] == 'steps' or w['area']: continue
        for k in (0, -1):
            if w['n'][k] in heads: after[j].append((k, heads[w['n'][k]]))
    def crossings(i, beyond=False):      # the bridges a way crosses without meeting them in a point of the map: [metres along it, the height of the deck]. beyond: and the first 9 m after their ends
        w, l, out = L_[i], ln[i], []
        for j in tree.query(l, 'intersects') if beyond else []:
            o = L_[j]
            if j == i or j not in after or set(o['n']) & set(w['n']): continue
            for q in getattr(l.intersection(ln[j]), 'geoms', [l.intersection(ln[j])]):
                if q.geom_type == 'Point': s = ln[j].project(q); out += [(l.project(q), y) for k, y in after[j] if (ln[j].length - s if k else s) < 9]
        for j in (spans[k] for k in stree.query(l, 'intersects')):
            o = L_[j]
            if j == i or set(o['n']) & set(w['n']): continue
            for q in getattr(l.intersection(ln[j]), 'geoms', [l.intersection(ln[j])]):
                if q.geom_type == 'Point': t = ln[j].project(q) / ln[j].length * (len(o['ys']) - 1); a = min(len(o['ys']) - 2, int(t)); out.append((l.project(q), o['ys'][a] + (o['ys'][a + 1] - o['ys'][a]) * (t - a)))
        return out
    at = lambda l, s: (lambda q: ground_at(q.x, q.y))(l.interpolate(s)); by = defaultdict(list)
    for i, w in enumerate(L_):
        for k in {0, len(w['n']) - 1}: by[w['n'][k]].append((i, k))
    def mouth(i, end):      # how low the path lies before the mouth of a tunnel: the survey's squares of 4 m begin to climb before it
        w = L_[i]; return min([at(ln[i], abs((ln[i].length if end else 0) - k)) for k in (0, 1)] + [at(ln[j], abs((ln[j].length if k else 0) - m)) for j, k in by[w['n'][-1 if end else 0]] if j != i and L_[j]['kind'] in ('cycleway', 'path', 'footway') and not L_[j]['tunnel'] and L_[j]['kind'] != 'steps' for m in (3, 6, 9) if m < ln[j].length])
    for i, w in enumerate(L_):
        if w['kind'] not in ('cycleway', 'path', 'footway') or w['bridge'] or w['gate'] >= 0 or w['inStreet'] or w['area']: continue
        l = ln[i]; L = l.length
        if w.get('pit'): continue
        if w['tunnel']:
            if w['kind'] == 'footway' or w['layer'] > -1 or L < 8 or 'Level' in w['name']: continue
            rise = lambda a, b: [(s, at(l, s) - a - (b - a) * s / L) for s in np.arange(0, L + .1, 1)]; a, b = mouth(i, 0), mouth(i, 1); hump = rise(a, b); most = max(h for _, h in hump); s = [s for s, h in hump if h > max(1.8, most * .55)] or [0]
            if most < 2 or s[-1] - s[0] < 3 or max(h for _, h in rise(*(np.mean([at(l, abs(e - k)) for k in (0, 1)]) for e in (0, L)))) < .9:
                if w['kind'] == 'cycleway' and not any(L_[j]['kind'] in DRIVES and not L_[j]['bridge'] for j in tree.query(l, 'crosses')): w['open'] = 1; opened.append(w['id'])
                continue
            part = shapely.ops.substring(l, s[0], s[-1]); w['covered'] = 1; lid = part.buffer(ROOM, cap_style=2); lids.append(lid); zones.append((i, lid, lambda q, l=l, L=L, a=a, b=b: a + (b - a) * l.project(q) / L + 1.8, True))
            zones.append((i, part.buffer(9, cap_style=1), None, False))      # what goes on from a bridge just beyond its mouth
            zones.append((i, part.buffer(ROOM, cap_style=1), lambda q, l=l, L=L, a=a, b=b: a + (b - a) * l.project(q) / L + 1.8, 'mouth'))      # and what passes close by the mouth, above it
        else:
            for s, y in crossings(i, True):
                low = [min((at(l, s + k * e) for k in range(6, 27, 2) if 0 <= s + k * e <= L), default=None) for e in (-1, 1)]; low = [v for v in low if v is not None]
                if not low or max(low) > y - 2: continue
                zones.append((i, shapely.ops.substring(l, max(0, s - 18), min(L, s + 18)).buffer(ROOM, cap_style=2), lambda q, y=y: y - 1.5, False))
    pits = [underpass.shapes(u) for u in d.get('underpasses', [])]; zones += [(-1, k['deck'], lambda q: -99, True) for k in pits]      # around the hollow of a tunnel everything lies on a deck
    want = defaultdict(list); sagging = 0; mouths = {n for w in L_ if w['tunnel'] for n in (w['n'][0], w['n'][-1])}
    # a path that goes on from a bridge: the survey, which leaves bridges out, often falls before the bridge does. Up to where it comes back to the height of the deck, within 16 m, the path belongs to the bridge
    for j, ends in after.items():
        w, l = L_[j], ln[j]
        if w['kind'] not in ('cycleway', 'path', 'footway') or w['gate'] >= 0 or w['id'] in GOES_DOWN: continue
        for k, y in ends:
            g = [at(l, l.length - m if k else m) for m in range(int(min(16, l.length)) + 1)]; back = next((m for m in range(1, len(g)) if g[m] > y - .5), None)
            if back and min(g[:back]) < y - 1: want[j].append((l.length - back - 1, l.length) if k else (0, back + 1)); sagging += 1
    for turn, (i, zone, floor, whole) in ((t, z) for t in range(3) for z in zones):      # (three times: a short way between a bridge and the next one hands the bridge on)
        for j in tree.query(zone, 'intersects'):
            w = L_[j]
            if j == i or w['bridge'] or w['tunnel'] or w['id'] in GOES_DOWN or w['gate'] >= 0 or w['kind'] == 'steps' or w['area'] or crossings(j): continue
            if whole == 'mouth' and mouths & set(w['n']): continue      # (what comes out of the tunnel itself lies as low as it does)
            soft = not whole and w['kind'] not in DRIVES and w['walk'] != 'sidewalk' and not w['inStreet']
            l = ln[j]; step = l.length / max(1, round(l.length / .5)); inside = [k for k in range(round(l.length / step) + 1) if zone.contains(l.interpolate(k * step))]
            for run in np.split(inside, np.where(np.diff(inside) > 1)[0] + 1) if inside else []:
                a, b = run[0] * step, run[-1] * step; m = l.interpolate((a + b) / 2)
                if (a, b) in want[j]: continue
                all_ = a < .6 and b > l.length - .6; least = 1 if all_ else 2.5 if w['kind'] in DRIVES else 3.5
                led = (a < 1 and w['n'][0] in heads) or (b > l.length - 1 and w['n'][-1] in heads)      # it goes on from a bridge: then it lies as high, even where the survey's squares already show the slope beside it
                if soft or floor is None:      # a path that goes on from the bridge belongs to it as long as it doesn't lead down the slope beside it
                    if not led or b - a < 3 or w['kind'] == 'steps' or ground_at(*l.interpolate(b if a < 1 and w['n'][0] in heads else a).coords[0]) < heads[w['n'][0 if a < 1 and w['n'][0] in heads else -1]] - .1 * (b - a) - .9: continue
                    want[j].append((a, b)); continue
                if b - a > least and led or b - a > max(least, 1 if all_ else 3.5) and max(ground_at(m.x, m.y), ground_at(*l.interpolate(a).coords[0]), ground_at(*l.interpolate(b).coords[0])) > floor(m):
                    want[j].append((a, b))
                    if all_ and led and l.length < 14:
                        for p, q in ((0, -1), (-1, 0)):
                            if w['n'][p] in heads and w['n'][q] not in heads: heads[w['n'][q]] = min(heads[w['n'][p]] + .08 * l.length, max(heads[w['n'][p]] - .08 * l.length, ground_at(*w['p'][q])))
    for j, w in enumerate(L_):
        if w['id'] in CARRIED: a, b = CARRIED[w['id']]; want[j].append((a, min(b, ln[j].length)))
    n = 0
    for j, runs in want.items():
        if not runs: continue
        w, l = L_[j], ln[j]; L = l.length; runs.sort(); joined = []
        for a, b in runs:
            a, b = (0 if a < 4 else a), (L if L - b < 4 else b)
            if joined and a - joined[-1][1] < 4: joined[-1][1] = max(b, joined[-1][1])
            else: joined.append([a, b])
        marks = sorted({0, L, *(v for r in joined for v in r)}); s = [0]
        for p, q in zip(w['p'], w['p'][1:]): s.append(s[-1] + math.dist(p, q))
        pieces = []
        for k, (a, b) in enumerate(zip(marks, marks[1:])):
            end = lambda v: next(((p, m) for p, m, t in zip(w['p'], w['n'], s) if abs(t - v) < 1e-6), None) or (list(l.interpolate(v).coords[0]), 'cover of %s at %.1f' % (w['id'], v))
            mid = [(p, m) for p, m, t in zip(w['p'], w['n'], s) if a + 1e-6 < t < b - 1e-6]; row = [end(a), *mid, end(b)]
            v = dict(w, p=[list(p) for p, _ in row], n=[m for _, m in row], sep=[q for q in ([max(0, t0 - a), min(b - a, t1 - a), side] for t0, t1, side in w['sep']) if q[1] - q[0] > 1])
            if any(a0 - .1 <= a and b <= b0 + .1 for a0, b0 in joined):
                y0, y1 = (heads[m] if m in heads else max([ground_at(*p)] + [v for t in (4, 7, 10) if 0 <= e + k * t <= L for v in [at(l, e + k * t)] if v < ground_at(*p) + 1.2]) for (p, m), e, k in ((row[0], a, -1), (row[-1], b, 1))); fall = .1 * (b - a)
                if row[0][1] in heads: y1 = min(max(y1, y0 - fall), y0 + fall)      # (beside a bridge the survey starts to sag before the bridge does)
                elif row[-1][1] in heads: y0 = min(max(y0, y1 - fall), y1 + fall)
                c = max(1, math.ceil((b - a) / 2)); v.update(bridge=1, layer=max(1, w['layer']), ys=[max(ground_at(*l.interpolate(a + (b - a) * t / c).coords[0]) if 0 < t < c else -99, y0 + (y1 - y0) * t / c - (.25 if 0 < t < c else 0)) for t in range(c + 1)]); n += 1
            pieces.append(v)
        for k, v in enumerate(pieces[1:]): v['id'] = w['id'] + '~%d' % (k + 1); ways.append(v)
        w.update(pieces[0])
    # no lid runs into a house
    homes = [g for b in d['buildings'] for p in b['parts'] if p['y'] < 2.4 for g in [poly(p['r'], p['h'])] if not g.is_empty]; ht = STRtree(homes)
    lids = [p for g in lids for hit in [[homes[i].buffer(.7, join_style=2) for i in ht.query(g, 'intersects')]] for p in polys(g.difference(unary_union(hit)) if hit else g)]
    lids += [k['deck'] for k in pits]; d['pits'] = pits; log('paths below streets:', len(zones), 'places,', len(lids), 'tunnels with the ground over them,', n, 'pieces of streets and sidewalks made a bridge,', sagging, 'where the survey falls too early; tunnels open to the sky:', ' '.join(opened)); return lids
# Pretoria Bridge: the corner between the bridge and the turning lane beside it, where the sidewalk runs, belongs to the deck. Its two pillars stand near the banks, so that skaters pass between them
CORNERS = [[(713.9, 1063.2), (722.9, 1066.8), (721.2, 1070.4), (716.6, 1067.4)]]; STANDS = {'Hawthorne Avenue': [(747.9, 1065.4), (769.2, 1054.3)]}
def make_decks(ways, AREA, lids=(), pits=()):
    """Every bridge is one deck: the carriageways and the sidewalks beside them, joined to one shape. Its heights come from next/tools/ground.mjs, level from side to side."""
    on = lambda w: next((i for i, k in enumerate(pits) if w['line'] is not None and w['bridge'] and w['ys'] and k['deck'].buffer(.3).contains(w['line'].interpolate(.5, normalized=True))), None); inpit = {id(w): i for w in ways for i in [on(w)] if i is not None}
    lids = [q for q in lids if not any(q is k['deck'] for k in pits)]; span = [w for w in ways if w['bridge'] and w['ys'] and w['line'] is not None and w['id'] not in NOT_DECKS and not w.get('wall') and id(w) not in inpit]
    def joined(span, more=()): return unary_union([w['strip'] if 'strip' in w else w['line'].buffer(w['w'] / 2 + .35, cap_style=2, join_style=2) for w in span] + [Point(p).buffer(w['w'] / 2) for w in span if 'strip' not in w for p in w['p'][1:-1]] + list(more)).buffer(1.7, join_style=2).buffer(-1.7, join_style=2)
    ends = {n for w in span if w['id'] in OWN_DECK for n in (w['n'][0], w['n'][-1])}; alone = [w for w in span if w['id'] in OWN_DECK or ends & {w['n'][0], w['n'][-1]}]; shape = joined([w for w in span if not any(w is q for q in alone)], list(lids) + [Polygon(q) for q in CORNERS if WIDE])
    if alone: shape = unary_union([shape, joined(alone).difference(shape.buffer(.3))])
    out = []; middle = STRtree([w['line'].interpolate(.5, normalized=True) for w in span])
    for p in sorted(polys(shape), key=lambda p: -p.area):
        mine = [span[i] for i in sorted(middle.query(p.buffer(.1), 'contains'))]
        if not mine: continue
        plaza = any(w['name'] == 'Wellington Street' for w in mine) and p.distance(Point(-155, -400)) < 60; p = Polygon(p.exterior, [] if plaza else [i.coords for i in p.interiors if Polygon(i).area > 60])
        if plaza: p = max(polys(p.buffer(4).buffer(-4)), key=lambda q: q.area); p = Polygon(p.exterior)
        p = max(polys(p.simplify(.05).intersection(AREA)), key=lambda q: q.area, default=None)
        if p is None or p.area < 4: continue        # beyond the map
        road = [w for w in mine if RANK.get(w['kind'], 11) <= 7]; name = 'Plaza Bridge' if plaza else next((w['name'] for w in sorted(road or mine, key=lambda w: -w['line'].length) if w['name']), 'footbridge')
        out.append(dict(poly=p, name=name, road=road, ways=mine, plaza=plaza, highway=any('strip' in w for w in mine), ends=[q for w in mine for q in w.get('ends', [])], own=next((OWN[w['id']] for w in mine if w['id'] in OWN), None)))
        for w in mine: w['up'] = len(out)
    mine = [w for w in ways if w.get('wall')]; out.append(dict(poly=Polygon([off_wall(*q) for q in WALL['rim']]), name=mine[0]['name'], road=mine, ways=mine, plaza=False, closed=True))
    for w in mine: w['up'] = len(out)
    for i, k in enumerate(pits):
        mine = [w for w in ways if inpit.get(id(w)) == i]; out.append(dict(poly=k['deck'], name='underpass', road=[w for w in mine if RANK.get(w['kind'], 11) <= 7], ways=mine, plaza=False, pit=i))
        for w in mine: w['up'] = len(out)
    return out

def main():
    d = json.load(open(SRC, encoding='utf8')); X0, Z0, X1, Z1 = d['bounds']; AREA = box(X0, Z0, X1, Z1)
    if WIDE: AREA = Polygon(d['area']).buffer(PAST).intersection(box(X0 + 8, Z0 + 8, X1 - 8, Z1 - 8)).simplify(1)
    shapely.prepare(AREA); log('read')
    names, nameix = [], {}
    def nm(s):
        if not s: return 0
        if s not in nameix: nameix[s] = len(names) + 1; names.append(s)
        return nameix[s]
    global ZERO; ZERO = d['zero']
    for w in d['ways']:      # the slope of long bridges between their ends (tools/deck-profiles.py)
        if WIDE and w['bridge'] and w['id'] in PROFILES: w['ys'] = [float(y) for y in PROFILES[w['id']]]
    # ---- the lines of the bike paths go to the middle of their asphalt, the lanes to their curb; next/tools/path-rider.mjs rides the moved lines
    for i, b in d.get('footbridges', {}).items():     # (js/underpass.js)
        HIGH[i] = [y - ZERO for y in b['ys']]; OWN[i] = b
        for w in d['ways']:
            if w['id'] == i and b.get('centre'): w['centre'] = 1
    for m in d.get('mounds', []): d['trees'] += m['trees']
    held = underpass.ready(d); strips, went, told = pathways.centre(d['ways'], [poly(r[0], r[1:]) for r in d['sidewalks'] if len(r[0]) > 2], unary_union([poly(w['ring'], w['holes']) for w in d['water'] if roadside.CANAL.search(w['name'] or '')]), d['crossrides'], {*held, *WALL['whole'], *(i for i, _, _ in WALL['split'])}, ground_on)
    if WIDE:
        for w in d['ways']:
            for k, q in LANES.get(w['id'], {}).items():
                if k == 'w': w['w'] = q; continue
                assert math.dist(w['p'][k], q) < 10, 'the map changed: ' + w['id']; w['p'][k] = list(q)
            if w['id'] in LANES: went[w['id']] = {k: w[k] for k in ('p', 'n', 'w')}
            if w['id'] in DOORS: w['tunnel'] = 0; went[w['id']] = {k: w[k] for k in ('p', 'n', 'w', 'tunnel')}
    d['shut'] = raised_streets(d['ways'], went) if WIDE else []
    json.dump(went, open(os.path.join(OUT, 'lines.json'), 'w')); log(told)
    if WIDE: raise_ends(d['ways']); footbridges(d['ways'])
    lengthen(d['ways']); road = highway.Highway(d['ways'], os.path.join(CACHE, 'wide'), d['bounds'], ZERO) if WIDE else None
    if road: road.place(); log('Highway 417:', len(road.main), 'carriageways,', len(road.ramps), 'ramps')      # its lanes, as next/tools/highway.py finds them
    reach_banks(d['ways']); wall_ways(d['ways']); lids = covers(d) if WIDE else []; lidded = unary_union(lids) if lids else Polygon()
    if road: road.outline(d['ways'])
    for w in d['ways']:
        w['line'] = LineString(w['p']) if len(w['p']) > 1 else None; w['up'] = 0
    decks = make_decks(d['ways'], AREA, lids, d.get('pits', []))
    if road:      # where the highway stands on a wall above a street right beside it
        decks += [dict(poly=q, name='Highway 417', road=[], ways=[], plaza=False, highway=True, closed=True, ends=[e for e in road.wall_ends if q.distance(Point(e[:2])) < 2]) for g in road.walls_ for q in polys(g.intersection(AREA)) if q.area > 20]; log('Highway 417 on walls:', len(road.walls_), 'stretches, %.0f m' % sum(b - a for _, a, b in road.walled))
    for k in decks: k['shut'] = [q for q in d['shut'] if k['poly'].contains(Point(q[:2]))]
    below = d['below'] = unary_union([k['poly'] for k in decks]); shapely.prepare(below); near_deck = STRtree([k['poly'] for k in decks])
    for w in d['ways']:
        # under a bridge a path that is mapped as a tunnel is simply a path
        under = w['tunnel'] and w['line'] is not None and w['kind'] != 'steps' and w['layer'] == -1 and 'Level' not in w['name'] and ((share := w['line'].intersection(below).length / max(.1, w['line'].length)) > .6 or share > .15 and w['kind'] in ('cycleway', 'path') and open_beside(w['line'], below))
        w['on'] = w['line'] is not None and w['gate'] < 0 and (not w['tunnel'] or bool(under) or bool(w.get('covered') or w.get('open'))) and (not w['bridge'] or w['up'] > 0 or w['id'] in AT_GRADE)
    log('bridges', ', '.join('%s %.0f m2' % (k['name'], k['poly'].area) for k in decks))
    # ---- water: stretches with a level each
    stretches = levels(d, AREA) if WIDE else []; chambers = [(poly(c['ring']), c['level']) for c in d['chambers']]
    for w in [] if WIDE else d['water']:
        g = poly(w['ring'], w['holes']).intersection(AREA)
        for q, _ in stretches: g = g.difference(q)
        if w['level'] is not None: stretches.append((g, w['level'])); continue
        for c, level in chambers:
            q = g.intersection(c)
            if q.area > 1: stretches.append((q, level))
    water = unary_union([g for g, _ in stretches]); log('water', len(stretches), 'stretches, %.0f m2' % water.area)
    # ---- roads
    DRIVE = DRIVES; roads, passages, graph, aloft = [], [], [], []
    # most widths of small private streets are a guess (nobody surveyed them): none is wider than the room between its buildings
    near_ = STRtree([g for b in d['buildings'] for p in b['parts'] if p['y'] < 2.4 for g in [poly(p['r'], p['h'])] if not g.is_empty]); tight = 0
    for w in d['ways']:
        if w['kind'] not in DRIVE or not w['on'] or w['line'].length < 5: continue
        q = shapely.line_interpolate_point(w['line'], np.arange(2, w['line'].length - 1.9, 1.5)); room = near_.query_nearest(q, return_distance=True, all_matches=False)[1]; room = room[room > 1.2]     # nearer than that it runs through the building
        if len(room) and (most := 2 * (float(np.percentile(room, 4)) - .45)) < w['w'] and (w['w'] - most < 3 or RANK[w['kind']] > 4): w['w'] = max(2.8, most); tight += 1
    log(tight, 'streets narrowed to the room between buildings')
    for w in d['ways']:
        if w['kind'] not in DRIVE or w['area']: continue
        if w['passage'] and w['line'] is not None and not w['bridge']: w['on'] = True
        if not w['on'] or w['line'].length < .5: continue
        if w.get('strip') is not None: (aloft if w['up'] else roads).extend(polys(w['strip'])); continue
        q = w['line'].buffer(w['w'] / 2, cap_style=1, quad_segs=4); (aloft if w['up'] else roads).append(clean(q.difference(below)) if w['kind'] == 'motorway' and not w['up'] else q)      # the highway's round ends must not lie under its own bridges
        if w['passage']: passages.append(w['line'].buffer(max(1.6, w['w'] / 2), cap_style=2))
        if w['kind'] == 'motorway' or w['access'] == 'no' and not w.get('bus') or w['service'] in ('parking_aisle', 'drive-through', 'emergency_access'): continue
        graph.append(w)
    if road: roads += road.gores; aloft += [q for g in road.walls_ for q in polys(g.intersection(AREA))]
    # ---- the street network: ways cut where they meet
    use = Counter(); byid = {}
    for w in graph:
        for i in w['n']: use[i] += 1
        use[w['n'][0]] += 1; use[w['n'][-1]] += 1
    gid, gxy, edges, epts, elanes, eup, ebike, epark, ebus = {}, [], [], [], [], [], [], [], []
    def gn(i, p):
        if i not in gid: gid[i] = len(gxy); gxy.append(p)
        return gid[i]
    for w in graph:
        pts, ids, s = w['p'], w['n'], 0
        for j in range(1, len(ids)):
            if use[ids[j]] < 2 and j != len(ids) - 1: continue
            seg = [p for k, p in enumerate(pts[s:j + 1]) if not k or p != pts[s + k - 1]]
            if len(seg) > 1 and LineString(seg).length > .3:
                edges.append((gn(ids[s], pts[s]), gn(ids[j], pts[j]), nm(w['name']), RANK[w['kind']], w['one'], int(round(w['w'] * 10)), 1 if w['up'] else 0, int(w['speed']))); eup.append(deck_heights(w, seg) if w['up'] else []); epts.append(np.asarray(seg, np.float32)); elanes.append(min(9, w['lanes'] or 1)); ebus.append(w.get('bus', 0)); ebike.append(bike_sides(w)); epark.append([0, 0] if w['up'] or w['tunnel'] else [w['park'][i] and not bike_sides(w)[i] for i in (0, 1)])
            s = j
    d['road'] = road; joins = defaultdict(list)      # where a ramp of the highway meets a street: the way it goes from there, how wide it is, which one
    for i, r in enumerate(road.ramps if road else []):
        for end in (0, -1):
            n = gid.get(r.ways[end]['n'][end])
            if not r.ties.get(end) and n is not None: a, b = r.q[end], r.q[min(8, r.n - 1) if end == 0 else max(-9, -r.n)]; l = math.dist(a, b) or 1; joins[n].append(((b[0] - a[0]) / l, (b[1] - a[1]) / l, float(r.wide[end]), i, end))
    deg = Counter(); arms = defaultdict(list)
    for i, e in enumerate(edges): deg[e[0]] += 1; deg[e[1]] += 1; arms[e[0]].append((i, 0)); arms[e[1]].append((i, 1))
    dl = [LineString(p) for p in epts]; dtree = STRtree(dl); log('network', len(gxy), 'nodes', len(edges), 'edges, %.1f km' % (sum(l.length for l in dl) / 1000))
    def road_at(x, z, r=6, maxrank=7):
        q = Point(x, z); best, bd = None, r
        for i in dtree.query(q.buffer(r)):
            if edges[i][3] > maxrank: continue
            dd = dl[i].distance(q)
            if dd < bd: best, bd = i, dd
        if best is None: return None
        l = dl[best]; s = l.project(q); a, b, c = l.interpolate(max(0, s - 1.5)), l.interpolate(min(l.length, s + 1.5)), l.interpolate(s); return best, math.atan2(b.y - a.y, b.x - a.x), c.x, c.y, bd, s
    # round the corners between streets that meet, as curbs are laid; where the City surveyed the sidewalk its own corner wins (tile())
    both = roads + aloft; rtree = STRtree(both); corners, high = [], []
    for n, (x, z) in enumerate(gxy):
        A = [edges[i] for i, _ in arms[n]]
        if len(A) < 3: continue
        rank = sorted(e[3] for e in A); r = 6 if rank[1] <= 3 else 4.5 if rank[1] <= 5 else 2.2; R = max(e[5] for e in A) / 20 + 2 * r + 3; c = Point(x, z).buffer(R); local = unary_union([both[i].intersection(c) for i in rtree.query(c)])
        for p in polys(local.buffer(r).buffer(-r).difference(local.buffer(.02))):
            if .2 < p.area < 34 and p.centroid.distance(Point(x, z)) < R * .8: (high if below.contains(p.centroid) else corners).append(p)
    # ---- the ground between the streets
    bld = []; dwell, town, planted = [], [], []; raised = []      # raised: what stands above the ground by the map, as the halls of a station do: paths go on below it
    for b in d['buildings']:
        for p in b['parts']:
            g = poly(p['r'], p['h'])
            if g.is_empty or p['y'] >= 2.4: continue
            bld.append(g)
            if b.get('lv', 0) > 0: raised.append((g, b['lv']))
        g = poly(b['parts'][0]['r']) if len(b['parts']) == 1 else unary_union([poly(p['r']) for p in b['parts']])
        if b['id'] in PLANTED: planted.append(g)
        (dwell if b['kind'] in DWELL and b['h'] < 16 and not b['shops'] else town if g.area > 70 else []).append(g)
    lots = [poly(l['ring']) for l in d['lots']]; walk = [poly(r[0], r[1:]) for r in d['sidewalks'] if len(r[0]) > 2]; grass, hard, loose, paths, trails, courts = [], [], [], [], [], []     # trails: the paths of asphalt, or named ones nobody recorded the surface of
    for p in d['parks']:
        g = poly(p['ring'], p['holes']); court = p['kind'] in ('pitch', 'recreation_ground') and (re.search('basketball|tennis|badminton|multi', p['sport']) or HARD.match(p['surface'])) and not re.search('turf|grass', p['surface'])
        (courts if court else hard if p['kind'] == 'plaza' else loose if p['kind'] == 'playground' or fields.sandy(p) else grass).append(g)
    for z in d['zones']:
        if z['kind'] in ('construction', 'brownfield'): loose.append(poly(z['ring']))
    x0, z0, x1, z1 = d['bounds']; W_, H_ = int(x1 - x0), int(z1 - z0); tall = np.memmap(os.path.join(CACHE, 'wide/above.i16'), '<i2', 'r', shape=(H_, W_)) if d.get('roofs') else None
    def over(g):        # how high a roof is over the ground, from the survey: the middle of what was measured on it, and None where nothing was
        a, b, c, e = g.bounds; i, k = int(a - x0), int(b - z0); v = np.asarray(tall[max(0, k):int(e - z0) + 1, max(0, i):int(c - x0) + 1]); zz, xx = np.mgrid[max(0, k):max(0, k) + v.shape[0], max(0, i):max(0, i) + v.shape[1]]; q = v[(v > 200) & (v < 1600) & shapely.contains_xy(g, xx + x0 + .5, zz + z0 + .5)]; return float(np.median(q)) / 100 if len(q) >= max(3, .25 * g.area) else None
    way = [(w['line'], w['w'] / 2) for w in d['ways'] if w['on'] and not w['up'] and w['kind'] != 'steps']; wayt = STRtree([l for l, _ in way]); d['play'], dirt, nets, told = fields.fields(d['parks'], d.get('roofs', []), AREA, over, lambda q: any(way[i][0].distance(q) < way[i][1] + .5 for i in wayt.query(q.buffer(12))), STRtree(bld), [q[:2] for q in d['things']['stop'] if q[3]])
    pumps = [poly(r['ring']) for r in d.get('roofs', []) if r['use'] == 'fuel']; lots += [q for g in pumps for q in polys(g.buffer(7, join_style=2)) if AREA.contains(q)]      # nobody mapped the asphalt round gas pumps: as far as a car needs to get to them
    around_ = way + [(l, edges[i][5] / 20) for i, l in enumerate(dl) if edges[i][3] <= 7]; arounds = STRtree([l for l, _ in around_])
    def line_at(q):
        i = arounds.query_nearest(q, max_distance=40); return min((around_[k] for k in i), key=lambda e: e[0].distance(q) - e[1]) if len(i) else None
    lakes = STRtree([g for g, _ in stretches])
    def lake(q):
        on = [(stretches[i][0].intersection(q).area, i) for i in lakes.query(q, 'intersects')]
        if not on: return 0, 0
        v = stretches[max(on)[1]][1]; return sum(a for a, _ in on), float(v(q.centroid.x, q.centroid.y) if callable(v) else v)
    def height_at(q, r):        # the highest thing of the survey within r metres
        if tall is None: return None
        i, k, r = int(q.x - x0), int(q.y - z0), int(math.ceil(r)); v = tall[max(0, k - r):k + r + 1, max(0, i - r):i + r + 1]; return float(v.max()) / 100 if v.size and v.max() > 600 else None
    def street_at(x, z):
        r = road_at(x, z, 5, 99); return None if r is None or edges[r[0]][3] >= 8 and edges[r[0]][5] < 25 else (r[1], r[2], r[3], edges[r[0]][5] / 10)
    small, lost, moved = fields.things(d.get('details', []), AREA, line_at, street_at, STRtree(bld), pumps, lake, height_at, [p for k, p, _, _ in d['play'] if k not in ('roof', 'posts', 'playground')]); d['play'] += small; loose += [poly(p) for k, p, _, _ in small if k == 'flowers']; log('small things', dict(Counter(k for k, _, _, _ in small)), 'left out', lost, 'moved off a path or street', moved)
    bare = STRtree(dirt); loose += dirt; d.setdefault('barriers', []).extend({'k': 'mesh', 'h': h, 'said': 1, 'p': list(l.coords)} for h, l in nets); log('fields', dict(Counter(k for k, _, _, _ in d['play'])), told)
    hard.append(Polygon([off_wall(*q) for q in ((-7, 3), (78, 2), (78, 16), (-7, 16))]))       # the terrace under the lane beside the National Arts Centre is paved up to the canal (photo)
    for w in d['ways']:
        if RANK.get(w['kind'], 11) < 8 or not w['on'] or w['inStreet'] or w['up'] or w['line'].length < .3: continue
        half = max(.7, w['w'] / 2); black = w['surface'] == 'asphalt' or not w['surface'] and w['name'] and w['kind'] != 'steps'
        if not w['surface'] and any(dirt[i].intersection(w['line']).length > 4 for i in bare.query(w['line'], 'intersects')): w = dict(w, surface='dirt'); black = False       # a shortcut worn across a baseball diamond is not paved
        if black and not LOOSE.match(w['surface']): trails.append((w['line'], half)); continue
        (loose if LOOSE.match(w['surface']) else paths).append(w['line'].buffer(half, cap_style=1, quad_segs=2))
    lidwalk = [q for g in walk if not lidded.is_empty and g.intersects(lidded) for q in polys(g.intersection(lidded)) if q.area > .5] + [w['line'].buffer(w['w'] / 2, cap_style=2) for w in d['ways'] if w['up'] and w['line'].intersects(lidded) and RANK.get(w['kind'], 11) >= 8 and w['surface'] != 'asphalt']
    walk = [q for g in walk for q in (polys(g.difference(below.buffer(1))) if g.intersects(below) else [g]) if q.area > .5]; walk = [q for g in walk for q in (polys(g.difference(BANK_LAWN)) if g.intersects(BANK_LAWN) else [g]) if q.area > .5]
    # the City's outlines run on over the edge of a slope (Nepean Point, the river's cliffs): what is steeper than about 35 degrees is paved only where a path is mapped
    sheer = unary_union(steep(.7, 12)).difference(unary_union([w['line'].buffer(max(.7, w['w'] / 2) + .4, quad_segs=2) for w in d['ways'] if w['on'] and not w['up']] + roads)); shapely.prepare(sheer)
    scraps = []
    def level(g):     # what is left of a sidewalk between two steep places is no sidewalk when it is that small
        if not sheer.intersects(g): return [g]
        out = []
        for q in polys(g.difference(sheer)): (scraps if q.area < min(40, .6 * g.area) else out).append(q)
        return out
    walk = [q for g in walk for q in level(g)]; log('scraps of sidewalk between steep places left out: %d, %d m2' % (len(scraps), sum(q.area for q in scraps))); hard = [q for g in hard for q in (polys(g.difference(sheer)) if sheer.intersects(g) else [g]) if q.area > .5]
    walk, tar = split_walks(walk, trails); tar += strips; log('pathways in the City\'s outlines', round(sum(g.area for g in tar)), 'm2'); tar += [q for g in courts for q in (polys(g.difference(sheer)) if sheer.intersects(g) else [g]) if q.area > .5]       # a hard court is asphalt, not slabs
    for u, k in zip(d.get('underpasses', []), d.get('pits', [])):     # the City's outlines and the paths of the map don't fit together in the hollow at the end of a tunnel (js/underpass.js)
        if 'hole' not in k: continue
        floor, ramp, lawn = underpass.surfaces(u, k); away = k['hole'].buffer(.05)
        for l in (walk, tar, paths, hard, loose, grass): l[:] = [q for g in l for q in (polys(g.difference(away)) if g.intersects(away) else [g])]
        walk += polys(floor); tar += polys(ramp); grass += polys(lawn)
    towny = unary_union([g.buffer(11, quad_segs=2) for g in town]).difference(unary_union([g.buffer(4.5, quad_segs=2) for g in dwell] + planted)); log('roads', len(roads), 'corners', len(corners), 'lots', len(lots), 'sidewalks', len(walk), 'paths', len(paths))
    # ---- crosswalks, where they are mapped; signals and stop signs at the ends of streets
    kinds = {'lines': 0, 'ladder': 1, 'zebra': 2}; hit = defaultdict(list); found = []
    for c in d['crossings']:
        l = LineString([c['pts'][i:i + 2] for i in range(0, len(c['pts']), 2)])
        for i in dtree.query(l):
            if edges[i][3] > 6: continue
            for q in ([g for g in getattr(l.intersection(dl[i]), 'geoms', [l.intersection(dl[i])]) if g.geom_type == 'Point'] if l.intersects(dl[i]) else []):
                s = dl[i].project(q); a, b = dl[i].interpolate(max(0, s - 1.5)), dl[i].interpolate(min(dl[i].length, s + 1.5)); y = math.atan2(b.y - a.y, b.x - a.x); u, v = dl[i].interpolate(s), l.coords
                k = l.project(q); m, n = l.interpolate(max(0, k - 1)), l.interpolate(min(l.length, k + 1)); turn = math.atan2(n.y - m.y, n.x - m.x)
                if any(abs(o[0] - q.x) + abs(o[1] - q.y) < 1.5 for o in found): continue
                hit[i].append((s, abs(math.sin(turn - y)))); found.append((q.x, q.y, y, edges[i][5] / 10, i, kinds.get(c['style'], 0), turn))
    ctl = np.zeros((len(edges), 2), np.uint8); nodes = STRtree([Point(p) for p in gxy]); lit = set()
    for x, z in d['signals']:
        for n in nodes.query(Point(x, z).buffer(15)):
            if deg[n] + len(joins[n]) >= 3 and math.hypot(gxy[n][0] - x, gxy[n][1] - z) < 15 and sum(edges[i][3] <= 6 for i, _ in arms[n]) + len(joins[n]) >= 3: lit.add(int(n))
        r = road_at(x, z, 2, 6)     # on an approach: the junction it stands before
        if r:
            i, s = r[0], r[5]; L = dl[i].length
            for end, far in ((0, s), (1, L - s)):
                n = edges[i][end]
                if far < 24 and deg[n] >= 3: lit.add(n)
    def close(a, b): return any(b in edges[i][:2] and dl[i].length < 27 for i, _ in arms[a])
    for n in lit:
        for i, end in arms[n]:
            other = edges[i][1 - end]
            if edges[i][3] > 6 or (edges[i][4] and end == 0) or (other in lit and close(n, other) and dl[i].length < 27): continue     # inside a junction with a median nobody stops twice
            ctl[i][end] = 1
    for x, z, every, way in d['things']['halt']:
        n = next((int(n) for n in nodes.query(Point(x, z).buffer(3)) if deg[n] >= 3), None)
        if n is not None: todo = [(i, end) for i, end in arms[n]] if every else []
        else:
            r = road_at(x, z, 2, 7); todo = []
            if r: i, s = r[0], r[5]; end = 1 if (way == 'forward' if way in ('forward', 'backward') and edges[i][4] else dl[i].length - s < s) else 0; todo = [(i, end)] if (dl[i].length - s if end else s) < 26 and deg[edges[i][end]] >= 3 else []
        for i, end in todo:
            if not ctl[i][end] and not (edges[i][4] and end == 0): ctl[i][end] = 2
    # how far from its ends a street's lines stop: at the stop line if there is one, else at the curb of the street it runs into
    trim = np.zeros((len(edges), 2), np.float32); bars = []
    for i, e in enumerate(edges):
        L = dl[i].length
        for end in (0, 1):
            n = e[end]
            if deg[n] + len(joins[n]) < 3: continue
            h = dl[i].interpolate(.5 if not end else L - .5); p = gxy[n]; ux, uz = h.x - p[0], h.y - p[1]; l = math.hypot(ux, uz) or 1; wide = 0
            for j, oe in arms[n]:
                if j == i or (edges[j][3] == 7 and e[3] < 7): continue
                o = dl[j].interpolate(.5 if not oe else dl[j].length - .5); vx, vz = o.x - p[0], o.y - p[1]; m = math.hypot(vx, vz) or 1; sin = abs(ux * vz - uz * vx) / l / m
                if sin > .4: wide = max(wide, edges[j][5] / 20 / sin)
            for vx, vz, w, _, _ in joins[n]:
                if (sin := abs(ux * vz - uz * vx) / l) > .4 and e[3] < 7: wide = max(wide, w / 2 / sin)
            t = min(wide + .8 if wide else 0, L * .45); cw = [(s if not end else L - s) + 1.6 + (1 / max(.5, si) - 1) * e[5] / 20 for s, si in hit[i] if (s if not end else L - s) < wide + 11]
            if cw: t = max(t, min(max(cw), L * .8))
            if ctl[i][end]: t = min(t + 1.1, L * .8); s = t if not end else L - t; a, b = dl[i].interpolate(s), dl[i].interpolate(s + (-.5 if not end else .5)); bars.append((a.x, a.y, math.atan2(b.y - a.y, b.x - a.x), e[5] / 10, i, end, ctl[i][end]))
            trim[i][end] = t
    cross = []; style = []
    for x, z, y, w, i, st, turn in found:
        L = dl[i].length; s = dl[i].project(Point(x, z)); lights = (ctl[i][0] == 1 and s < 30) or (ctl[i][1] == 1 and L - s < 30) or any(math.hypot(gxy[n][0] - x, gxy[n][1] - z) < 24 for n in lit); cross.append((x, z, y, w, 2 if lights else 1)); style.append((st, turn))
    log('crosswalks', len(cross), 'with lights', sum(c[4] == 2 for c in cross), '| junctions with lights', len(lit), '| stop lines', len(bars), 'of them at signs', sum(b[6] == 2 for b in bars))
    ending = {}      # how far before the street the cars of a ramp stop, and whether there are lights
    for n, L in joins.items():
        for ux, uz, w, i, end in L:
            wide = max([edges[j][5] / 20 / sin for j, oe in arms[n] for o in [dl[j].interpolate(.5 if not oe else dl[j].length - .5)] for vx, vz in [(o.x - gxy[n][0], o.y - gxy[n][1])] for sin in [abs(ux * vz - uz * vx) / (math.hypot(vx, vz) or 1)] if sin > .4] or [3]); ending[i, end] = dict(node=n, lit=int(n in lit), hold=round(wide + 1.9, 1))
            if end and n in lit: road.ramps[i].stop = wide + 1.9
    log('ramps that meet a street:', len(ending), 'with lights', sum(v['lit'] for v in ending.values()))
    # ---- things that stand on the ground: only what is mapped
    KIND = ['tree', 'lamp', 'phone', 'post', 'bollard', 'busstop', 'bench', 'tube', 'signal', 'dock', 'bin', 'belisha', 'cabinet', 'rack', 'fix', 'tap', 'table', 'patio']; K = {k: i for i, k in enumerate(KIND)}; pts, more = [], []; ways = [w for w in d['ways'] if w['on'] and RANK.get(w['kind'], 11) >= 8]; wtree = STRtree([w['line'] for w in ways])
    hl = [w for w in d['ways'] if w['on']]; high_or_low = STRtree([w['line'] for w in hl]); aloft_pts = []; masts_at = {}      # masts_at: they stay where they are, in the middle of the highway
    def facing(x, z, r=25, walkers=False):
        q = Point(x, z); a = road_at(x, z, r, 7); best = (a[2], a[3], a[4] - edges[a[0]][5] / 20) if a else None
        if walkers:
            for i in wtree.query(q.buffer(9)):
                l = ways[i]['line']; k = l.distance(q)
                if .4 < k < (best[2] if best else 9): c = l.interpolate(l.project(q)); best = (c.x, c.y, k)
        return math.atan2(best[1] - z, best[0] - x) if best else 0
    inner = AREA.buffer(-.5); shapely.prepare(inner); ramp = unary_union([Point(q[:2]).buffer(q[2]) for q in d['shut'] if q[3]])      # a raised street with trees on it (RAISED_STREETS): next/src/props.js puts them on its level
    def add(k, x, z, yaw, s=None, v=0, extra=None):
        q = Point(x, z)
        if not inner.contains(q): return
        if len(near_deck.query(q.buffer(1.1))) and below.distance(q) < 1:
            i = high_or_low.query_nearest(q, all_matches=False); level = hl[int(i[0])]['up']
            if k == 'tree' and below.contains(q) and not ramp.contains(q): return
            if level and k != 'tree': aloft_pts.append(len(pts))
        pts.append((K[k], x, z, yaw, nm(s), v)); more.append(extra)
    T = d['things']
    d['trees'] += [[*off_wall(s, 8), 5 + .3 * (s % 4), 3.4, 5, 15] for s in WALL['planters']]        # small trees in the planters under the lane, as a photo shows them; their species isn't known
    # a surveyed tree and a mapped path can both be a metre or two off: a tree on the asphalt of a path steps to its edge, unless another path, a street or a building is in the way
    trodden = [w for w in ways if re.fullmatch('cycleway|path|footway', w['kind']) and not w['inStreet'] and (not w['up'] or w['line'].interpolate(.5, normalized=True).within(ramp)) and w['walk'] not in ('sidewalk', 'crossing') and w['line'].length > 3]; ptree = STRtree([w['line'] for w in trodden]); stepped = 0
    paved = tar + [w['line'].buffer(max(.7, w['w'] / 2), quad_segs=2) for w in trodden] + [w['line'].buffer(.8, quad_segs=2) for w in ways if w['kind'] == 'cycleway' and w['inStreet'] and not w['up']]; streets = roads + lots + [g for g in aloft if g.intersects(ramp)]; pvtree, rdtree, bdtree = STRtree(paved), STRtree(streets), STRtree(bld)
    for t in d['trees']:
        q = Point(t[0], t[1]); near_q = q.buffer(5); hit = [paved[i] for i in pvtree.query(near_q) if paved[i].intersects(near_q)]
        if not any(g.distance(q) < .1 for g in hit): continue
        ground = unary_union(hit); blocked = [streets[i] for i in rdtree.query(near_q)] + [bld[i] for i in bdtree.query(near_q)]
        for r in np.arange(.2, 4.2, .2):
            spots = [p for k in range(24) for p in [Point(t[0] + r * math.cos(k * math.pi / 12), t[1] + r * math.sin(k * math.pi / 12))] if ground.distance(p) >= .3 and not any(g.distance(p) < .3 for g in blocked)]
            if spots: p = max(spots, key=lambda p: round(ground.distance(p), 3)); t[0], t[1] = p.x, p.y; stepped += 1; break
    log('trees moved to the edge of a path', stepped)
    # nor does a lamp, a bench or a bin stand on a bike path: it moves out to the edge, on its own side if there is room
    lanes = [w for w in trodden if w['kind'] == 'cycleway']; ltree = STRtree([w['line'] for w in lanes]); stepped = Counter()
    for k, gap in (('lamp', .45), ('bench', .7), ('bin', .5), ('fix', .5), ('tap', .5), ('table', 1.3)):
        for t in T[k]:
            q = Point(t[0], t[1]); on = [(lanes[i]['line'].distance(q) - lanes[i]['w'] / 2, i) for i in ltree.query(q.buffer(5), 'intersects')]
            if not on or min(on)[0] >= gap - .05: continue
            w = lanes[min(on)[1]]; s = w['line'].project(q); c = w['line'].interpolate(s); r = c.distance(q)
            if not 0 < s < w['line'].length: continue
            e, f = w['line'].interpolate(max(0, s - 1)), w['line'].interpolate(min(w['line'].length, s + 1)); g = e.distance(f) or 1; nx, nz = -(f.y - e.y) / g, (f.x - e.x) / g; own = 1 if (q.x - c.x) * nx + (q.y - c.y) * nz > 0 else -1; far = w['w'] / 2 + gap
            for side in (own, -own):
                p = Point(c.x + nx * far * side, c.y + nz * far * side); room = p.buffer(.25 if k == 'lamp' else gap * .8)
                if any(streets[i].intersects(room) for i in rdtree.query(room)) or any(bld[i].intersects(room) for i in bdtree.query(room)) or water.distance(p) < 1 or any(v['line'].distance(p) < v['w'] / 2 + .2 for v in (lanes[i] for i in ltree.query(p.buffer(4)))): continue
                t[0], t[1] = p.x, p.y; stepped[k] += 1; break
            else: stepped['no room'] += 1
    log('moved to the edge of a bike path', dict(stepped))
    # nor does a tree stand on a court: its own outline is a tree's crown in the survey, or a trunk a few metres off
    field = [LineString(p).buffer(w / 2 + .6, cap_style=2) for k, p, w, _ in d['play'] if k in ('tennis', 'pickleball', 'badminton', 'volleyball', 'basketball', 'halfcourt', 'soccer', 'football')] + [poly(p).buffer(.5) for k, p, _, _ in d['play'] if k in ('pool', 'splash', 'bleachers', 'fountain') and len(p) > 2] + [g.buffer(1.2) for g in pumps]; fdtree = STRtree(field); was = len(d['trees'])
    d['trees'] = [t for t in d['trees'] if not any(field[i].contains(Point(t[0], t[1])) for i in fdtree.query(Point(t[0], t[1]), 'intersects'))]; log('trees on a field left out', was - len(d['trees']))
    if road:      # nor on the highway, or in the walls beside it
        d['stands'] = road.stand(d['ways'], bld); room = unary_union([road.area.buffer(1.4)] + [LineString(p[:, :2]).buffer(1.1) for k, _, p in d['stands']['solids'] if k]); shapely.prepare(room); was = len(d['trees']); d['trees'] = [t for t in d['trees'] if not room.contains(Point(t[0], t[1]))]; log('trees on the highway left out', was - len(d['trees']), road.told)
        b0 = len(d.get('barriers', [])); zone = unary_union([road.area, road.high]).buffer(2.4); d['barriers'] = [b for b in d.get('barriers', []) if b['k'] not in ('wall', 'guard', 'stone', 'retaining') or len(b['p']) < 2 or (l := LineString(b['p'])).intersection(zone).length < .5 * l.length]; log('walls and rails of the map that the highway brings itself', b0 - len(d['barriers']))
        masts = STRtree([Point(q[:2]) for q in d['stands']['lamps']]); T['lamp'] = [q for q in T['lamp'] if not (road.area.contains(Point(q[0], q[1])) or len(masts.query(Point(q[0], q[1]), predicate='dwithin', distance=4)))]
    for t in d['trees']: add('tree', t[0], t[1], (t[0] * 12.9898 + t[1] * 78.233) % 6.283, None, int(t[2] * 10), (t[3], t[4], t[5]))
    # Where cars cross the lanes of Laurier Avenue West and O'Connor Street the lane is painted green (photos of 2011 to 2017, tools/data/landmark-photos.md). Nobody mapped the colour anywhere else
    painted = {nm('Laurier Avenue West'), nm("O'Connor Street")}
    for c in d['crossrides']:
        l = LineString(np.asarray(c['pts']).reshape(-1, 2)); m = l.interpolate(.5, normalized=True); a, b = l.coords[0], l.coords[-1]; turn = math.atan2(b[1] - a[1], b[0] - a[0]); r = [i for i in dtree.query(m.buffer(12), 'intersects') if edges[i][2] in painted]
        for i in r:
            s_ = dl[i].project(m); p, q = dl[i].interpolate(max(0, s_ - 3)), dl[i].interpolate(min(dl[i].length, s_ + 3))
            if abs(math.cos(math.atan2(q.y - p.y, q.x - p.x) - turn)) > .9: c['green'] = 1
    log('bike crossings painted green', sum(c.get('green', 0) for c in d['crossrides']))
    canal = unary_union([poly(w['ring'], w['holes']) for w in d['water'] if roadside.CANAL.search(w['name'] or '')]); shapely.prepare(canal)
    d['fences'], moved, away = roadside.fences(d.get('barriers', []), canal, below, [(w['line'], w['w'] / 2) for w in d['ways'] if w['on'] and not w['up'] and RANK.get(w['kind'], 11) < 8], [(w['line'], max(.7, w['w'] / 2)) for w in ways if not w['up'] and not w['inStreet']], bld, water, inner)
    log('fences', {k: round(sum(l.length for q, _, l in d['fences'] if q == k)) for k in roadside.KINDS}, 'm;', moved, 'points moved off a path, %d m left open for ways and buildings' % away); lamps = Counter()
    for x, z, mount, tall, arms, _, gatineau in T['lamp']:
        q = Point(x, z); r = road_at(x, z, 14, 6); street = r[4] - edges[r[0]][5] / 20 if r else 99; path = min((ways[i]['line'].distance(q) - ways[i]['w'] / 2 for i in wtree.query(q.buffer(8)) if ways[i]['walk'] not in ('sidewalk', 'crossing')), default=99); v = roadside.lamp(mount, tall, arms, street, path, canal.distance(q), gatineau)
        lamps[v % 10] += 1; add('lamp', x, z, facing(x, z, 25, True), None, v)
    for x, z, ux, uz, h, up in d['stands']['lamps'] if road else []:      # the masts of the highway, with an arm over either direction
        if not inner.contains(Point(x, z)): continue
        lamps[8] += 1; masts_at[len(pts)] = (x, z, up); pts.append((K['lamp'], x, z, math.atan2(ux, -uz), 0, int(round(h * 10)) * 10 + 8)); more.append(None)
    log('lamps', {k: lamps[n] for k, n in roadside.LAMPS.items()})
    for x, z, way, back in T['bench']: add('bench', x, z, math.radians(way - 90) if way is not None else facing(x, z, 25, True), None, back)
    for x, z in T['bin']: add('bin', x, z, facing(x, z))
    for k in ('fix', 'tap', 'table'):       # for people on bikes: repair stations, drinking water, picnic tables
        for x, z in T[k]: add(k, x, z, facing(x, z, 25, True))
    tables = [0, 0]      # a patio keeps off the street, the paths and whatever stands there already
    for x, z, yaw in T.get('patio', []):
        q = Point(x, z); there = q.buffer(3); tables[0] += 1
        if any(streets[i].distance(q) < 1.1 for i in rdtree.query(there)) or any(bld[i].distance(q) < .8 for i in bdtree.query(there)) or any(w['line'].distance(q) < w['w'] / 2 + .9 for w in (trodden[i] for i in ptree.query(there)) if w['kind'] != 'footway') or water.distance(q) < 1.5: continue
        add('patio', x, z, yaw); tables[1] += 1
    log('patio tables', tables[1], 'of', tables[0], 'have room')
    for x, z in T['bollard']: add('bollard', x, z, facing(x, z))
    aside = 0
    glass = [poly(r['ring']) for r in d.get('roofs', []) if r['use'] == 'glass']
    for x, z, name, shelter, ref in T['stop']: # a stop that the map has in the middle of a path stands beside it, on the side of the street if there is room
        q = Point(x, z); shelter = shelter if all(g.distance(q) > 12 for g in glass) else 0      # (its shelter is mapped with its real outline)
        on = [trodden[i] for i in ptree.query(q.buffer(3)) if trodden[i]['kind'] != 'footway' and trodden[i]['line'].distance(q) < trodden[i]['w'] / 2 + (1 if shelter else .3)]
        if on:
            w = min(on, key=lambda w: w['line'].distance(q)); s = w['line'].project(q); a, b = w['line'].interpolate(max(0, s - 1)), w['line'].interpolate(min(w['line'].length, s + 1)); c = w['line'].interpolate(s); l = math.hypot(b.x - a.x, b.y - a.y) or 1; off = w['w'] / 2 + (1.5 if shelter else .5)
            spots = [p for k in (1, -1) for p in [Point(c.x - (b.y - a.y) / l * off * k, c.y + (b.x - a.x) / l * off * k)] if not any(streets[i].distance(p) < .9 for i in rdtree.query(p.buffer(1))) and not any(bld[i].distance(p) < 1 for i in bdtree.query(p.buffer(1.2))) and not any(v is not w and v['line'].distance(p) < v['w'] / 2 + .4 for v in (trodden[i] for i in ptree.query(p.buffer(3))))]
            if spots: p = min(spots, key=lambda p: min([streets[i].distance(p) for i in rdtree.query(p.buffer(30))] or [99])); x, z = p.x, p.y; aside += 1
        add('busstop', x, z, facing(x, z), name, shelter)
    log('bus stops moved off a path', aside)
    for x, z, ax, az, yaw in d['poles']: add('signal', x, z, math.atan2(-math.cos(yaw), -math.sin(yaw)), None, round(-ax * math.cos(yaw) + az * math.sin(yaw), 2))     # v: how far its arm reaches to the left of the traffic it stops
    for x, z, cap, form, roof in T['rack']:
        if form in ('wall_loops', 'handlebar_holder', 'shed'): n = max(1, min(6, cap // 2)); v = 2
        elif form == 'bollard' or form == 'post_hoop': n = max(1, min(6, cap // 2)); v = 1
        else: n = max(1, min(10, (cap + 1) // 2)); v = 0
        y = facing(x, z, 25, True); c, s = -math.sin(y), math.cos(y)     # a row along the curb, each stand across it
        for i in range(n): k = (i - (n - 1) / 2) * (.85 if v != 1 else 1.6); add('rack', x + c * k, z + s * k, y, None, v)
    log('things', {KIND[k]: n for k, n in sorted(Counter(p[0] for p in pts).items())})
    # ---- tiles
    def T_(gs): gs = [p for g in gs for p in polys(g)]; return (STRtree(gs), gs)
    def cells(g, s=128):     # (as big() below, but for a shape with thousands of pieces)
        out = []
        for p in polys(g):
            a, b, c, e = p.bounds; i0, i1, j0, j1 = int(a // s), int(c // s), int(b // s), int(e // s)
            if i0 == i1 and j0 == j1: out.append(p); continue
            shapely.prepare(p)
            for i in range(i0, i1 + 1):
                for j in range(j0, j1 + 1):
                    q = box(i * s, j * s, (i + 1) * s + .01, (j + 1) * s + .01)
                    if p.intersects(q): out += polys(p.intersection(q))
        return out
    big = cells if WIDE else lambda g: [p for x in np.arange(X0 - 20, X1 + 20, 128) for z in np.arange(Z0 - 20, Z1 + 20, 128) for p in polys(g.intersection(box(x, z, x + 128.01, z + 128.01)))]; bypt = defaultdict(list)
    top = set(aloft_pts); deckroad = unary_union(aloft + high)
    for i, p in enumerate(pts):
        if i not in top and i not in masts_at: bypt[(math.floor(p[1] / TILE), math.floor(p[2] / TILE))].append((i, (p[1], p[2], p[0])))
    btree = STRtree(bld)
    # ---- the paths that nobody clears in winter, as far as their asphalt goes: outlines without holes, in pieces of 64 m
    left = [w for w in d['ways'] if w['plow'] == 2 and w['on'] and not w['inStreet'] and not w['up'] and RANK.get(w['kind'], 11) >= 8 and w['kind'] != 'steps' and w['line'].length > 4]; firm = tar + walk + paths; ftree = STRtree(firm); snow = []
    for w in left:
        half = max(.7, w['w'] / 2); room = w['line'].buffer(half + 2.2, cap_style=2, quad_segs=2); snow.append(unary_union([w['line'].buffer(half + .05, quad_segs=2)] + [firm[i].intersection(room) for i in ftree.query(room, 'intersects')]))
    swept = [w['line'].buffer(max(.7, w['w'] / 2) + .4, cap_style=2, quad_segs=2) for w in d['ways'] if w['on'] and not w['up'] and w['line'].length > .5 and RANK.get(w['kind'], 11) >= 8 and w['plow'] != 2] + roads + corners + lots; wtree2 = STRtree(swept); snowed = []
    def whole(p):      # a piece with a hole is cut through the hole
        if not p.interiors: return [p]
        x = p.interiors[0].centroid.x; a, b, c, e = p.bounds; return [r for q in (box(a, b, x, e), box(x, b, c, e)) for g in polys(p.intersection(q)) for r in whole(g)]
    for g in cells(unary_union(snow), 64):
        hit = [swept[i] for i in wtree2.query(g, 'intersects')]; g = g.difference(unary_union(hit)) if hit else g
        snowed += [np.asarray(q.exterior.coords, np.float32) for p in polys(g.simplify(.04)) if p.area > .5 for q in whole(p)]
    d['snowed'] = snowed; log('paths nobody clears in winter: %.1f km, %d outlines' % (sum(w['line'].length for w in left) / 1000, len(snowed)))
    for e, l in zip(edges, dl):     # streets that run under a building keep their lanes: the game opens an archway there
        for i in btree.query(l):
            for q in lines(l.intersection(bld[i])):
                if q.length > .3 and e[3] <= 6 and not e[6]: passages.append(l.intersection(q.buffer(2.6)).buffer(e[5] / 20, cap_style=2, join_style=2))
    share = dict(decks=T_([k['poly'] for k in decks]), aloft=T_(aloft + high), asphalt=T_([w['line'].buffer(w['w'] / 2, cap_style=2) for k in decks for w in k['ways'] if RANK.get(w['kind'], 11) > 7 and w['surface'] == 'asphalt']), bld=T_(bld), water=T_(big(water)), roads=T_(roads), corners=T_(corners), lots=T_(lots), walk=T_(walk), passages=T_(passages), grass=T_(grass), hard=T_(hard), loose=T_(loose), paths=T_(paths), tar=T_(tar), steep=T_(steep()), town=T_(big(towny)), lids=T_(lids), lidwalk=T_(lidwalk))
    jobs = [(tx, tz) for tx in range(math.floor(X0 / TILE), math.ceil(X1 / TILE)) for tz in range(math.floor(Z0 / TILE), math.ceil(Z1 / TILE)) if AREA.intersects(box(tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE))]; log('tiles', len(jobs))
    def work():      # every tile gets only what is near it: the whole map eight times over would not fit into the memory
        for job in jobs: b = around(*job); yield job, dict({k: [gs[i] for i in tr.query(b)] if gs else [] for k, (tr, gs) in share.items()}, pts=bypt.get(job, []))
    with Pool(int(os.environ.get('OTTAWA_JOBS', 8)), init, (dict(edge=AREA),)) as pool: res = list(pool.imap(safe_tile, work(), chunksize=2))
    bad = [r for r in res if len(r) == 2]
    if bad: log(len(bad), 'tiles failed'); [print(j, t[-900:]) for j, t in bad[:3]]; sys.exit(1)
    tot = Counter()
    for r in res: tot.update(r[3])
    log('ground m2', {k: round(v) for k, v in tot.items()})
    g = Pack(); idx, V, I, kerbs, keep, lows, ups = [], [], [], [], {}, [], []; vo = io = 0
    for i in top:       # onto the bridge's sidewalk
        x, z = pts[i][1:3]; q = Point(x, z); p = below
        if not p.buffer(-.45).contains(q): c = p.buffer(-.5).boundary; c = c.interpolate(c.project(q)); x, z = c.x, c.y
        if deckroad.buffer(.3).contains(Point(x, z)):
            c = deckroad.buffer(.5).boundary; c = c.interpolate(c.project(Point(x, z)))
            if not p.contains(c) or c.distance(q) > 6: continue
            x, z = c.x, c.y
        keep[i] = (x, z)
    for i, (x, z, up) in masts_at.items():
        keep[i] = (x, z)
        if up: top.add(i)
    def layers(job, out, kb):
        nonlocal vo, io, kerbs
        row = [*job]
        for k in ('road', 'pave', 'grass', 'gravel'): v, i = out[k]; row += [vo, len(v), io, len(i)]; V.append(v); I.append(i); vo += len(v); io += len(i)
        v, i = out['path']; fifth = [vo, len(v), io, len(i)]; V.append(v); I.append(i); vo += len(v); io += len(i)      # the fifth layer came later, so it stands at the end of the row
        row = row + [len(kerbs), len(kb), 0, 0] + fifth; kerbs += kb; return row
    for job, out, kb, _, pp, low, over in sorted(res, key=lambda r: r[0]):
        idx.append(layers(job, out, kb))
        if low: lows.append(layers(job, *low))
        if over: ups.append(layers(job, *over))
        for i, x, z in pp: keep[i] = (x, z)
    g.add('v', np.concatenate(V).ravel()); g.add('i', np.concatenate(I)); g.polylines('kerb', kerbs); g.polylines('yellow', []); g.polylines('centre', []); g.add('ckind', [], np.uint8)
    g.add('cross', [v for c in cross for v in c], np.float32); g.add('cstyle', [v for c in style for v in c], np.float32); g.add('stops', [v for b in bars for v in b], np.float32)
    vs, ts, ys, n = [], [], [], 0
    for q, level in stretches:
        if callable(level): a, b, y = level_mesh(q.simplify(.3), level)
        else: a, b = mesh(q.simplify(.1)); y = np.full(len(a), level, np.float32)
        vs.append(a); ts.append(b + n); ys.append(y); n += len(a)
    g.add('river.v', np.concatenate(vs).ravel()); g.add('river.i', np.concatenate(ts)); g.add('river.y', np.concatenate(ys)); inb = AREA.buffer(-.3); bank, level_at, bank_open = [], [], []; wtree_ = STRtree([q for q, _ in stretches])
    # nobody rides into the water, except that a street may cross its edge: where a bridge starts a few metres before or after it
    edges_ = lines(water.boundary); etree_ = STRtree(edges_); over_ = [w['line'].buffer(w['w'] / 2 + .5, cap_style=3) for w in d['ways'] if w['on'] and not w['up'] and w['kind'] != 'steps' and len(etree_.query(w['line'], predicate='dwithin', distance=3))]; otree_ = STRtree(over_)
    for q, level in stretches:
        rest = unary_union([stretches[i][0] for i in sorted(wtree_.query(q.buffer(1))) if stretches[i][0] is not q]).buffer(.05)
        for l in lines(q.simplify(.1).boundary.intersection(inb).difference(rest)):
            cross = [over_[i] for i in sorted(otree_.query(l, predicate='intersects'))]; cross = unary_union(cross) if cross else None
            for part, free in [(l, 0)] if cross is None else [(q_, 0) for q_ in lines(l.difference(cross))] + [(q_, 1) for q_ in lines(l.intersection(cross))]:
                if part.length > .3: bank.append(np.asarray(part.coords, np.float32)); bank_open.append(free); level_at.extend([level(*c) for c in part.coords] if callable(level) else [level] * len(part.coords))     # (one for every point)
    for k in ('pond', 'bridge', 'rail'): g.add(k + '.v', [], np.float32); g.add(k + '.i', [], np.uint32)
    g.polylines('bank', bank); g.add('bank.y', level_at, np.float32); g.add('bankopen', bank_open, np.uint8); log('shore', len(bank), 'pieces,', sum(bank_open), 'of them under a street')
    for k in ('parapet', 'pondedge', 'railedge'): g.polylines(k, [])
    rims, of = [], []
    for n, k in enumerate(decks):
        for p in polys(k['poly']):
            for i, r in enumerate((p.exterior, *p.interiors)): rims.append(np.asarray(shapely.geometry.polygon.orient(Polygon(r), -1 if i else 1).exterior.coords, np.float32)); of.append(n)     # (the deck is always on the same side of its rim: next/src/deck.js)
    g.polylines('rim', rims); g.add('rimof', of, np.uint16); a, b = mesh(unary_union([k['poly'] for k in decks])); piers = [(n, *q) for n, k in enumerate(decks) for q in make_piers(k, water, d['ways'], RANK)]; log('piers', len(piers)); g.add('pier', [v for p in piers for v in p], np.float32)
    driven = lambda k: any(w is q for w in k['road'] for q in graph); lone = [dict(p=w['p'], ys=w['ys'], w=w['w'], n=n, hold=[int(w['id'] in DECKS)] * 2) for n, k in enumerate(decks) if not driven(k) for w in (k['road'] or k['ways']) if 'strip' not in w]     # decks without traffic (footbridges, highways, the busway): the street network doesn't know them
    # and where a footbridge shares its deck with a street but runs apart from it, as beside Chaudière Private, it keeps its own height
    apart = []; beside = {i for r in RAISED_STREETS for i in r['ways']} if WIDE else set()
    for n, k in enumerate(decks):
        if not driven(k) or 'pit' in k or k.get('closed'): continue
        for w in k['ways']:
            if w['id'] in beside and not any(w is q for q in k['road']): lone.append(dict(p=w['p'], ys=w['ys'], w=w['w'], n=n, hold=[1, 1], beside=1)); continue      # (its sidewalks lie as high as the street, whatever runs lower beside them)
            if '~' in w['id'] or any(w is q for q in k['road']) or w['kind'] not in ('footway', 'path', 'cycleway', 'pedestrian') or len(w['ys']) < 2 or w['line'].length < 14: continue
            off = w['line'].difference(unary_union([q['line'].buffer(q['w'] / 2 + w['w'] / 2 + 3, cap_style=2) for q in k['road']])).length
            if off > 12 and off > .6 * w['line'].length: apart.append('%s %.0f m of %s' % (w['id'], off, k['name'])); lone.append(dict(p=w['p'], ys=w['ys'], w=w['w'], n=n, hold=[1, 1]))
    lone += [dict(p=[q for q, _ in v], ys=[y for _, y in v], w=2, n=n, hold=[1, 1], after=1) for n, k in enumerate(decks) for w in k['ways'] for v in [OWN_DECK.get(w['id'])] if v]
    log('footbridges that keep their own height beside a street:', len(apart), ', '.join(apart))
    if road: B = road.bed(); g.polylines('hway', [c for c, _, _, _ in B]); g.add('hwayat', [v for _, w, up, _ in B for v in (int(round(w * 10)), up)], np.uint8); g.polylines('hwayup', [np.asarray(y, np.float32).reshape(-1, 2) for _, _, _, y in B])      # the lanes of the highway get their heights as the streets do
    g.save('ground.json', dict(churches=d['churches'], tile=TILE, tiles=idx, under=lows, over=ups, bounds=[X0, Z0, X1, Z1], area=d.get('area') or [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], zero=d['zero'], decks=[dict(name=k['name'], slab=d['underpasses'][k['pit']].get('slab', underpass.SLAB) if 'pit' in k else k['own']['slab'] if k.get('own') else 1.15 if k['road'] else .55, plaza=int(k['plaza']), closed=int(k.get('closed', 0)), **(dict(highway=1, ends=k['ends']) if k.get('highway') else {}), **(dict(shut=k['shut']) if k['shut'] else {}), **(dict(own=1) if k.get('own') else {}), **(dict(pit=1, **underpass.marks(d['underpasses'][k['pit']])) if 'pit' in k else {})) for k in decks], pits=[underpass.nodes(u, k, CACHE, d['bounds'], TERRAIN, [(w['line'], w['w'] / 2 + 3.2) for w in d['ways'] if w['up'] and w['kind'] in DRIVES and w['line'] is not None and w['line'].distance(k['deck']) < 5], d['zero']) for u, k in zip(d.get('underpasses', []), d.get('pits', []))] + [underpass.mound(m, TERRAIN, d['zero']) for m in d.get('mounds', [])], lone=lone, wall=WALL, low=sorted(LOW), open=sorted(w['id'] for w in d['ways'] if w.get('open'))))
    buildings(d, nm)
    if road:
        put = lambda p, r, end: dict(ending.get((road.ramps.index(r), end), {}), x=round(float(p[0]), 2), z=round(float(p[1]), 2)); json.dump(dict(d['stands']['out'], **road.drive(put)), open(os.path.join(OUT, 'highway.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    # ---- streets and points
    s = Pack(); s.add('nodes', gxy, np.float32); s.head['nodes'][2] = len(gxy) * 2; s.add('edges', np.array(edges, np.int32).ravel()); s.polylines('edge', epts); s.add('lanes', elanes, np.uint8); s.add('busway', ebus, np.uint8); s.add('bike', np.array(ebike, np.uint8).ravel()); cycling(s, d); played(s, d); s.polylines('upy', [np.asarray(e, np.float32).reshape(-1, 2) for e in eup]); s.add('ctl', ctl.ravel()); s.add('trim', trim.ravel())
    named = [w for w in d['ways'] if RANK.get(w['kind'], 11) >= 8 and w['name'] and w['on']]; s.polylines('walk', [np.asarray(w['p'], np.float32) for w in named]); s.add('walkname', [nm(w['name']) for w in named], np.uint32); s.add('walkat', [v for w in named for v in (int(round(w['w'] * 10)) if w['kind'] == 'cycleway' and not w['inStreet'] else 0, 1 if w['up'] else 0)], np.uint8)      # the width of a pathway one may ride on (a jump on the map lands there), 0 for the others
    q = [(p[0], *keep[i], *p[3:]) for i, p in enumerate(pts) if i in keep]; s.add('pts', np.array(q, np.float32).ravel()); s.add('ptsup', [1 if i in top else 0 for i in range(len(pts)) if i in keep], np.uint8); s.add('tree', [v for i, m in enumerate(more) if m and i in keep for v in m], np.float32)
    log('kept', {KIND[k]: n for k, n in sorted(Counter(p[0] for p in q).items())})
    s.add('signals', [v for x, z, y, w, i, end, k in bars if k == 1 for v in (x, z, y, i)], np.float32)
    # ---- parked cars: none across a path, nor where one comes out onto a street
    foot = [w for w in ways if not w['up'] and not w['inStreet'] and w['walk'] != 'sidewalk' and w['line'].length > 3]
    # paths that run through a building, at a station for example: its walls open over them, as over a street (src/buildings.js). A little longer than mapped, or a wall at the very end would stay shut
    rstree = STRtree([g for g, _ in raised]); open_ = lambda w: bool(w['passage'] or w.get('cov') or w['id'] in THROUGH or any(raised[i][1] > w['layer'] and raised[i][0].intersection(w['line']).length > 1 for i in rstree.query(w['line'], 'intersects')))
    walks = [w for w in ways if not w['up'] and w['kind'] in ('cycleway', 'path', 'footway', 'pedestrian') and w['gate'] < 0 and w['line'].length > 1 and not w['area']]; inner = lambda w: sum(bld[i].intersection(w['line']).length for i in bdtree.query(w['line'], 'intersects'))
    arch = [(w, sure) for w in walks for sure in [open_(w)] if (sure or w['kind'] in ('cycleway', 'path') and not w['inStreet'] and w['walk'] != 'sidewalk' and w['line'].length > 3) and inner(w) > (.4 if sure else 1.5)]      # sure: the map says that it passes through; another one that ends inside has a door
    s.polylines('arch', [np.asarray(longer(w['line'], .8).coords, np.float32) for w, _ in arch]); s.add('archw', [min(127, int(round(max(1.8, w['w']) * 10))) + 128 * sure for w, sure in arch], np.uint8); log('paths that run through a building', len(arch), 'of them by the map', sum(q for _, q in arch))
    q0 = [(p[1], p[2]) for i, p in enumerate(pts) if i in keep and i not in top and KIND[p[0]] in ('tree', 'lamp', 'signal', 'bench', 'rack', 'busstop')]; solid = [*bld, *walk, *[w['line'].buffer(w['w'] / 2 + .3) for w in ways if not w['up']], *[w['line'].buffer(max(w['w'] / 2, .75) + .6) for w in foot], *[Point(*p).buffer(.6) for p in q0], *([below] if not below.is_empty else [])]
    lot = parking.stalls([(q, l['side']) for l, r in zip(d['lots'], lots) for q in polys(r.intersection(AREA.buffer(-1)))], d['ways'], solid); s.add('stalls', np.array(lot, np.float32).ravel())
    off = [((x, z), 9 + w / 2) for x, z, y, w, i, st, turn in found] + [((b[0], b[1]), 12) for b in bars] + [((p[1], p[2]), 16) for p in pts if KIND[p[0]] == 'busstop']; rows = parking.curbs(edges, dl, epark, off, deg, [(w['line'], w['w']) for w in foot])
    log('parking', len(lots), 'lots with', len(lot), 'stalls;', len(rows), 'rows at a curb, %d m' % sum(r[3] - r[2] for r in rows), 'on', sum(1 for w in graph if any(w['park'])), 'streets')
    s.save('streets.json', dict(names=names, hoods=d['hoods'], kinds=KIND, signs=d['signs'], rows=rows))

# ---------------------------------------------------------------- buildings
# our kinds of walls (js/wall-colours.js) in the engine's materials: 0 stock brick, 1 red brick, 2 stucco, 3 stone, 4 glass, 5 concrete, 6 plain
MAT = {0: 3, 1: 1, 2: 3, 3: 4, 6: 5, 7: 5, 8: 5, 9: 5, 10: 4, 11: 5, 12: 3, 13: 5}; GLASS = [0x6f8894, 0x7d9096, 0x5e7884, 0x8a979a, 0x566b78]
# what a building is for: 1 house, 2 flats, 3 offices and shops, 4 hotel, 5 school, university, public building, 6 garage or shed, 0 not said
WHAT = {'house': 1, 'detached': 1, 'semidetached_house': 1, 'terrace': 1, 'apartments': 2, 'residential': 2, 'residence': 2, 'dormitory': 2, 'office': 3, 'commercial': 3, 'retail': 3, 'hotel': 4, 'university': 5, 'school': 5, 'public': 5, 'civic': 5, 'hospital': 5, 'college': 5, 'kindergarten': 5, 'government': 5, 'garage': 6, 'garages': 6, 'shed': 6}
def buildings(d, nm):
    ids = []; R, foot, at, abc, shops = [], [], [0], [], []; busy = [g for r in d['sidewalks'] if len(r[0]) > 2 for g in polys(poly(r[0], r[1:]))] + [LineString(w['p']).buffer((w['w'] or 2) / 2, cap_style=2, quad_segs=1) for w in d['ways'] if len(w['p']) > 1 and w['kind'] != 'steps' and not w['bridge'] and not w['tunnel']]; rides = [w['kind'] in ('path', 'cycleway') for w in d['ways'] if len(w['p']) > 1 and w['kind'] != 'steps' and not w['bridge'] and not w['tunnel']]; rides = {len(busy) - len(rides) + i for i, r in enumerate(rides) if r}; tree = STRtree(busy); room = []      # sidewalks, paths and streets: a porch must not stand on them
    for b in d['buildings']:
        church = bool(re.match('church|cathedral|chapel|synagogue|mosque', b['kind'] or '')); seed = b['seed']; colour = b['colour']; mat = MAT.get(b['style'], 5); main = -1; most = 0; first = len(R); recs = []
        if colour is None: colour = GLASS[seed % 5] if mat == 4 else 0xc9c1b0 if mat == 3 else 0x8a4f42 if mat == 1 else 0xb8b2a6
        if mat == 1:
            r, g_, bl = colour >> 16, colour >> 8 & 255, colour & 255
            if r - g_ < 38 or g_ - bl > 32: mat = 0     # buff and brown brick
        if b['style'] in (9, 11) and (colour >> 16) - (colour & 255) > 50: mat = 1 if (colour >> 16) - (colour >> 8 & 255) >= 38 else 0     # flats in brick, not concrete
        if church: mat = 6
        for p in b['parts']:
            ring, hs = p['r'], p['h']; x0, z0 = ring[0]; g = Polygon(ring, [h for h in hs if len(h) > 2]); g = g if g.is_valid else g.buffer(0)
            for q in polys(g):
                if q.area < .8: continue
                q = shapely.geometry.polygon.orient(q, 1); r = np.asarray(q.exterior.coords)[:-1]; planes = [(a + u * (r[0][0] - x0) + v * (r[0][1] - z0), u, v) for a, u, v in p['p']]; hh = [np.asarray(i.coords)[:-1] for i in q.interiors if Polygon(i).area > 1.5]
                roof = lambda x, z: min(a + u * (x - r[0][0]) + v * (z - r[0][1]) for a, u, v in planes); tops = [roof(x, z) for x, z in r] + [roof(x, z) for h in hh for x, z in h]; flat = len(planes) == 1 and planes[0][1] == 0 and planes[0][2] == 0; low, high = min(tops), max(tops)
                if not flat:
                    for x in np.linspace(q.bounds[0], q.bounds[2], 14):
                        for z in np.linspace(q.bounds[1], q.bounds[3], 14):
                            if q.contains(Point(x, z)): high = max(high, roof(x, z))
                m, c = mat, colour
                if p['n'] or q.area < 14 and p['y'] > 2: m = 6
                if p['g']: m, c = 4, GLASS[seed % 5]
                if p['w'] is not None: c = p['w']
                recs.append([high, p['y'], high - low if not flat else 0, m, c, seed, 1 if (church or p['n']) else 0, p['m'], q.area, 1 if p['n'] else 0]); foot.append([r] + hh); abc.extend(planes); at.append(len(abc))
                size = q.area * low if not p['y'] and not p['n'] else 0
                if size > most: most, main = size, len(recs) - 1
        if not recs: continue
        ids.append(b['id'])
        whole = unary_union([Polygon(f[0]).buffer(0) for f in foot[len(R):len(R) + len(recs)]]); i, far = tree.query_nearest(whole, max_distance=9, return_distance=True, all_matches=False); near = [(whole.distance(busy[k]), k) for k in tree.query(whole.buffer(4))]; near = [v for v, k in near if v > .05 or k in rides] or [9 if not len(far) or far[0] < .05 else far[0]]; room += [min(90, int(min(near) * 10))] * len(recs)      # (a footway that ends at the door doesn't count)
        main = max(main, 0); open_ = [s for s in b['shops'] if s[2] != 'vacant']; polyg = [Polygon(f[0]) for f in foot[first:first + len(recs)]]; use = [0] * len(recs)
        for x, z, kind, name, osm in b['shops']:
            k = min((i for i in range(len(recs)) if recs[i][1] < 2.4 and not recs[i][9]), key=lambda i: polyg[i].boundary.distance(Point(x, z)), default=main); use[k] = max(use[k], 1 if kind != 'vacant' or not open_ else 0); shops.append((x, z, nm(name) if kind != 'vacant' else 0, first + k, ['vacant', 'restaurant', 'cafe', 'pub', 'bakery', 'grocery', 'pharmacy', 'bank', 'hair', 'books', 'boutique', 'other'].index(kind)))
        rc = 0x6f8f7d if b['roof'] == 'copper' else int(b['roof'][1:], 16) if b['roof'] else -1   # ('#4a5d62' in js/known-walls.js)
        for i, r in enumerate(recs): R.append((*r, first + main, b['base'], b['levels'] or 0, b['known'], rc, use[i], nm(b['name']) if i == main else 0, b['style'], nm(b['shopStreet']), b['lobby'], b['hide'], WHAT.get(b['kind'], 0), b['glass'] or 0, {'': 0, 'white': 1, 'panels': 2}[b['rail']]))
    p = Pack(); p.polylines('ring', [r for f in foot for r in f]); p.add('rings', np.cumsum([0] + [len(f) for f in foot]).astype(np.uint32)); col = lambda i, t: np.array([r[i] for r in R]).astype(t)
    for k, i, t in (('h', 0, 'float32'), ('mh', 1, 'float32'), ('rh', 2, 'float32'), ('mat', 3, 'uint8'), ('col', 4, 'int32'), ('seed', 5, 'uint16'), ('lm', 6, 'uint8'), ('main', 10, 'uint32'), ('base', 11, 'float32'), ('levels', 12, 'uint8'), ('known', 13, 'uint8'), ('rcol', 14, 'int32'), ('use', 15, 'uint8'), ('name', 16, 'uint32'), ('style', 17, 'uint8'), ('shopst', 18, 'uint32'), ('lobby', 19, 'uint8'), ('hide', 20, 'uint8'), ('what', 21, 'uint8'), ('glass', 22, 'uint8'), ('rail', 23, 'uint8')): p.add(k, col(i, t))
    p.add('room', np.array(room, np.uint8)); p.add('roof', np.array([7 if r[7] else 0 if not r[2] else 1 for r in R], np.uint8)); p.add('rdir', np.full(len(R), -1, np.float32)); p.add('plane.at', at, np.uint32); p.add('plane.abc', np.array(abc, np.float32).ravel()); p.add('shops', np.array(shops, np.float32).ravel())
    log('buildings', len(d['buildings']), 'in', len(R), 'parts, materials', dict(Counter(r[3] for r in R)), 'shops', len(shops)); p.save('buildings.json', dict(ids=ids))
if __name__ == '__main__': main()
