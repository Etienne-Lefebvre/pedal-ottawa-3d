"""Cuts buildings out of street photos and lays them on sheets, for tools/show-buildings.mjs: python -I tools/photo-sheets.py <folder> <tools/data/cache/wide> [buildings on a sheet]
Two pictures for a building: the photo with the edges of its roof drawn in red, which shows whether it is the right building, and its best wall straightened, with a mark every 5 metres (long ones: 10)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_aim import *
from PIL import ImageDraw, ImageFilter, ImageFont, ImageStat
from multiprocessing import Pool
out, wide = sys.argv[1], sys.argv[2]; per = int(sys.argv[3]) if len(sys.argv) > 3 else 14; CW, CH = 392, 290; font = ImageFont.load_default(14); CITY = None; lanczos = Image.LANCZOS


def see(pose, P):
    """Points (x, height, z) as the photo shows them: across and up in widths of the picture from its middle, and how far away"""
    x, z, f, h, tilt, y0 = pose; P = np.asarray(P, float); dx, dy, dz = P[:, 0] - x, P[:, 1] - y0, P[:, 2] - z; h, q = math.radians(h), math.radians(tilt); zc, xc = dx * math.sin(h) - dz * math.cos(h), dx * math.cos(h) + dz * math.sin(h)
    d = zc * math.cos(q) + dy * math.sin(q); y = dy * math.cos(q) - zc * math.sin(q); e = np.maximum(d, .3); return f * xc / e, f * y / e, d


def clear(city, pose, q, y, own):
    """Is a point of a wall in view, over whatever stands in between?"""
    x, z, y0 = pose[0], pose[1], pose[5]; D = math.hypot(q[0] - x, q[1] - z); t = np.arange(3, D - 3, 1.)
    if not len(t): return True
    h = city.surface(x + (q[0] - x) * t / D, z + (q[1] - z) * t / D); return not (h > y0 + (y - y0) * t / D + .5).any()


def walls(b):
    """The walls of a building, those in one plane together: [ends of the line, foot, top, the pieces]"""
    W = []
    for r, p in b['parts']:
        A = sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))
        for i in range(len(r)):
            a, c = r[i], r[(i + 1) % len(r)]; L = math.hypot(c[0] - a[0], c[1] - a[1])
            if L < 1: continue
            d = ((c[0] - a[0]) / L, (c[1] - a[1]) / L); n = (d[1], -d[0]) if A > 0 else (-d[1], d[0]); top = min(b['h'], max(p[0] + p[1] * (v[0] - r[0][0]) + p[2] * (v[1] - r[0][1]) for v in (a, c))); W.append((a, c, L, d, n, top))
    out, used = [], set()
    for i in sorted(range(len(W)), key=lambda i: -W[i][2]):
        if i in used: continue
        a, c, L, d, n, top = W[i]; s = (n[1], -n[0]); G = []
        for j in range(len(W)):
            if j in used: continue
            q = W[j]
            if q[4][0] * n[0] + q[4][1] * n[1] > .97 and abs((q[0][0] - a[0]) * n[0] + (q[0][1] - a[1]) * n[1]) < 2.6: used.add(j); G.append(q)
        t = [((v[0] - a[0]) * s[0] + (v[1] - a[1]) * s[1]) for q in G for v in q[:2]]; lo, hi = min(t), max(t); out.append((( a[0] + s[0] * lo, a[1] + s[1] * lo), (a[0] + s[0] * hi, a[1] + s[1] * hi), n, max(q[5] for q in G), sum(q[2] for q in G)))
    return out


WAYS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
def straight(im, pose, w, ground, city):
    """One wall as if one stood right before it: (picture, metres to a pixel, how good a view)"""
    (ax, az), (bx, bz), n, top, _ = w; L = math.hypot(bx - ax, bz - az); s = ((bx - ax) / L, (bz - az) / L)
    if (pose[0] - ax) * n[0] + (pose[1] - az) * n[1] < 2 or L < 3: return None
    top += ground; t = np.linspace(0, L, 60); P = lambda y: np.stack([ax + s[0] * t, np.full(60, y), az + s[1] * t], 1); u, v, d = see(pose, P(ground + (top - ground) * .5)); ok = (np.abs(u) < .5) & (d > 1.5)
    if ok.sum() < 4: return None
    i = np.flatnonzero(ok); t0, t1 = t[i[0]], t[i[-1]]; m = np.linspace(t0, t1, 9)[1:-1]; free = np.mean([[clear(city, pose, (ax + s[0] * k + n[0] * .8, az + s[1] * k + n[1] * .8), ground + (top - ground) * g, None) for g in (.4, .75, .96)] for k in m]); un, vn, dn = see(pose, [(ax + s[0] * t0, ground, az + s[1] * t0), (ax + s[0] * t1, ground, az + s[1] * t1), (ax + s[0] * (t0 + t1) / 2, top, az + s[1] * (t0 + t1) / 2)])
    if min(dn) < 1.5: return None
    asp = im.height / im.width; share = min(1, max(.1, (asp / 2 - max(vn[0], vn[1], -asp / 2)) / max(.01, vn[2] - max(vn[0], vn[1])))) ; dist = math.hypot((ax + bx) / 2 - pose[0], (az + bz) / 2 - pose[1]); face = abs((pose[0] - ax - s[0] * (t0 + t1) / 2) * n[0] + (pose[1] - az - s[1] * (t0 + t1) / 2) * n[1]) / max(1, math.hypot(pose[0] - ax - s[0] * (t0 + t1) / 2, pose[1] - az - s[1] * (t0 + t1) / 2))
    px = abs(un[1] - un[0]) * im.width; good = free ** 1.5 * min(1, face / .5) * min(1, (t1 - t0) / 14) ** .5 * min(1, px / 420) ** .5 * share ** .7
    y0, y1 = ground - 1, top + 1.5; t0, t1 = max(t0 - 1.5, -2), min(t1 + 1.5, L + 2); k = min(CW / (t1 - t0), CH / (y1 - y0)); W, H = max(20, int((t1 - t0) * k)), max(20, int((y1 - y0) * k))
    if t1 - t0 < 1 or good < .02: return None
    C = [(t0, y1), (t1, y1), (t1, y0), (t0, y0)]; uu, vv, dd = see(pose, [(ax + s[0] * a, y, az + s[1] * a) for a, y in C])
    if min(dd) < .8: return None
    src = [(im.width * (.5 + a), im.height / 2 - b * im.width) for a, b in zip(uu, vv)]; dst = [(0, 0), (W, 0), (W, H), (0, H)]; M = []
    for (x, y), (X, Y) in zip(dst, src): M += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]
    try: q = np.linalg.solve(np.array(M, float), np.array([c for p in src for c in p], float))
    except np.linalg.LinAlgError: return None
    r = lighter(im.transform((W, H), Image.PERSPECTIVE, q, Image.BICUBIC)); d = ImageDraw.Draw(r); step = 10 if max(t1 - t0, y1 - y0) > 70 else 5
    for m in range(0, int(y1 - ground) + 1, step): y = H - (m + 1) * k; d.line((0, y, 7, y), fill=(255, 40, 40), width=2)
    for m in range(0, int(t1 - t0) + 1, step): d.line((m * k, H - 6, m * k, H), fill=(255, 40, 40), width=2)
    y = H - (top - ground + 1) * k; d.line((0, y, W, y), fill=(255, 40, 40)); return r, good, f"faces {WAYS[round((math.degrees(math.atan2(n[0], -n[1])) % 360) / 45) % 8]}, {L:.0f} m"


def lighter(im):
    """Photos taken against the light or on a grey day, made easier to read"""
    m = ImageStat.Stat(im.convert('L')).mean[0]; g = 1 if m > 105 else max(.55, math.log(110 / 255) / math.log(max(m, 20) / 255)); return im if g == 1 else im.point([int(255 * (i / 255) ** g) for i in range(256)] * 3)


def cut(im, pose, b, ground):
    """The building in its street, with the edges of its roof in red"""
    lines = []
    for r, p in b['parts']:
        R = [(v[0], ground + min(b['h'], p[0] + p[1] * (v[0] - r[0][0]) + p[2] * (v[1] - r[0][1])), v[1]) for v in r]; u, v, d = see(pose, R); g = see(pose, [(v[0], ground, v[1]) for v in r])
        for i in range(len(r)):
            j = (i + 1) % len(r)
            if d[i] > 2 and d[j] > 2: lines.append(((u[i], v[i]), (u[j], v[j]), (g[0][i], g[1][i])))
    if not lines: return None
    a = im.height / im.width / 2; X = [np.clip(q[0], -.5, .5) for l in lines for q in l[:2]]; Y = [np.clip(q[1], -a, a) for l in lines for q in l]; x0, x1, y0, y1 = min(X), max(X), min(Y), max(Y); w = max(x1 - x0, .12); x0, x1 = max(-.5, x0 - w * .22), min(.5, x1 + w * .22); y1 = min(a, y1 + .05); y0 = max(-a, y0 - .04); k = CW / CH; w, h = x1 - x0, y1 - y0
    if w / h < k: g = min(1, h * k) - w; x0 -= g / 2; x1 += g / 2
    else: g = min(2 * a, w / k) - h; y1 += g * .5; y0 -= g * .5
    if x0 < -.5: x1 += -.5 - x0; x0 = -.5
    if x1 > .5: x0 -= x1 - .5; x1 = .5
    if y0 < -a: y1 += -a - y0; y0 = -a
    if y1 > a: y0 -= y1 - a; y1 = a
    x0, y0 = max(-.5, x0), max(-a, y0); W, H = im.size; c = im.crop((int((.5 + x0) * W), int((a - y1) * W), int((.5 + x1) * W), int((a - y0) * W))); s = min(CW / c.width, CH / c.height); c = lighter(c.resize((max(1, int(c.width * s)), max(1, int(c.height * s))), lanczos)); d = ImageDraw.Draw(c); k = c.width / (x1 - x0)
    for p, q, _ in lines: d.line(((p[0] - x0) * k, (y1 - p[1]) * k, (q[0] - x0) * k, (y1 - q[1]) * k), fill=(255, 40, 40))
    return c


def one(b):
    global CITY; CITY = CITY or City(wide, 10496, 8192, -6144, -3072); xs, zs = [v[0] for r, _ in b['parts'] for v in r], [v[1] for r, _ in b['parts'] for v in r]; ground = float(np.median(CITY.ground(np.array(xs), np.array(zs)))); W = walls(b); found, dark = [], []
    for s in b['shots']:
        try: im = Image.open(os.path.join(wide, 'photos', f"{s['id']}.jpg")).convert('RGB')
        except Exception: continue
        if im.width / im.height > 1.95: continue      # a picture of everything around, which bends straight lines
        small = im.resize((64, 48)).convert('L')
        if ImageStat.Stat(small).mean[0] < 62: dark.append(s['ride']); continue
        sharp = ImageStat.Stat(im.convert('L').resize((640, int(640 * im.height / im.width))).filter(ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, 128))).var[0]
        if sharp < 70: continue
        o = sky(im); a = im.height / im.width; q = (s['x'], s['z'], s['f'], s['way'] % 360, s['tilt'], .75)
        if o is not None: q = refine(CITY, (s['x'], s['z'], s['way'] % 360), o, a, (s['f'], 0., s['tilt']))
        miss = q[5]; pose = (*q[:5], float(CITY.ground(q[0], q[1])) + 1.5); fit = max(.02, .95 - miss) ** 1.7 * min(1, (sharp / 260) ** .3); V = [(r[1] * fit, r[0], s, miss, r[2]) for w in W for r in [straight(im, pose, w, ground, CITY)] if r]
        c = cut(im, pose, b, ground)
        if c is None: continue
        if ImageStat.Stat(c.crop((0, c.height // 4, c.width, c.height)).convert('L')).mean[0] < 58: fit *= .4      # against the light
        g = max([v[0] for v in V], default=0); found.append((fit * .25 * s['score'] + g, c, s, miss)); b.setdefault('V', []).extend((v[0] * (.4 if fit < .1 else 1), *v[1:]) for v in V)
    found.sort(key=lambda f: -f[0]); V = sorted(b.get('V', []), key=lambda v: -v[0]); cells = []
    if found: cells.append((found[0][1], found[0][2]['id'], found[0][3]))
    if V: cells.append((V[0][1], V[0][2]['id'], V[0][3], V[0][4]))
    elif len(found) > 1: cells.append((found[1][1], found[1][2]['id'], found[1][3]))
    return b['n'], cells, dark


if __name__ == '__main__':
    jobs = json.load(open(os.path.join(out, 'jobs.json'), encoding='utf8')); dark, shown = set(), {}
    with Pool(min(5, max(1, len(jobs)))) as pool: R = {r[0]: r for r in pool.imap_unordered(one, jobs)}
    sure = [b for b in jobs if any(c[2] < .5 for c in R[b['n']][1])]; json.dump([b['id'] for b in jobs if b not in sure], open(os.path.join(out, 'unsure.json'), 'w')); print(len(sure), 'of', len(jobs), 'buildings with a photo that fits', flush=True); jobs = sure
    for i in range(0, len(jobs), per):
        J = jobs[i:i + per]; sheet = Image.new('RGB', (4 * CW, (len(J) + 1) // 2 * CH), (28, 28, 28)); d = ImageDraw.Draw(sheet)
        for j, b in enumerate(J):
            x, y = j % 2 * 2 * CW, j // 2 * CH; _, cells, dk = R[b['n']]; dark.update(dk); shown[b['id']] = [str(c[1]) for c in cells]
            for k, c in enumerate(cells): sheet.paste(c[0], (x + k * CW + (CW - c[0].width) // 2 * k, y + (CH - c[0].height) * k))
            for k, text in enumerate([f"{b['n']} {b['name']} {b['h']:.0f}m {b['levels'] or '?'}fl{' KNOWN' if b['known'] else ''}", ' '.join(f'{c[2]:.2f}' for c in cells) + (' ' + cells[-1][3] if cells and len(cells[-1]) > 3 else '') or 'no photo']): w = d.textlength(text, font=font); d.rectangle((x + k * CW, y, x + k * CW + w + 5, y + 17), fill=(0, 0, 0)); d.text((x + k * CW + 2, y), text, fill=(255, 235, 120), font=font)
        sheet.save(os.path.join(out, f'sheet{i // per + 1}.jpg'), quality=86)
    json.dump(shown, open(os.path.join(out, 'shown.json'), 'w')); json.dump(sorted(dark), open(os.path.join(out, 'dark.json'), 'w')); print((len(jobs) + per - 1) // per, 'sheets,', len(dark), 'rides at night', flush=True)
