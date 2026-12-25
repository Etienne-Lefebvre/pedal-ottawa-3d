"""Cuts the front of every lower building out of its street photos, straightened and to one scale, for reading its walls: python -I tools/photo-houses.py <folder of tools/house-photos.mjs> <tools/data/cache/wide>
Writes <folder>/cuts/<building>-<n>.jpg, 14 pixels a metre, the ground 1 m above the lower edge, and <folder>/cuts.json: building -> [[file, photo, misfit of the photo 0 to 1, how good a view 0 to 1, width in m, share left black, share of green, brightness, sharpness], ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_aim import *
from PIL import ImageStat, ImageFilter
from multiprocessing import Pool
OUT, WIDE_DIR = (sys.argv + ['', ''])[1:3]; CITY = None; K, WMAX = 14, 16


def see(pose, P):
    x, z, f, h, tilt, y0 = pose; P = np.asarray(P, float); dx, dy, dz = P[:, 0] - x, P[:, 1] - y0, P[:, 2] - z; h, q = math.radians(h), math.radians(tilt); zc, xc = dx * math.sin(h) - dz * math.cos(h), dx * math.cos(h) + dz * math.sin(h)
    d = zc * math.cos(q) + dy * math.sin(q); y = dy * math.cos(q) - zc * math.sin(q); e = np.maximum(d, .3); return f * xc / e, f * y / e, d


def one(job):
    global CITY; k, s, houses = job; CITY = CITY or City(WIDE_DIR, 10496, 8192, -6144, -3072); x, z, way, f, tilt, ride, sure = s; res = []
    try: im = Image.open(os.path.join(WIDE_DIR, 'photos', f'{k}.jpg')).convert('RGB')
    except Exception: return res
    if ImageStat.Stat(im.resize((64, 48)).convert('L')).mean[0] < 62: return res
    if ImageStat.Stat(im.convert('L').resize((640, int(640 * im.height / im.width))).filter(ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, 128))).var[0] < 70: return res
    o = sky(im); a = im.height / im.width; q = (x, z, f, way, tilt, .8)
    if o is not None and (o > .03).mean() > .1: q = refine(CITY, (x, z, way), o, a, (f, 0., tilt))
    pose = (*q[:5], float(CITY.ground(q[0], q[1])) + 1.5)
    for id, n, good, A, C, N, top in houses:
        L = math.hypot(C[0] - A[0], C[1] - A[1]); d = ((C[0] - A[0]) / L, (C[1] - A[1]) / L)
        if d[0] * N[1] - d[1] * N[0] < 0: A, C, d = C, A, (-d[0], -d[1])     # from left to right as one stands before it
        g = float(CITY.ground((A[0] + C[0]) / 2 + N[0], (A[1] + C[1]) / 2 + N[1])); t0, t1 = -1., L + 1.
        if L > WMAX: m = max(WMAX / 2, min(L - WMAX / 2, (pose[0] - A[0]) * d[0] + (pose[1] - A[1]) * d[1])); t0, t1 = m - WMAX / 2 - 1, m + WMAX / 2 + 1
        y0, y1 = g - 1, g + min(top, 11) + 1; W, H = int((t1 - t0) * K), int((y1 - y0) * K); P = [(A[0] + d[0] * t, y, A[1] + d[1] * t) for t, y in ((t0, y1), (t1, y1), (t1, y0), (t0, y0))]; u, v, e = see(pose, P)
        if min(e) < 1.5: continue
        src = [(im.width * (.5 + p), im.height / 2 - r * im.width) for p, r in zip(u, v)]; inside = np.mean([0 <= p[0] <= im.width and 0 <= p[1] <= im.height for p in src]); M = []
        if inside < .5: continue
        for (X, Y), (U, V) in zip([(0, 0), (W, 0), (W, H), (0, H)], src): M += [[X, Y, 1, 0, 0, 0, -U * X, -U * Y], [0, 0, 0, X, Y, 1, -V * X, -V * Y]]
        try: c = np.linalg.solve(np.array(M, float), np.array([c for p in src for c in p], float))
        except np.linalg.LinAlgError: continue
        file = f'{id}-{n}.jpg'; cut = im.transform((W, H), Image.PERSPECTIVE, c, Image.BICUBIC); cut.save(os.path.join(OUT, 'cuts', file), quality=88); a3 = np.asarray(cut, float); none = a3.max(2) < 9; r, gr, b = a3[..., 0], a3[..., 1], a3[..., 2]
        soft = np.asarray(cut.convert('L').filter(ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, 128)), float); seen = max(1, (~none).sum()); res.append((id, file, k, round(q[5], 2), good, round(L, 1), round(float(none.mean()), 2), round(float(((gr > r * 1.04) & (gr > b * 1.12) & ~none).sum() / seen), 2), int(a3.max(2)[~none].mean()) if seen > 1 else 0, int(soft.var())))
    return res


if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'cuts'), exist_ok=True); D = json.load(open(os.path.join(OUT, 'houses.json'))); by = {}
    for h in D['houses']:
        for n, (p, good, *w) in enumerate(h['shots']): by.setdefault(str(p), []).append((h['id'], n, good, *w))
    jobs = [(k, D['shots'][k], v) for k, v in by.items()]; out = {}
    with Pool(5) as pool:
        for i, r in enumerate(pool.imap_unordered(one, jobs, 8)):
            for id, *c in r: out.setdefault(id, []).append(c)
            if i % 1000 == 999: print(i + 1, 'photos', flush=True)
    json.dump(out, open(os.path.join(OUT, 'cuts.json'), 'w')); print(len(out), 'buildings cut out of', len(jobs), 'photos; misfit under .45:', sum(min(c[2] for c in v) < .45 for v in out.values()))
