"""Makes the pictures of the trees' leaves and bark, which js/tree-leaves.js reads, from photos.

Source: ambientCG (https://ambientcg.com/), CC0: sets of single leaves, and bark. The leaves are laid out along twigs into
sprays, one per kind, the way they hang on the cards of a tree. The needles of a pine and the bare twigs are drawn.
Writes to data/textures/, each at two sizes (the smaller one for the setting Low):
  leaves-<size>.webp  the upper half how bright each spot is, the lower half how much of it is covered. Brightness below 0.2
                      is a twig, above it a leaf, from 0.28 on: the colour comes from the tree. TILES says what lies where
  bark-<size>.webp    four barks, 0.5 on average: the material's colour is multiplied by twice that

usage: .venv/Scripts/python.exe -I tools/fetch-tree-photos.py
"""
import concurrent.futures
import io
import math
import os
import random
import urllib.request
import zipfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE, OUT = os.path.join(ROOT, "tools", "data", "cache", "leaves"), os.path.join(ROOT, "data", "textures")
# set: columns and rows of leaves in the photo, and how far to turn it for their tips to point up
LEAVES = {"LeafSet010": (2, 2, 0), "LeafSet023": (2, 3, 90), "LeafSet030": (4, 4, -90), "LeafSet016": (3, 2, 0), "LeafSet014": (3, 2, 0), "LeafSet002": (3, 2, 0), "LeafSet019": (1, 3, -90)}
BARKS = ["Bark001", "Bark012", "Bark003", "Bark014"]  # furrowed, finely ridged, smooth, a conifer's
UP = 2  # drawn this much larger, then made smaller
TILE = 512
WIDE, HIGH = 2048, 1024
# where each spray lies (js/tree-leaves.js has the same list): x, y, size
TILES = {"maple": (0, 0, 512), "linden": (512, 0, 512), "oak": (1024, 0, 512), "oval": (1536, 0, 512), "locust": (0, 512, 512), "spruce": (512, 512, 512), "pine": (1024, 512, 512),
         "clump": (1536, 512, 256), "clump2": (1792, 512, 256), "bare": (1536, 768, 256), "needles": (1792, 768, 256)}
MARGIN = 0.02  # of a tile, kept clear round it


def photo(name, part):
    path = os.path.join(CACHE, f"{name}_1K-JPG.zip")
    if not os.path.exists(path):
        request = urllib.request.Request(f"https://ambientcg.com/get?file={name}_1K-JPG.zip", headers={"User-Agent": "texture-download/1.0"})
        with urllib.request.urlopen(request, timeout=90) as answer:
            data = answer.read()
        with open(path, "wb") as f:
            f.write(data)
    with zipfile.ZipFile(path) as pack:
        return Image.open(io.BytesIO(pack.read(f"{name}_1K-JPG_{part}.jpg")))


def cut(name):
    """The single leaves of a set, upright: pairs of pictures (brightness 0..1 around 0.6, cover)"""
    cols, rows, turn = LEAVES[name]
    grey = np.asarray(photo(name, "Color").convert("L"), dtype=np.float64)
    cover = photo(name, "Opacity").convert("L")
    w, h = cover.size
    found = []
    for row in range(rows):
        for col in range(cols):
            cell = (col * w // cols, row * h // rows, (col + 1) * w // cols, (row + 1) * h // rows)
            box = cover.crop(cell).point(lambda v: 255 if v > 120 else 0).getbbox()
            if not box:
                continue
            x0, y0, x1, y1 = cell[0] + box[0], cell[1] + box[1], cell[0] + box[2], cell[1] + box[3]
            mask = cover.crop((x0, y0, x1, y1))
            light = grey[y0:y1, x0:x1]
            on = np.asarray(mask) > 200
            light = 0.6 + (light / light[on].mean() - 1) * 0.5
            light = np.where(np.asarray(mask) > 60, light, 0.6)
            found.append((Image.fromarray(np.uint8(np.clip(light, 0.1, 1) * 255)).rotate(turn, expand=True), mask.rotate(turn, expand=True)))
    return found


class Spray:
    """A square picture being drawn, 1 wide: x to the right and y up from the middle of its lower edge"""

    def __init__(self, size):
        self.n = size * UP
        self.light = Image.new("L", (self.n, self.n), 0)
        self.cover = Image.new("L", (self.n, self.n), 0)

    def at(self, x, y):
        k = self.n * (1 - 2 * MARGIN)
        return self.n / 2 + x * k, self.n * (1 - MARGIN) - y * k

    def leaf(self, leaf, x, y, angle, length, shade, narrow=1.0):
        """A leaf whose stalk ends at (x, y), turned `angle` from upright to the right"""
        light, cover = leaf
        k = self.n * (1 - 2 * MARGIN) * length / light.size[1]
        size = (max(2, round(light.size[0] * k * narrow)), max(2, round(light.size[1] * k)))
        light, cover = light.resize(size, Image.Resampling.LANCZOS if k < 1 else Image.Resampling.BICUBIC), cover.resize(size, Image.Resampling.BOX if k < 1 else Image.Resampling.BICUBIC)
        light, cover = (im.rotate(-math.degrees(angle), expand=True, resample=Image.Resampling.BICUBIC, fillcolor=fill) for im, fill in ((light, 153), (cover, 0)))
        px, py = self.at(x + math.sin(angle) * length / 2, y + math.cos(angle) * length / 2)
        at = (round(px - light.size[0] / 2), round(py - light.size[1] / 2))
        # the shade it throws on the leaves behind it
        if self.n > 600:
            soft = cover.filter(ImageFilter.GaussianBlur(self.n * 0.008)).point(lambda v: round(v * 0.35))
            self.light.paste(72, (at[0] + self.n // 180, at[1] + self.n // 100), soft)
        self.light.paste(light.point(lambda v: round(min(255, 71 + 184 * min(1, v / 255 * shade)))), at, cover)
        self.cover.paste(255, at, cover)

    def twig(self, points, w0, w1, light=26):
        draw, on = ImageDraw.Draw(self.light), ImageDraw.Draw(self.cover)
        for i in range(len(points) - 1):
            a, b = self.at(*points[i]), self.at(*points[i + 1])
            w = max(1, round((w0 + (w1 - w0) * i / (len(points) - 1)) * self.n))
            draw.line([a, b], fill=light + (i % 3) * 5, width=w)
            on.line([a, b], fill=255, width=w)

    def done(self, size):
        """Made smaller, with the mean of the leaves under what is empty, so that nothing dark creeps into their edges"""
        light, cover = np.asarray(self.light, dtype=np.float64) / 255, np.asarray(self.cover, dtype=np.float64) / 255
        small = lambda a: a.reshape(size, UP, size, UP).mean(axis=(1, 3))
        weight = small(cover)
        mean = (light * cover).sum() / max(cover.sum(), 1)
        value = np.where(weight > 0.02, small(light * cover) / np.maximum(weight, 0.02), 0)
        near, share = value * (weight > 0.02), (weight > 0.02) * 1.0
        for _ in range(4):  # (the edge's own brightness for a few pixels around)
            near, share = (sum(np.roll(a, s, axis=ax) for s in (-1, 0, 1) for ax in (0, 1)) for a in (near, share))
        value = np.where(weight > 0.02, value, np.where(share > 0, near / np.maximum(share, 1e-9), mean))
        return value, weight


def curve(x, y, angle, length, bend, rng, steps=10):
    points = [(x, y)]
    for _ in range(steps):
        angle += bend / steps + rng.uniform(-0.05, 0.05)
        x, y = x + math.sin(angle) * length / steps, y + math.cos(angle) * length / steps
        points.append((x, y))
    return points


def along(points, t):
    f = min(len(points) - 1.001, t * (len(points) - 1))
    i = int(f)
    (ax, ay), (bx, by) = points[i], points[i + 1]
    return ax + (bx - ax) * (f - i), ay + (by - ay) * (f - i), math.atan2(bx - ax, by - ay)


def spray(name, leaves, *, twigs, step, length, reach=0.8, fan=1.5, narrow=1.0, droop=0.0, lean=(0.5, 1.15), seed=1):
    """Twigs that fan out from the foot of the picture, with leaves on both sides: the ones at the back first, and darker"""
    rng, s = random.Random(f"{name}{seed}"), Spray(TILE)
    for layer, shade in ((0, 0.62), (1, 0.82), (2, 1.0)):
        for i in range(twigs):
            f = (i + 0.5 + rng.uniform(-0.25, 0.25)) / twigs - 0.5
            points = curve(f * 0.1, 0, f * fan, reach * (1 - abs(f) * 0.45) * rng.uniform(0.85, 1.0), f * 0.7 + rng.uniform(-0.25, 0.25), rng)
            s.twig(points, 0.0065, 0.003)
            side, t = rng.choice((-1, 1)), rng.uniform(0.04, 0.12)
            while t < 1:
                x, y, a = along(points, t)
                size = length * rng.uniform(0.78, 1.15) * (1.05 - 0.25 * t)
                turn = a + side * rng.uniform(*lean) + droop * math.sin(a)
                tip = (x + math.sin(turn) * size, y + math.cos(turn) * size)
                if abs(tip[0]) < 0.49 and 0.0 < tip[1] < 0.99:
                    s.leaf(rng.choice(leaves), x, y, turn, size, shade * rng.uniform(0.82, 1.12) * (0.9 + 0.15 * t), narrow)
                side, t = -side, t + step * rng.uniform(0.75, 1.25)
            x, y, a = along(points, 1)
            size = min(length * 0.9, 0.98 - y, 0.49 - abs(x) if abs(math.sin(a)) > 0.3 else 1)
            if size > length * 0.4:
                s.leaf(rng.choice(leaves), x, y, a, size, shade * 1.08, narrow)
    return s.done(TILE)


def pine():
    """Tufts of long needles at the ends of short twigs"""
    rng, s = random.Random("pine"), Spray(TILE)
    for layer, light in ((0, 95), (1, 135), (2, 185)):
        for i in range(8):
            f = (i + rng.uniform(0.2, 0.8)) / 8 - 0.5
            points = curve(f * 0.1, 0, f * 1.7, rng.uniform(0.35, 0.8) * (1 - abs(f) * 0.65), f * 0.4, rng)
            s.twig(points, 0.007, 0.005)
            for t in (0.55, 0.78, 1.0):
                x, y, a = along(points, t)
                for _ in range(46):
                    turn, size = a + rng.gauss(0, 0.75), rng.uniform(0.09, 0.15)
                    p, q = s.at(x, y), s.at(x + math.sin(turn) * size, y + math.cos(turn) * size)
                    shade = min(255, round(light * rng.uniform(0.75, 1.3)))
                    ImageDraw.Draw(s.light).line([p, q], fill=shade, width=4)
                    ImageDraw.Draw(s.cover).line([p, q], fill=255, width=4)
    return s.done(TILE)


def clump(leaves, count, length, seed, narrow=1.0, outward=False):
    """A ragged heap of leaves, for a whole part of a crown further away: lighter above than below"""
    rng, s = random.Random(f"clump{seed}"), Spray(TILE // 2)
    lobes = [(rng.uniform(0, 2 * math.pi), rng.uniform(0.75, 1.0)) for _ in range(9)]
    for k in range(count):
        a = rng.uniform(0, 2 * math.pi)
        edge = max(0.74, max(r * math.cos(min(math.pi / 2, abs((a - b + math.pi) % (2 * math.pi) - math.pi) * 2.2)) for b, r in lobes))
        r = math.sqrt(rng.random()) * edge * (0.5 - length * 0.45)
        x, y = math.sin(a) * r, 0.5 + math.cos(a) * r
        turn = a + rng.gauss(0, 0.6) if outward else rng.uniform(0, 2 * math.pi)
        shade = (0.55 + 0.45 * k / count) * (0.85 + 0.35 * (y - 0.2)) * rng.uniform(0.8, 1.15)
        s.leaf(rng.choice(leaves), x - math.sin(turn) * length / 2, y - math.cos(turn) * length / 2, turn, length * rng.uniform(0.8, 1.2), shade, narrow)
    return s.done(TILE // 2)


def bare():
    """The same part of a crown in winter: twigs that fork again and again"""
    rng, s = random.Random("bare"), Spray(TILE // 2)

    def grow(x, y, a, length, width, left):
        points = curve(x, y, a, length, rng.uniform(-0.4, 0.4), rng, 5)
        if max(abs(p) for p, _ in points) > 0.49 or max(q for _, q in points) > 0.97:
            return
        s.twig(points, max(width, 0.0052), max(width * 0.7, 0.0044), 30)  # (thinner than a pixel, a twig falls apart into dots)
        if left:
            for t in (0.45, 1.0) if left < 3 else (0.4, 0.7, 1.0):
                px, py, pa = along(points, t)
                grow(px, py, pa + rng.choice((-1, 1)) * rng.uniform(0.25, 0.75), length * rng.uniform(0.5, 0.72), width * 0.74, left - 1)
    for i in range(9):
        grow((i - 4) * 0.02, 0.02, (i - 4) * 0.24 + rng.uniform(-0.08, 0.08), rng.uniform(0.3, 0.42), 0.006, 4)
    return s.done(TILE // 2)


def bark(name):
    grey = np.asarray(photo(name, "Color").convert("L").resize((512, 1024) if name == "Bark001" else (512, 512), Image.Resampling.BOX), dtype=np.float64)
    if name == "Bark001":  # (half as wide as high: the lower half would do, but it repeats without a seam only as a whole)
        grey = np.asarray(Image.fromarray(np.uint8(np.hstack([np.uint8(grey), np.uint8(grey)]))).resize((512, 512), Image.Resampling.BOX), dtype=np.float64)
    f = np.fft.fft2(grey)
    fy, fx = np.fft.fftfreq(512)[:, None], np.fft.fftfreq(512)[None, :]
    blotches = np.real(np.fft.ifft2(f * np.exp(-2 * (np.pi * 60) ** 2 * (fx**2 + fy**2))))
    return np.clip(grey / blotches * 0.5, 0, 1)


os.makedirs(CACHE, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    sets = dict(zip(LEAVES, pool.map(cut, LEAVES)))
    barks = list(pool.map(bark, BARKS))
oval = sets["LeafSet014"]
drawn = {
    "maple": spray("maple", sets["LeafSet010"], twigs=5, step=0.16, length=0.2),
    "linden": spray("linden", sets["LeafSet023"], twigs=6, step=0.115, length=0.135, droop=0.15),
    "oak": spray("oak", sets["LeafSet030"] + sets["LeafSet016"][:2] * 2, twigs=5, step=0.13, length=0.21),
    "oval": spray("oval", oval, twigs=7, step=0.1, length=0.12),
    "locust": spray("locust", sets["LeafSet002"][1:4] + sets["LeafSet002"][5:], twigs=5, step=0.17, length=0.24, narrow=0.62, lean=(0.4, 1.1)),
    "spruce": spray("spruce", sets["LeafSet019"], twigs=3, step=0.2, length=0.42, fan=1.1, narrow=0.8, lean=(0.45, 0.85)),
    "pine": pine(),
    "clump": clump(oval + sets["LeafSet010"], 1000, 0.062, 1),
    "clump2": clump(oval + sets["LeafSet010"], 1000, 0.062, 2),
    "bare": bare(),
    "needles": clump(sets["LeafSet019"], 200, 0.22, 3, 0.8, True),
}
light, cover = np.full((HIGH, WIDE), 0.6), np.zeros((HIGH, WIDE))
for name, (x, y, size) in TILES.items():
    light[y:y + size, x:x + size], cover[y:y + size, x:x + size] = drawn[name]
    inner = drawn[name][1][size // 8:-size // 8, size // 8:-size // 8]
    print(f"{name}: {drawn[name][1].mean():.0%} covered, {inner.mean():.0%} in the middle, brightness {(drawn[name][0] * drawn[name][1]).sum() / drawn[name][1].sum():.2f}")
whole = Image.fromarray(np.uint8(np.round(np.vstack([light, cover]) * 255)))
four = Image.fromarray(np.uint8(np.round(np.vstack([np.hstack(barks[:2]), np.hstack(barks[2:])]) * 255)))
for name, picture, big, quality in (("leaves", whole, 1024, 84), ("bark", four, 512, 80)):
    for size in (big, big // 2):
        path, scale = os.path.join(OUT, f"{name}-{size}.webp"), big // size
        (picture if scale == 1 else picture.resize((picture.size[0] // scale, picture.size[1] // scale), Image.Resampling.BOX)).save(path, quality=quality, method=6)
        print(f"{name}-{size}.webp: {os.path.getsize(path) // 1024} KB")
