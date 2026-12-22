"""Cuts the height of everything above the ground (HRDEM Mosaic, 1 m: surface DSM minus bare-ground DTM) for the frame.

tools/build-ottawa-geodata.mjs reads each building's typical roof height from it. Trees are in it too, not only roofs.
Reads only the needed window from the public files on the web. Output: tools/data/cache/ottawa_roofs.f32, raw
little-endian Float32, one value per square metre, row 0 = north edge, NaN where the survey has nothing.

usage: .venv/Scripts/python.exe -I tools/fetch-ottawa-roofs.py
"""
import os

import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds

URL = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/9_2-mosaic-1m-{}.tif"
MIN_E, MIN_N, MAX_E, MAX_N = 444800, 5028900, 446800, 5031300  # FRAME.lv95 in js/ottawa-frame.js (UTM 18N)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "cache", "ottawa_roofs.f32")


def heights(kind):
    with rasterio.open(URL.format(kind)) as dem:
        area = transform_bounds("EPSG:32618", dem.crs, MIN_E - 20, MIN_N - 20, MAX_E + 20, MAX_N + 20, densify_pts=21)
        window = from_bounds(*area, transform=dem.transform).round_offsets().round_lengths()
        grid = np.full((MAX_N - MIN_N, MAX_E - MIN_E), np.nan, dtype="float32")
        reproject(dem.read(1, window=window), grid, src_transform=dem.window_transform(window), src_crs=dem.crs, src_nodata=dem.nodata,
                  dst_transform=from_origin(MIN_E, MAX_N, 1, 1), dst_crs="EPSG:32618", dst_nodata=np.nan, resampling=Resampling.bilinear)
        return grid


with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
    above = heights("dsm") - heights("dtm")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
above.astype("<f4").tofile(OUT)
print(f"{above.shape[1]} x {above.shape[0]} m, {np.isnan(above).mean():.2%} empty, highest {np.nanmax(above):.1f} m above the ground")
