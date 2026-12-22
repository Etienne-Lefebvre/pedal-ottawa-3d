# Ottawa bike ride in 3D: starter plan

Goal: ride a bike through central Ottawa in the browser, on real streets, real terrain and real building heights. Inspired by [bikenyc](https://bikenyc.netlify.app/).

First slice: 2.0 × 2.4 km covering Elgin, Laurier, the canal, Parliament Hill, the ByWard Market's edge and part of uOttawa.

Written 21 December 2026. Put this file in the root of the repo; it also works as context for a coding assistant.

## Status

| Item | State |
|---|---|
| Ottawa coordinate frame (section 3) | Tested: within 0.1 mm of the pyproj library at 11 points |
| Terrain converter (section 4) | Tested on synthetic data only |
| Building height import (section 5) | Logic tested on a synthetic building only |
| Slop Geneva codebase | Runs unmodified on the project computer (21 December 2026) |
| Ottawa data downloads | Located, **not downloaded or inspected** |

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
npm run serve        # then open http://127.0.0.1:8766/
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

Keep the `geneva-*` file names until Ottawa renders. Renaming them first breaks many imports at once.

## 3. Ottawa coordinate frame

Replace all of `js/geneva-frame.js` with this. The origin is Laurier Avenue West at Elgin Street.

```js
// World frame for Ottawa. 1 unit = 1 m, x = east, z = south, y = height above FRAME.H0.
// Projection: UTM zone 18N on the WGS84 ellipsoid (EPSG:32618).
// The "lv95" names are kept from Slop Geneva so its other modules still import cleanly; here they mean UTM 18N.
const A = 6378137, F = 1 / 298.257223563, K0 = 0.9996, FE = 500000, LON0 = -75;
const N1 = F / (2 - F), N2 = N1 * N1, N3 = N2 * N1, N4 = N3 * N1;
const R = (A / (1 + N1)) * (1 + N2 / 4 + N4 / 64);
const E2 = Math.sqrt(F * (2 - F));
const ALPHA = [N1 / 2 - (2 * N2) / 3 + (5 * N3) / 16, (13 * N2) / 48 - (3 * N3) / 5, (61 * N3) / 240];
const BETA = [N1 / 2 - (2 * N2) / 3 + (37 * N3) / 96, N2 / 48 + N3 / 15, (17 * N3) / 480];
const rad = Math.PI / 180;

export function wgs84ToLv95(lon, lat) {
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

export function lv95ToWgs84(E, N) {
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
  H0: 41, // PLACEHOLDER: set to the lowest height build-ottawa-terrain.mjs prints (the Ottawa River)
  lv95: [444800, 5028900, 446800, 5031300], // [minE, minN, maxE, maxN]: 2.0 x 2.4 km
  terrainCell: 4
};

export const lv95ToWorld = (east, north) => ({ x: east - FRAME.E0, z: FRAME.N0 - north });
export const worldToLv95 = (x, z) => ({ E: FRAME.E0 + x, N: FRAME.N0 - z });
export const lonLatToWorld = (lon, lat) => { const p = wgs84ToLv95(lon, lat); return lv95ToWorld(p.E, p.N); };
export const worldToLonLat = (x, z) => { const p = worldToLv95(x, z); return lv95ToWgs84(p.E, p.N); };

// World bounds [minX, minZ, maxX, maxZ]
export const WORLD_BOUNDS = [
  FRAME.lv95[0] - FRAME.E0, FRAME.N0 - FRAME.lv95[3], FRAME.lv95[2] - FRAME.E0, FRAME.N0 - FRAME.lv95[1]
];
```

Some modules import `js/swiss-projection.js` directly. Replace that whole file with one line:

```js
export { wgs84ToLv95, lv95ToWgs84 } from './geneva-frame.js';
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

Cut and reproject it. The extent is half a cell wider on each side so that pixel centres land exactly on the engine's grid:

```sh
mkdir -p tools/data/cache
gdalwarp -t_srs EPSG:32618 -te 444798 5028898 446802 5031302 -tr 4 4 \
  -r average -ot Float32 -dstnodata -32767 -of ENVI \
  YOUR_DTM.tif tools/data/cache/ottawa_dtm.img
```

Save this as `tools/build-ottawa-terrain.mjs`:

```js
// Converts a raw Float32 grid from gdalwarp (-of ENVI) into the engine's terrain file (format ZTR1).
// usage: node tools/build-ottawa-terrain.mjs tools/data/cache/ottawa_dtm.img
import fs from 'node:fs';
import { FRAME } from '../js/geneva-frame.js';

const src = process.argv[2];
const [minE, minN, maxE, maxN] = FRAME.lv95, cell = FRAME.terrainCell;
const cols = (maxE - minE) / cell + 1, rows = (maxN - minN) / cell + 1;
const raw = fs.readFileSync(src);
if (raw.length !== cols * rows * 4) throw new Error(`expected ${cols} x ${rows} Float32 values, got ${raw.length / 4}`);

const h = new Float32Array(cols * rows);
let lo = Infinity, hi = -Infinity, holes = 0;
for (let i = 0; i < h.length; i++) {
  const v = raw.readFloatLE(i * 4);
  if (!Number.isFinite(v) || v < -100 || v > 1000) { h[i] = NaN; holes++; continue; }
  h[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v);
}
if (!Number.isFinite(lo)) throw new Error('no valid heights in this file');
if (holes) console.warn(`${holes} empty cells filled with the lowest height; check them if they are not water`);

const out = Buffer.alloc(24 + cols * rows * 2);
out.write('ZTR1', 0, 'latin1');
out.writeUInt16LE(cols, 4); out.writeUInt16LE(rows, 6);
out.writeFloatLE(cell, 8);
out.writeFloatLE(minE - FRAME.E0, 12);
out.writeFloatLE(FRAME.N0 - maxN, 16);
out.writeFloatLE(0.01, 20); // centimetres
for (let i = 0; i < h.length; i++) out.writeInt16LE(Math.round(((Number.isNaN(h[i]) ? lo : h[i]) - FRAME.H0) * 100), 24 + i * 2);
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/geneva-terrain.bin', out);
console.log(`${cols} x ${rows}, lowest ${lo.toFixed(2)} m, highest ${hi.toFixed(2)} m (FRAME.H0 is ${FRAME.H0})`);
```

```sh
node tools/build-ottawa-terrain.mjs tools/data/cache/ottawa_dtm.img
```

Set `FRAME.H0` to the lowest height it prints, then run it again.

**Check:** the highest and lowest points should differ by tens of metres. If the range is close to zero, the wrong file or area was used.

## 5. Streets and buildings

### OpenStreetMap

Point the two map queries at Ottawa, then download:

```sh
mkdir -p tools/data/cache
perl -pi -e 's/46\.19226,6\.12021,46\.23603,6\.17306/45.4114,-75.7058,45.4332,-75.6798/g' tools/data/q_geneva*.overpassql
bash tools/overpass.sh tools/data/cache/osm_geneva.json tools/data/q_geneva.overpassql   # same as npm run data:osm
echo '{"elements":[]}' > tools/data/cache/osm_geneva_areas.json
```

The empty areas file skips neighbourhood names for now. The builder stops without it.

### Building heights

1. Download [3D Buildings LOD1](https://open.ottawa.ca/datasets/3c737857fb174e748b51669cde5e5906_0/explore) from Open Ottawa as GeoJSON (longitude/latitude).
2. Save it as `tools/data/cache/ottawa_lod1.geojson`.
3. Open it and find the height field. I couldn't see the field names, so `HEIGHT_FIELD` below is a guess.
4. Check a building you know. If a 10-storey building shows 100 or more, the value is probably elevation above sea level, and you need to subtract the ground height.

In `tools/build-geneva-geodata.mjs`, find `const CELL = 40, grid = new Map();` in the building height section, and add this just above it:

```js
  // Building heights from the City of Ottawa's 3D Buildings LOD1
  {
    const HEIGHT_FIELD = 'HEIGHT'; // GUESS: use the real field name from the file
    const file = path.join(CACHE, 'ottawa_lod1.geojson');
    if (fs.existsSync(file)) for (const f of JSON.parse(fs.readFileSync(file, 'utf8')).features) {
      const height = Number(f.properties?.[HEIGHT_FIELD]);
      if (!(height > 0) || !f.geometry) continue;
      const rings = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((p) => p[0]) : [f.geometry.coordinates[0]];
      for (const ring of rings) {
        const n = ring.length - 1; // the last point repeats the first
        let lon = 0, lat = 0;
        for (let i = 0; i < n; i++) { lon += ring[i][0] / n; lat += ring[i][1] / n; }
        const { x, z } = lonLatToWorld(lon, lat);
        points.push({ x, z, h: height, src: 'ottawa_lod1' });
      }
    }
  }
```

A few lines further down, change the tally to:

```js
const tally = { swissbuildings3d: 0, regbl: 0, ottawa_lod1: 0 };
```

Buildings that already have a height in OpenStreetMap keep it.

### Build

Replace the entries in that file's `LANDMARKS` list with Ottawa names exactly as they appear in OpenStreetMap, or empty the list for now. Then:

```sh
npm run data:geo
```

**Check:** the log should count thousands of roads and buildings, and most heights should come from `ottawa_lod1`. If nearly all buildings are 14 m, the import didn't match.

### Trees (later)

OpenStreetMap's trees are used automatically. The City's [tree inventory](https://ottawa.ca/en/canopy-cover-and-tree-inventory) is better. The builder reads `tools/data/cache/geneva_trees.json` in this shape, with UTM positions:

```json
{ "trees": [{ "E": 445776, "N": 5029957, "height": 9, "crown": 5, "genus": "Acer", "situation": "Trottoir/Zone piétonnière" }] }
```

`situation` marks street trees and must be one of the French values in the builder's `STREET` pattern.

## 6. Remove Geneva from the app

Start with `js/main.js`. These calls build things Ottawa doesn't have. Remove each one, its import, and its later uses, mostly in the update loop near line 900 and in `createDataPanel`:

- `loadCommunes`, `buildSurroundings`, `buildCanton`, `buildCantonGround`
- `buildTrams`, `buildBoats`, `buildMooredBoats`, `buildPlanes`
- `buildJetDeau` (also passed into `createWeather`), `buildFireworks`, `buildRadeFlags`
- `buildPhotomesh`, `buildRoadMarks`
- `streamSwissBuildings`: leave `swissBuildings` as `null`. The app then draws simple extruded buildings from your data.

Then edit:

| File | Change |
|---|---|
| `js/city-config.js` | `spawnPoint` to `lv95ToWorld(445776, 5029957)`, start street to the exact OpenStreetMap name, `CITY_LANDMARKS` to the places in section 3, and the code just after `defaultSpawn` that refers to Geneva landmarks |
| `js/weather.js` | Live feed is a Geneva station. Use a fixed preset first, then Environment Canada |
| `js/cycling.js` | `YELLOW` to white for Ottawa lane markings |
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
| `js/terrain.js` | Stops the whole app if `data/geneva-terrain.bin` is missing |
| `index.html` | Preloads every module by name, so each deleted module needs its line removed. `tests/boot.test.cjs` checks the count (71) |
| `js/photomesh.js` | Helpers used by `city-grid.js`, `buildings.js`, `cycling.js`, `quays.js` and `road-paint.js` |
| `js/transit-data.js` | Loads the Geneva timetable for `tpg-buses.js` (city buses) as well as the trams and boats |
| `js/main.js` | Restores the last saved position from `slopgeneva-player-state`. Rename the key, or a browser that has run Geneva starts Ottawa in the wrong place |
| `js/cameras.js` | Seven scenic views at fixed Swiss coordinates. Keys 8, 9 and 0 in `main.js` select three of them |
| `js/controllers.js` | `HELI_BOUNDS` is sized for the canton of Geneva |
| `js/seasons.js` | Swiss National Day fireworks preset |

`js/storefronts.js` and `js/geneva-moorings.js` are only used by removed modules, so they go too. With `buildSurroundings` gone, nothing is drawn beyond the edge of the 2.0 x 2.4 km map.

Also check the street widths. The defaults (`WIDTH` in the geodata builder) are European: 6 m for a residential street and 10 m for a primary road. Ottawa's are usually wider.

## 7. Milestones

Each one can be a GitHub issue.

1. **Geneva runs locally.** You can ride a bike in the unmodified project.
2. **Ottawa's ground and streets load.** You start at Laurier and Elgin, street names are right, and there are no console errors.
3. **The city is recognisable.** Building heights are right, the canal and river sit at different levels, and the drop behind Parliament Hill is there.
4. **Biking feels right.** Laurier's protected lanes have curbs and posts, and you can ride the canal pathways without getting stuck.
5. **Landmarks.** Centre Block and the Peace Tower, Château Laurier, the National Arts Centre, the canal locks. Model them yourself or use openly licensed models.
6. **Ottawa character.** Red brick, OC Transpo buses, winter with a skateable canal, French and English.
7. **Publish.** It is a static site, so GitHub Pages works.

Decide after milestone 4 whether to enlarge the area.

### Most likely trouble spots

- **The canal locks:** a steep water step on a 4 m grid will probably look wrong and need hand-made geometry.
- **Bridges over the canal:** Geneva used surveyed bridge heights. Ottawa's will be estimated, so check Laurier, Mackenzie King, Plaza and Corktown.
- **Separated bike lanes:** OpenStreetMap may map one as its own path or as a tag on the street. The second kind may not be drawn as a separated lane.
- **Gatineau:** I didn't find open building heights, so this slice stays on the Ottawa side.

## 8. Data credits

| Data | Licence |
|---|---|
| OpenStreetMap | ODbL. Credit "© OpenStreetMap contributors" |
| City of Ottawa buildings and trees | Open Government Licence – City of Ottawa. Use its attribution sentence |
| HRDEM (Natural Resources Canada) | Open Government Licence – Canada. Confirm on the dataset page |
| Code | MIT. Keep the original notice |

Don't copy models, textures or code from bikenyc. I found no public source or licence for them. Its [credits page](https://bikenyc.netlify.app/credits/) is still a useful list of open asset libraries, such as Poly Haven and ambientCG.

Also useful: [Bike Ottawa Maps](https://github.com/BikeOttawa/bikeottawa-maps) (MIT code) for comfort ratings and winter maintenance, and [Slop Cities](https://github.com/zz85/slop-cities), where you can list the finished project.
