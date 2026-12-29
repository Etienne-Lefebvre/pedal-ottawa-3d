# The ride

Ottawa on the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes) (MIT, see `LICENSE-boris-bikes`), following `ENGINE_PLAN.md`. The first ride, in the folder above, is archived (`FIRST_RIDE.md`), but many of its files in `js/` are used here too: where this text says "the current ride", it means those.

`src/` holds the files of their engine that had to change, taken from commit `bcf2465`, and the ones written for Ottawa. Everything else comes from an untouched copy in `tools/data/cache/` (not in Git). Nothing of London's map is used.

```sh
node next/fetch-engine.mjs   # once: fetches the engine and three.js, always the same versions, into tools/data/cache/
node next/serve.mjs          # http://127.0.0.1:8777/    ?at=x,z,compass starts anywhere
```

## The map

The outline is in `js/ottawa-area.js`: about 10 × 8 km, 52 km², as the user drew it. Everything downloads by itself into `tools/data/cache/wide/` (about 700 MB, not in Git).

**From the web**, needed once, or to bring the map up to date:

```sh
npm run data:osm                                                        # everything from OpenStreetMap, in pieces; goes on where it stopped. With a name, only that list: node tools/fetch-wide-osm.mjs bike
node tools/fetch-wide-cycling.mjs                                       # the City's cycling network, what it clears in winter, and the repair stations
.venv/Scripts/python.exe -I tools/fetch-wide-heights.py                 # the federal 1 m survey: ground, roofs and trees
.venv/Scripts/python.exe -I tools/build-wide-ground.py                  # from it the 4 m terrain and the heights of the bridges
.venv/Scripts/python.exe -I tools/fetch-ottawa-heights.py               # the City's building heights
.venv/Scripts/python.exe -I tools/fetch-wide-sidewalks.py               # the City's sidewalks, for street widths
.venv/Scripts/python.exe -I tools/fetch-wide-trees.py                   # the City's trees
node tools/build-border.mjs                      # js/ottawa-border.js: which side of the river is Gatineau, for the street signs
.venv/Scripts/python.exe -I tools/fetch-ottawa-buses.py [YYYY-MM-DD]    # next/data/buses.z, one day of OC Transpo's timetable
.venv/Scripts/python.exe -I tools/fetch-ottawa-trains.py [YYYY-MM-DD]   # next/data/trains.z, the O-Train: tracks, stations and the same day's trains
```

**The build**, in this order, about 12 minutes:

```sh
npm run data:geo                                    # tools/data/cache/wide/ottawa-geodata.js: buildings, streets, trees
node next/tools/gather.mjs                          # tools/data/cache/wide/ottawa.json: what the ride needs of it
node next/tools/power.mjs                           # next/data/power.z: the overhead power lines
.venv/Scripts/python.exe -I tools/deck-profiles.py  # next/tools/deck-profiles.json: the slopes of long bridges, only after new bridges or heights
.venv/Scripts/python.exe next/tools/build_map.py    # ground, houses and streets as shapes, into tools/data/cache/wide/built/
node next/tools/ice.mjs                             # the skateway: middle line, widths, stairs, huts, rinks
node next/tools/ground.mjs                          # a smooth surface for every street, and the bridge decks
node next/tools/split.mjs                           # next/data/: map.z, far.z, ice.js and b/, one file for every 512 m
node next/tools/highway.mjs                         # next/data/highway.z: barriers, walls, frames, signs and lanes of Highway 417
node next/tools/french.mjs                          # next/data/french.json, the French names
.venv/Scripts/python.exe next/tools/picture.py out.png [x0 z0 x1 z1] [pixels a metre]    # look at it from above
```

Metres: x east, z south, origin and axes as in the first ride. Heights are above the street at Laurier and Elgin.

After changing `js/seen-walls.js`, `js/seen-houses.js`, `js/heritage-houses.js` or `js/look.js`, `split.mjs` alone is enough (15 seconds). Whoever hasn't built the map uses `npm run walls` instead: it fetches what `split.mjs` reads (48 MB, `next/fetch-map-data.mjs`), builds into `tools/data/cache/my-map/` and starts the ride on it. `node next/tools/pack-map-data.mjs <folder>` makes that download anew, after every build that changes more than walls. After changing `js/known-walls.js` or one of these tools, run the build again from the step that reads it, then `npm test`.

`OTTAWA_MAP=small` in front of any of these builds the centre alone from the first ride's data (`js/ottawa-geodata.js`), for a quick try. `split.mjs <folder>` writes elsewhere, and `OTTAWA_DATA=<folder> node next/serve.mjs` rides on that map without touching `next/data`.

### Buildings from photographs

`js/seen-walls.js` has one line for every building that somebody looked at: its id, its look in the words of `js/look.js` (which explains them), the photograph and what it is. To add buildings:

```sh
node tools/fetch-wide-photos.mjs                                  # the list of KartaView's street photos, into tools/data/cache/wide/
node tools/show-buildings.mjs <folder> <ids or a corner of the map>   # fetches the photos that show a building, and lays them on sheets with its outline drawn in
node next/tools/split.mjs && node --test tests/seen-walls.test.mjs
```

- KartaView says where a photo was taken but often not which way it looks. `tools/photo-rides.py` finds that by comparing the skyline with the federal survey, one ride at a time.
- `js/heritage-houses.js` has the houses of the City's Heritage Register: walls, porch, paint and gable. `node tools/heritage-register.mjs <OpenStreetMap id>` prints an entry with the address of its photograph; without an id it fetches all entries and finds their buildings.
- `js/heritage-roofs.js` has the kind of roof, dormers and bays the register names. `tools/register-roofs.mjs` fits such a roof to the federal survey, and leaves the old one where the two don't agree. A change needs a full build.
- `tools/fronts.mjs` finds the front of every building: the side towards the street of its address, or towards the nearest street if it has none. Doors, porches and gables go there.
- `js/newer-buildings.js` has heights of buildings the federal survey missed or saw half-built, and what is assumed for the rest. It needs a full build. `RISEN` there has buildings OpenStreetMap still calls building sites, though a photograph shows them standing. `OUTLINES` there gives an outline the corner OpenStreetMap leaves out, and `LODGERS` in `js/churches.js` lists the churches that only have rooms in another building. `tools/clear-heights.mjs` frees sheds and houses of the height of a tree or tower over them, and `liftEaves` in `js/building-shapes.js` gives a roof eaves that the survey let come down to the ground. `tools/missing-blocks.mjs` adds the towers and wings the fitted shapes lack, where the federal survey has them; `LEAVE` in `js/newer-buildings.js` lists the buildings it must not touch. `js/more-churches.js` has the churches outside the centre; they need none.
- `js/seen-houses.js` has the surface and colour of ordinary houses. `tools/house-photos.mjs`, `tools/photo-houses.py` and `tools/house-sheets.py` cut their fronts out of the photos and lay them on sheets.
- `next/tools/houses.mjs` gives a house without a photo the wall of the one it's built against or, as an assumption, that of a photographed one nearby.
- `node tools/photo-credits.mjs` writes `tools/data/building-photos.md`, the photographs from Wikimedia Commons and Fotoshi with their authors and licences.
- Sites of sellers and builders may only be looked at. Leave a site alone that refuses programs, never keep its pictures in the project, and don't use captures of Google Street View, wherever they turn up. The photographs the City took of Sandy Hill (file names with PRE) are such captures.

### Files of the first ride

The new ride and its tools read these in `js/`. Never delete one while clearing out what only the first ride needs:

- **The map:** `ottawa-area.js`, `ottawa-frame.js`, `ottawa-locks.js`, `terrain.js`, `terrain-grid.js`, `street-names.js`, `building-shapes.js`, `known-walls.js`, `wall-colours.js`.
- **Buildings from photographs:** `look.js`, `seen-walls.js`, `seen-houses.js`, `heritage-houses.js`, `newer-buildings.js`, `more-churches.js` (made for this ride).
- **Models:** `churches.js` and every `landmark-*.js`, with what those import.
- **Time:** `sun.js`, `winter.js`, `phenology.js`.

`node next/check-imports.mjs` finds a missing one.

## Checks

Each opens the ride in a test browser of its own. Only one runs at a time: a second one waits by itself (`next/open.mjs`). In a second copy of the project (`git worktree`), set `OTTAWA_CACHE` to the first copy's `tools/data/cache`.

```sh
node next/check-imports.mjs   # every file and name that is asked for exists; no browser, one second
node next/check-steps.mjs     # where does the slope of a street change suddenly, and does a wall stand across a lane? No browser, some seconds: run it after every build of the map
node next/check-hills.mjs     # does everything lie on the ground? One block in six; check-hills.mjs 1 takes all of them
node next/check-steep.mjs     # rides down the steepest streets
node next/check-ride.mjs      # is anything in the way on any street? 5 minutes
node next/check-bridges.mjs   # rides over and under every bridge
node next/check-paths.mjs     # rides every path in both directions, 450 km: about 2 minutes. tests/next-paths.test.mjs does it without a browser, but knows no buildings
node next/tools/edges.mjs     # steps where a path meets the edge of a bridge, and walls of bridges in a street below. No browser, 3 seconds; tests/next-gates.test.mjs runs it too
node next/check-buses.mjs     # finds a way for every bus of the timetable and drives four places for 160 seconds
node next/check-highway.mjs   # the traffic of Highway 417 at a few places: does it flow, does anybody drive into another, get stuck or jump? 2 minutes
node next/check-skate.mjs     # skates the canal both ways, uses every stair, and watches the other skaters
node next/check-game.mjs      # finds and photographs every sight, rides every delivery
node next/measure.mjs "" high,medium,low all    # pictures a second at fixed places
node next/sound.mjs <folder> [scene …]          # records rides as .wav files, and says how loud the bike, the motors and the town are
node next/memory.mjs          # what fills the graphics memory
node next/load-profile.mjs    # what the time goes into while the ride loads
node next/check-start.mjs     # starts that fail: pretends to be an iPhone, takes the graphics card away again and again, and checks what the page does
node next/stream-check.mjs    # rides fast through the city: does a picture ever wait for a block?
node next/look.mjs <folder> name=x,z,compass name=x,z,height,compass,pitch,fov    # pictures: from the bike, or from anywhere
```

## Publishing

```sh
node next/build.mjs <folder>          # one small program and its zipped data, 24 MB, for any web host
node next/check-site.mjs <folder>     # opens the folder as a stranger's browser would: missing files, errors, size, time until the ride begins (--line=25: on a line of 25 Mbit/s)
node next/serve.mjs 8780 <folder>     # looks at it at http://127.0.0.1:8780/
```

`node tools/assemble-site.mjs <folder>` puts the whole site together: this ride as the start page for every device, the archived one at `first/`, taken from the Git tag `first-ride`, and at `next/` a page that passes visitors of the old test address on. The workflow Pages does the same.

`build.mjs` lists the engine's own data that travels along. If something new is needed, `check-site.mjs` says which file is missing.

## How it works

- **The city comes in blocks** of 512 m. `data/map.z` holds what the game needs everywhere from the first moment: streets, crossings, water, bridges, trees and the heights of the ground. `src/blocks.js` fetches the files in `data/b/` for what lies round the rider, builds them in small steps between two pictures and takes the shapes down again far behind. What the game's rules need (walls, lamps, curbs, parked cars) is added once and stays. `src/far.js` draws the city beyond as plain blocks from `data/far.z`.
  - Whatever builds something for a block is a generator with a `yield` every millisecond or so. A module that needs to know about every block registers with `blocks.tell(fn)`.
  - In the checks, `LDN.whole()` builds every block once, `LDN.around(x, z, r)` those near a point. With `?keep` in the address, shapes keep their numbers in memory after they went to the graphics card.
  - `src/data.js` reads the `.z` files, `tools/ldn.mjs` writes them: a JSON head and lists of numbers.
- **The lighter start** (`src/gentle.js`) is for browsers that give a page little memory. iPhones and iPads get it from the first time, other devices after starts that failed: phones after one, computers after two. `by(usual, light, lightest)` picks a value by level, and `?gentle=0`, `1` or `2` in the address forces one.
  - Every step of the start is noted in the browser (`localStorage`, `pedal-ottawa-start`). A note that is still open the next time means that the page was stopped there: the ride then starts one level lighter, for a month. After the lightest, the page says where it stopped instead of trying for ever (`tooMuch` in `src/sorry.js`).
  - Values that are the same all over a triangle (`flat` in the shaders) come from its first corner (`WEBGL_provoking_vertex` in `src/main.js`), because Safari can lose the graphics card otherwise. So all three corners must carry the same value.
- **Heights.** Every height in the game means "above the street at this spot". The ground is added only where something is drawn (`src/land.js`): once for what stands still, every frame for what moves. Shaders take it off again with `landY` where they mean "above the street".
- **Ground.** `src/lay.js` cuts streets and sidewalks into squares as large as the ground allows. `onTop` in `src/land.js` keeps paint above the street. Five layers: street, sidewalk, grass, gravel, asphalt path. `src/edge.js` carries land and river on past the map.
- **Buildings.** `src/buildings.js` is our own. Walls and roofs are the measured ones (`js/building-shapes.js`). All walls of a building keep the same storeys, and a street that runs into a building gets an archway or a garage door. Colour, storeys, shops and glass come from `js/seen-walls.js` where a photograph was looked at, then from `js/known-walls.js` (183 researched buildings), then from `js/heritage-houses.js`, `js/seen-houses.js` and `next/tools/houses.mjs` for houses, and from `js/wall-colours.js` for the rest.
- **Styles.** `src/facade/styles/` has ten for Ottawa: `redbrick_house`, `garage`, `walkup`, `main_street`, `stone_block`, `precast`, `balcony_tower`, `condo`, `glass_tower`, `court`. An eleventh, `seen`, draws whatever a line of `js/seen-walls.js` says. Each file says what it fits (`fits`), draws the wall (`layout`) and adds mouldings near you (`dress`), as in the engine's `docs/FACADES.md`. New here: `solids`, plain boxes for ribs, slabs, balconies, porches and cornices. `src/boxes.js` draws all of them from one small table, the big ones as far as you can see and the small ones only nearby. `room` in a block's file keeps porches off paths and sidewalks.
- **Shops** stand where OpenStreetMap has them and carry their real names. A shop front nobody mapped becomes an office.
- **Road markings** (`src/road/paint.js`) follow from the lanes, signals, stop signs and crosswalks in OpenStreetMap.
- **Two levels.** `src/deck.js`: `map.z` holds the height of every bridge, on the same grid as the ground. Whatever moves carries `up`, 0 for the ground and more for a bridge, and `land(x, z, up)` and the walls ask for it. `src/deck-shapes.js` builds slabs, railings and piers. Where the piers stand is a guess (`make_piers` in `tools/build_map.py`), and so is the railing. The survey leaves bridges out of its ground, so near one the ground can be too low. Three tables in `build_map.py` put that right with heights from the survey's surface: `HIGH` and `DECKS` for bridges, and `RAISED_STREETS` for streets that go on at the height of a bridge, on solid ground between walls: to the next bridge, or down to where the ground meets them (`cut` splits them there, and `RAMPS` in `js/underpass.js` keeps the ground beside them as it is). `trees` lets the City's trees stand on such a street. `LANES` moves single points of a path whose mapped line runs into something. What is still left of a step at a bridge's edge, up to 1.2 m, `tools/gates.mjs` spreads over 6 m on both sides, at the end of `ground.mjs`.
- **Bike lanes.** `bike` in `map.z` says for every street piece how wide the lanes are on each side and which way they go. `span(e)` in `src/streets.js` is what they leave to the cars: traffic, parking and paint use it. `src/road/cycling.js` paints the lanes, the yellow line on the pathways and the green at junctions, and sets what protects a lane: a precast curb where the City calls it segregated, a raised track where it calls it a cycle track. `tools/bike-facts.mjs` reads all this from OpenStreetMap and the City. Before anything else the map build moves their lines (`next/tools/pathways.py`): a path's to the middle of its asphalt in the City's outlines, a lane's to half its width from the curb. It writes the moved lines to `built/lines.json`; `tools/moved.mjs` gives them to the other tools, and `path-rider.mjs` rides them. `tests/next-lanes.test.mjs` checks the result.
- **Along the pathways.** `tools/roadside.py` sorts the railings, fences, walls and hedges (`KINDS`) and the lamps by their form (`LAMPS`), and moves the canal's railing to the edge of its wall. `src/road/fences.js` draws them, and the snow on the paths that nobody clears (`snowed`). `src/trails.js` holds the pathways as lines that people and other cyclists follow.
- **Bridges.** The deck, its curbs and its railing are drawn by `src/deck-shapes.js`, after one line per bridge in `src/bridge-looks.js`. A bridge without a line gets `PLAIN`: girders, round columns and a railing of bars. Changing any of this needs no build of the map.
  - `src/bridges.js` holds the models of the known bridges: trusses, arches, girders, piers, lamps. They are drawn with `src/bridge-kit.js`, in metres along the bridge (`s`), to its right (`t`) and up. A deck whose line has an `id` gets no columns from `src/deck.js`: its model brings them, with their walls.
  - Railings one sees through are sheets with a pattern (`src/railing.js`), and so are the laced bars of trusses (the kind `lace` in `src/sights.js`).
  - `tools/deck-profiles.py` writes `tools/deck-profiles.json`, the slopes of long bridges. `build_map.py` reads it.
  - `tests/next-bridges.test.mjs`: every line has its own deck, no pier stands in a street below, and nothing hangs into a lane above.
- **Highway 417.** It isn't part of the streets' network, so no route, delivery or landing leads there. `tools/highway.py`, which `build_map.py` calls, works it out: lanes, ramps, barriers, walls, frames, signs, masts and the lines nobody rides across. `tools/highway.mjs` packs it into `data/highway.z`.
  - Every carriageway and ramp is a `Road`: a point every metre, and across it offsets in metres to the right (`bar` the barrier in the middle, `yellow`, `white`, `paved`). A bridge starts 7 m before the real one, further out where a lower street runs so close that the ground's grid of 4 m can't hold both (`beneath`). Where such a street goes on beside the lanes they stand on a wall: a deck that is `closed` below (`walled`, `DROP`). Elsewhere `ground.mjs` lets the ground fall evenly between the highway and a street (`beside`).
  - `tools/build-wide-ground.py` (`banks`) puts the bank back that the survey took for a bridge.
  - `src/highway.js` draws what stands beside and above the lanes, block by block; `src/road/paint.js` (`highway`) the lines. `highMat` in `src/road/shade.js` is its asphalt, `src/pavement.js` says where that lies on the ground.
  - `src/freeway.js` is its traffic, within 430 m of the rider. A car on a ramp becomes one of `src/traffic.js` at the street (`put`) and the other way round (`wants`, `take`). Those near a street are `guests`: `settle` treats them like the cars there.
- **Trees.** 160,000 of them, six bytes each (`src/treelist.js`). Where no list has them, `tools/find-trees.mjs` finds their crowns in the federal laser survey.
- **Two landings.** `LDN.go(x, z, yaw, true)` and a jump on the map land on a pathway if it's closer than the street. `next/look.mjs` does it with a 4th number behind the compass.
- **Stairs and rails** are in `src/road/ways.js`.
- **Sports, play and small things.** `tools/fields.py` places courts, playgrounds, open roofs and everything in `details` (`gather.mjs`, from the list `q_details`); `src/road/play.js` and `src/road/things.js` draw them. `tools/monuments.mjs` says which monuments are drawn, and as what.
- **Tunnels with a hollow, raised tracks, footbridges.** `js/underpass.js` describes, in plain numbers, places where the ground lies on two levels close together: `UNDERPASSES` (the tunnel at uOttawa station with its winding ramp), `BASES` (Pimisi's tracks above the passage), `FOOTBRIDGES` (heights of a deck whose railings belong to a model) and `MOUNDS` (raised ground the survey's bare earth leaves out). `tools/underpass.py` brings them into the map: a change there needs the build from `gather.mjs` on. `tests/next-underpass.test.mjs` rides through.
- **O-Train stations.** `js/landmark-stations.js` has nine, drawn with `js/station-kit.js` in each station's own axes (along the tracks and across them); uOttawa is in `js/landmark-uottawa-station.js`. Their roofs are folded sheets fitted to the federal survey: `tools/station-outlines.py` has the outlines and folds, `tools/station-roofs.py` writes `js/station-roofs.js` in some seconds. `tests/next-stations.test.mjs` checks heights and the paths below and through them.
- **The O-Train** is in `src/trains.js`, its two trains in `src/train-cars.js`. A train is where the timetable has it at this minute. Nobody can ride onto the tracks.
- **Power lines** are in `src/wires.js`.
- **People** are listed in `src/people/cast.js`. Above 17 °C (`castFor`) others are out than on cool days. `tools/people.mjs` makes those in summer clothes from their descriptions in `tools/people/`.
- **Docks, boats, floodlights, masts and chimneys** are in `src/road/docks.js`, the Centennial Flame in `src/road/flame.js`. Both belong to the small things.
- **Patios** are the things of the kind `patio` in the map: `gather.mjs` places them where OpenStreetMap has outdoor seating, and `build_map.py` drops those without room. `patioTime` in `src/props.js` puts them away for the winter.
- **Traffic lights** are in `src/props.js` (`arms`, `signals`, `walking`) with the models `traffic_light`, `signal_arm` and `signal_head`. `src/name-signs.js` hangs the street names on the poles.
- **Buses.** `src/buses.js` reads `data/buses.z`, finds a way over the streets from stop to stop and puts a bus where the timetable has one at that moment (`src/clock.js`). `src/traffic.js` drives it like a car and pulls it in to the curb.
- **Parked cars.** `tools/parking.py` lays the stalls into the parking lots and the rows beside the streets where OpenStreetMap has parking. `src/parking.js` fills them.
- **Shop floors.** A building has one floor level, but `level` in `src/buildings.js` starts each front with shops level with its own sidewalk.
- **Landmarks.** `src/sights.js` puts the models of the current ride (`js/landmark-*.js`) on the map: `LANDMARK_MODELS`, which it shares with the first ride, and `MORE_LANDMARKS`, its own outside the centre. A new one needs a line there, its height and box in `tests/more-landmarks.test.mjs`, its photographs in `tools/data/landmark-photos.md` and a build from `gather.mjs` on. `hide` in a block's file names the plain buildings that give way: 1 keeps their walls as barriers, 2 leaves that to the model. Sizes on a model's corners (`aD`) are plain numbers: three.js turns them into half floats itself.
- **Churches.** `src/churches.js` builds them with `js/churches.js` of the current ride: measured towers, windows between buttresses, roofs of slate or copper. `gather.mjs` puts their walls and the distance to the street into the map.
- **Seasons.** `src/season.js` turns the day of the year into sun, moon, snow, ice, straw and leaves, with the plain-number files of the current ride (`js/sun.js`, `js/winter.js`, `js/phenology.js`). `season.show()` puts all of it into the shaders. The snow itself is in `src/light/`: a material with `NO_SNOW` in its `defines` stays bare.
- **The canal and its ice.** `src/canal.js` has the water's middle line and edge in plain numbers from `data/ice.js` (written by `tools/ice.mjs`), `src/ice.js` where one can skate, with stairs, huts and rinks. `src/skateway.js` draws it, `src/skating.js` is you on skates, `skater` and `glide` in `src/people.js` are the others.
- **The game.** `src/game.js` finds the way, runs deliveries and the camera. `src/sightlist.js` has the sights: every text needs both languages and a source in `src`. `src/jobs.js` has the deliveries, `src/goods.js` the models on the front rack. `tests/next-game.test.mjs` checks them.
- **Shop windows.** The rooms, goods and bills behind and on the glass are one sheet of pictures, `data/shops.webp`: the engine's, with a row of Bank Street in place of the London street that the glass mirrored, and the British bills drawn anew in both languages (`tools/shopsheet.py`; it says which pictures it needs).
- **Two languages.** `src/lang.js`: `tr('Map', 'Carte')` for a text, `named(o)` for something with `name` and `fr`, `place(n)` for a street or district (`data/french.json`, written by `tools/french.mjs`). New text needs both.
- **The display** is `src/ui.js`. Its style is the engine's `src/style.css`, with our colours and additions in `src/ottawa.css`.
- **Street names on the maps** are placed by `src/map-names.js` and drawn by `src/ui.js`. A street's pieces are joined into rows, and a name keeps to fixed places on its row, so it moves with the map. Main streets choose first; `LEAST` says from which scale on the smaller ones show. The round map uses the same code with short names (`core`). `tests/next-map-names.test.mjs` checks that names lie on their streets and not on each other.
- **Sound.** Every sound is worked out in code (`src/sound/cook.js`). `src/sound/ears.js` decides what is heard and how loud: the bike first (tyres, chain, the clicks of the freewheel), then at most three motors nearby and two other things. Single sounds, such as a bird or a horn, share one pause, so they never pile up. What the bike does grows louder with the speed but hardly higher, and has nothing deep in it: that is what an engine does. `tests/next-sound.test.mjs` checks this.
- **Under a terrace** the ground is drawn lower than the game thinks (`dip` in `src/land.js`), so that no grass comes out through the arches.
