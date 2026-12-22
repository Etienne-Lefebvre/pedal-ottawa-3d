# Slop Ottawa

A 3D bike ride through central Ottawa in the browser, ported from [Slop Geneva](https://github.com/emmanpi/slop-geneva) (MIT).
`OTTAWA_PORT.md` holds the plan, data sources and starter code. If the code disagrees with it, trust the code, tell the user, and update the plan.

## Current scope

Milestones 1 and 2 only: Geneva runs unmodified, then Ottawa's terrain, streets and buildings load and you can ride from Laurier and Elgin. No landmarks, bike lane details or visual polish yet.

Stop for the user at each checkpoint:

1. [x] Geneva runs locally; the user rides around and confirms. (Confirmed 21 December 2026.)
2. [x] The user approves the list of files to change or delete, including resetting the Git history.
3. [ ] Ottawa frame, terrain and street data built (done, waiting for the user's OK and the building height decision in section 5 of the plan). Show road and building counts, lowest and highest terrain points, and how many buildings got a real height.
4. [ ] Geneva-only features removed, no console errors; the user tests in the browser.

## Commands

Run these in Git Bash, not PowerShell or cmd. From those, `bash` is Windows' WSL launcher, which has no usable Linux here.

```sh
npm run serve    # http://127.0.0.1:8766/ (static files, no build step, no npm install needed)
npm test         # node --test
bash tools/overpass.sh tools/data/cache/osm_geneva.json tools/data/q_geneva.overpassql   # what data:osm runs

# Data, in this order. Everything downloads by itself into tools/data/cache/ (not in Git)
python -m venv .venv && .venv/Scripts/python.exe -m pip install -r tools/requirements.txt   # once
.venv/Scripts/python.exe -I tools/fetch-ottawa-terrain.py && npm run data:terrain           # data/geneva-terrain.bin
.venv/Scripts/python.exe -I tools/fetch-ottawa-heights.py                                   # City building heights
npm run data:geo                                                                            # js/geneva-geodata.js
```

- Tests: `overpass.test.mjs` always fails on Windows, because its fake `curl` never runs there. The script itself works. `teleports.test.cjs` fails until step 4 replaces the Geneva landmarks. Everything else passes.
- The app does not run between steps 3 and 4: the data is Ottawa's, the code still expects Geneva.
- `core.autocrlf` is off for this repo, because CRLF line endings break the bash scripts. Set it again after a fresh clone.

- History starts at Slop Geneva commit `94f8819` without its Swiss data. `git diff 243a623` shows everything changed for Ottawa.

## Coordinates

- 1 unit = 1 m. x = east, z = **south** (north is -z), y = height above `FRAME.H0`.
- `js/geneva-frame.js` defines the frame: origin `E0`/`N0`, base height `H0`, extent `lv95` as [minE, minN, maxE, maxN].
- UTM zone 18N (EPSG:32618), origin Laurier at Elgin, 445776 / 5029957, H0 41.45 m (CGVD2013). The `lv95` names are kept from Geneva but mean UTM 18N.
- `data/geneva-terrain.bin` (format ZTR1) is a 4 m grid. Row 0 is the north edge, and heights are relative to `H0`.

## Rules

- Make small commits with clear messages. Don't push or create a GitHub repo until the user says so. The GitHub Pages workflow only runs when started by hand.
- Keep the `geneva-*` file names until Ottawa renders.
- Keep the `LICENSE` file, and credit Slop Geneva, Slop Zürich and Slop New York in the README.
- Don't invent data. If something is missing or a download fails, tell the user.
- You can't judge how the 3D looks from the code. Ask the user to check it.
