"""The terrain and the bridge decks of the whole map, from the 1 m survey that tools/fetch-wide-heights.py put into tools/data/cache/wide/.

- terrain.bin: the 4 m terrain in the engine's format (ZTR1, as tools/build-ottawa-terrain.mjs writes it for the first ride).
- bridge_decks.json: { "decks": { "<OpenStreetMap node id>": metres above sea level } }, by the rule of tools/fetch-ottawa-decks.py. The surface
  survey also holds what stands on a bridge (buses, a steel truss): a road's or railway's deck is the lower quartile in a 6 x 6 m square on its
  centreline, and beside a second carriageway the lower of the two. Narrow bridges take the median of the 9 cells around each node.

usage: .venv/Scripts/python.exe -I tools/build-wide-ground.py
"""
import json, os, re, struct
import numpy as np, shapely
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__)); WIDE = os.path.join(os.environ.get("OTTAWA_CACHE") or os.path.join(HERE, "data", "cache"), "wide")
E0, N0, E1, N1 = map(int, re.search(r"wide: \[([\d, ]+)\]", open(os.path.join(HERE, "../js/ottawa-frame.js"), encoding="utf8").read()).group(1).split(","))
OE, ON, ZERO, CELL = 445776, 5029957, 41.45, 4  # the frame's origin and base height; metres between two heights of the terrain
W, H = E1 - E0, N1 - N0
ground = np.memmap(os.path.join(WIDE, "ground.i16"), "<i2", "r", shape=(H, W)); above = np.memmap(os.path.join(WIDE, "above.i16"), "<i2", "r", shape=(H, W))

# 1. the terrain: each height is the mean of the 4 x 4 m around it
g = np.pad(np.asarray(ground, "float32"), 2, mode="edge"); g[g == -32768] = np.nan
if np.isnan(g).any(): raise SystemExit("the survey has gaps: look at them first")
elements = json.load(open(os.path.join(WIDE, "osm_ottawa.json"), encoding="utf-8"))["elements"]; to = Transformer.from_crs(4326, 32618, always_xy=True)
utm = lambda e: np.array(to.transform([p["lon"] for p in e["geometry"]], [p["lat"] for p in e["geometry"]])).T
# For most of its way through the city Highway 417 runs on a bank. Around its many bridges the survey took the bank for a bridge as well, and its ground lies as low there as the street below: up to 6 m under the lanes.
# Its surface has the lanes. Along each carriageway and ramp the road follows whichever of the two stays smooth: the surface on the bank, the ground where another bridge or a sign hangs over the lanes.
HIGHWAY = {"motorway", "motorway_link"}; NORTH = ON + 300  # (the highways of Gatineau stay as the survey has them)
def banks(g):
    """Puts the bank of the highway back into g, the ground in cm with two cells more on each side"""
    tagged = [e for e in elements if e["type"] == "way" and "geometry" in e and "highway" in e.get("tags", {})]; roads = [(e, utm(e)) for e in tagged if e["tags"]["highway"] in HIGHWAY]; roads = [(e, p) for e, p in roads if p[:, 1].max() < NORTH]
    aloft = lambda e: e["tags"].get("bridge", "no") not in ("no", "culvert"); by = {}; chains = []; used = set(); at = {}
    for q in roads: by.setdefault(q[0]["nodes"][0], []).append(q)
    ends = {(e["tags"]["highway"], e["nodes"][-1]) for e, _ in roads}
    for kind in ("motorway", "motorway_link"):  # the carriageways first: a ramp starts and ends at their height
        for start in sorted((q for q in roads if q[0]["tags"]["highway"] == kind), key=lambda q: (kind, q[0]["nodes"][0]) in ends):
            if start[0]["id"] in used: continue
            c = [start]; used.add(start[0]["id"])
            while n := [q for q in by.get(c[-1][0]["nodes"][-1], []) if q[0]["tags"]["highway"] == kind and q[0]["id"] not in used]:
                c.append(max(n, key=lambda q: int(q[0]["tags"].get("lanes", "1").split(";")[0]))); used.add(c[-1][0]["id"])
            chains.append(c)
    spots, news = [], 0.0
    for c in chains:
        S, node = [], []  # a point every metre: x, y, direction, on a bridge?, half the width of the lanes
        for e, p in c:
            lanes = int(e["tags"].get("lanes", "3" if e["tags"]["highway"] == "motorway" else "1").split(";")[0]); half = max(10, lanes * 1.83 + 5) if e["tags"]["highway"] == "motorway" else lanes * 1.83 + 2.7
            for k, (a, b) in enumerate(zip(p, p[1:])):
                l = np.hypot(*(b - a))
                for s in np.arange(0, l, 1) if l else []: S.append((*(a + (b - a) * s / l), *((b - a) / l), aloft(e), half)); node.append(e["nodes"][k] if s == 0 else None)
        S = np.array(S); inside = (S[:, 0] > E0 + 30) & (S[:, 0] < E1 - 30) & (S[:, 1] > N0 + 30) & (S[:, 1] < N1 - 30); S = S[inside]; node = [n for n, i in zip(node, inside) if i]
        if len(S) < 5: continue
        a, b = np.meshgrid(np.arange(-3, 4), np.arange(-4, 5)); a, b = a.ravel(), b.ravel(); cc = np.floor(S[:, :1] + S[:, 2:3] * a - S[:, 3:4] * b - E0).astype(int); rr = np.floor(N1 - (S[:, 1:2] + S[:, 3:4] * a + S[:, 2:3] * b)).astype(int)
        low = np.asarray(ground)[rr, cc].astype(float); top = low + np.maximum(0, np.asarray(above)[rr, cc]); low, top = np.median(low, 1), np.percentile(top, 35, axis=1); Y = np.stack([top, low], 1); on = S[:, 4] > 0
        cost = np.stack([np.zeros(len(S)), np.where(on, 1e6, np.minimum(3, np.maximum(0, top - low - 40)) * .1)], 1); first, last = at.get(node[0]), at.get(c[-1][0]["nodes"][-1])
        if first is not None: cost[0] += abs(Y[0] - first)
        if last is not None: cost[-1] += abs(Y[-1] - last)
        best, back = cost[0].copy(), np.zeros((len(S), 2), int)
        for i in range(1, len(S)): m = best[:, None] + np.maximum(0, abs(Y[i - 1][:, None] - Y[i][None]) - 6); back[i] = m.argmin(0); best = m.min(0) + cost[i]
        k = int(best.argmin()); y = np.zeros(len(S))
        for i in range(len(S) - 1, -1, -1): y[i] = Y[i, k]; k = back[i, k]
        y = np.array([np.median(y[max(0, i - 7):i + 8]) for i in range(len(y))]); at.update({n: v for n, v in zip(node, y) if n is not None}); cut = (y - low > 40) & ~on; near = np.convolve(cut, np.ones(25), "same") > 0; spots += [(*s, v, n) for s, v, n in zip(S, y, near)]; news += float(cut.sum())
    P = np.array(spots); free = (P[:, 4] == 0) & (P[:, 7] > 0); tree = shapely.STRtree(shapely.points(P[:, :2]))
    WIDTH = {"primary": 9, "secondary": 8, "tertiary": 7, "residential": 6, "unclassified": 6, "service": 3.5}  # the streets below keep their ground
    low = [shapely.LineString(p).buffer(WIDTH.get(e["tags"]["highway"], 2.5), cap_style="flat") for e in tagged if e["tags"]["highway"] not in HIGHWAY and not aloft(e) for p in [utm(e)] if len(p) > 1 and p[:, 1].max() < NORTH]; low = shapely.STRtree(low), low
    later = []; seen = set(); size = 64; raised = 0; M = 24; disk = [(a, b) for a in range(-6, 7) for b in range(-6, 7) if a * a + b * b <= 37]
    def spread(v, f):  # f of everything within 6 m
        p = np.pad(v, 6, mode="edge"); n, m = v.shape; return f.reduce([p[6 + a:6 + a + n, 6 + b:6 + b + m] for a, b in disk])
    for x, y in P[free][:, :2]: seen.update((int((x + i - E0) // size), int((N1 - y + j) // size)) for i in (-26, 0, 26) for j in (-26, 0, 26))
    for i, j in seen:
        c, r = np.meshgrid(np.arange(i * size - M, (i + 1) * size + M), np.arange(j * size - M, (j + 1) * size + M)); shape = c.shape; c, r = np.clip(c, 0, W - 1).ravel(), np.clip(r, 0, H - 1).ravel(); full = g[r + 2, c + 2].copy(); street = np.zeros(len(c), bool); x, y = E0 + c + .5, N1 - r - .5; q = shapely.points(x, y); (own, near), far = tree.query_nearest(q, max_distance=26, return_distance=True, all_matches=False)
        ok = free[near]; own, near, far = own[ok], near[ok], far[ok]; past = np.maximum(0, far - P[near, 5]); reach = P[near, 6] - np.where(past < 8, past ** 2 / .32, past * 50 - 200); kept = own; street[own] = far < P[near, 5] - np.where(P[near, 5] > 9.9, 3.5, 1.5); c0, r0 = c, r; c, r, q = c[own], r[own], q[own]
        was = g[r + 2, c + 2]; new = np.maximum(was, np.minimum(np.asarray(ground)[r, c].astype(float) + np.maximum(0, np.asarray(above)[r, c]), reach)); full[kept] = new
        # a tree on the slope is no ground: whatever is narrower than 12 m beside the lanes goes
        flat = spread(spread(full.reshape(shape), np.minimum), np.maximum).ravel(); full = np.where(street, full, np.maximum(g[r0 + 2, c0 + 2], np.minimum(full, flat))); even = full.reshape(shape).copy(); held = street.reshape(shape).copy(); held[[0, -1]] = held[:, [0, -1]] = True      # (and no sharp edges: the ride's ground has a point every 4 m. The slope starts at the height of the lanes)
        for _ in range(40): even[1:-1, 1:-1] = np.where(held[1:-1, 1:-1], even[1:-1, 1:-1], (even[:-2, 1:-1] + even[2:, 1:-1] + even[1:-1, :-2] + even[1:-1, 2:]) / 4)
        full = np.where(street, full, np.maximum(g[r0 + 2, c0 + 2], even.ravel()))
        mine = np.zeros(shape, bool); mine[M:-M, M:-M] = True; change = np.flatnonzero(mine.ravel()[kept] & (full[kept] > was + 5))
        if not len(change): continue
        shut = np.zeros(len(change), bool); shut[np.unique(low[0].query(q[change], predicate="within")[0])] = True; change = change[~shut]; later.append((r[change] + 2, c[change] + 2, full[kept][change])); raised += len(change)
    for r, c, v in later: g[r, c] = v
    print(f"the bank of the highway: {len(chains)} carriageways and ramps, {news / 1000:.1f} km of them too low in the survey, {raised} m2 raised")
banks(g)
cols, rows = W // CELL + 1, H // CELL + 1
t = np.round(g[:rows * CELL, :cols * CELL].reshape(rows, CELL, cols, CELL).mean((1, 3))); del g
# The survey takes a roof of grass that people can walk on for the ground: the War Museum's. Under such a building the ground follows from the land around it.
GRASS_ROOFS = {103438401}
for e in elements:
    if e["type"] != "way" or e["id"] not in GRASS_ROOFS: continue
    ring = shapely.Polygon(np.array(to.transform([p["lon"] for p in e["geometry"]], [p["lat"] for p in e["geometry"]])).T).buffer(5); x0, y0, x1, y1 = ring.bounds
    c0, c1, r0, r1 = int((x0 - E0) / CELL) - 2, int((x1 - E0) / CELL) + 3, int((N1 - y1) / CELL) - 2, int((N1 - y0) / CELL) + 3; part = t[r0:r1, c0:c1]  # (a view: what changes here changes in t)
    under = shapely.contains_xy(ring, *np.meshgrid(E0 + np.arange(c0, c1) * CELL, N1 - np.arange(r0, r1) * CELL)); part[under] = part[~under].mean()
    for _ in range(4000): s = part.copy(); s[1:-1, 1:-1] = (part[:-2, 1:-1] + part[2:, 1:-1] + part[1:-1, :-2] + part[1:-1, 2:]) / 4; part[under] = s[under]
    print(f"the ground under way {e['id']}: {part[under].min() / 100 + ZERO:.1f} to {part[under].max() / 100 + ZERO:.1f} m")
t = np.round(t).astype("<i2")
with open(os.path.join(WIDE, "terrain.bin"), "wb") as f:
    f.write(b"ZTR1" + struct.pack("<HHffff", cols, rows, CELL, E0 - OE, ON - N1, 0.01)); f.write(t.tobytes())
print(f"terrain: {cols} x {rows}, {t.min() / 100 + ZERO:.1f} to {t.max() / 100 + ZERO:.1f} m above the sea")

# 2. the decks
NARROW = {"footway", "path", "steps", "cycleway", "pedestrian", "track", "service", "elevator"}
osm = [e for e in elements if e["type"] == "way" and "geometry" in e]
bridges = [e for e in osm if e.get("tags", {}).get("bridge", "no") not in ("no", "culvert") and ("highway" in e["tags"] or "railway" in e["tags"])]

def square(x, y, u, half):
    """The survey's values on a square around (x, y), turned along the unit vector u"""
    a, b = np.meshgrid(np.arange(-half, half + 0.01, 1), np.arange(-half, half + 0.01, 1))
    c, r = np.floor(x + u[0] * a - u[1] * b - E0).astype(int).ravel(), np.floor(N1 - (y + u[1] * a + u[0] * b)).astype(int).ravel()
    ok = (r >= 0) & (c >= 0) & (r < H) & (c < W); v = ground[r[ok], c[ok]].astype(float), above[r[ok], c[ok]].astype(float)
    ok = (v[0] > -32768) & (v[1] > -32768); return (v[0][ok] + v[1][ok]) / 100 + ZERO

decks, wide = {}, []  # wide: (way, node, x, y, direction, height) of the roads and railways
for k, way in enumerate(bridges):
    line = np.array(to.transform([p["lon"] for p in way["geometry"]], [p["lat"] for p in way["geometry"]])).T
    narrow = way["tags"].get("highway") in NARROW
    inside = (line[:, 0] > E0 + 5) & (line[:, 0] < E1 - 5) & (line[:, 1] > N0 + 5) & (line[:, 1] < N1 - 5)
    for i, node in enumerate(way["nodes"]):
        if not inside[i]: continue
        d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]; u = d / (np.hypot(*d) or 1); v = square(*line[i], u, 1 if narrow else 3)
        if len(v) and narrow: decks.setdefault(str(node), round(float(np.median(v)), 2))
        elif len(v): wide.append((k, str(node), *line[i], u, float(np.percentile(v, 25))))
    if not narrow:  # points along the way, for the carriageway beside it
        for a, b in zip(line, line[1:]):
            length = np.hypot(*(b - a))
            for s in np.arange(4, min(length, 2000), 8):
                p, u = a + (b - a) * s / length, (b - a) / length; v = square(*p, u, 3)
                if len(v): wide.append((k, None, *p, u, float(np.percentile(v, 25))))
tree = shapely.STRtree(shapely.points([[q[2], q[3]] for q in wide])); roads = {}
for k, node, x, y, u, h in wide:
    if node is None: continue
    beside = [q[5] for q in (wide[i] for i in tree.query(shapely.box(x - 14, y - 14, x + 14, y + 14))) if q[0] != k and np.hypot(q[2] - x, q[3] - y) < 14 and abs(q[4] @ u) > 0.97]
    roads.setdefault(node, []).append(min([h, *beside]))
decks.update({node: round(min(h), 2) for node, h in roads.items()})
json.dump({"decks": decks}, open(os.path.join(WIDE, "bridge_decks.json"), "w", encoding="utf-8"))
print(f"{len(bridges)} bridges, {len(decks)} of their points measured, {min(decks.values())} to {max(decks.values())} m")
