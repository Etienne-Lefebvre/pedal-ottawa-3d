"""Cuts Ottawa's bare-ground heights out of Natural Resources Canada's HRDEM Mosaic (1 m, DTM) onto the engine's 4 m grid.

Reads only the needed window from the public file on the web, so there is nothing to download by hand. Writes a raw
little-endian Float32 grid (row 0 = north edge) for tools/build-ottawa-terrain.mjs. Empty cells are NaN.

usage: .venv/Scripts/python.exe tools/fetch-ottawa-terrain.py [local-dtm.tif]
"""
import os
import sys

import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds

URL = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/9_2-mosaic-1m-dtm.tif"
MIN_E, MIN_N, MAX_E, MAX_N = 444800, 5028900, 446800, 5031300  # FRAME.lv95 in js/ottawa-frame.js (UTM 18N)
CELL = 4
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "data", "cache", "ottawa_dtm.f32")

cols, rows = (MAX_E - MIN_E) // CELL + 1, (MAX_N - MIN_N) // CELL + 1
# Half a cell wider on each side, so that pixel centres land on the engine's grid nodes
target = from_origin(MIN_E - CELL / 2, MAX_N + CELL / 2, CELL, CELL)
source = sys.argv[1] if len(sys.argv) > 1 else URL

with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(source) as dem:
    area = transform_bounds("EPSG:32618", dem.crs, MIN_E - 40, MIN_N - 40, MAX_E + 40, MAX_N + 40, densify_pts=21)
    window = from_bounds(*area, transform=dem.transform).round_offsets().round_lengths()
    ground = dem.read(1, window=window).astype("float32")
    ground[ground == dem.nodata] = np.nan
    grid = np.full((rows, cols), np.nan, dtype="float32")
    reproject(ground, grid, src_transform=dem.window_transform(window), src_crs=dem.crs, src_nodata=np.nan,
              dst_transform=target, dst_crs="EPSG:32618", dst_nodata=np.nan, resampling=Resampling.average)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
grid.astype("<f4").tofile(OUT)
holes = int(np.isnan(grid).sum())
print(f"source cells {ground.shape[1]} x {ground.shape[0]}, {np.isnan(ground).mean():.2%} empty")
print(f"grid {cols} x {rows}, {holes} empty ({holes / grid.size:.2%}), lowest {np.nanmin(grid):.2f} m, highest {np.nanmax(grid):.2f} m")
print(f"wrote {OUT}")
