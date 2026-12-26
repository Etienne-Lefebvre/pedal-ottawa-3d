"""The O-Train of the ride: its tracks, stations and one day of its timetable, written to next/data/trains.z.

Sources: the routes of lines 1 and 2, their tracks and platforms from OpenStreetMap (tools/data/cache/wide/osm_rail.json and osm_ottawa.json, fetched by tools/fetch-wide-osm.mjs), contributors, ODbL.
The times: OC Transpo, City of Ottawa (tools/fetch-ottawa-buses.py downloads the file). Contains information licensed under the Open Government Licence – City of Ottawa.

The file: JSON in the frame of the ride's other packs. routes: line, to: its last station, p: [x, z, ...] of the track in the direction of travel, a little way past the map's edge, kind: for each piece of it 0 on the
ground, 1 on a bridge, 2 in a tunnel, stops: [name, metres along p], days: [[seconds from the first of those stops to each, arriving and leaving], [starts of the trips, seconds since midnight]].
tracks: every track that lies in the open, [x, z, ...], wire: whether it has an overhead line, bridge. platforms: outlines, height above the rails' ground and station.
signs: [x, z, station] of the red ring beside its entrances (osm_entrances.json).

usage: .venv/Scripts/python.exe -I tools/fetch-ottawa-trains.py [YYYY-MM-DD]
"""
import collections, csv, datetime, gzip, io, json, math, os, re, sys, zipfile
from rasterio.warp import transform
from shapely.geometry import LineString, Point, Polygon

E0, N0 = 445776, 5029957  # FRAME in js/ottawa-frame.js (UTM 18N)
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get("OTTAWA_CACHE") or os.path.join(HERE, "data", "cache"); OUT = os.path.join(HERE, "..", "next", "data", "trains.z")
with open(os.path.join(HERE, "..", "js", "ottawa-area.js"), encoding="utf-8") as f: AREA = Polygon(json.loads(re.search(r"AREA = (\[.*?\]);", f.read(), re.S).group(1)))
load = lambda name: json.load(open(os.path.join(CACHE, "wide", name), encoding="utf-8"))["elements"]
RAIL, tags = load("osm_rail.json"), {e["id"]: e.get("tags", {}) for e in load("osm_ottawa.json") if e["type"] == "way"}
def flat(g):
    e, n = transform("EPSG:4326", "EPSG:32618", [q["lon"] for q in g], [q["lat"] for q in g]); return [(a - E0, N0 - b) for a, b in zip(e, n)]

day = datetime.date.fromisoformat(sys.argv[1] if len(sys.argv) > 1 else "2027-01-13"); stamp = day.strftime("%Y%m%d"); archive = zipfile.ZipFile(os.path.join(CACHE, "octranspo_gtfs.zip"))  # (the same day as the buses')
rows = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig", errors="replace", newline="")); seconds = lambda t: sum(int(v) * k for v, k in zip(t.split(":"), (3600, 60, 1)))
running = {r["service_id"] for r in rows("calendar.txt") if r[day.strftime("%A").lower()] == "1" and r["start_date"] <= stamp <= r["end_date"]}
for r in rows("calendar_dates.txt"):
    if r["date"] == stamp: (running.add if r["exception_type"] == "1" else running.discard)(r["service_id"])
line_of = {r["route_id"]: r["route_short_name"] for r in rows("routes.txt") if r["route_type"] == "0"}; trips = {r["trip_id"]: (line_of[r["route_id"]], r["trip_headsign"]) for r in rows("trips.txt") if r["service_id"] in running and r["route_id"] in line_of}
stop_at = {}; S = [r for r in rows("stops.txt") if r["stop_lat"]]; e, n = transform("EPSG:4326", "EPSG:32618", [float(r["stop_lon"]) for r in S], [float(r["stop_lat"]) for r in S])
for r, a, b in zip(S, e, n): stop_at[r["stop_id"]] = (r["stop_name"], a - E0, N0 - b)
calls = collections.defaultdict(list)
with archive.open("stop_times.txt") as raw:
    R = csv.reader(io.TextIOWrapper(raw, encoding="utf-8-sig", errors="replace", newline="")); head = next(R); T, A, D, P, O = (head.index(k) for k in ("trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"))
    for r in R:
        if r[T] in trips: calls[r[T]].append((int(r[O]), r[P], seconds(r[A]), seconds(r[D])))

# inside a station the map doesn't say "bridge": Bayview's Line 1 lies on the upper level, and at Pimisi the survey has the tracks level at 3.9 m above the path that crosses below them
ON_BRIDGE = {724396638, 724396640}; on_bridge = lambda i, t: bool(t.get("bridge")) or i in ON_BRIDGE or t.get("tunnel") == "building_passage" and int(t.get("layer", 0)) > 0
routes = []; stations = {}
for e in RAIL:
    if e["type"] == "node" and e["tags"].get("railway") == "station": stations[e["tags"]["name"]] = Point(flat([e])[0])
for e in RAIL:
    if e["type"] != "relation" or e["tags"].get("route") != "light_rail": continue
    p, kind = [], []
    for m in (m for m in e["members"] if m["type"] == "way" and not m.get("role") and m.get("geometry")):
        q = flat(m["geometry"]); t = tags.get(m["ref"], {}); k = 2 if t.get("tunnel") == "yes" else 1 if on_bridge(m["ref"], t) else 0
        if p:
            if min(math.dist(p[-1], q[0]), math.dist(p[-1], q[-1])) > 1 and len(p) == first and min(math.dist(p[0], q[0]), math.dist(p[0], q[-1])) < 1: p.reverse(); kind.reverse()
            if math.dist(p[-1], q[-1]) < math.dist(p[-1], q[0]): q.reverse()
            if math.dist(p[-1], q[0]) > 1: print("a gap of %.0f m before" % math.dist(p[-1], q[0]), m["ref"], [round(v) for v in q[0]])
            q = q[1:]
        else: first = len(q)
        kind += [k] * (len(q) if p else len(q) - 1); p += q
    if e["tags"]["ref"] == "1":      # (at the terminus Tunney's Pasture the route ends in the middle of the platform, and the track goes on)
        west = 0 if p[0][0] < p[-1][0] else -1; a, b = p[west], p[1 if west == 0 else -2]; u = math.dist(a, b); q = (a[0] + (a[0] - b[0]) / u * 60, a[1] + (a[1] - b[1]) / u * 60)
        if west == 0: p.insert(0, q); kind.insert(0, 0)
        else: p.append(q); kind.append(0)
    l = LineString(p); line, to = e["tags"]["ref"], e["tags"]["to"]; names = []; patterns = collections.defaultdict(list)
    for trip, at in calls.items():
        if trips[trip][0] != line or trips[trip][1].lower()[:4] != to.lower()[:4]: continue
        at.sort(); patterns[tuple((s, a - at[0][2], d - at[0][2]) for _, s, a, d in at)].append(at[0][2])
    if not patterns: print("no trips for", e["tags"]["name"]); continue
    # the stations in the order they are passed; from the last one before the map to the first one after it
    order = max(patterns, key=len); at = [(stop_at[s][0], l.project(Point(stop_at[s][1:])), AREA.contains(Point(stop_at[s][1:]))) for s, _, _ in order]; assert all(a[1] < b[1] for a, b in zip(at, at[1:])), at
    ins = [i for i, a in enumerate(at) if a[2]]; i0, i1 = max(0, ins[0] - 1), min(len(at) - 1, ins[-1] + 1); s0, s1 = max(0, at[i0][1] - 130), min(l.length, at[i1][1] + 130); keep = [order[i][0] for i in range(i0, i1 + 1)]
    cum = [0]
    for a, b in zip(p, p[1:]): cum.append(cum[-1] + math.dist(a, b))
    j0 = max(i for i, c in enumerate(cum) if c <= s0); j1 = min(i for i, c in enumerate(cum) if c >= s1); days = []
    for c, starts in patterns.items():
        t = {s: (a, d) for s, a, d in c}
        if all(s in t for s in keep): b = t[keep[0]][0]; days.append([[v - b for s in keep for v in t[s]], sorted((x + b) % 86400 for x in starts)])
    tidy = lambda n: re.sub(r"\s+(O-TRAIN|STATION).*$|\s+[A-Z0-9]$", "", n.upper())
    routes.append(dict(line=line, to=to, p=[round(v, 2) for q in p[j0:j1 + 1] for v in q], kind=kind[j0:j1], stops=[[tidy(at[i][0]), round(at[i][1] - cum[j0], 1)] for i in range(i0, i1 + 1)], days=days))
    print(line, "to", to, "%.0f m," % (cum[j1] - cum[j0]), sum(len(d[1]) for d in days), "trips,", len(days), "patterns;", ", ".join("%s %.0f" % tuple(s) for s in routes[-1]["stops"]))

tracks, bridge, wire = [], [], []
for i, t in tags.items():
    if not re.fullmatch("light_rail|rail", t.get("railway", "")) or t.get("tunnel") == "yes": continue
    tracks.append(i); bridge.append(1 if on_bridge(i, t) else 0); wire.append(1 if t.get("electrified") == "contact_line" else 0)
geo = {e["id"]: e["geometry"] for e in load("osm_ottawa.json") if e["type"] == "way" and e["id"] in set(tracks) and "geometry" in e}; platforms = []
for e in RAIL:
    if e["type"] != "way" or e["tags"].get("railway") != "platform" or int(e["tags"].get("layer", 0)) < -1: continue
    q = flat(e["geometry"]); c = LineString(q)
    if not AREA.intersects(c): continue
    ring = q[:-1] if q[0] == q[-1] and len(q) > 3 else [tuple(v) for v in c.buffer(1.8, cap_style=2).exterior.coords][:-1]; near = min(stations, key=lambda k: stations[k].distance(c)); platforms.append([[round(v, 2) for x in ring for v in x], near if stations[near].distance(c) < 150 else "", int(e["tags"].get("layer", 0)), 1 if e["tags"].get("train") and near == "Ottawa" else 0])
# the red ring on its pole stands beside each entrance: a step from the door, off the roads and paths and out of the buildings. That it stands on this side of the door is assumed
def beacons():
    near = []; doors = [(Point(flat([e])[0]), e) for e in load("osm_entrances.json") if not str(e["tags"].get("level", "0")).startswith("-")]; ways = [e for e in load("osm_ottawa.json") if e["type"] == "way" and len(e.get("geometry", [])) > 1]
    for p, d in doors:
        name = min(stations, key=lambda k: stations[k].distance(p))
        if not AREA.contains(p) or stations[name].distance(p) > 260 or any(p.distance(q) < 40 for q, *_ in near): continue
        houses, lines = [], []
        for e in ways:
            g = e["geometry"][0]; k = e.get("tags", {})
            if abs(g["lat"] - d["lat"]) > .006 or abs(g["lon"] - d["lon"]) > .008 or k.get("tunnel") == "yes" or k.get("indoor") == "yes": continue
            if k.get("building") and k["building"] != "roof" and len(e["geometry"]) > 3: houses.append(Polygon(flat(e["geometry"])).buffer(0))
            elif k.get("highway"): foot = k["highway"] in ("footway", "path", "cycleway", "steps", "pedestrian"); lines.append((LineString(flat(e["geometry"])), 1.5 if foot else (float(re.sub(r"[^0-9.].*", "", k.get("lanes", "2")) or 2) * 3.4) / 2 + .9))
            elif k.get("railway"): lines.append((LineString(flat(e["geometry"])), 3))
        best = None
        for r in (2.4, 3.2, 4.2, 5.5, 7):
            for i in range(24):
                a = i * math.pi / 12; q = Point(p.x + math.cos(a) * r, p.y + math.sin(a) * r); room = min([h.distance(q) - .5 for h in houses if h.distance(q) < 9] + [l.distance(q) - w for l, w in lines if l.distance(q) < 15] + [2])
                if room > .15 and (best is None or room > best[0] + .3): best = (room, q)
            if best: break
        if best: near.append((p, best[1], name))
        else: print("no room for a sign at", name, p)
    return [[round(q.x, 2), round(q.y, 2), n] for _, q, n in near]
signs = beacons(); print(len(signs), "signs:", ", ".join("%s %.0f,%.0f" % (n, x, z) for x, z, n in signs))
print(len(tracks), "tracks", sum(len(geo[i]) for i in tracks if i in geo), "points;", len(platforms), "platforms:", ", ".join("%s %d" % (p[1], p[2]) for p in platforms))
# one line out of the pieces OpenStreetMap cuts a track into, as long as they are alike: on the ground or on a bridge, with or without the overhead line
rows_ = [[flat(geo[i]), b, w] for i, b, w in zip(tracks, bridge, wire) if i in geo]; key = lambda q: (round(q[0], 1), round(q[1], 1)); done = False
while not done:
    done = True; ends = collections.defaultdict(list)
    for r in rows_: ends[key(r[0][0])].append(r); ends[key(r[0][-1])].append(r)
    for k, at in ends.items():
        if len(at) != 2 or at[0] is at[1] or at[0][1:] != at[1][1:]: continue
        a, b = at; p = a[0] if key(a[0][-1]) == k else a[0][::-1]; q = b[0] if key(b[0][0]) == k else b[0][::-1]
        if key(p[-1]) != k or key(q[0]) != k: continue
        a[0] = p + q[1:]; rows_ = [r for r in rows_ if r is not b]; done = False; break
print("joined to", len(rows_), "tracks,", sum(r[1] for r in rows_), "on bridges")
data = dict(sections={}, source="OpenStreetMap contributors, ODbL; OC Transpo, City of Ottawa. Contains information licensed under the Open Government Licence – City of Ottawa", date=day.isoformat(), routes=routes, tracks=[[round(v, 2) for q in r[0] for v in q] for r in rows_], bridge=[r[1] for r in rows_], wire=[r[2] for r in rows_], platforms=platforms, signs=signs)
head = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(); head += b" " * (-(len(head) + 8) % 8)
with open(OUT, "wb") as f: f.write(gzip.compress(b"LDN2" + len(head).to_bytes(4, "little") + head, 9, mtime=0))
print(os.path.getsize(OUT) // 1024, "KB")
