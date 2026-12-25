"""Downloads OC Transpo's timetable (GTFS) and writes the bus trips through the map on one day into next/data/buses.z.

Source: OC Transpo, City of Ottawa, https://www.octranspo.com/en/plan-your-trip/travel-tools/developers/
Contains information licensed under the Open Government Licence – City of Ottawa. The emblems of OC Transpo and the City
aren't covered by it and aren't used.

A line that leaves the map and comes back makes two trips. Buses in Gatineau are the STO's: they aren't in it.
The file: JSON in the frame of the ride's other packs (next/tools/ldn.mjs). stops: [name, code, x, z]; patterns: [line, sign,
[stop, wait, run to the next stop, stop, wait, ...], [start times]], in seconds. (js/ottawa-buses.js is the first ride's own.)

usage: .venv/Scripts/python.exe -I tools/fetch-ottawa-buses.py [YYYY-MM-DD]
"""
import collections
import csv
import datetime
import gzip
import io
import json
import os
import re
import sys
import urllib.request
import zipfile

from rasterio.warp import transform

URL = "https://oct-gtfs-emasagcnfmcgeham.z01.azurefd.net/public-access/GTFSExport.zip"
E0, N0 = 445776, 5029957  # FRAME in js/ottawa-frame.js (UTM 18N)
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(os.environ.get("OTTAWA_CACHE") or os.path.join(HERE, "data", "cache"), "octranspo_gtfs.zip")
OUT = os.path.join(HERE, "..", "next", "data", "buses.z")
with open(os.path.join(HERE, "..", "js", "ottawa-area.js"), encoding="utf-8") as f:
    AREA = json.loads(re.search(r"AREA = (\[.*?\]);", f.read(), re.S).group(1))  # the outline of the map, metres from E0/N0
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

day = datetime.date.fromisoformat(sys.argv[1] if len(sys.argv) > 1 else "2027-01-13")  # (an ordinary winter Wednesday)
if not os.path.exists(CACHE):
    with urllib.request.urlopen(URL, timeout=300) as answer, open(CACHE + ".part", "wb") as f:
        while chunk := answer.read(1 << 20):
            f.write(chunk)
    os.replace(CACHE + ".part", CACHE)
archive = zipfile.ZipFile(CACHE)


def rows(name):
    return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig", newline=""))


# The services running that day
stamp = day.strftime("%Y%m%d")
running = {r["service_id"] for r in rows("calendar.txt") if r[WEEKDAYS[day.weekday()]] == "1" and r["start_date"] <= stamp <= r["end_date"]}
for r in rows("calendar_dates.txt"):
    if r["date"] == stamp:
        (running.add if r["exception_type"] == "1" else running.discard)(r["service_id"])
if not running:
    raise SystemExit(f"The timetable has no service on {day}: give another date")


def on_map(x, z):
    inside = False
    for (ax, az), (bx, bz) in zip(AREA, AREA[1:] + AREA[:1]):
        if (az > z) != (bz > z) and x < ax + (bx - ax) * (z - az) / (bz - az):
            inside = not inside
    return inside


# The stops on the map
all_stops = [r for r in rows("stops.txt") if r["stop_lat"] and r["location_type"] in ("", "0")]
east, north = transform("EPSG:4326", "EPSG:32618", [float(r["stop_lon"]) for r in all_stops], [float(r["stop_lat"]) for r in all_stops])
stops = {r["stop_id"]: (r["stop_name"], r["stop_code"], round(e - E0, 1), round(N0 - n, 1)) for r, e, n in zip(all_stops, east, north)
         if on_map(e - E0, N0 - n)}

buses = {r["route_id"]: r["route_short_name"] for r in rows("routes.txt") if r["route_type"] == "3"}
trips = {r["trip_id"]: (buses[r["route_id"]], r["trip_headsign"]) for r in rows("trips.txt") if r["service_id"] in running and r["route_id"] in buses}

# The times at those stops (columns by position: the file has five million lines)
calls = collections.defaultdict(list)
with archive.open("stop_times.txt") as raw:
    lines = csv.reader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""))
    head = next(lines)
    trip, arrive, leave, stop, order = (head.index(k) for k in ("trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"))
    for r in lines:
        if r[stop] in stops and r[trip] in trips:
            calls[r[trip]].append((int(r[order]), r[stop], r[arrive], r[leave]))


def seconds(text):
    h, m, s = text.split(":")
    return int(h) * 3600 + int(m) * 60 + int(s)


# Trips with the same stops and the same running times share a pattern: [line, sign, [stop, wait, run to the next, ...], [starts]]
used, refs, signs, patterns = {}, {}, {}, collections.defaultdict(list)
number = lambda table, key: table.setdefault(key, len(table))
count = 0
parts = []
for trip_id, at in calls.items():
    at.sort()
    cut = [0] + [i for i in range(1, len(at)) if at[i][0] - at[i - 1][0] > 1] + [len(at)]
    parts += [(trip_id, at[a:b]) for a, b in zip(cut, cut[1:])]
for trip_id, at in parts:
    if len(at) < 2:
        continue
    ref, sign = trips[trip_id]
    start, course = seconds(at[0][2]), []
    for i, (_, stop_id, arrival, departure) in enumerate(at):
        course += [number(used, stop_id), seconds(departure) - seconds(arrival)]
        if i + 1 < len(at):
            course.append(seconds(at[i + 1][2]) - seconds(departure))
    patterns[(number(refs, ref), number(signs, sign), tuple(course))].append(start)
    count += 1

data = {
    "date": day.isoformat(), "feed": next(rows("feed_info.txt"))["feed_version"],
    "stops": [list(stops[s]) for s in used], "lines": list(refs), "signs": list(signs),
    "patterns": [[line, sign, list(course), sorted(starts)] for (line, sign, course), starts in sorted(patterns.items(), key=lambda p: p[0][:2])],
}
head = json.dumps(dict(sections={}, source="OC Transpo, City of Ottawa. Contains information licensed under the Open Government Licence – City of Ottawa", **data), ensure_ascii=False, separators=(",", ":")).encode()
head += b" " * (-(len(head) + 8) % 8)
with open(OUT, "wb") as f:
    f.write(gzip.compress(b"LDN2" + len(head).to_bytes(4, "little") + head, 9, mtime=0))
print(f"{day}: {count} trips on {len(refs)} lines, {len(used)} stops, {len(patterns)} patterns, {os.path.getsize(OUT) / 1024:.0f} KB")
print("lines:", " ".join(sorted(refs, key=lambda r: (len(r), r))))
