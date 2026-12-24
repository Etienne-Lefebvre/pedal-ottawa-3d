"""Downloads the photo textures of the ground and the walls, and writes them the way js/photo-surfaces.js reads them.

Source: Poly Haven (https://polyhaven.com/license), CC0. Each becomes two pictures that repeat without a seam, at 1024 and at
512 pixels, in data/textures/:
  <name>-grain-<size>.webp   how much lighter or darker than its average each spot is, per colour: the square root of the
                             ratio over 2.5. The surface's own colour comes from the ride, so a wall keeps the one it has.
  <name>-relief-<size>.webp  red and green: the slope (OpenGL normals), blue: the roughness

usage: .venv/Scripts/python.exe -I tools/fetch-textures.py
"""
import concurrent.futures
import hashlib
import io
import json
import os
import urllib.request

import numpy as np
from PIL import Image

# name here: (name at Poly Haven, how much of its large blotches to even out, how much of its own hues to keep, its contrast
# (1: as it is), which of its rows becomes the top one: a joint, so that every repeat up a wall can start somewhere else)
TEXTURES = {
    "asphalt": ("asphalt_04", 0.8, 0.5, 1, 0),
    "concrete": ("concrete_floor_worn_001", 0.75, 0.5, 1, 0),
    "slabs": ("granite_tile", 0.4, 0.6, 1, 0),
    "blocks": ("sandstone_blocks_05", 0.8, 0.35, 1, 13),
    "bricks": ("red_bricks_04", 0.8, 0.15, 0.6, 2),
}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE, OUT = os.path.join(ROOT, "tools", "data", "cache", "textures"), os.path.join(ROOT, "data", "textures")


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "texture-download/1.0"}), timeout=60) as answer:
        return answer.read()


def picture(asset, files, kind):
    """The 1024 pixel JPEG of one map, from the cache if it is there"""
    entry = files[kind]["1k"]["jpg"]
    path = os.path.join(CACHE, f"{asset}-{kind}.jpg")
    data = open(path, "rb").read() if os.path.exists(path) else get(entry["url"])
    if hashlib.md5(data).hexdigest() != entry["md5"]:
        raise SystemExit(f"{asset} {kind}: the download is damaged")
    with open(path, "wb") as f:
        f.write(data)
    return np.asarray(Image.open(io.BytesIO(data)).convert("RGB"), dtype=np.float64) / 255


def smooth(channel, radius):
    """Blurred over `radius` pixels, across the edges too, since the picture repeats"""
    h, w = channel.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None, :]
    return np.real(np.fft.ifft2(np.fft.fft2(channel) * np.exp(-2 * (np.pi * radius) ** 2 * (fx**2 + fy**2))))


def make(name):
    asset, even, hue, contrast, top = TEXTURES[name]
    files = json.loads(get(f"https://api.polyhaven.com/files/{asset}"))
    photo, normal, rough = (np.roll(picture(asset, files, kind), -top, axis=0) for kind in ("Diffuse", "nor_gl", "Rough"))
    light = np.where(photo <= 0.04045, photo / 12.92, ((photo + 0.055) / 1.055) ** 2.4)
    grey = light @ [0.2126, 0.7152, 0.0722]
    ratio = light / light.mean(axis=(0, 1)) * hue + (grey / grey.mean())[..., None] * (1 - hue)
    blotches = np.maximum(smooth(grey / grey.mean(), 90), 0.2)
    ratio /= blotches[..., None] ** even
    ratio = np.maximum(ratio, 0) ** contrast
    ratio /= ratio.mean(axis=(0, 1))
    grain = np.sqrt(np.clip(ratio / 2.5, 0, 1))
    relief = np.dstack([normal[..., 0], normal[..., 1], rough[..., 0]])
    sizes = []
    for kind, data, quality in (("grain", grain, 82), ("relief", relief, 84)):
        whole = Image.fromarray(np.uint8(np.round(data * 255)))
        for size in (1024, 512):
            path = os.path.join(OUT, f"{name}-{kind}-{size}.webp")
            (whole if size == 1024 else whole.resize((size, size), Image.Resampling.BOX)).save(path, quality=quality, method=6)
            sizes.append((size, os.path.getsize(path)))
    return f"{name} ({asset}, {files.get('Diffuse') and 'CC0'}): " + ", ".join(f"{s}: {b // 1024} KB" for s, b in sizes) + f"; roughness {rough[..., 0].mean():.2f}, grain ±{ratio.std():.2f}", sizes


os.makedirs(CACHE, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    done = list(pool.map(make, TEXTURES))
for line, _ in done:
    print(line)
for size in (1024, 512):
    print(f"all at {size}: {sum(b for _, sizes in done for s, b in sizes if s == size) / 1048576:.2f} MB")
