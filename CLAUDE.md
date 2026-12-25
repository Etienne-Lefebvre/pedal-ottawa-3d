# Slop Ottawa

A 3D bike ride through central Ottawa in the browser, ported from [Slop Geneva](https://github.com/emmanpi/slop-geneva) (MIT).
`OTTAWA_PORT.md` holds the plan, data sources and starter code. If the code disagrees with it, trust the code, tell the user, and update the plan.

## Current scope

Milestones 1 to 7 are done, which completes the plan: Geneva ran unmodified, then Ottawa's terrain, streets and buildings loaded and you can ride from Laurier and Elgin. Milestone 3 added real street widths, bridge heights, a clean map edge and plazas. Milestone 4 added protected bike lanes, lane markings, rideable pathways and level bridge decks. Milestone 5 added the landmarks: Centre Block, Château Laurier, National Arts Centre and Ottawa Locks. Milestone 6 added red brick, OC Transpo buses, winter with a skateable canal, and English and French. Milestone 7 published the ride at https://etienne-lefebvre.github.io/slop-ottawa/ (22 December 2026). The user decided not to enlarge the map. After that, at the user's request, buildings got their real shape and churches their towers (22 December 2026). Then, also at the user's request, the endless loading screen was fixed, the towers got walls of their own, and the landmarks got more detail (23 December 2026). The buildings on Elgin were then corrected with photographs, and after that those on Bank and Lisgar, with City Hall as a new landmark. Then the ride was made lighter, with a quality setting (23 December 2026). On 23 December 2026 the user approved a pilot to bring the look closer to [Toronto Explorer](https://toronto-explorer.vercel.app/), only around Elgin and Laurier: see "The pilot" below. The same day they approved extending that look along Elgin, in two parts: see "Along Elgin". On 24 December 2026 they approved batch 3, the sky and the daylight, in two parts: see "The sky". The same day they approved batch 4, trees and grass, in two parts: see "Trees and grass". Nothing else is planned: ask the user before starting anything new. On 24 December 2026 the user approved `ENGINE_PLAN.md`: a new ride on the engine of Boris Bikes, beside the current one. It is on the branch `next` in `next/` (see `next/README.md`). Steps 1 and 2 are confirmed. Steps 3 to 10 were built in the night of 24 December 2026, while the user was away: they had approved building on without waiting, an agent's review in their place, and pushing the branch `next`. On 25 December 2026 the user had `next` merged into `main` and the new ride published at a test address, https://etienne-lefebvre.github.io/slop-ottawa/next/, which nothing links to. The start page still opens the first ride. The user hasn't said yet whether steps 3 to 9 look right, nor whether computers should get the new ride.

Checkpoints, all confirmed by the user:

1. [x] Geneva runs locally; the user rides around and confirms. (Confirmed 21 December 2026.)
2. [x] The user approves the list of files to change or delete, including resetting the Git history.
3. [x] Ottawa frame, terrain and street data built. The user chose the federal survey for building heights.
4. [x] Geneva-only features removed, no console errors. The user tested Ottawa in the browser. (Confirmed 21 December 2026.)
5. [x] Milestone 3 tested by the user in the browser. (Confirmed 21 December 2026.)
6. [x] Milestone 4 tested by the user in the browser. (Confirmed 21 December 2026.)
7. [x] Milestone 5 tested by the user in the browser. (Confirmed 22 December 2026.)
8. [x] Milestone 6 tested by the user in the browser. (Confirmed 22 December 2026.)
9. [x] Milestone 7: the published site tested by the user. (Confirmed 22 December 2026.)
10. [x] Building shapes and churches tested by the user in the browser. (Confirmed 22 December 2026.)
11. [x] Building walls tested by the user in the browser: "good enough", but some buildings are still wrong. The user didn't say which, so ask before changing any. The message when the page can't start was only checked by Claude. (Confirmed and published 22 December 2026.)
12. [x] Landmark details: the user asked to publish them once the Bytown Museum and the lock office were stone. (Published 23 December 2026.)
13. [x] Buildings on Elgin, corrected with photographs from Wikimedia Commons: the user asked to publish them. 33 of the 88 have no photograph and are still a guess: `OTTAWA_PORT.md` lists them. Don't use Google Street View: its terms don't allow it. (Published 23 December 2026.)
14. [x] City Hall, with the Heritage Building and the glass bridge, tested by the user. (Confirmed and published 23 December 2026.)
15. [ ] Buildings on Bank and Lisgar: published with City Hall on 23 December 2026, but the user hasn't said yet whether they look right. Almost nothing on Lisgar west of Kent has a photograph: `OTTAWA_PORT.md` lists what is still a guess.
16. [x] A lighter ride, with a quality setting, and the fix for the huge flat shapes on phones (WebGL, below): works on the user's Android phone. The friend's iPhone still fails: see 19. (Confirmed and published 23 December 2026.)
17. [x] Phone layout: joystick at the right, smaller bars, menus that fit. (Confirmed by the user on the phone and published 23 December 2026.)
18. [x] Black flicker on the phone, gone since the resolution changes before the frame is drawn. (Confirmed by the user on the phone and published 23 December 2026.)
19. [ ] iPhone: the display was lost on a friend's iPhone 15 Pro. WebGL first and a second try with the other way to draw are published (23 December 2026). Waiting for the friend to try again: if it still fails, the message now says which way stopped and when.
20. [x] Batch 1 of the pilot: photos on the ground and the walls around Elgin and Laurier, and Canada Post's letterboxes. Tested by the user on the computer, not on a phone yet. (Confirmed and published 23 December 2026.)
21. [x] Batch 2 of the pilot: windows, reflections, wet streets and night light. The user says the corner looks right; not tried on a phone yet. (Confirmed and published 23 December 2026.)
22. [x] Along Elgin, part 1 (Laurier to Gladstone): tested by the user. (Confirmed and published 24 December 2026.)
23. [x] Along Elgin, part 2 (Gladstone to Highway 417, and north to Wellington): tested by the user on the computer, not on a phone yet. (Confirmed and published 24 December 2026.) After that, at the user's request, the Court House got an office behind its glass instead of shop shelves (published with the sky, 24 December 2026).
24. [x] The sky, part 1 (clouds, sky colours, sun disc, rain, fog and snow): tested by the user on the computer, not on a phone yet. (Confirmed and published 24 December 2026.)
25. [x] The sky, part 2 (real sun by season and hour, Golden Hour two hours before sunset as the user chose, Blue Hour, moon and stars, cloud shadows): tested by the user on the computer, not on a phone yet. (Confirmed and published 24 December 2026.) That completes batch 3.
26. [x] Trees and grass, part 1 (the trees): the user says they look right; not tried on a phone yet. (Confirmed and published 24 December 2026.)
27. [x] Trees and grass, part 2 (the lawns and the blades of grass): the user says the lawns look right; not tried on a phone yet. (Confirmed and published 25 December 2026.) That completes batch 4.
28. [x] The proof of `ENGINE_PLAN.md` (London on Ottawa's hills, a bridge, speed): tested by the user, who approved step 2 (24 December 2026).
29. [x] Step 2 of `ENGINE_PLAN.md`, Ottawa's map on the new engine: tested by the user ("the map works", 24 December 2026).
30. [ ] Steps 3 to 6 of `ENGINE_PLAN.md` (bridges, canal, bike lanes and markings; walls; landmarks and churches; street life with buses and parked cars): built on 24 December 2026, reviewed by an agent, waiting for the user to look at them.
31. [ ] Steps 7 to 9 (sky and seasons, skating, menus and game in both languages): built on 24 December 2026, reviewed by an agent, waiting for the user to look at them.
32. [ ] Step 10: the test address is published (`test`, 25 December 2026) and opens without errors on the real site. The user says it works well on their Android phone (25 December 2026); no iPhone has tried it. Both rides (`both`, computers get the new one) wait for the user's decision.

## The pilot

Batches: 0 the checks (done), 1 photo textures for the ground and the walls (done: confirmed by the user on the computer and published, 23 December 2026), 2 windows, reflections and night light (done: confirmed and published, 23 December 2026). That completes the pilot. `OTTAWA_PORT.md` has the later batches. For each batch:

1. Write a one-page plan: what changes, what must not change, the speed limit. The user approves it before anything looks different.
2. Build it locally, in small commits.
3. Run `npm test`, `npm run check:objects` and `npm run check:speed`, one after the other.
4. Take the pictures again: `npm run views -- after`, the same with `--phone`, then `npm run views -- --compare=before,after`. The same code differs by up to about 4 % (leaves, clouds). More than that in a picture outside the pilot area is a mistake, unless the plan says so. The clouds drift from the moment the ride opens, so compare two folders taken with the same `--spots` and `--lights`. For the published version, serve a worktree of it (`node tools/serve.mjs 8799 <folder>`) and pass `--url=`: then nothing but the change differs (1 % at most).
5. The user looks at the pictures and rides. Fix it or drop it.
6. Push and publish only when the user says so.

Use free textures (CC0) and credit them. Don't copy Toronto Explorer's code or images: no licence was found.

### Along Elgin

Approved on 23 December 2026: the look follows Elgin as a strip, 60 m on each side of the street and fading out by 90 m. Part 1 goes south to Gladstone, part 2 on to Highway 417 and north to Wellington, with a circle around Confederation Square, where Elgin splits in two. The corner, the landmarks' own walls and everything off Elgin stay as they are, and so do the speed limits.

### The sky

Approved on 24 December 2026, on the whole map. Part 1: clouds with real shapes, cleaner sky colours, a sun disc, and a sky of its own for rain, fog and snow. Part 2: the sun where it really stands for the season and the hour, a blue hour with the sun below the horizon, moon and stars, and cloud shadows if the speed allows it. The user picked Golden Hour two hours before sunset, from pictures of one and of two. The new sky may cost no more than the old one, and the speed limits stay. Every picture changes, so step 4 above can't be used: check that only the sky and the light differ.

### Trees and grass

Approved on 24 December 2026, on the whole map. Part 1: the City's real trees with their height and species, eight shapes instead of three, finer leaves and bark from free photos, no tree on a street's lanes. Part 2: lawns with a photo's grain and a calmer green, and blades of grass near you on High and Medium, the first thing to drop if they cost too much. Trees and grass may cost no more than now, also in Confederation Park (High 15.2 ms, Low 6.8 ms), and the memory limits stay. The lamp posts on lanes wait for batch 5.

## Commands

Run these in Git Bash, not PowerShell or cmd. From those, `bash` is Windows' WSL launcher, which has no usable Linux here.

```sh
npm run serve    # http://127.0.0.1:8766/ (static files, no build step, no npm install needed)
npm test         # node --test
bash tools/overpass.sh tools/data/cache/osm_geneva.json tools/data/q_ottawa.overpassql   # data:osm runs this, then the shops (q_shops), the winter features (q_winter), the 3D parts (q_parts) and the letterboxes (q_post)

# Data, in this order. Everything downloads by itself into tools/data/cache/ (not in Git)
python -m venv .venv && .venv/Scripts/python.exe -m pip install -r tools/requirements.txt   # once
.venv/Scripts/python.exe -I tools/fetch-ottawa-terrain.py && npm run data:terrain           # data/ottawa-terrain.bin
.venv/Scripts/python.exe -I tools/fetch-ottawa-heights.py                                   # City building heights
.venv/Scripts/python.exe -I tools/fetch-ottawa-roofs.py                                     # federal 1 m roof heights
.venv/Scripts/python.exe -I tools/fetch-ottawa-sidewalks.py                                 # City sidewalks, for street widths
.venv/Scripts/python.exe -I tools/fetch-ottawa-decks.py                                     # federal bridge deck heights
.venv/Scripts/python.exe -I tools/fetch-ottawa-trees.py                                     # the City's trees
npm run data:geo                                                                            # js/ottawa-geodata.js
.venv/Scripts/python.exe -I tools/fetch-textures.py                                         # data/textures/, photos of surfaces from Poly Haven
.venv/Scripts/python.exe -I tools/fetch-tree-photos.py                                      # data/textures/, leaves and bark from ambientCG
.venv/Scripts/python.exe -I tools/fetch-grass-photo.py                                      # data/textures/, grass from ambientCG
.venv/Scripts/python.exe -I tools/fetch-ottawa-buses.py [YYYY-MM-DD]                        # js/ottawa-buses.js, one day of OC Transpo's timetable
```

- The three checks and the pictures open the ride by themselves, without a server (`tools/open-ride.mjs`). Never run two at once. Pictures go to `screenshots/`, which Git ignores: `before` is the look before the pilot, `batch1` and `batch2` the look after each batch. The pictures without people are also how a mistake far from the corner shows: compare every light.
- `tools/known-objects.json` lists 325 things that were already wrong or are false alarms. A fix takes them off the list with `--accept`. `tools/speed-limits.json` belongs to the user's computer.
- Tests: `overpass.test.mjs` always fails on Windows, because its fake `curl` never runs there. The script itself works. Everything else passes.
- To check for console errors without a person, open the app in headless Chrome with Playwright (`npm install`, then `channel: 'chrome'`). `window.__slopottawa` has `ready`, `teleport(key)`, `mode(id)`, `weather(id)`, `camera(id)`, `quality(id)` and `skate()`. `?perf=1` measures the frames. Measure at the user's 2560 × 1440, not in a small window.
- `npm run serve` (`tools/serve.mjs`) has the browser ask again for every file. Don't go back to `python -m http.server`: browsers then reuse old modules among new ones, and the page says "Ottawa couldn’t open this time" (23 December 2026). The checks read the files from disk, so they don't see such mistakes: open the local address too before the user does.
- `core.autocrlf` is off for this repo, because CRLF line endings break the bash scripts. Set it again after a fresh clone.

- History starts at Slop Geneva commit `94f8819` without its Swiss data. `git diff 60d88f2` shows everything changed for Ottawa.

## The new ride (`next/`)

- `next/README.md` has its commands, checks and how each part works. `node next/serve.mjs` shows it at http://127.0.0.1:8777/. It needs two untouched copies in `tools/data/cache/` (engine and three.js): `node next/fetch-engine.mjs` gets them.
- `next/src/` holds only the files that differ from the engine. Never change the copy in the cache: copy a file into `next/src/` first. Their lines are very long: read them with `fold -s -w 240`.
- After changing `js/ottawa-geodata.js`, `js/known-walls.js` or the map tools, run the four commands under "The map" there. `tests/next-map.test.mjs` then checks the result, with all 183 researched buildings.
- Heights in the game's logic mean "above the street here". Add the ground (`land(x, z)`) once, where something is drawn, never in the logic.
- There are two levels: `up` is 1 on a bridge, 0 below. Whatever moves carries it, and `land(x, z, up)`, walls and streets ask for it.
- Much comes from the first ride's own files in `js/`, read as they are: landmarks, churches, researched walls, buses, sun, winter and tree years. A change there changes both rides.
- Every text needs English and French (`tr(en, fr)` in `src/lang.js`). A sight's text may say only what its source says (`src/sightlist.js`).
- In a second copy of the project (`git worktree`), set `OTTAWA_CACHE` to the first copy's `tools/data/cache`. Only one test browser runs at a time: a second one waits (`next/open.mjs`).
- What still isn't right in the new ride is listed under "Repairs after the reviews" in `ENGINE_PLAN.md`.
- A new data file of the engine must be let through in `next/build.mjs`. `next/check-site.mjs` finds what the packed ride lacks: run it before publishing.
- Publishing asks which rides: `gh workflow run pages.yml --ref main -f rides=first|test|both`. Only once the user says so. GitHub lets nothing but `main` publish, so `next` has to be merged into `main` first. Each run replaces the whole site: `first`, which it takes when nothing is said, would remove the test address. Use `test` to keep it.
- Measure speed only with `next/measure.mjs`: at the usual 60 pictures a second the graphics card slows down, and every picture seems to take 16 ms.

## Coordinates

- 1 unit = 1 m. x = east, z = **south** (north is -z), y = height above `FRAME.H0`.
- `js/ottawa-frame.js` defines the frame: origin `E0`/`N0`, base height `H0`, extent `utm` as [minE, minN, maxE, maxN].
- UTM zone 18N (EPSG:32618), origin Laurier at Elgin, 445776 / 5029957, H0 41.45 m (CGVD2013).
- `data/ottawa-terrain.bin` (format ZTR1) is a 4 m grid. Row 0 is the north edge, and heights are relative to `H0`.

## Landmarks and buildings

- `js/landmark-*.js` are the models, listed in `js/landmark-models.js`. `js/landmark-kit.js` has the drawing tools. `js/ottawa-locks.js` describes the locks for the data build, the ground, the water and the gates.
- Heights inside a model are world heights. Coordinates are the model's own axes, except in `solidWall`, which takes world coordinates. A group with `userData.terrain = 'absolute'` isn't lifted onto the terrain. The plain buildings are such a group too.
- In `js/landmark-models.js`, `buildings` are the plain buildings a model replaces, with barriers along their outline. `open` ones get none: the model brings its own.
- Outlines and heights are data. Details follow the photographs in `tools/data/landmark-photos.md`: add any new one there. `js/landmark-gothic.js` holds what Parliament's buildings share. `raiseInside` in `js/terrain-grid.js` levels the ground under a terrace.
- Other buildings: `parts` in the data (format in `js/building-shapes.js`), found by `tools/shape-buildings.mjs` and drawn by `js/buildings.js` and `js/building-roofs.js`. Churches: `js/churches.js`, a table by OpenStreetMap id. Their towers are measured, their windows assumed.
- Walls: `js/known-walls.js` has the 183 buildings that were looked up, each with its source. `mansard` there gives a building a steep roof, so run `npm run data:geo` after changing one. `levels` sets its storeys, `shops` names the street where it has shop windows, and `lobby` puts an office behind the glass at street level instead of a shop. `js/wall-colours.js` guesses the rest. The kinds of walls are the `facades` list in `js/buildings.js`; the modern ones are in `js/modern-walls.js`. The balconies (`js/balconies.js`) and that shader share one rule for which bays have one: change both.
- Every module sits flat in `js/` and is preloaded in `index.html`. `tests/boot.test.cjs` checks the count (99).

## Photo surfaces

- `js/photo-surfaces.js` loads the photos and says where they show: `PILOT`, 250 m around Elgin and Laurier, `ELGIN`, the strip along Elgin, and `SQUARE`, a circle around Confederation Square. Outside them every surface looks as before. `photoShare()` (shaders) and `inLook(x, z)` (numbers) answer for all of them, and `lookGrid` lays a map over them: to change the area, change only these.
- A photo only gives grain (1 on average) and relief. The material multiplies its own colour by it, so change colours in the material, not in the picture.
- In a material, `blendPhoto` works out the old look and the photo in two branches. Nothing in a branch may use `fwidth`, `dFdx` or `bumpNormal`: WebGPU refuses it. Work those out before (`groundPlace`, `photoPlace`).
- Landmarks keep their own stone. The churches have a copy with photos (`createChurchStone`).
- `besideLanes` in `js/ottawa-geometry.js` moves what stands on a street's lanes to the curb. Lamps and trees use it in the pilot area only.

## Sky and daylight

- `js/atmosphere.js` works out the colours of the air from the sun's height, haze and ozone, also below the horizon. `js/cloud-noise.js` makes the noise of the clouds. Both are plain numbers, tested in `tests/sky.test.mjs`.
- `js/clouds.js` draws the clouds into one of two small pictures of the whole sky, a strip per frame, and fades from one to the other. `js/sky.js` is the dome that puts it all together.
- `js/sun.js` works out where the sun stands over Ottawa by the day of the year and the hour, and which hour each light of the menu stands for (`hourOf`): the clock and the buses' timetable follow it. `reachTowardsSun` in `js/lighting.js` lets far towers throw their long shadows.
- `js/lighting.js` holds the hours (`TIME_PRESETS`) and `paintSky`. The sky there is also what the fog, the windows and the shade take their light from. After changing it, compare walls and level ground, in the sun and in the shade, with the version before: pictures from above hide mistakes in the shade.
- `js/night-sky.js` draws the stars and the moon. `js/stars.js` is data: `npm run data:stars` writes it, and its licence has to stay in it. The moon is always full, so it stands across from the sun, high in winter and low in summer.
- `sunThrough` in `js/clouds.js` is a small map of the city with the clouds' shadows, and `CloudySunNode` in `js/lighting.js` puts it into the sunlight. High and Medium only.
- At Blue Hour nothing casts a shadow, so the shadow maps aren't drawn (`shadows()` in `js/lighting.js`).
- In a preset, `soft` and `above` change the shade under a clear sky only. `hemiIntensity` also changes rain, fog and snow.
- Names in a shader must not be reserved words: `half` is one in GLSL (phones), `where` in WGSL (WebGPU).

## Trees

- `tools/place-trees.mjs` puts them into the city's data as `[x, z, height, crown width, shape, year]`: shape in `TREE_SHAPES`, year in `TREE_YEARS` (`js/phenology.js`: when leaves come, turn and fall per species, their colours, and flowers).
- `js/tree-shapes.js` grows the eight shapes, young and grown, in plain numbers. `js/tree-leaves.js` loads the photos. `js/trees.js` plants the trees and picks how detailed each one is by its distance. `createTreeMaterial` in `js/tsl-materials.js` colours them.
- The leaf picture holds no colour: only how bright each spot is and what is covered. `LEAF_TILES` and the tool's `TILES` have to match (tested).
- The trees close by are drawn twice, first only their depth. That saves 5 ms under the crowns in the park. That pass must come before everything else (`renderOrder` -0.5): anything of the trees after the sky costs more.
- Bare twigs further away cover only some of a pixel's four samples (`cover` and `alpha` in the material). Don't give them a sharp edge: they turn into black dots. Look at the first view in winter after changing it.
- `parkGpuMs` in the speed check is under the trees of Confederation Park.

## Grass

- The lawns are `createParkLawnMaterial` in `js/tsl-materials.js`: the grain of a photo (`grassPhoto`) times `lawnGreen`, which the blades use too. `strawOn` in `js/winter.js` turns them to straw with the usual temperature.
- `LawnLightingModel` takes some of the sky's blue out of the shade on grass. Without it lawns in the shade are teal, with more of it olive in the rain: compare both after changing it.
- `js/grass.js`: the blades, in plots of 2 m (`js/grass-plots.js`, plain numbers). `grass` in `js/quality.js` says how far they reach. A small map drawn from above every 4 m of riding says where lawn is what lies on top, so nothing grows through a path or a curb.
- `noise2D` needs the same random number for one corner from every cell around it. In WebGL its sine didn't give that, and `bumpNormal` drew dashed lines: `hash2D` counts in whole numbers there.

## Windows and night light

- "The pilot area" below means the corner and the strip along Elgin.
- `js/glass.js`: the windows in the pilot area. `lookInside` makes up the rooms, shops and goods, `streetInGlass` mirrors the real buildings from a small map of their heights and colours and the ground's height (`mapForGlass`), `setGlassLight` holds the light of the hour. `windowLight` in `js/tsl-materials.js` picks these near the corner and the old windows elsewhere. `mirror` in `js/quality.js` says which windows mirror buildings.
- `js/lamp-field.js`: one map of the lamplight for the whole city, worked out while loading, instead of lights that follow the camera. A new lamp has to be in the list that `js/street-details.js` gives it.
- `js/lamp-shine.js`: the streaks of the lamps on the ground, in the pilot area only. The buildings and lamps in both maps are the real ones; cars and people aren't in them.
- Only the five cars nearest to you have real headlights; the others get a patch of light (`RoadBeams` in `js/traffic.js`). Every real light costs all pixels near it.
- People keep to the free part of the sidewalk through `wallsNear` (`js/ottawa-geometry.js`), in the pilot area only.
- In a check or a script the weather ids are French: `beau`, `pluie`. An unknown one gives fair weather without a word.

## Quality and speed

- `js/quality.js` holds the levels (`PRESETS`), the choice and the automatic step down. `tuning` is live: read it every frame, don't copy it. `?quality=low|medium|high` picks a level, and `?shadows=`, `?ssr=`, `?bloom=`, `?msaa=` and `?res=` go over it.
- `js/geometry-memory.js` empties the arrays of the city's shapes (`bigShapes` in `js/main.js`) once the graphics card has them, so code that runs while riding can't read or change them.
- An instanced mesh that is refilled while riding needs `userData.streamed`, or its distant shadow stays where it was.
- When the graphics card is lost, `recover` in `js/quality.js` says what the page tries next: Low, then the other way to draw, then a message that names the one that stopped. iPhones and iPads start with WebGL. `?engine=webgl` or `?engine=webgpu` picks one and turns that switch off.
- Without WebGPU the browser draws with WebGL, as many phones do. A table that shaders read by number (`attributeArray`) needs `setPBO(true)` there, and `pbo.needsUpdate` when it changes. Test WebGL with Chrome's `--use-angle=vulkan` and `navigator.gpu` removed: the normal Windows path hides such mistakes.
- Layers: 3 is a shadow for both cascades, 4 is seen and casts only near shadows, 5 casts only near shadows, 6 only distant ones.
- Anything that resizes the canvas (`setPixelRatio`, `setSize`) has to run before the frame is drawn, or a black frame shows: that was a flicker every two seconds on the user's phone.
- Each draw command costs the processor about 0.01 ms, so `js/scene-culling.js` joins small pieces of one material.

## Phone layout

- Touch screens get `body.touch-enabled` (`js/touch-controls.js`). At most 600 px wide or 500 px high counts as a phone: the last blocks of `css/style.css`, and `phoneScreen` in `js/main.js`. Change both together.
- There the toolbar shows three buttons, and the third (`setTools`) opens the rest with their names (`.panel-label`). A new toolbar button needs such a name.
- Check 412 × 780, 360 × 640, 320 × 568 and 844 × 390, in English and French.

## Languages and winter

- Text is in English and French: `tr(en, fr)` in code, `data-fr` or `data-lang` in `index.html`. New text needs both. French street names come from OpenStreetMap.
- `js/winter.js` turns the day of the year into temperature, snow, ice and the skating season. `js/seasons.js` holds them as uniforms.
- `js/snow.js` puts snow on every static material. `material.userData.snow` picks the kind: `full` (default), `walk`, `road`, `track`, `trees` or `none`.
- `js/ice.js` knows where the ice and the stairs are and how high. `js/skateway.js` draws them and the skaters. Colliders with `inWinter` set only count in or out of the skating season.

## Rules

- Make small commits with clear messages. The GitHub repo is `Etienne-Lefebvre/slop-ottawa`, public since 22 December 2026, so every push is visible to anyone. Don't push or change its visibility until the user says so. Commits use the user's GitHub no-reply address (set in this repo's Git config); set it again after a fresh clone. The GitHub Pages workflow only runs when started by hand, so a push doesn't update the site: `gh workflow run pages.yml --ref main` does, once the user says so. It puts each version in its own folder (`tools/assemble-site.mjs`), so that browsers can't mix old and new files. When the page can't start, the script in `index.html` (`window.startup`) says so.
- Keep the `LICENSE` file, and credit Slop Geneva, Slop Zürich and Slop New York in the README.
- Don't invent data. If something is missing or a download fails, tell the user.
- You can't judge how the 3D looks from the code. Ask the user to check it.
