"""How the phone sat in its holder on every ride of KartaView: python -I tools/photo-rides.py <tools/data/cache/wide> [ride ids]
Reads the photos that are there (tools/fetch-ride-photos.mjs), compares their skylines with the survey, and keeps the answer in photo-rides.json: ride -> [photos asked, 'way' or 'compass' (what the
direction is counted from), focal length / width, turn, tilt, misfit 0 to 1]. A ride is asked again when it has more photos than last time."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_aim import *
from multiprocessing import Pool
WIDE_DIR = sys.argv[1] if len(sys.argv) > 1 else ''; CITY = None


def one(job):
    global CITY; k, r = job; CITY = CITY or City(WIDE_DIR, 10496, 8192, -6144, -3072); way, comp = [], []
    for p, (c, m) in r:
        try: im = Image.open(os.path.join(WIDE_DIR, 'photos', f'{p[0]}.jpg')).convert('RGB')
        except Exception: continue
        if np.asarray(im.resize((32, 24)).convert('L')).mean() < 62: continue
        o = sky(im)
        if o is None or (o > .03).mean() < .1: continue
        ln = skyline(CITY, p[1], p[2]); a = im.height / im.width; comp.append(cost(o, a, ln, c)); way.append(cost(o, a, ln, m) if m is not None else None)
    if not comp: return k, [len(r), 'none', .88, 0, 0, 1]
    A = aim_ride(comp); w = [x for x in way if x is not None]; B = aim_ride(w) if len(w) >= max(2, .6 * len(comp)) else (0, 0, 0, 9); q = 'way' if B[3] <= A[3] + .02 else 'compass'; R = B if q == 'way' else A
    return k, [len(r), q, *[round(float(v), 3) for v in R]]


if __name__ == '__main__':
    F = os.path.join(WIDE_DIR, 'photo-rides.json'); known = json.load(open(F)) if os.path.exists(F) else {}; only = set(map(int, sys.argv[2:])); ph = json.load(open(os.path.join(WIDE_DIR, 'photos.json'), encoding='utf8'))['photos']; have = {int(f[:-4]) for f in os.listdir(os.path.join(WIDE_DIR, 'photos')) if f.endswith('.jpg')}
    H = headings(ph); rides = {}
    for p in ph:
        if p[0] in have and (not only or p[6] in only): rides.setdefault(p[6], []).append(p)
    jobs = []
    for k, r in rides.items():
        r.sort(key=lambda p: p[0]); r = [r[int((i + .5) / 12 * len(r))] for i in range(12)] if len(r) > 12 else r
        if len(r) < 3 or known.get(str(k), [0])[0] >= min(12, len(r)): continue
        jobs.append((k, [(p, H[p[0]]) for p in r]))
    print(len(rides), 'rides with photos,', len(jobs), 'to ask', flush=True)
    if not jobs: sys.exit()
    with Pool(5) as pool:
        for i, (k, v) in enumerate(pool.imap_unordered(one, jobs, 4)):
            known[str(k)] = v
            if i % 200 == 199: json.dump(known, open(F, 'w')); print(i + 1, flush=True)
    json.dump(known, open(F, 'w')); v = [x for x in known.values()]; print(len(v), 'rides known;', 'misfit under .4:', sum(x[5] < .4 for x in v), 'under .55:', sum(x[5] < .55 for x in v), 'turned more than 40 degrees:', sum(abs(x[3]) > 40 for x in v))
