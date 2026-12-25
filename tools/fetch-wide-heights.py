"""The federal 1 m survey (HRDEM Mosaic) for the whole map of the new ride, Gatineau included: the bare ground and everything above it.

Reads only the needed windows from the public files on the web, 1 km at a time. Output in tools/data/cache/wide/, one value per square metre, row 0 = north edge:
ground.i16 (centimetres above 41.45 m, CGVD2013) and above.i16 (centimetres above the ground: roofs, trees). -32768 where the survey has nothing.

usage: .venv/Scripts/python.exe -I tools/fetch-wide-heights.py      goes on where it stopped
"""
import os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds

HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get("OTTAWA_CACHE") or os.path.join(HERE, "data", "cache"); OUT = os.path.join(CACHE, "wide"); PARTS = os.path.join(OUT, "height-parts"); os.makedirs(PARTS, exist_ok=True)
E0, N0, E1, N1 = map(int, re.search(r"wide: \[([\d, ]+)\]", open(os.path.join(HERE, "../js/ottawa-frame.js"), encoding="utf8").read()).group(1).split(","))
URL = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/9_2-mosaic-1m-{}.tif"; B = 1024; W, H = E1 - E0, N1 - N0; ZERO = 41.45

def block(job):
    i, j = job; file = os.path.join(PARTS, f"{i}-{j}.npy")
    if os.path.exists(file): return
    e, n = E0 + i * B, N1 - j * B; w, h = min(B, E1 - e), min(B, n - N0); out = []
    for kind in ("dtm", "dsm"):
        for k in range(6):
            try:
                with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_TIMEOUT="60"), rasterio.open(URL.format(kind)) as dem:
                    area = transform_bounds("EPSG:32618", dem.crs, e - 20, n - h - 20, e + w + 20, n + 20, densify_pts=21); win = from_bounds(*area, transform=dem.transform).round_offsets().round_lengths(); g = np.full((h, w), np.nan, "float32")
                    reproject(dem.read(1, window=win), g, src_transform=dem.window_transform(win), src_crs=dem.crs, src_nodata=dem.nodata, dst_transform=from_origin(e, n, 1, 1), dst_crs="EPSG:32618", dst_nodata=np.nan, resampling=Resampling.bilinear)
                out.append(g); break
            except Exception as x:
                print(kind, i, j, str(x)[:80], flush=True); time.sleep(3 + 4 * k)
        else: raise SystemExit("no answer")
    cm = lambda a: np.where(np.isnan(a), -32768, np.clip(np.round(a * 100), -32767, 32767)).astype("<i2"); np.save(file, np.stack([cm(out[0] - ZERO), cm(out[1] - out[0])])); print(i, j, f"{np.isnan(out[0]).mean():.1%} empty", flush=True)

jobs = [(i, j) for j in range(-(-H // B)) for i in range(-(-W // B))]
with ThreadPoolExecutor(4) as pool: list(pool.map(block, jobs))
for k, name in enumerate(("ground", "above")):
    whole = np.memmap(os.path.join(OUT, name + ".i16"), "<i2", "w+", shape=(H, W))
    for i, j in jobs: a = np.load(os.path.join(PARTS, f"{i}-{j}.npy"))[k]; whole[j * B:j * B + a.shape[0], i * B:i * B + a.shape[1]] = a
    whole.flush(); print(name, whole.shape, f"{(whole == -32768).mean():.2%} empty, {whole[whole > -32768].min() / 100:.1f} to {whole.max() / 100:.1f} m")
