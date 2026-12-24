"""Makes the picture of the lawns, which js/photo-surfaces.js reads, from a photo of real grass.

Source: ambientCG (https://ambientcg.com/), CC0. One picture that repeats without a seam, in data/textures/:
  grass-grain-512.webp   how much lighter or darker than its average each spot is, per colour: the square root of the ratio
                         over 2.5. The green itself comes from the ride (js/tsl-materials.js), as it changes with the season

usage: .venv/Scripts/python.exe -I tools/fetch-grass-photo.py
"""
import io
import os
import urllib.request
import zipfile

import numpy as np
from PIL import Image

ASSET, SIZE = "Grass004", 512
HUE = 0.7  # how much of the blades' own hues to keep: some are yellower, some browner
EVEN = 0.9  # how much of its larger lighter and darker blotches to even out: they'd show that it repeats
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE, OUT = os.path.join(ROOT, "tools", "data", "cache", "textures"), os.path.join(ROOT, "data", "textures")


def photo(part):
    path = os.path.join(CACHE, f"{ASSET}_1K-JPG.zip")
    if not os.path.exists(path):
        request = urllib.request.Request(f"https://ambientcg.com/get?file={ASSET}_1K-JPG.zip", headers={"User-Agent": "texture-download/1.0"})
        with urllib.request.urlopen(request, timeout=90) as answer:
            data = answer.read()
        with open(path, "wb") as f:
            f.write(data)
    with zipfile.ZipFile(path) as pack:
        return Image.open(io.BytesIO(pack.read(f"{ASSET}_1K-JPG_{part}.jpg"))).convert("RGB")


def smooth(channel, radius):
    """Blurred over `radius` pixels, across the edges too, since the picture repeats"""
    h, w = channel.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None, :]
    return np.real(np.fft.ifft2(np.fft.fft2(channel) * np.exp(-2 * (np.pi * radius) ** 2 * (fx**2 + fy**2))))


os.makedirs(CACHE, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
colour = np.asarray(photo("Color"), dtype=np.float64) / 255
light = np.where(colour <= 0.04045, colour / 12.92, ((colour + 0.055) / 1.055) ** 2.4)
light = light.reshape(SIZE, 1024 // SIZE, SIZE, 1024 // SIZE, 3).mean(axis=(1, 3))
grey = light @ [0.2126, 0.7152, 0.0722]
ratio = light / light.mean(axis=(0, 1)) * HUE + (grey / grey.mean())[..., None] * (1 - HUE)
ratio /= np.maximum(smooth(grey / grey.mean(), 24), 0.2)[..., None] ** EVEN
ratio /= ratio.mean(axis=(0, 1))
path = os.path.join(OUT, f"grass-grain-{SIZE}.webp")
Image.fromarray(np.uint8(np.round(np.sqrt(np.clip(ratio / 2.5, 0, 1)) * 255))).save(path, quality=84, method=6)
print(f"grass ({ASSET}, CC0): {os.path.getsize(path) // 1024} KB, grain ±{ratio.std():.2f}")
