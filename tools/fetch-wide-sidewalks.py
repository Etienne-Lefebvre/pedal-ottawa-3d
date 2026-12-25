"""Downloads the City of Ottawa's surveyed sidewalk outlines, from which tools/build-ottawa-geodata.mjs measures street widths.

Source: City of Ottawa, TopographicMapping map service, layer 5 (Sidewalks). Output: tools/data/cache/wide/sidewalks.json,
{ "sidewalks": [[[E, N], ...], ...] }: every ring in UTM 18N metres.

For the whole map of the new ride. The first ride's own is tools/fetch-ottawa-sidewalks.py. Gatineau has no such list.

usage: .venv/Scripts/python.exe -I tools/fetch-wide-sidewalks.py
"""
import json
import os
import re
import urllib.parse
import urllib.request

URL = "https://maps.ottawa.ca/arcgis/rest/services/TopographicMapping/MapServer/5/query"
MIN_E, MIN_N, MAX_E, MAX_N = map(int, re.search(r'wide: \[([\d, ]+)\]', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/ottawa-frame.js'), encoding='utf8').read()).group(1).split(','))  # FRAME.wide in js/ottawa-frame.js (UTM 18N)
OUT = os.path.join(os.environ.get('OTTAWA_CACHE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'cache'), 'wide', 'sidewalks.json')


def ask(**extra):
    query = {"where": "1=1", "geometry": f"{MIN_E - 60},{MIN_N - 60},{MAX_E + 60},{MAX_N + 60}", "geometryType": "esriGeometryEnvelope",
             "inSR": 32618, "outSR": 32618, "spatialRel": "esriSpatialRelIntersects", "f": "json", **extra}
    with urllib.request.urlopen(f"{URL}?{urllib.parse.urlencode(query)}", timeout=60) as answer:
        data = json.load(answer)
    if "error" in data:
        raise SystemExit(f"The City's map server answered with an error: {data['error']}")
    return data


ids = sorted(ask(returnIdsOnly="true")["objectIds"] or [])
rings, got = [], 0
for i in range(0, len(ids), 150):
    chunk = ",".join(map(str, ids[i:i + 150]))
    features = ask(objectIds=chunk, returnGeometry="true", outFields="", geometryPrecision=2)["features"]
    got += len(features)
    for feature in features:
        rings += [[[x, y] for x, y, *_ in ring] for ring in (feature.get("geometry") or {}).get("rings", [])]
if got != len(ids):
    raise SystemExit(f"Only {got} of {len(ids)} sidewalks arrived: nothing written")
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"sidewalks": rings}, f, separators=(",", ":"))
print(f"{got} sidewalks, {len(rings)} rings")
