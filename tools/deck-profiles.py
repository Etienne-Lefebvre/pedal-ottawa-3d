"""The slope of long bridges, from the 1 m survey: OpenStreetMap often has a bridge's two ends only, and between them a deck would run in one straight line, though it climbs and falls.

Writes next/tools/deck-profiles.json: { "<way>": [heights at even steps along it, in metres above the ride's zero] }, for the streets on bridges whose surveyed surface leaves that straight line by 25 cm or more, and for
the paths and sidewalks beside them, which lie as high as the street. next/tools/build_map.py reads it. What stands on a bridge (cars, lamps, a steel truss) is left out: a height is the lower tenth of the lane's width over
8 m of its length, then the middle of the heights 14 m either way, smoothed. The ends keep the height they have. Where the survey can't tell (the deck of the Chief William Commanda Bridge lies inside its trusses), LEVEL says so.

usage: .venv/Scripts/python.exe -I tools/deck-profiles.py        (after next/tools/gather.mjs)
"""
import json, os, re, sys
import numpy as np
sys.stdout.reconfigure(encoding='utf8')

HERE = os.path.dirname(os.path.abspath(__file__)); WIDE = os.path.join(os.environ.get('OTTAWA_CACHE') or os.path.join(HERE, 'data', 'cache'), 'wide')
E0, N0, E1, N1 = map(int, re.search(r'wide: \[([\d, ]+)\]', open(os.path.join(HERE, '../js/ottawa-frame.js'), encoding='utf8').read()).group(1).split(','))
X0, Z0, W, H = E0 - 445776, 5029957 - N1, E1 - E0, N1 - N0; low, over = (np.memmap(os.path.join(WIDE, f), '<i2', 'r', shape=(H, W)) for f in ('ground.i16', 'above.i16'))
STEP, APART = 4, .25      # metres between two heights; how far the deck has to leave the straight line
# the Chief William Commanda Bridge: the railway's deck was level. The survey sees it between the trusses' cross-pieces and beyond both ends: 16.4 m
LEVEL = {'w23000299': 16.4, 'w1195064104': 16.4, 'w23000298': 16.4}
# the lane between the trusses of the Alexandra Bridge lies as high as the lane beside them; [the way, the street it follows]
LIKE = {'w4651824': 'w39571207', 'w406523335': 'w406523334'}
TRUST = .9      # where the survey's height at one end is further from the known one than this, it shows something else (a truss, trees, the street below), and the bridge stays as it is; so it does where the survey sags by more than 1 m: it lost the deck there
d = json.load(open(os.path.join(WIDE, 'ottawa.json'), encoding='utf8')); ZERO = d['zero']; out, said = {}, []

def along(p):
    """Points every 2 m: [x, z, dx, dz], and the length"""
    p = np.asarray(p, float); q = np.hypot(*np.diff(p, axis=0).T); s = np.r_[0, np.cumsum(q)]; L = s[-1]; t = np.linspace(0, L, max(2, round(L / 2) + 1)); k = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(q) - 1); f = (t - s[k]) / np.maximum(q[k], 1e-9)
    return np.c_[p[k] + (p[k + 1] - p[k]) * f[:, None], (p[k + 1] - p[k]) / np.maximum(q[k], 1e-9)[:, None]], t, L
def surveyed(w):
    P, t, L = along(w['p']); half = max(.8, w['w'] / 2 - .8); a = np.arange(-4, 4.1, 1); b = np.arange(-half, half + .1, .8); A, B = np.meshgrid(a, b); y = []
    for x, z, dx, dz in P:
        i = np.floor(x + dx * A - dz * B - X0).astype(int); j = np.floor(z + dz * A + dx * B - Z0).astype(int); ok = (i >= 0) & (j >= 0) & (i < W) & (j < H); g, o = low[j[ok], i[ok]].astype(float), over[j[ok], i[ok]].astype(float); v = (g + np.where(o < -9000, 0, o))[g > -9000]
        y.append(np.percentile(v, 10) / 100 if len(v) else np.nan)
    y = np.array(y); m = np.array([np.nanmedian(y[max(0, k - 7):k + 8]) for k in range(len(y))]); m = np.convolve(np.pad(m, 4, mode='edge'), np.ones(9) / 9, 'valid'); return t, L, m - ZERO

streets = [w for w in d['ways'] if w['bridge'] and w['ys'] and len(w['p']) > 1 and w['kind'] not in ('steps',) and 'strip' not in w]; roads = [w for w in streets if w['kind'] not in ('footway', 'path', 'cycleway', 'pedestrian', 'rail') and w['name'] != 'Highway 417' and w['kind'] != 'motorway_link']
line = {}
for w in roads:
    t, L, y = surveyed(w)
    if L < 40 or np.isnan(y).any(): continue
    was = np.interp(t / L, np.linspace(0, 1, len(w['ys'])), w['ys']); off = np.interp(t, [0, L], [was[0] - y[0], was[-1] - y[-1]]); fixed = y + np.where(abs(off) < 1.5, off, 0) * np.interp(np.minimum(t, L - t), [0, 30], [1, 0]); worst = abs(fixed - was).max(); line[w['id']] = (w, t, L, fixed)
    if w['id'] in LIKE: continue
    if max(abs(y[0] - was[0]), abs(y[-1] - was[-1])) > TRUST or (fixed - was).min() < -1: print('left alone: %s %s, %d m (the survey at its ends: %+.2f, %+.2f)' % (w['id'], w['name'], L, y[0] - was[0], y[-1] - was[-1])); continue
    if worst >= APART: said.append((worst, w['id'], w['name'], round(L), round(float(was[0]), 1), round(float(fixed.max()), 1), round(float(was[-1]), 1), round(float(y[0] - was[0]), 2), round(float(y[-1] - was[-1]), 2)))
for i, y in LEVEL.items(): out[i] = [round(y - ZERO, 2)] * 2
for _, i, *_ in said: w, t, L, y = line[i]; n = max(2, round(L / STEP)); out[i] = [round(float(v), 2) for v in np.interp(np.linspace(0, L, n + 1), t, y)]
for i, j in LIKE.items():
    w = next(q for q in streets if q['id'] == i); P, t, L = along(w['p']); r, rt, rl, ry = line[j]; R, _, _ = along(r['p']); y = np.array([np.interp(rt[int(np.hypot(R[:, 0] - x, R[:, 1] - z).argmin())], rt, ry) for x, z, *_ in P]); n = max(2, round(L / STEP)); out[i] = [round(float(v), 2) for v in np.interp(np.linspace(0, L, n + 1), t, y)]
# paths and sidewalks beside such a street
for w in streets:
    if w in roads or w['id'] in out: continue
    P, t, L = along(w['p']); y = np.interp(t / L, np.linspace(0, 1, len(w['ys'])), w['ys']); hit = np.zeros(len(P), bool)
    for i in [q[1] for q in said]:
        r, rt, rl, ry = line[i]; R, _, _ = along(r['p'])
        for k, (x, z, dx, dz) in enumerate(P):
            q = np.hypot(R[:, 0] - x, R[:, 1] - z); j = int(q.argmin())
            if q[j] < r['w'] / 2 + 9 and 0 < j < len(R) - 1 and abs(dx * R[j, 2] + dz * R[j, 3]) > .9: y[k] = np.interp(rt[j], rt, ry); hit[k] = True
    if hit.mean() > .6: n = max(2, round(L / STEP)); out[w['id']] = [round(float(v), 2) for v in np.interp(np.linspace(0, L, n + 1), t, y)]
for q in sorted(said, reverse=True): print('%.2f m  %s %s, %d m: %.1f, up to %.1f, %.1f   (the survey at its ends: %+.2f, %+.2f)' % q)
with open(os.path.join(HERE, '../next/tools/deck-profiles.json'), 'w', encoding='utf8', newline='\n') as f: f.write('{\n' + ',\n'.join(' "%s": %s' % (k, json.dumps(v, separators=(', ', ': '))) for k, v in sorted(out.items())) + '\n}\n')
print(len(said), 'streets,', len(out), 'ways in all')
