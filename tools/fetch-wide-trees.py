"""Downloads the City of Ottawa's list of its own trees, from which tools/place-trees.mjs plants the ride's.

Source: City of Ottawa, Forestry map service, layer 0 (Tree Inventory): trees on the streets and in the City's parks, with
their species and trunk. Output: tools/data/cache/wide/trees.json, { "trees": [[E, N, species, trunk in cm], ...] },
UTM 18N metres. Trees on federal land, such as Parliament Hill, aren't in it: those come from OpenStreetMap.

For the whole map of the new ride. The first ride's own is tools/fetch-ottawa-trees.py. Gatineau's trees aren't in it either.

usage: .venv/Scripts/python.exe -I tools/fetch-wide-trees.py
"""
import json
import os
import re
import urllib.parse
import urllib.request

URL = "https://maps.ottawa.ca/arcgis/rest/services/Forestry/MapServer/0/query"
MIN_E, MIN_N, MAX_E, MAX_N = map(int, re.search(r'wide: \[([\d, ]+)\]', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/ottawa-frame.js'), encoding='utf8').read()).group(1).split(','))  # FRAME.wide in js/ottawa-frame.js (UTM 18N)
OUT = os.path.join(os.environ.get('OTTAWA_CACHE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'cache'), 'wide', 'trees.json')


def ask(**extra):
    query = {"where": "1=1", "geometry": f"{MIN_E},{MIN_N},{MAX_E},{MAX_N}", "geometryType": "esriGeometryEnvelope",
             "inSR": 32618, "outSR": 32618, "spatialRel": "esriSpatialRelIntersects", "f": "json", **extra}
    with urllib.request.urlopen(f"{URL}?{urllib.parse.urlencode(query)}", timeout=60) as answer:
        data = json.load(answer)
    if "error" in data:
        raise SystemExit(f"The City's map server answered with an error: {data['error']}")
    return data


count = ask(returnCountOnly="true")["count"]
trees, got = [], 0
while got < count:
    features = ask(outFields="SPECIES,DBH,STATUS,FLAG", orderByFields="OBJECTID", resultOffset=got, resultRecordCount=1000, geometryPrecision=2)["features"]
    if not features:
        break
    got += len(features)
    for feature in features:
        tree = feature["attributes"]
        if tree["STATUS"] == "Active" and tree["FLAG"] != "R":  # (R: removed)
            trees.append([feature["geometry"]["x"], feature["geometry"]["y"], tree["SPECIES"], tree["DBH"] or 0])
if got != count:
    raise SystemExit(f"Only {got} of {count} trees arrived: nothing written")
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"trees": trees}, f, separators=(",", ":"))
print(f"{len(trees)} trees standing, of {count} in the list")
