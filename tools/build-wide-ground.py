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
cols, rows = W // CELL + 1, H // CELL + 1
t = np.round(g[:rows * CELL, :cols * CELL].reshape(rows, CELL, cols, CELL).mean((1, 3))); del g
# The survey takes a roof of grass that people can walk on for the ground: the War Museum's. Under such a building the ground follows from the land around it.
GRASS_ROOFS = {103438401}; to = Transformer.from_crs(4326, 32618, always_xy=True)
elements = json.load(open(os.path.join(WIDE, "osm_ottawa.json"), encoding="utf-8"))["elements"]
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
