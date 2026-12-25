# Pedal Ottawa 3D

A bike ride through a 3D Ottawa in the browser, at 1:1 and on the real relief.

**Ride it: https://etienne-lefebvre.github.io/pedal-ottawa-3d/** (a recent browser with WebGL 2, best on a computer). If it's slow, pick
Medium or Low under Graphics in the menu.

You start by bike at Elgin Street and Laurier Avenue. The map covers 52 km²: downtown, the Glebe, Hintonburg, Vanier, New Edinburgh, Carleton
University and Hull across the river, with 874 km of streets and paths. There are 47 sights to find and photograph, 15 deliveries to ride, and
the whole Rideau Canal to skate on in winter, from the locks to Dow's Lake and Hartwells. The page is in English and French.

The ride runs on the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes), a ride through London. Its light, walls,
people, cars and sounds were changed for Ottawa's hills, streets, buildings and winter.

Before it there was Slop Ottawa, a port of [Slop Geneva](https://github.com/emmanpi/slop-geneva) by emmanpi, itself based on
[Slop Zürich](https://github.com/colorfield/slop-zurich) by colorfield and [Slop New York](https://github.com/mrdoob/slop-newyork) by
mrdoob. It is archived in this repository ([FIRST_RIDE.md](FIRST_RIDE.md)), and you can still ride it: the menu has a link. More cities in [Slop Cities](https://github.com/zz85/slop-cities).

## What is real and what isn't

**From data:** streets with their widths and lanes, bridges and the relief, 43,208 buildings with their heights and roofs, trees,
benches, bus stops, traffic signals, and the names of the shops. For riding: the pathways and bike lanes, what protects each lane from traffic, the
railing along the canal and the other fences and walls, lamps by their kind, repair stations and water taps, and which paths are cleared in winter. OC Transpo's buses drive one weekday's
timetable. The sun and the moon stand where they stand over Ottawa on that date and at that hour.

**Modelled by hand:** Parliament's three blocks with the Peace Tower and the Library, the National War Memorial, the Château Laurier, the
National Arts Centre, City Hall, the Bytown Museum, the Ottawa Locks and a few more. Their outlines and heights are data. Their windows, ornaments, statues
and ironwork are simplified, and follow openly licensed photographs listed in
[tools/data/landmark-photos.md](tools/data/landmark-photos.md). Centre Block is shown as it was before its restoration began in 2019.
24 churches have their measured towers and spires, with windows, doors and buttresses that are assumed.

**Looked up one by one:** the walls of 183 buildings on and near Elgin, Bank, Lisgar, Laurier, Rideau and Wellington, with the source of each in
[js/known-walls.js](js/known-walls.js). They come from [Capital Modern](https://capitalmodern.ca/), a few other sites and, for 126 buildings,
mostly on Elgin, Bank and Lisgar, from photographs on Wikimedia Commons. Farther out, eight sights have the walls and roofs of such photographs.

**Missing:** the City of Ottawa's lists end at the river. In Gatineau no sidewalk was measured, the kind of a tree isn't known, and no STO buses drive.
The landmarks outside the centre, such as the Museum of History, are plain buildings with their real outline and height.

**Assumed:** the walls of all other buildings, which follow from their kind, height and size. So do porches, balconies, cornices and what
stands on the roofs. The rooms and goods behind windows are made up, and so are the little stories of the deliveries. How busy the streets and parking lots are is a guess. Most trees
away from the streets are on no list: the federal laser survey shows where they stand and how high they are, but their kind is a guess. A fence
without a recorded kind is wire mesh. How a railing, a lamp or a bike lane's curb looks follows photographs of a few places, and is the same
everywhere. How many people walk and ride on the pathways is a guess too. Snow and ice come and go on typical dates, and
the skateway opens on the dates of its 2025 season. Beyond the edge of the map the land is only a backdrop.

[ENGINE_PLAN.md](ENGINE_PLAN.md) lists more of these assumptions, and what still isn't right.

## Run it

You need [Node.js](https://nodejs.org/) 24 and Git.

```sh
npm install
node next/fetch-engine.mjs   # once: fetches the engine and three.js
npm run serve                # then open http://127.0.0.1:8777/
npm test
```

The first ride: `npm run serve:first`, then http://127.0.0.1:8766/.

## Data

| What | Source |
| --- | --- |
| Streets and their French names, building footprints, shops, parks, water, signals, the skateway and its stairs | OpenStreetMap, 25 December 2026 (UTC) |
| Trees | The City of Ottawa's tree inventory, with species, for 35,580. OpenStreetMap for 12,142 more. Heights and widths measured in HRDEM for 35,520 of them |
| Terrain | Natural Resources Canada, HRDEM Mosaic, 1 m bare-ground model averaged to 4 m |
| Building and landmark heights | HRDEM Mosaic (surface minus ground), or the City of Ottawa's 3D Buildings LOD1 where that has no answer |
| Roof shapes, wings and towers | OpenStreetMap's 3D parts for 16 buildings, corrected with HRDEM. Measured in HRDEM for 26,761 more |
| Street widths | Measured between the City of Ottawa's sidewalk outlines for 2,517 streets and pieces of street. The others have the usual width of their kind |
| Bridge heights | HRDEM Mosaic, 1 m surface model |
| Bus lines, trips and stops | OC Transpo's timetable (GTFS) for Wednesday 13 January 2027 |
| Usual temperatures | Environment and Climate Change Canada's 1991–2020 normals for the airport, as listed on [Wikipedia](https://en.wikipedia.org/wiki/Ottawa#Climate) |

There are 62,652 buildings on the map and in sight around it. The heights of 62,277 come from the federal survey, and of 109 from the City's model. One uses
OpenStreetMap's height, 27 are estimated from their storeys, and 238 have a default.

The generated files are in the repository. To rebuild them, see the commands in [CLAUDE.md](CLAUDE.md) and [next/README.md](next/README.md).

## Licence and credits

The code is under the [MIT License](LICENSE).

The ride in [next/](next/README.md) runs on the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes)
by the Boris Bikes contributors, under the [MIT License](next/LICENSE-boris-bikes). They have no part in this project.
The skies, surfaces, people and shop windows that come with it are credited in the ride's menu, under Credits.

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License (ODbL).
- Contains information licensed under the [Open Government Licence – City of Ottawa](https://open.ottawa.ca/pages/open-data-licence).
- Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- In the first ride, photos of asphalt, concrete, granite, stone and brick from [Poly Haven](https://polyhaven.com/license), CC0: `asphalt_04`,
  `concrete_floor_worn_001`, `granite_tile`, `sandstone_blocks_05` and `red_bricks_04`.
- In the first ride, photos of leaves, bark and grass from [ambientCG](https://docs.ambientcg.com/license/), CC0: `LeafSet002`, `010`, `014`, `016`, `019`, `023`
  and `030`, `Bark001`, `003`, `012` and `014`, and `Grass004`.
- In the first ride, the stars come from the catalogue of [d3-celestial](https://github.com/ofrohn/d3-celestial), © 2015 Olaf Frohn, BSD 3-Clause.
  Its licence is in `js/stars.js`.

This is an unofficial project, not affiliated with the City of Ottawa, OC Transpo, the National Capital Commission or the
Government of Canada, and not endorsed by them.
