"""Reads the height of the bridge decks from the federal surface model (HRDEM Mosaic DSM, 1 m) for tools/build-ottawa-geodata.mjs.

The surface model also holds what stands on a bridge: buses, trucks, the Alexandra Bridge's steel truss. So a road's or
railway's deck is the lower quartile of the survey in a 6 x 6 m square on its centreline, and where two carriageways run
side by side, the lower of the two. Narrow bridges (paths) take the median of the 9 cells around each node.
Output: tools/data/cache/bridge_decks.json, { "decks": { "<OpenStreetMap node id>": metres above sea level } }.

usage: .venv/Scripts/python.exe -I tools/fetch-ottawa-decks.py
"""
import json
import os

import numpy as np
import rasterio
from rasterio.warp import transform
from rasterio.windows import Window

URL = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/9_2-mosaic-1m-dsm.tif"
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "cache")
AREA = (-75.7125, 45.4080, -75.6765, 45.4345)  # west, south, east, north: the map and the bridges' far ends
NARROW = {"footway", "path", "steps", "cycleway", "pedestrian", "track", "service", "elevator"}

with open(os.path.join(CACHE, "osm_geneva.json"), encoding="utf-8") as f:
    osm = [e for e in json.load(f)["elements"] if e["type"] == "way" and "geometry" in e]
bridges = [e for e in osm if e.get("tags", {}).get("bridge", "no") not in ("no", "culvert") and ("highway" in e["tags"] or "railway" in e["tags"])]


def square(x, y, u, half, step):
    """The survey's values on a square around (x, y), turned along the unit vector u"""
    a, b = np.meshgrid(np.arange(-half, half + 0.01, step), np.arange(-half, half + 0.01, step))
    cols, rows = ~T * (x + u[0] * a - u[1] * b, y + u[1] * a + u[0] * b)
    rows, cols = np.floor(rows).astype(int).ravel(), np.floor(cols).astype(int).ravel()
    ok = (rows >= 0) & (cols >= 0) & (rows < grid.shape[0]) & (cols < grid.shape[1])
    v = grid[rows[ok], cols[ok]]
    return v[np.isfinite(v)]


with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(URL) as dem:
    lines, inside = [], []
    for way in bridges:
        lon, lat = [p["lon"] for p in way["geometry"]], [p["lat"] for p in way["geometry"]]
        lines.append(np.array(transform("EPSG:4326", dem.crs, lon, lat)).T)
        inside.append([AREA[0] < a < AREA[2] and AREA[1] < b < AREA[3] for a, b in zip(lon, lat)])
    near = np.vstack([line[np.array(ok)] for line, ok in zip(lines, inside) if any(ok)])
    r0, c0 = dem.index(near[:, 0].min() - 20, near[:, 1].max() + 20)
    r1, c1 = dem.index(near[:, 0].max() + 20, near[:, 1].min() - 20)
    window = Window(c0, r0, c1 - c0, r1 - r0)
    grid, T = dem.read(1, window=window).astype("float64"), dem.window_transform(window)
    grid[grid == dem.nodata] = np.nan

decks, wide = {}, []  # wide: (way, node, x, y, direction, height) of the roads and railways
for k, (way, line, ok) in enumerate(zip(bridges, lines, inside)):
    narrow = way["tags"].get("highway") in NARROW
    for i, node in enumerate(way["nodes"]):
        if not ok[i]:
            continue
        d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        u = d / (np.hypot(*d) or 1)
        v = square(*line[i], u, 1, 1) if narrow else square(*line[i], u, 3, 1)
        if len(v) and narrow:
            decks.setdefault(str(node), round(float(np.median(v)), 2))
        elif len(v):
            wide.append((k, str(node), *line[i], u, float(np.percentile(v, 25))))
    if not narrow:  # points along the way, for the carriageway beside it
        for a, b in zip(line, line[1:]):
            length = np.hypot(*(b - a))
            for s in np.arange(4, min(length, 2000), 8):
                p, u = a + (b - a) * s / length, (b - a) / length
                v = square(*p, u, 3, 1)
                if len(v):
                    wide.append((k, None, *p, u, float(np.percentile(v, 25))))
roads = {}
for k, node, x, y, u, h in wide:
    if node is None:
        continue
    beside = [q[5] for q in wide if q[0] != k and np.hypot(q[2] - x, q[3] - y) < 14 and abs(q[4] @ u) > 0.97]
    roads.setdefault(node, []).append(min([h, *beside]))
decks.update({node: round(min(h), 2) for node, h in roads.items()})
with open(os.path.join(CACHE, "bridge_decks.json"), "w", encoding="utf-8") as f:
    json.dump({"decks": decks}, f)
print(f"{len(decks)} bridge nodes measured, {min(decks.values())} to {max(decks.values())} m")
