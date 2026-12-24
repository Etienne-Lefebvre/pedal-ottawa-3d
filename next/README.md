# The new ride, in the making

Ottawa on the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes) (MIT, see `LICENSE-boris-bikes`), following `ENGINE_PLAN.md`. The published ride in the folder above is separate and stays as it is.

`src/` holds the files of their engine that had to change, taken from commit `bcf2465`, and the ones written for Ottawa. Everything else comes from an untouched copy in `tools/data/cache/` (not in Git). Nothing of London's map is used.

```sh
git clone https://github.com/terminum-labs/boris-bikes tools/data/cache/boris-bikes && git -C tools/data/cache/boris-bikes checkout bcf2465
(mkdir -p tools/data/cache/three-0.188 && cd tools/data/cache/three-0.188 && npm pack three@0.188.0 && tar xzf three-0.188.0.tgz)
node next/serve.mjs   # http://127.0.0.1:8777/    ?at=x,z,compass starts anywhere
```

## The map

In this order, about 20 seconds in all once the downloads are there. `gather.mjs` reads the data of the current ride (`js/ottawa-geodata.js` and `tools/data/cache/`), the others only its result.

```sh
npm run data:osm                                           # everything from OpenStreetMap; needed once, or to bring the map up to date
node next/tools/gather.mjs                                 # tools/data/cache/next/ottawa.json
.venv/Scripts/python.exe next/tools/build_map.py           # next/data/ground.json, buildings.json, streets.json
node next/tools/ground.mjs                                 # next/data/ground.bin, a smooth surface for every street
.venv/Scripts/python.exe next/tools/picture.py out.png [x0 z0 x1 z1] [pixels a metre]    # look at it from above
```

Metres: x east, z south, origin and axes as in the current ride. Heights are above the street at Laurier and Elgin.

## Checks

One at a time: each opens the ride in a test browser of its own.

```sh
node next/check-imports.mjs   # every file and name that is asked for exists; no browser, one second
node next/check-hills.mjs     # does everything lie on the ground?
node next/check-steep.mjs     # rides down the steepest streets
node next/check-ride.mjs      # is anything in the way on any street?
node next/measure.mjs "" high,medium all    # pictures a second at fixed places
node next/memory.mjs          # what fills the graphics memory
node next/look.mjs <folder> name=x,z,compass name=x,z,height,compass,pitch,fov    # pictures: from the bike, or from anywhere
```

## How it works

- **Heights.** Every height in the game means "above the street at this spot". The ground is added only where something is drawn (`src/land.js`): once for what stands still, every frame for what moves. Shaders take it off again with `landY` where they mean "above the street".
- **Ground.** `src/lay.js` cuts streets and sidewalks into squares as large as the ground allows. `onTop` in `src/land.js` keeps paint above the street. Five layers: street, sidewalk, grass, gravel, asphalt path. `src/edge.js` carries land and river on past the map.
- **Buildings.** `src/buildings.js` is our own. Walls and roofs are the measured ones (`js/building-shapes.js` of the current ride). Every building picks one of the engine's styles from its material, height and seed, all its walls keep the same storeys, and a street that runs into a building gets an archway or a garage door. London's styles stay until step 4.
- **Shops** stand where OpenStreetMap has them and carry their real names. A shop front nobody mapped becomes an office.
- **Road markings** (`src/road/paint.js`) follow from the lanes, signals, stop signs and crosswalks in OpenStreetMap.
- **Two levels.** `src/dip.js`, for step 3. Whoever is on the lower one carries `low`: rider, cars, walls and light all ask for it.
