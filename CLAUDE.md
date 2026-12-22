# Slop Ottawa

A 3D bike ride through central Ottawa in the browser, ported from [Slop Geneva](https://github.com/emmanpi/slop-geneva) (MIT).
`OTTAWA_PORT.md` holds the plan, data sources and starter code. If the code disagrees with it, trust the code, tell the user, and update the plan.

## Current scope

Milestones 1 and 2 only: Geneva runs unmodified, then Ottawa's terrain, streets and buildings load and you can ride from Laurier and Elgin. No landmarks, bike lane details or visual polish yet.

Stop for the user at each checkpoint:

1. [x] Geneva runs locally; the user rides around and confirms. (Confirmed 21 December 2026.)
2. [ ] The user approves the list of files to change or delete, including resetting the Git history.
3. [ ] Ottawa frame, terrain and street data built. Show road and building counts, lowest and highest terrain points, and how many buildings got a real height.
4. [ ] Geneva-only features removed, no console errors; the user tests in the browser.

## Commands

Run these in Git Bash, not PowerShell or cmd. From those, `bash` is Windows' WSL launcher, which has no usable Linux here.

```sh
npm run serve    # http://127.0.0.1:8766/ (static files, no build step, no npm install needed)
npm test         # node --test
bash tools/overpass.sh tools/data/cache/osm_geneva.json tools/data/q_geneva.overpassql   # what data:osm runs
npm run data:geo # rebuilds js/geneva-geodata.js from tools/data/cache/
```

- Don't run `npm run data` (downloads every Swiss dataset) or `npm run update:buildings` (deletes and replaces `data/swissbuildings3d`).
- GDAL is not installed. Use the Python package `rasterio` in a project-only virtual environment instead of `gdalwarp`.
- Test baseline on unmodified Geneva (Windows): 17 of 19 test files pass. `overpass.test.mjs` fails because its fake `curl` never runs on Windows, and `canton-layers.test.mjs` needs `npm install`.
- `core.autocrlf` is off for this repo, because CRLF line endings break the bash scripts. Set it again after a fresh clone.

## Coordinates

- 1 unit = 1 m. x = east, z = **south** (north is -z), y = height above `FRAME.H0`.
- `js/geneva-frame.js` defines the frame: origin `E0`/`N0`, base height `H0`, extent `lv95` as [minE, minN, maxE, maxN].
- Now: Swiss LV95 (EPSG:2056), origin 2500000 / 1118000, H0 372 m.
- After step 3: UTM 18N (EPSG:32618), origin Laurier at Elgin, 445776 / 5029957. The `lv95` names stay but will mean UTM 18N.
- `data/geneva-terrain.bin` (format ZTR1) is a 4 m grid. Row 0 is the north edge, and heights are relative to `H0`.

## Rules

- Make small commits with clear messages. Don't push or create a GitHub repo until the user says so. `.github/workflows` publishes to GitHub Pages on every push to `main`.
- Keep the `geneva-*` file names until Ottawa renders.
- Keep the `LICENSE` file, and credit Slop Geneva, Slop Zürich and Slop New York in the README.
- Don't invent data. If something is missing or a download fails, tell the user.
- You can't judge how the 3D looks from the code. Ask the user to check it.
