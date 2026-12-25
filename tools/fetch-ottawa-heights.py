"""Downloads the City of Ottawa's 3D Buildings LOD1 and writes the building heights for tools/build-ottawa-geodata.mjs.

The dataset on Open Ottawa (https://open.ottawa.ca/datasets/3c737857fb174e748b51669cde5e5906_0) is an index of
neighbourhoods, each linking to an ESRI File Geodatabase of 3D shells (NAD83(CSRS) MTM zone 9, heights CGVD2013).
Height field: HGT_LIDAR = ELEV_TOP - ELEV_BOTTOM, metres above the ground, to the building's HIGHEST point (a spire or a
mast counts), not its typical roof.

Every shell's footprint is sampled on a STEP grid, so that the builder can weigh the pieces of a building by area.
Output: ottawa_heights.json { step, field, points: [E, N, height, ...] } in UTM 18N.

usage: .venv/Scripts/python.exe -I tools/fetch-ottawa-heights.py
It takes every neighbourhood of the index that touches the ride's map, and writes tools/data/cache/wide/ottawa_heights.json. With OTTAWA_MAP=small it takes the centre alone, for the
first ride's map.
"""
import json
import os
import re
import struct
import urllib.parse
import urllib.request
import zipfile

import numpy as np
import pyogrio
import shapely
from pyproj import Transformer

# ArcGIS item ids of the neighbourhoods that touch the frame (from the index layer's GDB links)
ITEMS = {
    "Lowertown East": "12df0d92b6d9498ca5c1de5af05b97a9",
    "Lowertown West": "ce65fcff40ce4effb527f38d84cfda4e",
    "Centretown": "36a3ab82f31448c9aab9ed8b149346b9",
    "Sandy Hill": "ea02528d5f324a94a5430914ef21360f",
    "Glebe-Dows Lake": "bd24e7277748417fa7ea7d65965465c3",
    "West Centretown": "7d51c0091441410b8ee38163cbadc7b8",
    "Old Ottawa East": "df2044863d6a4edd916dedb7d9973483",
}
FIELD = "HGT_LIDAR"
MIN_E, MIN_N, MAX_E, MAX_N = 444800, 5028900, 446800, 5031300  # FRAME.utm in js/ottawa-frame.js (UTM 18N)
MARGIN = 100
STEP = 2
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = OUT = os.environ.get("OTTAWA_CACHE") or os.path.join(HERE, "data", "cache")
FOLDER = os.path.join(CACHE, "ottawa_lod1")
INDEX = "https://services.arcgis.com/G6F8XLCl5KtAlZ2G/arcgis/rest/services/3D_Buildings_LOD1/FeatureServer/0/query?"
if os.environ.get("OTTAWA_MAP") != "small":
    OUT = os.path.join(CACHE, "wide")
    with open(os.path.join(HERE, "../js/ottawa-frame.js"), encoding="utf8") as f:
        MIN_E, MIN_N, MAX_E, MAX_N = map(int, re.search(r"wide: \[([\d, ]+)\]", f.read()).group(1).split(","))
    ask = urllib.parse.urlencode({"where": "1=1", "geometry": f"{MIN_E},{MIN_N},{MAX_E},{MAX_N}", "geometryType": "esriGeometryEnvelope", "inSR": 32618,
                                  "spatialRel": "esriSpatialRelIntersects", "outFields": "ONS_Name,GDB", "returnGeometry": "false", "f": "json"})
    ITEMS = {}
    for feature in json.load(urllib.request.urlopen(INDEX + ask, timeout=60))["features"]:
        with urllib.request.urlopen(feature["attributes"]["GDB"], timeout=60) as page:  # a short link to the item's page
            ITEMS[feature["attributes"]["ONS_Name"]] = re.search(r"[0-9a-f]{32}", page.geturl()).group(0)
    print(len(ITEMS), "neighbourhoods:", ", ".join(ITEMS), flush=True)
to_utm = Transformer.from_crs(2951, 32618, always_xy=True)


def triangles(wkb):
    """The outer rings (x, y) of every polygon or triangle in a WKB geometry. Shapely can't read the TINs used here."""
    rings = []

    def walk(o):
        order = "<" if wkb[o] == 1 else ">"
        code = struct.unpack_from(order + "I", wkb, o + 1)[0]
        dim = 3 if code & 0x80000000 or 1000 <= code % 10000 < 2000 else 2
        kind = (code & 0x0FFFFFFF) % 1000
        count = struct.unpack_from(order + "I", wkb, o + 5)[0]
        o += 9
        if kind in (4, 5, 6, 7, 15, 16):
            for _ in range(count):
                o = walk(o)
        elif kind in (3, 17):
            for ring in range(count):
                n = struct.unpack_from(order + "I", wkb, o)[0]
                if ring == 0:
                    rings.append(np.frombuffer(wkb, order + "f8", n * dim, o + 4).reshape(n, dim)[:, :2])
                o += 4 + n * dim * 8
        else:
            raise ValueError(f"unexpected geometry type {code}")
        return o

    walk(0)
    return rings


def geodatabase(item):
    archive, folder = os.path.join(FOLDER, item + ".zip"), os.path.join(FOLDER, item)
    if not os.path.exists(archive):
        os.makedirs(FOLDER, exist_ok=True)
        urllib.request.urlretrieve(f"https://www.arcgis.com/sharing/rest/content/items/{item}/data", archive + ".part")
        os.replace(archive + ".part", archive)
    if not os.path.isdir(folder):
        with zipfile.ZipFile(archive) as z:
            z.extractall(folder)  # (zipfile drops absolute paths and "..")
    return next(os.path.join(folder, d) for d in os.listdir(folder) if d.endswith(".gdb"))


points, kept, skipped = [], 0, 0
for name, item in ITEMS.items():
    gdb = geodatabase(item)
    with open(os.path.join(gdb, "a00000001.gdbtable"), "rb") as f:  # the catalogue: the one table that isn't GDB_*
        layer = next(n for n in (m.decode() for m in re.findall(rb"[A-Za-z_][A-Za-z0-9_]{3,}", f.read())) if not n.startswith("GDB_"))
    meta, _, shapes, columns = pyogrio.raw.read(
        gdb, sql=f'SELECT CAST(SHAPE AS GEOMETRY(MULTIPOLYGONZ)) AS g, * FROM "{layer}"', sql_dialect="OGRSQL")
    heights = dict(zip(meta["fields"], columns))[FIELD]
    here = 0
    for wkb, height in zip(shapes, heights):
        if wkb is None or not height > 0:
            continue
        parts = [shapely.Polygon(r) for r in triangles(bytes(wkb))]
        parts = [p if p.is_valid else p.buffer(0) for p in parts if p.area > 0.01]
        if not parts:
            continue
        footprint = shapely.union_all(shapely.set_precision(parts, 0.01))
        footprint = shapely.transform(footprint, lambda c: np.column_stack(to_utm.transform(c[:, 0], c[:, 1])))
        if footprint.is_empty:  # a sliver with no floor area
            skipped += 1
            continue
        x0, y0, x1, y1 = footprint.bounds
        if x1 < MIN_E - MARGIN or x0 > MAX_E + MARGIN or y1 < MIN_N - MARGIN or y0 > MAX_N + MARGIN:
            continue
        gx, gy = np.meshgrid(np.arange(np.ceil(x0 / STEP), x1 / STEP) * STEP, np.arange(np.ceil(y0 / STEP), y1 / STEP) * STEP)
        shapely.prepare(footprint)
        inside = shapely.contains_xy(footprint, gx.ravel(), gy.ravel())
        for e, n in zip(gx.ravel()[inside], gy.ravel()[inside]):
            points += [int(e), int(n), round(float(height), 2)]
        here += 1
    kept += here
    print(f"{name}: {len(heights)} building shapes, {here} in the map area", flush=True)

with open(os.path.join(OUT, "ottawa_heights.json"), "w") as f:
    json.dump({"step": STEP, "field": FIELD, "points": points}, f, separators=(",", ":"))
print(f"{kept} building shapes, {len(points) // 3} sample points every {STEP} m ({skipped} slivers skipped)")
