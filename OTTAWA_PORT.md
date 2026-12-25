# Ottawa bike ride in 3D: starter plan

**This is the plan of the first ride, archived on 25 December 2026 (`FIRST_RIDE.md`). The ride that is built on now has its own plan, `ENGINE_PLAN.md`. The data sources below serve both.**

Goal: ride a bike through central Ottawa in the browser, on real streets, real terrain and real building heights. Inspired by [bikenyc](https://bikenyc.netlify.app/).

First slice: 2.0 × 2.4 km covering Elgin, Laurier, the canal, Parliament Hill, the ByWard Market's edge and part of uOttawa.

Written 21 December 2026. Put this file in the root of the repo; it also works as context for a coding assistant.

## Status

| Item | State |
|---|---|
| Ottawa coordinate frame (section 3) | Tested: within 0.1 mm of the pyproj library at 11 points |
| Terrain (section 4) | Built from the real 1 m data: 41.45 m to 89.34 m, no gaps |
| Building heights (section 5) | Built: 4,061 of 4,083 buildings have a surveyed height, mostly from the federal 1 m survey |
| Building shapes and churches (section 6) | Built (22 December 2026): real roofs, wings and towers for 2,418 buildings, and 24 churches. Confirmed by the user in the browser (22 December 2026) |
| Geneva features removed (section 6) | Done. Loads and rides with no console errors in Chrome, and confirmed by the user in the browser (21 December 2026) |
| Slop Geneva codebase | Ran unmodified on the project computer (21 December 2026) |
| Ottawa data downloads | Automated and inspected (21 December 2026). Nothing to download by hand |
| Street widths and bridge heights (section 5) | Built from the City's sidewalk outlines and the federal survey, and confirmed by the user in the browser (21 December 2026) |
| Bike lanes and pathways (section 6) | Built (21 December 2026). Every bike path can be ridden end to end in an automated test, and confirmed by the user in the browser (21 December 2026) |

## 1. Base project: Slop Geneva

Fork [emmanpi/slop-geneva](https://github.com/emmanpi/slop-geneva) (MIT), not Slop Toronto.

| | Geneva | Toronto |
|---|---|---|
| Terrain | Whole city on real relief | Mostly flat, with a few terrain areas |
| Water | Level follows the terrain, so canal and river can differ | Not checked |
| Streets | Any OpenStreetMap layout | Any OpenStreetMap layout |
| Bike features | Lanes, tracks, moving cyclists, cargo bike | Better: curbs, flexi-posts, green crossrides |
| Winter | Snowfall, bare trees by species | Snowfall from live weather |
| Language | English / French switch built in | Not checked |
| Code to understand | About 40,000 lines, one script per data layer | Several times larger |

The tradeoff: Geneva's protected bike lanes are basic. Use Toronto's [`js/cycling.js`](https://github.com/johnfewell/slop-toronto/blob/main/js/cycling.js) as the reference when you reach milestone 4.

## 2. Set up the repo

You need Node 18+, Python 3, Git, and a WebGPU browser (recent Chrome, Edge or Safari). For the terrain, use GDAL (`gdalwarp`) or the Python package `rasterio`, which includes GDAL. This project uses `rasterio`.

On Windows, use Git Bash, because the map download is a bash script. From PowerShell or cmd, `npm run data:osm` finds Windows' WSL `bash` instead and fails unless a Linux distribution is installed. Turn off line-ending conversion too (`git config core.autocrlf false`), or the script breaks.

```sh
git clone --depth 1 https://github.com/emmanpi/slop-geneva.git slop-ottawa
cd slop-ottawa
npm run serve:first  # then open http://127.0.0.1:8766/
```

**Ride around Geneva before changing anything.** This confirms that your computer can run it, and gives you a working reference.

Then remove the Swiss data (about 300 MB) and start your own history. **Do this only once the list of files to change is approved.** `npm install` is only needed for some data tools and performance tests, not to run the app. Don't run the last line until you want a GitHub repo: `.github/workflows` publishes the site to GitHub Pages on every push to `main`.

```sh
rm -rf data/canton data/photomesh data/swissbuildings3d data/geneva-*
rm -rf .git && git init -b main
npm install
git add . && git commit -m "Start from emmanpi/slop-geneva"
gh repo create slop-ottawa --private --source=. --push
```

- Keep `LICENSE` as it is, and credit Slop Geneva, Slop Zürich and Slop New York in the README.
- Dropping the old history keeps the repo small, but you can't merge later Geneva updates with Git.
- The app will not run again until sections 3 to 6 are done.

**Renamed once Ottawa rendered (21 December 2026).** This plan uses the new names. To compare with Slop Geneva: `ottawa-frame.js`, `ottawa-geodata.js`, `ottawa-geometry.js`, `ottawa-terrain.bin`, `build-ottawa-geodata.mjs` and `q_ottawa.overpassql` were `geneva` instead of `ottawa`, and `bus-lines.js` was `tpg-buses.js`. In the code, `utm` was `lv95` and `CITY_DATA` was `GENEVA_DATA`.

## 3. Ottawa coordinate frame

Replace all of `js/ottawa-frame.js` with this. The origin is Laurier Avenue West at Elgin Street.

```js
// World frame for Ottawa. 1 unit = 1 m, x = east, z = south, y = height above FRAME.H0.
// Projection: UTM zone 18N on the WGS84 ellipsoid (EPSG:32618).
const A = 6378137, F = 1 / 298.257223563, K0 = 0.9996, FE = 500000, LON0 = -75;
const N1 = F / (2 - F), N2 = N1 * N1, N3 = N2 * N1, N4 = N3 * N1;
const R = (A / (1 + N1)) * (1 + N2 / 4 + N4 / 64);
const E2 = Math.sqrt(F * (2 - F));
const ALPHA = [N1 / 2 - (2 * N2) / 3 + (5 * N3) / 16, (13 * N2) / 48 - (3 * N3) / 5, (61 * N3) / 240];
const BETA = [N1 / 2 - (2 * N2) / 3 + (37 * N3) / 96, N2 / 48 + N3 / 15, (17 * N3) / 480];
const rad = Math.PI / 180;

export function wgs84ToUtm(lon, lat) {
  const phi = lat * rad, lam = (lon - LON0) * rad, s = Math.sin(phi);
  const t = Math.sinh(Math.atanh(s) - E2 * Math.atanh(E2 * s));
  const xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.hypot(1, t));
  let x = xi, y = eta;
  ALPHA.forEach((a, i) => {
    const k = 2 * (i + 1);
    x += a * Math.sin(k * xi) * Math.cosh(k * eta);
    y += a * Math.cos(k * xi) * Math.sinh(k * eta);
  });
  return { E: FE + K0 * R * y, N: K0 * R * x };
}

export function utmToWgs84(E, N) {
  const x = N / (K0 * R), y = (E - FE) / (K0 * R);
  let xi = x, eta = y;
  BETA.forEach((b, i) => {
    const k = 2 * (i + 1);
    xi -= b * Math.sin(k * x) * Math.cosh(k * y);
    eta -= b * Math.cos(k * x) * Math.sinh(k * y);
  });
  const chi = Math.asin(Math.sin(xi) / Math.cosh(eta));
  let phi = chi; // conformal latitude back to geodetic latitude
  for (let i = 0; i < 6; i++) phi = Math.asin(Math.tanh(Math.atanh(Math.sin(chi)) + E2 * Math.atanh(E2 * Math.sin(phi))));
  return { lon: LON0 + Math.atan2(Math.sinh(eta), Math.cos(xi)) / rad, lat: phi / rad };
}

export const FRAME = {
  name: 'Ottawa · Centre',
  E0: 445776, // Laurier Ave W at Elgin St
  N0: 5029957,
  H0: 41.45, // the lowest ground in the frame (the Ottawa River), CGVD2013
  utm: [444800, 5028900, 446800, 5031300], // [minE, minN, maxE, maxN]: 2.0 x 2.4 km
  terrainCell: 4
};

export const utmToWorld = (east, north) => ({ x: east - FRAME.E0, z: FRAME.N0 - north });
export const worldToUtm = (x, z) => ({ E: FRAME.E0 + x, N: FRAME.N0 - z });
export const lonLatToWorld = (lon, lat) => { const p = wgs84ToUtm(lon, lat); return utmToWorld(p.E, p.N); };
export const worldToLonLat = (x, z) => { const p = worldToUtm(x, z); return utmToWgs84(p.E, p.N); };

// World bounds [minX, minZ, maxX, maxZ]
export const WORLD_BOUNDS = [
  FRAME.utm[0] - FRAME.E0, FRAME.N0 - FRAME.utm[3], FRAME.utm[2] - FRAME.E0, FRAME.N0 - FRAME.utm[1]
];
```

Some modules import `js/swiss-projection.js` directly. Replace that whole file with one line:

```js
export { wgs84ToUtm, utmToWgs84 } from './ottawa-frame.js';
```

`js/swissbuildings3d.js` also imports `ecefToLv95`, which no longer exists. The app will fail to load until you remove that module in section 6.

**Correction:** once the Swiss modules and tools are gone, nothing uses `js/swiss-projection.js`. Leave it alone in this step and delete it in section 6, instead of replacing it.

Handy positions, taken from the City's collision data, so accurate to roughly the intersection:

| Place | UTM east | UTM north |
|---|---|---|
| Laurier at Elgin | 445776 | 5029957 |
| Elgin at Wellington | 445498 | 5030290 |
| Bank at Wellington | 445087 | 5030049 |
| Rideau at Sussex | 445758 | 5030452 |
| Laurier at Nicholas | 446205 | 5030198 |
| Elgin at Somerset | 445985 | 5029602 |
| Elgin at Argyle | 446304 | 5029069 |

## 4. Terrain

Source: Natural Resources Canada's free [HRDEM Mosaic](https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b). Choose the **DTM** (bare ground), not the DSM, which includes buildings and trees. The [catalogue guide](https://nrcan.github.io/CanElevation/stac-dem-mosaics) explains access. Confirm it covers the whole area at 1 m or 2 m.

**Done with `rasterio` instead of `gdalwarp`.** The mosaic is a cloud-optimised file, so the script reads only our window from the web (about 20 seconds) and nothing is downloaded by hand:

```sh
.venv/Scripts/python.exe -I tools/fetch-ottawa-terrain.py   # writes tools/data/cache/ottawa_dtm.f32
node tools/build-ottawa-terrain.mjs                         # writes data/ottawa-terrain.bin
```

The first script averages the 1 m DTM onto the engine's 4 m grid. The second converts it to the engine's format (ZTR1) and prints the lowest and highest points. `FRAME.H0` is the lowest one.

**Result:** 501 x 601 points, no gaps, 41.45 m (Ottawa River) to 89.34 m (Parliament Hill). Laurier at Elgin is at 68 m. The canal's shore is at about 62 m, some 20 m above the river.

## 5. Streets and buildings

### OpenStreetMap

Point the two map queries at Ottawa, then download:

```sh
mkdir -p tools/data/cache
perl -pi -e 's/46\.19226,6\.12021,46\.23603,6\.17306/45.4114,-75.7058,45.4332,-75.6798/g' tools/data/q_ottawa*.overpassql
bash tools/overpass.sh tools/data/cache/osm_geneva.json tools/data/q_ottawa.overpassql   # same as npm run data:osm
```

There are no neighbourhood names for now. The builder now runs without the areas file.

### Building heights

The first version of this plan was wrong about this file. The Open Ottawa GeoJSON of [3D Buildings LOD1](https://open.ottawa.ca/datasets/3c737857fb174e748b51669cde5e5906_0/explore) has **no buildings and no heights**. It is an index of neighbourhoods, each linking to an ESRI File Geodatabase of 3D shells. Seven of them touch our area, and this script downloads and samples them:

```sh
.venv/Scripts/python.exe -I tools/fetch-ottawa-heights.py   # writes tools/data/cache/ottawa_heights.json
```

- **Field:** `HGT_LIDAR`, metres above the ground. It equals `ELEV_TOP - ELEV_BOTTOM` for all 17,432 shapes. Coordinates are NAD83(CSRS) MTM zone 9 (EPSG:2951), and footprints line up with OpenStreetMap's within a metre.
- **It is the height of the highest point,** spires, masts and penthouses included, not the typical roof. Compared with the federal surface model (HRDEM DSM minus DTM, 1 m), it is typically 0.2 m from the maximum inside each footprint, but more than 5 m above the median roof on 579 of 3,964 buildings and more than 15 m on 159.
- Examples (City height / median roof from the surface model): West Block 91 / 22 m, East Block 49 / 19 m, First Baptist Church 48 / 16 m, Peace Tower 89 / 74 m, Place de Ville Tower C 112 / 103 m.
- **OpenStreetMap's heights come last.** Only 15 buildings have an OSM height and some are wrong: Centre Block is tagged 1 m.
- A footprint made of several shells takes the height that covers the middle of its area.

**Decision (21 December 2026): use the federal survey.** Each building takes the height that 70% of its footprint stays under, from the 1 m surface model minus the bare-ground model. That is close to its main roof, without spires and masts. The City's height is the fallback, and the cap: 324 buildings are lowered to it, because the survey sees the trees over them. (Until 22 December 2026 it also cut off 21 buildings that had grown since the City's survey, such as Claridge Loop.)

```sh
.venv/Scripts/python.exe -I tools/fetch-ottawa-roofs.py     # writes tools/data/cache/ottawa_roofs.f32
```

Results: West Block 23.9 m, Centre Block 27.1 m, Peace Tower 80 m, Château Laurier 39.5 m, Place de Ville Tower C 103.5 m.

### Build

The `LANDMARKS` list in that file names the modelled landmarks (milestone 5). Then:

```sh
npm run data:geo
```

**Result** (OpenStreetMap as of 22 December 2026, 02:23 UTC): 4,319 roads and paths, 40 plazas, 4,083 buildings (3,986 from the federal survey, 75 from the City, 3 from an OSM height, 8 estimated from OSM storeys, 11 with no data and a default by size), 5,851 trees, 191 traffic signals.

### Street widths, bridges and the edge of the map (milestone 3)

```sh
.venv/Scripts/python.exe -I tools/fetch-ottawa-sidewalks.py   # writes tools/data/cache/ottawa_sidewalks.json
.venv/Scripts/python.exe -I tools/fetch-ottawa-decks.py       # writes tools/data/cache/bridge_decks.json
npm run data:geo
```

- **Widths** are measured from curb to curb between the City's sidewalk outlines (Open Ottawa, "Sidewalks"). Of 790 street pieces, 524 are measured, 238 take a usual width (that of the same street's measured blocks if there are any, else of their kind; a bridge takes that of the streets it joins) and 28 keep the old default by lanes. Laurier is 14 to 15 m, Bank about 10.5 m, and Centretown side streets 8 to 9 m, not 6. OpenStreetMap's own `width` still wins where there is one.
- **Bridge decks** come from the federal 1 m surface model. Buses, trucks and trusses stand on the decks, so each point takes the lower quartile around it. The Laurier Avenue Bridge is at 73.5 m, about 11 m above the canal. The survey is older than three footbridges, including the Pìdàban Footbridge: they run straight from one end to the other. OpenStreetMap often draws a bridge's sidewalks as separate paths: `tools/bridge-decks.mjs` lays them on the road's deck and joins them into one slab (added in milestone 4, below).
- **The edge:** streets, paths and railways are cut where they leave the map. Before, 366 of them went on for up to 4.6 km over nothing.
- **Plazas and loops:** the original build lost every way that ends where it starts. 24 looped paths and lanes are back, and 40 plazas are now drawn as paved areas, including Marion Dewar Plaza, which was grass.
- **Lawns:** Geneva hid the join between grass and bare ground under an aerial photo. Without it, the ground came through the grass on slopes, so `js/city-grid.js` now sinks the ground under lawns, and lawns under anything paved.

Known gaps: a narrow lawn along the edge of Marion Dewar Plaza is paved over.

### Trees

Until 24 December 2026 the trees were OpenStreetMap's, all 10 m high and of no species. They now come from `tools/place-trees.mjs`; see "Trees and grass" in section 6.

## 6. Remove Geneva from the app

**Done (21 December 2026).** 20 scripts and 2 images deleted, 51 scripts left. The lists below are kept as a record. Differences from the plan:

- `js/orthophoto.js`, `js/roadway.js` and `js/streetlights.js` stay as small stand-ins that load nothing, because other modules import them.
- The weather is a chosen sky, fair by default. There is no live feed yet.
- The start is on Elgin Street, 20 m south of Laurier, heading north. The seven teleports are the street corners in section 3.
- The seven scenic cameras are gone. Key 8 now selects the aerial camera, and 9 and 0 do nothing.
- Saved-data keys start with `slopottawa`, and the debugging object is `window.__slopottawa`.

Still to do from the table: the review of `js/street-details.js`. Street widths and the edge of the map were done in milestone 3 (section 5), lane markings in milestone 4 (below).

### Bike lanes and pathways (milestone 4)

- **Protected lanes.** OpenStreetMap draws Laurier's lanes, O'Connor's and others as separate paths. `tools/bike-lanes.mjs` finds the ones that run inside a street's curbs (4.0 km), and `js/cycling.js` stands a concrete curb and white posts beside 3.4 km of them, open at side streets, driveways and crosswalks. **Assumption:** OpenStreetMap doesn't say what separates a lane from the traffic, so all of them get the same curb and posts. The curbs aren't solid: you can ride over them.
- **Traffic** keeps to the room that is left. Before, cars drove inside the tracks, mostly on O'Connor. A few metres of overlap remain at 11 corners and block ends.
- **Lane markings.** Bike lane lines, bicycles and diamonds are white. Centre lines between opposite directions stay yellow, as they are in Ottawa, so `YELLOW` was not simply changed to white. Pathways get a dashed yellow centre line only where OpenStreetMap maps one.
- **Street markings were hidden.** Slop Geneva's code puts them 5 cm under the asphalt of streets drawn from OpenStreetMap. Now they show, crosswalks follow OpenStreetMap's mapped markings (611 pieces), and stop lines only appear at traffic signals.
- **Pathways.** Riding all 175 bike paths (21.8 km) with the real bike physics found 12 places to get stuck and 14 jumps of up to 1 m. The causes were bridge ramps filling the underpasses, railings without gaps, lumpy ground beside walls and an invisible wall 8 to 30 m inside the map. None are left.
- **One deck per bridge.** The user saw that the Laurier Avenue Bridge split in two: its south sidewalk sloped down 6 m on a ramp of its own. The build had thrown away surveyed heights more than 4 m above the ground, and at a bridge's end the 4 m ground model sags well below the street. Now 17 sidewalks and bike paths on 6 bridges (Laurier, Plaza and Elgin, Mackenzie King, Pretoria, Alexandra) lie level with their road, with railings only along the outside. The ground at bridge ends rises across the full width, and never comes up through a deck. The same fault had put six pieces of the Queensway 4 to 5 m too low.
- **Surfaces.** Paths mapped as asphalt look like asphalt, and streets no longer have wedge-shaped gaps on the outside of bends.

Known gaps: 23 short stretches are steeper than 12 %. The worst (42 %) is beside Albert Street at the west edge, where the 4 m terrain is lumpy. Shared-lane markings (a bicycle and arrows in a car lane) aren't drawn. No code was copied from Slop Toronto.

### Landmarks (milestone 5)

Everything is modelled in code, in the project's own files. No outside models were used.

The user asked for better details later (see "Landmark details"). The table shows how they are now.

| Landmark | File | From data | Drawn after photographs, simplified |
|---|---|---|---|
| Centre Block, Peace Tower | `js/landmark-parliament.js` | Outline (OpenStreetMap), wall, roof and tower heights (federal survey) | Windows, dormers, chimneys, turrets, clock, carved stone, roof colours |
| Library of Parliament | `js/landmark-library.js` | Place, heights, stair turret | Buttresses, gables, pinnacles, roof ribs, weathervane |
| East Block, West Block | `js/landmark-east-block.js`, `js/landmark-west-block.js` | Outline, heights; West Block's spires from OpenStreetMap's 3D parts | Windows, gables, dormers, porches, chimneys, ironwork |
| National War Memorial and Tomb | `js/landmark-memorial.js` | Outline and heights of the arch, place of the tomb | Profile of the stone, statues, sentry boxes, ropes |
| Château Laurier | `js/landmark-chateau.js`, `js/landmark-terrace.js` | Outline, eaves, ridges, towers, canted bays, height and edge of the terrace | Windows, dormers, turrets, oriels, porch, arches, lamps |
| National Arts Centre | `js/landmark-arts-centre.js` | Outline, halls and terraces | Panels, ribs, bronze front, lantern, entrance decks |
| Ottawa Locks | `js/ottawa-locks.js`, `js/landmark-locks.js` | Eight chambers, water levels, wall heights, gates, stairs | Timber, beams, ironwork, winches, lamps, mooring posts |

- **Four start points** in the teleport menu: Centre Block, Ottawa Locks, Château Laurier and National Arts Centre. The street map and the place names know them too.
- **The way to the river is open.** The canal now runs under the Plaza Bridge, and you can ride down Canal Lane beside the locks. OpenStreetMap tags Canal Lane as a tunnel there, but it is only a bridge.
- **Clean edges.** Ground, lawns and paths are cut at the quay walls, and laid exactly on the folds of the 4 m ground model (`cutAtFolds` in `js/terrain-grid.js`). Before, grass came through the paths.
- **To add a landmark:** draw it with `js/landmark-kit.js`, list it in `js/landmark-models.js` with the ids of the plain buildings it replaces (`buildings`, or `open` if you can walk under or onto it and the model brings its own barriers), and add it to `LANDMARKS` in `tools/build-ottawa-geodata.mjs` for its name and start point. `tests/landmarks.test.mjs` checks the models.

Changes to the whole city, each in its own commit, found while checking the landmarks:

- **The sun** stood in the north. It is now in the southwest in the afternoon. Daytime shadows are less blue and the grass is calmer.
- **Buildings on slopes** hung in the air at one end, and their roofs tilted with the ground. They are level now, with a foundation down to the ground (`standBuilding` in `js/terrain-grid.js`).
- **Shop fronts and front doors** were drawn at the height of the river, so downtown had none. They are at street level now. Shop windows and signs follow 1,136 shops, restaurants and banks from OpenStreetMap (`tools/data/q_shops.overpassql`). The signs show the kind of shop in both languages, not its name.
- **Traffic lights** stood in the middle of the crossing street, because OpenStreetMap marks the middle of the junction. `tools/traffic-signals.mjs` puts a pole on the far right corner for each approach. **Assumption:** the pole positions follow the usual Ontario layout. They aren't surveyed.
- **Materials:** 51 buildings have a mapped wall material (stone, brick, granite, glass or wood) and 8 a mapped copper roof. They are used.

Known gaps:

- The central walk up to the Peace Tower isn't mapped in OpenStreetMap, so it isn't drawn.
- The ground under the Plaza Bridge can't be surveyed from the air. It is interpolated between its two ends.
- The bank between the locks and Major's Hill Park isn't mapped. It is drawn as grass.
- One path on the east side under the Plaza Bridge is left out, and Canal Lane is up to 20 % steep for a few metres.

### Ottawa character (milestone 6)

- **Red brick.** Mapped materials (51 buildings) and colours (43) from OpenStreetMap come first. **Assumption:** of the other houses and small old buildings, four in five are red brick and the rest buff, brown or painted. The rules are in `js/wall-colours.js`. Towers came later (see "Building walls").
- **English and French.** The whole page follows the language button. French street names come from OpenStreetMap. Blue signs in both languages ("rue Elgin St.") stand at 275 corners. **Assumption:** the signs stand where they usually do. Their places aren't surveyed.
- **OC Transpo buses.** `tools/fetch-ottawa-buses.py` reads OC Transpo's timetable (GTFS) for Wednesday 13 January 2027: 27 lines, 1,435 trips and 106 stops on the map. It isn't live. The buses are white and red but carry no emblem, because the open data licence doesn't cover emblems.
- **Winter.** Temperatures follow the airport's monthly means of 1991–2020. **Assumptions:** snow builds from 28 November to 16 December and melts from 16 March to 5 April. The water freezes from 12 to 29 December and opens from 16 to 28 March. The trees' dates for leaves and autumn colours are an estimate.
- **The skateway.** From 11 January to 10 March, the dates of its 2025 season, you can walk down the winter stairs and skate 2.0 km of the canal. The outline of the ice, nine stairs, two changing huts and three outdoor rinks come from OpenStreetMap (`tools/data/q_winter.overpassql`). **Assumption:** the look of the stairs, huts, benches and signs is typical, not surveyed. Food stands aren't mapped, so there are none.
- **Fixed on the way.** The two changing huts used to stand in the canal all year as 14 m high blocks.

Known gap: snow depth follows the season. The snowy weather whitens the ground at once in any season, but nothing piles up.

### Building shapes and churches (after milestone 7)

The user found many buildings inaccurate and most churches missing. The churches were there, but as flat blocks with office windows. Every building was one flat roof at one height.

A building is now a set of parts (`js/building-shapes.js`): an outline, a base height, and a roof made of flat faces. `tools/shape-buildings.mjs` finds them, in this order:

1. **Modelled in OpenStreetMap** (`tools/data/q_parts.overpassql`): 12 buildings, among them East and West Block, the Confederation and Justice buildings, the Supreme Court, Notre-Dame, the National Gallery, the Museum of Nature and the War Memorial. Most of their heights were estimates, up to 25 % off, so they are scaled to the federal survey.
2. **Read from the survey** (`tools/fit-roofs.mjs`): 2,401 buildings, with gables, hipped roofs, wings, setbacks and towers. The mean error of a roof fell from 1.13 m to 0.52 m. Another 1,525 really are close to one flat roof.
3. **Newer than the surveys:** 14 buildings, such as Claridge Royale and Alma, are far lower there than their mapped storeys. They take their mapped height, or 3.2 m a storey. The towers in the survey have 3.24 m.

**Churches** (`js/churches.js`): 24, with 14 towers measured one by one in the survey, and Notre-Dame's two from OpenStreetMap. The tips of the spires are the City's highest points.

- **Assumptions:** windows, doors, buttresses and crosses, the colours of roofs without a tag, and the shingles on sloping roofs. The National Gallery's granite walls have no windows.
- **Church walls:** described in OpenStreetMap or a source, or seen on a photograph, for 9 churches: First Baptist, Knox, Dominion-Chalmers, St. Brigid's, St. Alban's, St. John the Evangelist, St-Marc, Notre-Dame and the one at Elgin and Lewis. The rest are a guess from their style and age.
- **Sources:** [Knox](https://www.doorsopenontario.on.ca/ottawa/knox-presbyterian-church), [St. Alban's](https://historicplaces.ca/en/rep-reg/place-lieu.aspx?id=10422), [St. Brigid's](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=8906), [St. John the Evangelist](https://www.doorsopenontario.on.ca/ottawa/st-john-the-evangelist-anglican), [St. Patrick's](https://heritageottawa.org/en/node/2809), [St. Paul's-Eastern](https://en.wikipedia.org/wiki/St._Paul%27s-Eastern_United_Church), [St. Joseph's](https://en.wikipedia.org/wiki/St._Joseph_(Ottawa)), [St. Theresa's](https://en.wikipedia.org/wiki/St._Theresa%27s_Catholic_Church_(Ottawa)), [St. Barnabas](https://musiqueorguequebec.ca/orgues/canada/ottawasbac.html), [First Church of Christ, Scientist](https://en.wikipedia.org/wiki/First_Church_of_Christ,_Scientist_(Ottawa)), [Sacré-Coeur](https://home.imagesandyhill.org/2020/10/mighty-neighbourhood-fires/), [St. Andrew's](https://www.standrewsottawa.ca/who-we-are/the-building).

Known gaps:

- Buildings that OpenStreetMap has dropped are left out, though the older surveys still show them: 110 O'Connor, 84 Slater and 126 York, for example.
- The tower at 180 Metcalfe has no height or storeys in any source, so it is drawn at the default 14 m.

### Building walls (after that)

Every tower used to be blue, bronze or silver glass, or old stone. There are now five more kinds of walls (`js/modern-walls.js`): strips of windows, a grid of deep windows, narrow piers, apartment towers, and new ones with glass from slab to slab. The last two have balconies (`js/balconies.js`), about 15,700 of them.

- **Looked up:** 183 of the buildings you pass most on Elgin, Bank, Lisgar, Laurier, Rideau and Wellington, and on the streets that cross them. 126 of them were read from photographs (see "Buildings on Elgin" and "Bank, Lisgar and City Hall"). `js/known-walls.js` holds each one with its source, 44 of them from [Capital Modern](https://capitalmodern.ca/). Eight sources give the material but no colour, which is marked there. For the buildings without a photograph, the exact shades and the pattern of the windows are our reading of a description, not measured.
- **Assumption:** the walls of all other buildings follow from their height and use (`js/wall-colours.js`). Two in five office towers over 30 m are glass and the rest concrete. Apartment towers are concrete or brick with balconies. Those newer than the surveys are glass from slab to slab. Where balconies are, and what their railings are made of, is a guess for every building.
- **Nothing found:** Minto Place, Barrister House (180 Elgin), the Sir Richard Scott Building, 700 Sussex, Hamelin Hall and the C.D. Howe Building. They follow the rules above.
- Window air conditioners are gone from stone buildings and rarer on brick ones. They came with New York.

### Landmark details (after that)

East Block and West Block had the right shape but rows of office windows, and the War Memorial had no statues. All three are models of their own now. The earlier landmarks were compared with photographs and corrected.

- **Sources:** outlines and heights are still data. The rest follows 67 openly licensed photographs, listed in `tools/data/landmark-photos.md`. None of them is in the project.
- **Parliament Hill:** the roofs that are dark, not green, plus chimneys, gables, traceried windows and ironwork. Centre Block is drawn as it was before its restoration began in 2019, without the building site.
- **War Memorial:** 22 people, two horses and a field gun in bronze, with Peace and Freedom on top. **Simplified:** the people are plain figures, not the portraits on the real one.
- **Château Laurier:** the roofs were too green and the entrance front too flat. Its terrace above the locks is new. The 4 m terrain sloped through it, so `js/terrain.js` levels it (`raiseInside`), as it does for the Arts Centre's terrace.
- **National Arts Centre:** the concrete was too light. The Elgin side has its bronze front, and the canal side its entrance under two decks. **Simplified:** banners are plain, and the flags show only the provinces' colours.
- **Ottawa Locks:** white beams, sluice wheels, geared winches and lantern posts. The Bytown Museum and the lock office beside the top lock are stone now, not red brick (`js/known-walls.js`).

Known gaps:

- The courtyard sides of the Château are plain, because no photograph shows them.
- In summer, no water spills over the lock gates.
- The Supreme Court and the National Gallery still have their real shape with plain walls.

### Buildings on Elgin (after that)

The user asked to go through the buildings on Elgin with photographs from Wikimedia Commons. Google Street View was no option: Google's terms don't allow making 3D models from its images. Of the 88 buildings within 32 m of the street, 41 have new walls from a photograph, and four churches and the Senate of Canada Building were corrected. `tools/data/landmark-photos.md` lists the 44 photographs.

- **Walls:** most were red brick by default, and some were wrong altogether. 80 Elgin and 277 Elgin were drawn as apartments and glass, the Court House and the police headquarters with rows of windows they don't have. `js/buildings.js` has three new kinds of walls for them: `wide` (Victorian offices such as Central Chambers), `strips` (the Court House) and `blank` (the police).
- **Colours:** picked from the photographs, then compared with pictures of the app in the same light. Cameras differ, so they are close, not exact.
- **Mansards:** the survey blurs these steep roofs into flat ones. Buildings with `mansard` in `js/known-walls.js` get one from `withMansard` in `tools/shape-buildings.mjs`: 150 Elgin (Grant House), 437 to 443 Elgin and 53 to 61 Argyle. How far they rise and lean is read from the photographs. **Simplified:** no dormers, turret or porches.
- **Senate of Canada Building:** its cornice is mapped as a roof without a lower edge, and was drawn as a bare wall down to the ground, in front of the columns. Such parts are now slabs 0.9 m thick (`tools/mapped-parts.mjs`), which is an assumption.
- **Churches:** First Baptist's spire is green copper, Knox is darker, St. John the Evangelist has battlements instead of a spire, and the church at Elgin and Lewis is grey stone.

Known gap: no usable photograph was found for 33 of the 88, so their walls are still a guess. On Elgin: 180, 220, 228, 231 to 233, 244 to 258, 264 to 296, 310 (the school), 326, 327, 330, 348 to 360, 388, 399 and 408. On the corners: 161 Somerset and 82, 83 and 85 Park Avenue.

### Bank, Lisgar and City Hall (after that)

The user asked for the same on Bank Street and Lisgar Street, and for City Hall. `tools/data/landmark-photos.md` lists the photographs: 59 for the two streets, 20 for City Hall.

- **Walls:** 85 more buildings follow a photograph. That makes 66 of the 98 on Bank and 26 of the 140 on Lisgar (within 32 m of each street, three and four of them known before).
- **Shop fronts:** OpenStreetMap lacks many shops on Bank, so old brick buildings there had house doors. `shops: 'Bank Street'` in `js/known-walls.js` gives a building shop windows on that street, where a photograph shows them. Their signs are still the general ones, except where OpenStreetMap has the shop.
- **Storeys:** `levels` in the same file sets the rows of windows to what the photograph shows, for eight buildings.
- **Steep roofs:** 434 Bank, 182 and 184 Lisgar and Lisgar Collegiate have a mansard. **Simplified:** Lisgar Collegiate has no dormers, tower or pointed windows.
- **City Hall** (`js/landmark-city-hall.js`): the offices on Laurier, the gate with its blue glass and curved canopy, the bell tower (45 m), the council chamber, the west entrance and the barrel vault. Outline and heights are data, the rest follows the photographs. **Assumption:** the side on Lisgar Street and the loading area at the east end, which no photograph shows up close. **Simplified:** the wordmark is made of plain strokes, and there are ten bells.
- **Heritage Building** (`js/landmark-normal-school.js`): the former Normal School of 1875 on Elgin, with its belfry, gables and spires, and the glass bridge to City Hall. You can ride under the bridge. **Assumption:** the windows on the court side. The spires are too thin for the survey, which sees 29 m at the great one. They are drawn 2 to 4 m higher, after the photographs.
- **City Hall is in the "Teleport to" menu** and is named on the street map. The rink in front of it was there already.

Known gap: no usable photograph was found for the others, so their walls are still a guess.

- **Bank:** 162, 202, 240, 365, 366, 370, 390 and 417 Bank, 400 Cooper, 415 Gilmour, the Mondrian (324 Laurier), and 22 buildings without a number in OpenStreetMap, mostly on the west side between Laurier and Somerset.
- **Lisgar:** everything west of Kent Street (about 100 buildings, mostly houses). East of it 66, 108, 112, 175, 180, 188, 190, 307 and 311 Lisgar and 196 Metcalfe.

### A lighter ride (after that)

The user's computer (RTX 3050, 2560 × 1440) could barely keep up, and on a friend's phone the page stopped with "The 3D display has stopped". Built and published on 23 December 2026. The user then tried it on an Android phone, where huge flat shapes covered the view: see "On WebGL" below.

- **Quality** (`js/quality.js`): Automatic, High, Medium and Low in the menu. Automatic starts phones and tablets on Low and everything else on High. Under 45 frames a second for 8 seconds, it goes one step down, and remembers it. If Low isn't faster either, it goes back up and stops trying. `?quality=low` picks a level for one visit.

| | High | Medium | Low |
|---|---|---|---|
| Sun shadows | 300 m | 220 m, coarser | none |
| Reflections | yes | no | no |
| Glow around lights | yes | yes | no |
| Detailed trees, then simpler ones | 80 m, 420 m | 55 m, 260 m | 40 m, 140 m |
| People, and cars and bicycles | all | 70 %, 75 % | 40 %, 50 % |
| Most pixels drawn | no limit | 3.7 million | 2.1 million |

- **Going down** works while riding. Going up reopens the page at the same place, hour, season and weather, because the shaders have to be compiled again.
- **When the graphics card is taken away**, the page reopens once on Low at the same place. If that fails too, the message shows the browser's reason.
- **Loading:** the first frame used to draw the whole city at once, to compile the shaders. It now draws one triangle of each shape. Identical vertices are kept once, and shapes leave the main memory once the graphics card has them (`js/geometry-memory.js`). A few slow loops over the terrain are faster.
- **On every level:** distant trees cast the shadow of a simpler shape, the shadows of buildings and landmarks are drawn from joined shapes, and small pieces with the same material are joined.

Measured on the project computer in Chrome, on Elgin Street:

| | Draw commands | Processor per frame | Graphics card per frame | Graphics memory |
|---|---|---|---|---|
| Before, 2560 × 1440 | 1171 | 14.3 ms | 13.9 ms | 557 MB |
| High | 760 | 12.2 ms | about 13 ms | 476 MB |
| Medium | 694 | 10.7 ms | 9.4 ms | 342 MB |
| Low | 492 | 6.9 ms | 5.2 ms | 217 MB |

At a phone's window size (412 × 860) on the same computer, graphics memory went from 410 to about 177 MB, the first frame from 8.8 to 0.1 million triangles, and loading from 12.2 to 9.7 seconds.

Tried and dropped: render bundles (less work for the processor, more for the graphics card), and updating distant shadows less often. That only helps the average, not the slowest frames, which are the ones you notice, so distant shadows were made cheaper instead.

**Assumption:** the phone ran out of graphics memory or time in that first frame. Its browser only said that the display had stopped.

**On WebGL** (23 December 2026): a browser without WebGPU draws with WebGL instead, as many phones do. There, people became flat shapes hundreds of metres wide. Every part of a body reads its pose from a table by number, and three.js ignores that number on WebGL unless the table is marked with `setPBO(true)`. This was there from the start, but on Windows the wrong reads give zero and nothing shows. Chrome with `--use-angle=vulkan` and no `navigator.gpu` shows it on the project computer, and showed that the fix works, on Low, Medium and High. WebGPU over Vulkan (`--use-webgpu-adapter=swiftshader`) was fine. Also fixed: when the graphics card was taken away while loading, the message was hidden again and an empty page stayed.

**Known gap:** the OpenGL drivers that some phones use couldn't be checked, because they don't run reliably in Chrome on this computer. The user confirmed on 23 December 2026 that the ride now works on their Android phone.

**Black flicker** (23 December 2026): the automatic resolution (`js/dynamic-resolution.js`) changed the canvas size after the frame was drawn, which wiped it, so every change showed one black frame. On the user's phone that was about every two seconds. It now changes before the frame is drawn. Confirmed by the user on their phone.

**iPhone** (23 December 2026): on a friend's iPhone 15 Pro the page still stops with "The 3D display has stopped. Reason: Unknown reason". three.js says that for WebGPU and for WebGL alike, so it isn't known which of the two stopped, or when. Two known faults of Apple's WebKit fit:

- WebGPU: a page that draws many repeated shapes keeps more and more memory, until iOS stops it ([302711](https://bugs.webkit.org/show_bug.cgi?id=302711), an iPhone 15 Pro among them, and [303203](https://bugs.webkit.org/show_bug.cgi?id=303203)).
- WebGL: shapes with a `flat` value per triangle, as our buildings and people have, can lose the graphics card ([286297](https://bugs.webkit.org/show_bug.cgi?id=286297)). WebKit's developers recommend setting which corner carries the value (`WEBGL_provoking_vertex`).

So iPhones and iPads now start with WebGL and that setting. When the graphics card is taken away on Low, on any device, the page opens once more with the other way to draw, remembers the one that works, and otherwise says which one stopped and when. **Assumption:** none of this could be tried on an iPhone. Chrome pretending to be one went through every step.

### Phone layout (after that)

At the user's request (23 December 2026): the joystick is at the right on touch screens, with Jump, Ascend and Descend at the left. On phones the toolbar is three buttons (Teleport, Map, Menu), and Menu opens the others with their names. The vehicles are a row of icons at the bottom left, without names, so the cargo bike got an icon of its own. The street names moved to the top left. The captions of the touch controls fade after 12 seconds. The "after Slop Geneva" link is only on larger screens; on a phone the credit is under "Data & credits". Menus used to line up with their button even when that put them off the screen: now they stay on it. Confirmed by the user on their phone (23 December 2026).

### The pilot at Elgin and Laurier (after that)

The user likes [Toronto Explorer](https://toronto-explorer.vercel.app/) and asked for a similar quality. Compared with it on 23 December 2026, the ride has better data but plainer surfaces: no photo textures, windows whose rooms barely show, a night that is black next to flat bright rectangles, soft clouds, few things on the street. Toronto draws 0.6 to 3.5 million triangles a frame, this ride about 8, so the way forward is materials and light, not more shapes. The user approved the way of working in `CLAUDE.md` and a pilot of batches 0 to 2.

| Batch | Work |
|---|---|
| 0 | Fixed picture spots, speed limits, object check (done) |
| 1 | Photo textures for roads, sidewalks, plazas and walls (done) |
| 2 | Windows, reflections and night light (done) |
| 3 | Sky, clouds and daylight, in two parts (approved 24 December 2026) |
| 4 | Trees and grass, with the City's tree inventory, in two parts (approved 24 December 2026) |
| 5 | Benches, lamps, planters and signs, one place at a time |
| 6 | Better cyclists and cars |
| 7 | Title screen, calmer interface, faster start |

**Batch 0** (23 December 2026): `tools/reference-views.mjs` takes 40 pictures at 10 spots and 6 at a phone's size, `tools/check-objects.mjs` looks for things that float, are buried or stand in the way, and `tools/check-speed.mjs` compares a ride on Elgin with limits. What a frame costs before the pilot, on the user's computer at 2560 × 1440:

| | Graphics card | Processor | Graphics memory |
|---|---|---|---|
| High | 15 ms | 12 to 14.5 ms | 489 MB |
| Medium | 11.9 ms | 12.7 ms | 355 MB |
| Low | 5.9 ms | 7.5 ms | 228 MB |

60 frames a second leave 16.7 ms, so High has almost no room.

**Batch 1** (23 December 2026): within 215 m of the corner, fading out by 250 m, roads, sidewalks, squares, curbs, paths, brick, stone and concrete walls and the two churches show photos from Poly Haven (`js/photo-surfaces.js`, `tools/fetch-textures.py`). They only add grain: the colours stay the ride's own, except the asphalt, which is now a neutral grey instead of blue. The slabs lie square to the streets, and stone buildings lost the brown band under their top floor. City Hall, the Arts Centre and the other landmarks keep their old walls. In the same area, 12 lamp posts and 5 trees moved from the lanes to the curb, or went. The Swiss letterboxes are gone everywhere: 70 red ones stand where OpenStreetMap has them (76, of which 5 inside a building and 1 off the map).

| | Graphics card | Processor | Graphics memory | Download |
|---|---|---|---|---|
| High | 14.9 ms | 12.1 ms | 543 MB | 2.1 MB |
| Medium | 11.5 ms | 11 ms | 369 MB | 0.5 MB |
| Low | 6 ms | 7.6 ms | 242 MB | 0.5 MB |

High has 19 MB of its memory limit left, so batch 2 can't add pictures of this size without taking something away.

**Batch 2** (23 December 2026). Around the corner, by day and by night: rooms behind the glass, with offices in the glass towers and shelves, counters and lamps in the shops; lit windows that differ in brightness and colour, some with blinds; glass that mirrors the sky and the real buildings; a faint shine of the lamps on dry streets and long streaks in the rain; and people who no longer walk through the walls (40 to 47 of about 690 did). On the whole map, in the evening and at night: a dark blue sky instead of a black one, walls and lawns that stay visible, wider and softer lamplight at the right height everywhere, and no sun shining through rain clouds.

- **Assumption:** what is in the rooms and shops is made up. Only the kind of room follows from the building.
- **Different from the approved plan:** the glass was to mirror one picture taken at the corner. It follows a map of the real buildings instead, which is right from every spot. It still has no cars or people.
- On Medium only the glass towers mirror the buildings, on Low nothing does: there windows only mirror the sky.

What a frame costs at the corner, before and after, on the user's computer at 2560 × 1440:

| | By day | Evening | Night | Graphics memory |
|---|---|---|---|---|
| High | 14.9 → 15.1 ms | 18.8 → 17.5 to 18.2 ms | 18.4 → 16.8 to 17.3 ms | 543 → 552 MB |
| Medium | 11.9 → 12.1 ms | 14.3 → 13.9 ms | 14.5 → 13.7 ms | 369 → 378 MB |
| Low | 6 → 6.2 to 6.5 ms | 7.5 → 7.1 ms | 7.6 → 7 ms | 242 → 250 MB |

So High still misses 60 frames a second in the evening, by less than before. In the rain it takes 17.7 ms by day (17.3 before) and 19.9 ms in the evening (20.7 before). Opening the ride takes about 1 second longer (13.4 instead of 12.5 s), mostly because the shaders of the windows are longer. High has 10 MB of its memory limit left. By day Medium and Low sit right at their limits, so the check can fail there when the computer has other work: `check:speed` on an idle computer, or the old and the new version by turns, tells which it is.

### The look along Elgin (after that)

The user approved it on 23 December 2026, in two parts. The strip reaches 60 m to each side of Elgin and fades out by 90 m.

**Part 1, Laurier to Gladstone** (23 December 2026, confirmed by the user the next day): photos on the ground and the walls, rooms and shops behind the glass, reflections and lamp streaks now follow the street for another 600 m. Beside Elgin around Somerset, 45 to 51 of about 370 people walked inside buildings; now none do. Four trees left the lanes, and a lamp post that stood in a building at Jack Purcell Lane is gone. The shop front at (152, 242) is lower than one storey of the building behind it: its signs floated above the roof, over a wall without windows. Such a front now counts as a storey of its own, with shop windows and signs that fit. That goes for one more, at (-423, 264).

- **Assumption:** the strip changes nothing about what is a guess. 33 of the 88 buildings on Elgin have no photograph, and rooms and goods are made up.
- The maps of buildings and lamps lie along the streets now and cover the strip as well, in the same memory. The glass knows the height of the ground everywhere, not only at the corner.

What a frame costs, published and new, on the user's computer at 2560 × 1440:

| | By day | Evening | Night | Graphics memory |
|---|---|---|---|---|
| High | 15.1 → 15.3 ms | 17.5 to 18.2 → 17.8 to 18.7 ms | 16.8 to 17.3 → 17.1 to 18 ms | 552 → 552 MB |
| Medium | 12 to 12.1 → 12.1 to 12.3 ms | 13.9 → 13.8 ms | 13.7 → 13.7 ms | 378 → 378 MB |
| Low | 6.3 → 6.3 to 6.4 ms | 6.9 → 7 ms | 7 → 7.1 ms | 250 → 250 MB |

By day Low measured 6.38 ms against a limit of 6.32, where the published version measured 6.25. The strip itself costs nothing measurable there, and leaving out the relief of the photos, shorter reflections or the height of the ground saves at most 0.02 ms, so nothing was cut. Opening the ride takes as long as before (13 to 15 s).

**Part 2, Gladstone to Highway 417 and Laurier to Wellington** (24 December 2026, confirmed by the user and published). Elgin splits in two around the War Memorial, so the strip gets a circle there, 90 m wide each way and faded out by 120 m. 16 lamp posts and 6 trees left the lanes. The police headquarters has an office behind its glass at street level: it showed shelves with goods, like every modern building with a glass ground floor and no mapped shop (`lobby` in `js/known-walls.js`).

- The Court House, at the corner, showed such shelves too. The user had it changed afterwards (24 December 2026).
- At the corner part 2 costs nothing measurable (Medium by day, in one ride: 12.32 ms without the strip, 12.38 with part 1, 12.36 with part 2). The computer itself measured about 0.2 ms slower that day, part 1 included, which put Medium over its limit by day (12.34 against 12.12 ms). High and Low are within all limits.
- Graphics memory: 2 MB more (554 MB on High, limit 562). Opening the ride: 14.8 s against 14, once each.
- At the War Memorial High takes about 18 ms by day and 18.4 → 19.1 ms in the evening. It was the heaviest place on Elgin before, too.

**Found by the object check, not fixed yet:** 198 lamp posts and 206 trees stand on a street's lanes, on Albert, Slater and Laurier among others.

### The sky (after that)

Approved on 24 December 2026, in two parts, on the whole map.

**Part 1, clouds and sky colours** (confirmed and published 24 December 2026). Heaped clouds with lit tops and flat, shaded floors, thin veils high above, a sky whose colours follow from air, haze and ozone, a sun disc instead of a white blob, and a sky of its own for rain (dark rolls), fog (nothing but light) and snow (pale and soft). The clouds drift with the wind of the chosen weather. three.js' own sky is gone: it made the blob, and it has no useful colours for a sun near the horizon, which part 2 needs.

- **Assumption:** the clouds are made up, and so is the speed of the wind up there (three times that at street level).
- **Different from the approved plan:** two small pictures of the sky instead of one, because one fades into the other.
- The streets keep the light they had. Measured on a grey ball: walls in the sun within about 5 %, the shade a little lighter. In rain, fog and snow the light now comes evenly from all sides, where the old sky still had a bright side.
- In part 1, Golden Hour and Blue Hour still have their sun too high: that is part 2.

What a frame costs, before and after, on the user's computer at 2560 × 1440:

| | By day | Evening | Night | Graphics memory |
|---|---|---|---|---|
| High | 15.3 → 15.1 ms | 18 → 17.8 ms | 17.6 → 17.1 ms | 554 → 559 MB |
| Medium | 12.3 → 12 ms | 13.9 → 13.4 ms | 14 → 13.5 ms | 383 MB |
| Low | 6.3 → 6.1 ms | 7 → 6.7 ms | 7.1 → 6.7 ms | 254 MB |

Looking up at much sky, High takes 16 ms instead of 16.5. High has 3 MB of its memory limit left, the phone 2 MB.

**Part 2, sun and night** (confirmed and published 24 December 2026).

- **By day** the sun stands where it does over Ottawa: 66° up at half past one in July, 21° in January. Its colour follows from its height, and even far towers throw their long shadows.
- **Golden Hour** is two hours before sunset, the user's choice from pictures: 14 to 19° up. At one hour nearly every street lies in the shade.
- **Blue Hour** has the sun 4° below the horizon: orange in the west, blue above, clouds that still glow on that side, and no shadows.
- **Night** has the 725 brightest stars that rise over Ottawa, where they stand at 23:00 on that day, and a full moon.
- **Cloud shadows** on High and Medium, from the same clouds one sees. They fade out when the sun is low: one would look through so many clouds towards it that it would be gone most of the time.
- The clock and the buses start at the hour of the light, so at another one in each season.

Assumptions and what is left out:

- The moon is full every night, and drawn 1.6 times as wide as the real one. Its dark seas are only sketched.
- The sun's place is good to about half a degree (NOAA's short formulas). The map's north is half a degree off the real one, which is left out. Star places are those of the year 2000, a third of a degree from today's.
- The sun stays where it is while one rides, although the clock runs.
- Windows that mirror buildings (js/glass.js) don't know the cloud shadows.

Different from the approved plan: Midday starts the clock at 13:30 instead of 12:30, because that is the hour the plan gave for its sun.

The stars come from the catalogue of [d3-celestial](https://github.com/ofrohn/d3-celestial) (Olaf Frohn, BSD 3-Clause). The Yale Bright Star Catalogue was the other choice, but no clear licence was found for it.

What a frame costs after part 1 and after part 2, on the user's computer at 2560 × 1440 (evening: Blue Hour):

| | By day | Evening | Night | Graphics memory |
|---|---|---|---|---|
| High | 15.1 → 14.9 ms | 17.8 → 15.5 ms | 17.1 → 17.1 ms | 559 → 558 MB |
| Medium | 12 → 11.7 ms | 13.4 → 11.6 ms | 13.5 → 13.3 ms | 383 → 384 MB |
| Low | 6.1 → 6.1 ms | 6.7 → 6.7 ms | 6.7 → 6.8 ms | 254 MB |

Golden Hour isn't in that check. Measured by itself, with its long shadows: 16.1 to 16.2 ms on High, 12.2 to 12.8 on Medium. The cloud shadows cost 0.1 ms or less.
### Trees and grass (after that)

Approved on 24 December 2026, in two parts, on the whole map: first the trees, then the lawns.

**The trees' data.** The City's current [tree inventory](https://ottawa.ca/en/canopy-cover-and-tree-inventory) has 3,948 standing trees on the map, with species and trunk (`tools/fetch-ottawa-trees.py`). Most of OpenStreetMap's come from the same list as it was in 2013: of its 346 ash trees the City now lists 16. Those are left out. Its others, 1,967 trees such as those on federal land, stay.

- **Height and width of the crown** are measured in the federal 1 m survey for 4,453 of the 5,816 trees. Half are between 5 and 11 m high.
- **Assumption:** a tree on the 2013 list and not on today's was cut down.
- **Assumption:** where the survey doesn't fit the trunk (a building beside it, a bigger tree over it, planted since), the height follows from the trunk, by what the City's other trees show.
- **Assumption:** the 1,967 others have no species. Each gets that of a City tree of about its height.
- **Assumption:** when leaves appear, turn and fall, and when a tree flowers (`js/phenology.js`), is an estimate per species.
- 104 trees stood in a building's outline and moved out of it, 8 were left out. No tree stands on a street's lanes any more.

**The trees' look.** Eight shapes, each young and grown: maple, linden, honey locust, elm, oak, small flowering trees, spruce and pine (`js/tree-shapes.js`). Leaves and bark come from ambientCG's photos (CC0, `tools/fetch-tree-photos.py`). The needles of pines and the bare twigs are drawn.

- **Not in the plan:** crab apples, lilacs and other flowering trees bloom in May and June.
- **Assumption:** a species without a shape of its own gets the most similar one: birches and ashes look like lindens, and hackberries like elms, for example.
- **Cost** at 2560 × 1440 (published version before it): under the trees in Confederation Park 13.4 ms on High (15.7), 10.6 on Medium (13.1) and 5.4 on Low (6.9). On Elgin 14.5 ms on High (14.8). Drawing the depth of the nearest trees first made that possible: without it the park took 17.7 ms.

**The lawns** (24 December 2026, confirmed by the user and published on 25 December 2026). All lawns, parks and grassy banks show the grain of one photo of real grass (ambientCG, CC0, `tools/fetch-grass-photo.py`) in a calmer green. Around you, up to 16 m on High and 11 m on Medium, blades of grass stand on them and move in the wind (`js/grass.js`). Low, and so phones, has the photo only.

- **Nothing grows through a path.** A small map of the ground, drawn from above every 4 m of riding, says where lawn is what lies on top.
- **Assumption:** the lawns are straw-coloured when the snow melts, green from early May to October, and fade before the snow. That follows from the usual temperatures (`strawOn` in `js/winter.js`), not from measurements. The menu's four seasons don't show it: only Today, or a date in the address such as `?jour=2027-04-12`.
- **The dashed lines on the phone's lawns and snow are gone.** They came from the random numbers behind the surface's bumps: WebGL rounded them differently from one side of a cell to the other.
- **Cost** at 2560 × 1440: in Confederation Park 13.6 ms on High, 10.6 on Medium and 5.3 on Low, grass included: about as much as with the new trees alone (13.4, 10.6 and 5.4), and less than before batch 4. The blades alone take 0.5 to 1.2 ms on High.
- **Memory** on High went from 562 to 511 MB: the sun's shadows kept a picture of colours that nothing read.
- **Known gap:** at the canal's edge near (902, 580) a small patch of lawn shows through the paving, as it did before. It now has blades on it.

### What to remove from Geneva

Start with `js/main.js`. These calls build things Ottawa doesn't have. Remove each one, its import, and its later uses, mostly in the update loop near line 900 and in `createDataPanel`:

- `loadCommunes`, `buildSurroundings`, `buildCanton`, `buildCantonGround`
- `buildTrams`, `buildBoats`, `buildMooredBoats`, `buildPlanes`
- `buildJetDeau` (also passed into `createWeather`), `buildFireworks`, `buildRadeFlags`
- `buildPhotomesh`, `buildRoadMarks`
- `streamSwissBuildings`: leave `swissBuildings` as `null`. The app then draws simple extruded buildings from your data.

Then edit:

| File | Change |
|---|---|
| `js/city-config.js` | `spawnPoint` to `utmToWorld(445776, 5029957)`, start street to the exact OpenStreetMap name, `CITY_LANDMARKS` to the places in section 3, and the code just after `defaultSpawn` that refers to Geneva landmarks |
| `js/weather.js` | Live feed is a Geneva station. Use a fixed preset first, then Environment Canada |
| `js/cycling.js` | White lines and symbols for bike lanes. Centre lines stay yellow |
| `js/street-details.js` | The file with the most Geneva references (114 lines). Review signs, furniture and flags |
| `index.html` | Title, menus, credits |
| `js/*.js` | Change saved-data keys starting `slopgeneva` |

Found by reading the code (21 December 2026), not in the first version of this plan:

| File | Swiss dependency |
|---|---|
| `js/city-far-ground.js` | Ground seen from the air, coloured from the Swiss aerial photo. Built and updated in `js/main.js` |
| `js/orthophoto.js` | Loads `data/geneva-ortho.jpg`. Also used by `city-grid.js`, `road-paint.js`, `photomesh.js` and `swissbuildings3d.js`. Without the file it logs a warning |
| `js/city-map.js`, `js/city-config.js` | Import `js/communes.js` (Swiss communes and aerial photo), so removing `loadCommunes` from `main.js` is not enough |
| `js/roadway.js`, `js/streetlights.js` | Load surveyed Geneva files. They return `null` if the file is missing, but the browser still logs a 404 |
| `js/terrain.js` | Stops the whole app if `data/ottawa-terrain.bin` is missing |
| `index.html` | Preloads every module by name, so each deleted module needs its line removed. `tests/boot.test.cjs` checks the count (74) |
| `js/photomesh.js` | Helpers used by `city-grid.js`, `buildings.js`, `cycling.js`, `quays.js` and `road-paint.js` |
| `js/transit-data.js` | Loads the Geneva timetable for `bus-lines.js` (city buses) as well as the trams and boats |
| `js/main.js` | Restores the last saved position from `slopgeneva-player-state`. Rename the key, or a browser that has run Geneva starts Ottawa in the wrong place |
| `js/cameras.js` | Seven scenic views at fixed Swiss coordinates. Keys 8, 9 and 0 in `main.js` select three of them |
| `js/controllers.js` | `HELI_BOUNDS` is sized for the canton of Geneva |
| `js/seasons.js` | Swiss National Day fireworks preset |

`js/storefronts.js` and `js/geneva-moorings.js` are only used by removed modules, so they go too. With `buildSurroundings` gone, nothing is drawn beyond the edge of the 2.0 x 2.4 km map.

The street widths were European defaults (`WIDTH` in the geodata builder): 6 m for a residential street and 10 m for a primary road. They are now measured (section 5).

## 7. Milestones

Each one can be a GitHub issue.

1. **Done (21 December 2026). Geneva runs locally.** You can ride a bike in the unmodified project.
2. **Done (21 December 2026). Ottawa's ground and streets load.** You start at Laurier and Elgin, street names are right, and there are no console errors.
3. **Done (21 December 2026). The city is recognisable.** Building heights are right, the canal and river sit at different levels, and the drop behind Parliament Hill is there.
4. **Done (21 December 2026). Biking feels right.** Laurier's protected lanes have curbs and posts, and you can ride the canal pathways without getting stuck.
5. **Done (22 December 2026). Landmarks.** Centre Block and the Peace Tower, Château Laurier, the National Arts Centre, the canal locks. Model them yourself or use openly licensed models.
6. **Done (22 December 2026). Ottawa character.** Red brick, OC Transpo buses, winter with a skateable canal, French and English.
7. **Done (22 December 2026). Publish.** GitHub Pages served it at https://etienne-lefebvre.github.io/slop-ottawa/ until the project was renamed on 25 December 2026; now it is at https://etienne-lefebvre.github.io/pedal-ottawa-3d/first/. `.github/workflows/pages.yml` runs the tests and publishes, only when started by hand. Each version sits in a folder of its own (`tools/assemble-site.mjs`): browsers keep files for ten minutes, and old modules mixed with new ones left the loading screen up forever.

The area stays as it is: the user decided not to enlarge it (22 December 2026). For the new ride they changed their mind on 25 December 2026: see "The larger map" in [ENGINE_PLAN.md](ENGINE_PLAN.md).

### Most likely trouble spots

- **The canal locks:** the 4 m grid can't hold them, so `js/ottawa-locks.js` describes the flight by hand (milestone 5).
- **Bridges over the canal:** no longer estimated. They use the federal survey (section 5).
- **Separated bike lanes:** the ones mapped as their own path get a curb and posts. The ones that are only a tag on the street are drawn as painted lanes.
- **Gatineau:** I didn't find open building heights, so this slice stays on the Ottawa side.

## 8. Data credits

| Data | Licence |
|---|---|
| OpenStreetMap | ODbL. Credit "© OpenStreetMap contributors" |
| City of Ottawa buildings, sidewalks and trees | Open Government Licence – City of Ottawa. Use its attribution sentence |
| OC Transpo timetable (GTFS) | Open Government Licence – City of Ottawa. No emblems, no suggestion of endorsement |
| Surface photos (Poly Haven) | CC0. No credit needed, given anyway |
| Climate normals 1991–2020 (Environment and Climate Change Canada) | Twelve monthly means, as listed on Wikipedia |
| HRDEM (Natural Resources Canada) | Open Government Licence – Canada. Confirm on the dataset page |
| Code | MIT. Keep the original notice |

Don't copy models, textures or code from bikenyc. I found no public source or licence for them. Its [credits page](https://bikenyc.netlify.app/credits/) is still a useful list of open asset libraries, such as Poly Haven and ambientCG.

Also useful: [Bike Ottawa Maps](https://github.com/BikeOttawa/bikeottawa-maps) (MIT code) for comfort ratings and winter maintenance, and [Slop Cities](https://github.com/zz85/slop-cities), where you can list the finished project.
