"""The roofs of the O-Train's stations as the federal 1 m survey shows them, folds and all, for js/landmark-stations.js. Writes js/station-roofs.js.
    .venv/Scripts/python.exe tools/station-roofs.py        (needs tools/data/cache/wide/ground.i16 and above.i16, from the steps under "The map" in next/README.md)
Outlines: OpenStreetMap's, or what the survey itself shows where the map has one outline for several roofs. [x, z] as in the ride; heights in metres above H0."""
import json, math, os, sys
import numpy as np, shapely
from shapely.affinity import rotate
from shapely.geometry import Point, Polygon, box
from shapely.ops import nearest_points

HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get('OTTAWA_CACHE') or os.path.join(HERE, 'data/cache'); PITCH = 8.5     # the sheets are about this large
def window(a, n, f):
    """f (lowest, highest) of the n x n metres round every metre"""
    q = np.pad(a, n // 2, mode='edge'); return f(np.lib.stride_tricks.sliding_window_view(q, (n, n)), axis=(2, 3))
def soft(a):
    """A little blur, 0.8 m wide"""
    k = np.exp(-np.arange(-3, 4) ** 2 / (2 * .8 ** 2)); k /= k.sum(); q = np.pad(a, 3, mode='edge'); return np.apply_along_axis(np.convolve, 1, np.apply_along_axis(np.convolve, 0, q, k, 'valid'), k, 'valid')
def along(o, u, x0, z0, x1, z1):
    """A rectangle in axes of its own: o its zero, u the direction of x"""
    l = math.hypot(*u); a, b = u[0] / l, u[1] / l; return [(o[0] + a * x - b * z, o[1] + b * x + a * z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
exec(open(os.path.join(HERE, 'station-outlines.py'), encoding='utf-8').read())      # ROOFS: { station: { roof: outline } }

d = json.load(open(os.path.join(CACHE, 'wide/ottawa.json'), encoding='utf-8')); X0, Z0, X1, Z1 = d['bounds']; shape = (int(Z1 - Z0), int(X1 - X0))
G, A = (np.memmap(os.path.join(CACHE, 'wide/%s.i16' % n), '<i2', 'r', shape=shape) for n in ('ground', 'above'))
def mesh(ring):
    p = Polygon(ring); p = p if p.is_valid else p.buffer(0); x0, z0, x1, z1 = (int(v) for v in p.buffer(6).bounds); i0, j0 = int(x0 - X0), int(z0 - Z0); w, h = x1 - x0, z1 - z0
    g = np.array(G[j0:j0 + h, i0:i0 + w]) / 100. + np.maximum(0, np.array(A[j0:j0 + h, i0:i0 + w])) / 100.; xs, zs = np.meshgrid(np.arange(w) + x0 + .5, np.arange(h) + z0 + .5); core = p.buffer(-1.3); core = core if not core.is_empty else p; on = shapely.contains_xy(core, xs, zs)
    # what is small and stands on the roof goes: the lowest height within 2 m, and the highest of those again
    low = window(np.where(on, g, 99.), 5, np.min); low = np.where(low > 98, 0, low); g = np.where(on, window(np.where(on, low, 0), 5, np.max), 0)
    m = on.astype(float); g = soft(g * m) / np.maximum(soft(m), 1e-6)
    def y(x, z):
        q = Point(x, z); q = q if core.contains(q) else nearest_points(core, q)[0]; a, b = q.x - x0 - .5, q.y - z0 - .5; c, r = min(max(int(a), 0), w - 2), min(max(int(b), 0), h - 2); a -= c; b -= r; W = np.array([[(1 - a) * (1 - b), a * (1 - b)], [(1 - a) * b, a * b]]) * (g[r:r + 2, c:c + 2] > 1); return float((W * g[r:r + 2, c:c + 2]).sum() / max(W.sum(), 1e-6))
    # squares along the longest side
    e = max(zip(p.exterior.coords, p.exterior.coords[1:]), key=lambda s: math.dist(*s)); a = math.degrees(math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0])); o = e[0]; q = rotate(p, -a, origin=o); u0, v0, u1, v1 = q.bounds; nu, nv = max(1, round((u1 - u0) / PITCH)), max(1, round((v1 - v0) / PITCH)); P, T, at = [], [], {}
    def corner(x, z):
        k = (round(x, 2), round(z, 2))
        if k not in at: at[k] = len(P); P.append([k[0], k[1], round(y(*k), 2)])
        return at[k]
    for i in range(nu):
        for j in range(nv):
            c = q.intersection(box(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * (j + 1) / nv))
            for part in getattr(c, 'geoms', [c]):
                if part.geom_type != 'Polygon' or part.area < .15: continue
                R = [corner(*r) for r in rotate(part, a, origin=o).exterior.coords[:-1]]; R = [r for k, r in enumerate(R) if r != R[k - 1]]
                T += [[R[0], R[k], R[k + 1]] for k in range(1, len(R) - 1)]
    # flat sheets that meet in folds: the heights of their corners for which the sheets lie closest to the survey. What disagrees by much more than the rest (vents, a lift's roof) counts less and less
    xy = np.array([q[:2] for q in P]); rows, cols, vals, want = [], [], [], []; jj, ii = np.nonzero(on); n = 0
    for x, z, v in zip(ii + x0 + .5, jj + z0 + .5, g[jj, ii]):
        for t in T:
            (ax, az), (bx, bz), (cx, cz) = xy[t]; q = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
            if abs(q) < 1e-9: continue
            a, b = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / q, ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / q
            if min(a, b, 1 - a - b) > -1e-6: rows += [n] * 3; cols += t; vals += [a, b, 1 - a - b]; want.append(v); n += 1; break
    M = np.zeros((n, len(P))); M[rows, cols] = vals; want = np.array(want); links = {tuple(sorted(e)) for t in T for e in zip(t, t[1:] + t[:1])}; near = np.zeros((len(links), len(P)))
    for k, (a, b) in enumerate(links): w = .5 / max(1, math.dist(xy[a], xy[b])); near[k, a], near[k, b] = w, -w     # (corners that hardly any point of the survey tells about follow their neighbours)
    w = np.ones(n)
    for _ in range(12): s = np.sqrt(w)[:, None]; Y = np.linalg.lstsq(np.vstack([M * s, near]), np.concatenate([want * s[:, 0], np.zeros(len(links))]), rcond=None)[0]; off = np.abs(M @ Y - want); w = 1 / (1 + (off / .25) ** 2)
    for q, y_ in zip(P, Y): q[2] = round(float(y_), 2)
    fit = float(np.median(off)), float(np.percentile(off, 90))
    # the rim, with a corner wherever a square ends on it
    ext = p.exterior; rim = sorted((i for i, (x, z, _) in enumerate(P) if ext.distance(Point(x, z)) < .02), key=lambda i: ext.project(Point(P[i][0], P[i][1]))); return dict(p=P, t=T, rim=rim), fit
both = {s: {n: mesh(r) for n, r in R.items()} for s, R in ROOFS.items()}; out = {s: {n: m[0] for n, m in R.items()} for s, R in both.items()}
with open(os.path.join(HERE, '../js/station-roofs.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// GENERATED by tools/station-roofs.py, do not edit by hand. Roofs of the O-Train\'s stations: outlines OpenStreetMap (ODbL), heights the federal 1 m survey (HRDEM, Natural Resources Canada).\n// p: corners [x, z, height above H0], t: triangles, rim: the corners along the edge in order\nexport const ROOFS = {\n' + ',\n'.join('  %s: {\n%s\n  }' % (s, ',\n'.join('    %s: %s' % (n, json.dumps(m, separators=(',', ':')).replace('"', '')) for n, m in R.items())) for s, R in out.items()) + '\n};\n')
for s, R in out.items():
    for n, m in R.items(): ys = [q[2] for q in m['p']]; print(s, n, len(m['p']), 'corners', len(m['t']), 'triangles', 'from %.1f to %.1f' % (min(ys), max(ys)), '| half of it within %.2f m of the survey, 90 %% within %.2f' % both[s][n][1])
