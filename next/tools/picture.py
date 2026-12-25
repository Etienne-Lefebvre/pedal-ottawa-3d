"""A drawing of the map files as seen from above, to check them by eye before any ride:  picture.py out.png [x0 z0 x1 z1] [pixels a metre]"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
C0 = os.environ.get('OTTAWA_CACHE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'data', 'cache')
D = os.path.join(C0, 'next' if os.environ.get('OTTAWA_MAP') == 'small' else 'wide', 'built')
def load(f):
    raw = open(os.path.join(D, f.replace('.json', '.pack')), 'rb').read(); n = int.from_bytes(raw[4:8], 'little'); h = json.loads(raw[8:8 + n]); return h, lambda k: np.frombuffer(raw, h['sections'][k][0], h['sections'][k][2], 8 + n + h['sections'][k][1])
out = sys.argv[1]; b = [float(v) for v in sys.argv[2:6]] or [-976, -1343, 1024, 1057]; k = float(sys.argv[6]) if len(sys.argv) > 6 else 1
im = Image.new('RGB', (int((b[2] - b[0]) * k), int((b[3] - b[1]) * k)), (30, 30, 34)); d = ImageDraw.Draw(im); P = lambda x, z: ((x - b[0]) * k, (z - b[1]) * k)
h, g = load('ground.json'); V, I = g('v').reshape(-1, 2), g('i'); C = [(92, 92, 96), (196, 192, 184), (120, 158, 92), (190, 160, 110), (128, 120, 132)]
rv, ri = g('river.v').reshape(-1, 2), g('river.i').reshape(-1, 3)
for t in ri: d.polygon([P(*rv[j]) for j in t], fill=(86, 130, 170))
for t in h['tiles']:
    ox, oz = t[0] * 256, t[1] * 256
    if ox > b[2] or oz > b[3] or ox + 256 < b[0] or oz + 256 < b[1]: continue
    for q in range(5):
        vo, vn, io, n = t[2 + q * 4:6 + q * 4] if q < 4 else t[22:26]; v = (V[vo:vo + vn].astype(float) - 2000) / 100 + [ox, oz]
        for f in I[io:io + n].reshape(-1, 3): d.polygon([P(*v[j]) for j in f], fill=C[q])
hb, gb = load('buildings.json'); at, xy, rings, mat = gb('ring.at'), gb('ring.xy').reshape(-1, 2), gb('rings'), gb('mat'); M = [(178, 150, 100), (150, 78, 62), (230, 226, 214), (206, 198, 180), (110, 140, 156), (164, 160, 152), (214, 170, 90), (195, 200, 203)]
for i in range(len(rings) - 1):
    r = xy[at[rings[i]]:at[rings[i] + 1]]
    if len(r) > 2: d.polygon([P(*q) for q in r], fill=M[mat[i]], outline=(60, 50, 44))
def lines(g, n): a, x = g(n + '.at'), g(n + '.xy').reshape(-1, 2); return [x[a[i]:a[i + 1]] for i in range(len(a) - 1)]
for l in lines(g, 'kerb'): d.line([P(*q) for q in l], fill=(40, 40, 40), width=1)
for l in lines(g, 'bank'): d.line([P(*q) for q in l], fill=(255, 60, 220), width=1)
hs, gs = load('streets.json')
if k >= 2:
    for l in lines(gs, 'edge'): d.line([P(*q) for q in l], fill=(250, 220, 90), width=1)
    for x, z, y, w, i, e, c in g('stops').reshape(-1, 7): u = P(x + np.sin(y) * w / 2, z - np.cos(y) * w / 2); v = P(x - np.sin(y) * w / 2, z + np.cos(y) * w / 2); d.line([u, v], fill=(255, 80, 60) if c == 1 else (255, 170, 60), width=2)
    for x, z, y, w, c in g('cross').reshape(-1, 5): u = P(x + np.sin(y) * w / 2, z - np.cos(y) * w / 2); v = P(x - np.sin(y) * w / 2, z + np.cos(y) * w / 2); d.line([u, v], fill=(255, 255, 255), width=2)
    KC = dict(tree=(40, 110, 50), lamp=(255, 230, 120), signal=(255, 60, 60), bench=(130, 80, 40), rack=(60, 90, 255), busstop=(255, 0, 160), bin=(0, 0, 0), bollard=(90, 90, 90))
    for a, x, z, y, n, v in gs('pts').reshape(-1, 6): p = P(x, z); r = 2 if a else 3; d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=KC.get(hs['kinds'][int(a)], (0, 255, 255)))
im.save(out, quality=88); print(out, im.size)
