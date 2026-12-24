# Slop Ottawa

A 3D bike ride through central Ottawa in the browser, at 1:1 and on the real relief. Built with
[three.js](https://threejs.org/), WebGPURenderer and TSL.

**Ride it in your browser: https://etienne-lefebvre.github.io/slop-ottawa/** (recent Chrome, Edge or Safari, best on a computer).
If it's slow, pick Medium or Low under Quality in the menu. Phones start on Low.

You start by bike on Elgin Street at Laurier Avenue. The map covers 2.0 × 2.4 km: Elgin, Laurier, the Rideau Canal,
Parliament Hill, the Ottawa Locks, the ByWard Market and part of uOttawa. You can also walk, drive, ride a cargo bike, fly a
helicopter, and skate on the canal in winter. The page is in English and French.

This is a port of [Slop Geneva](https://github.com/emmanpi/slop-geneva) by emmanpi, itself based on
[Slop Zürich](https://github.com/colorfield/slop-zurich) by colorfield and
[Slop New York](https://github.com/mrdoob/slop-newyork) by mrdoob. It starts from Slop Geneva's commit `94f8819`. More
cities in [Slop Cities](https://github.com/zz85/slop-cities).

## State of the project

Working: terrain, streets, bridges, buildings, shop fronts, parks, water, trees, protected bike lanes, the canal
pathways, traffic lights, traffic, pedestrians and the street map. Parliament's three blocks with
the Peace Tower and the Library, the National War Memorial, the Château Laurier, the National Arts Centre, City Hall and
the Ottawa Locks are modelled in detail. Churches have their real towers and spires, and
some 2,400 buildings their surveyed gables, wings and setbacks instead of one flat roof. OC Transpo's buses run their real lines on one day's
timetable. In winter, snow covers the city, the water freezes and the Rideau Canal Skateway opens.

Not done yet: live weather, and anything beyond the edge of the map. The Supreme Court and the National Gallery have their
real shape, but plain walls and no ornaments.

The outlines and heights of the landmarks come from the data below. Their windows, ornaments, statues and ironwork are
simplified, and follow openly licensed photographs listed in [tools/data/landmark-photos.md](tools/data/landmark-photos.md).
Centre Block is shown as it was before its restoration began in 2019. Traffic lights are at the mapped junctions, but their poles stand where Ontario
usually puts them.

OpenStreetMap doesn't say what separates each bike lane from traffic, so every lane inside a street's curbs gets the same
concrete curb and white posts.

The shapes of buildings and church towers are data. Their windows, doors, buttresses and crosses are not, and neither are
the roof colours unless OpenStreetMap has them. Church walls are the stone or brick we could find described or photographed
for 9 of the 24 churches, and a guess for the rest.

The walls of 183 buildings on and near Elgin, Bank, Lisgar, Laurier, Rideau and Wellington were looked up one by one: limestone, brown precast,
white brick, blue glass and so on, with the source of each in [js/known-walls.js](js/known-walls.js). They come from
[Capital Modern](https://capitalmodern.ca/), a few other sites and, for 126 buildings, mostly on Elgin, Bank and Lisgar, from openly licensed photographs on Wikimedia
Commons ([the list](tools/data/landmark-photos.md)). The shades are ours, and so are the windows, which are drawn in one of a few
patterns. For all other buildings without a mapped material, the walls are a guess from their height and use: small old
ones are mostly red brick, office towers a mix of glass and concrete, and apartment towers have balconies.

Around Elgin and Laurier and along Elgin you can look into the windows. The rooms, shops and goods behind them are made up. The buildings
that the glass reflects are the real ones.

Within 250 m of Elgin and Laurier and along Elgin, roads, sidewalks and walls show photos of real asphalt, concrete, stone and brick. They
are not photos of Ottawa's own: they give the surfaces their grain, and the colours are still ours.

Some other things are assumptions too. Street name signs stand at the usual corners. Snow and ice come and go on typical dates, and the
skateway opens on the dates of its 2025 season. Its stairs and changing huts are where OpenStreetMap has them, but their look
is typical, not surveyed. A tree that no survey measured is as high as others with its trunk, OpenStreetMap's trees get a likely
species, and leaves come, turn and fall on usual dates for each species.

## Run it

```sh
npm run serve          # then open http://127.0.0.1:8766/
npm test
```

There is no build step. You need Node.js 18 or later for the local server, and a browser with WebGPU (recent Chrome, Edge or Safari).

## Data

| What | Source |
| --- | --- |
| Streets and their French names, building footprints, shops, parks, water, signals, the skateway and its stairs | OpenStreetMap, 22 December 2026 (UTC) |
| Trees | The City of Ottawa's tree inventory, with species, for 3,849. OpenStreetMap for 1,967 more. Heights and widths measured in HRDEM for 4,453 of them |
| Terrain | Natural Resources Canada, HRDEM Mosaic, 1 m bare-ground model averaged to 4 m |
| Building and landmark heights | HRDEM Mosaic (surface minus ground), or the City of Ottawa's 3D Buildings LOD1 where that has no answer |
| Roof shapes, wings and towers | OpenStreetMap's 3D parts for 12 buildings, corrected with HRDEM. Measured in HRDEM for 2,401 more |
| Street widths | Measured between the City of Ottawa's sidewalk outlines |
| Bridge heights | HRDEM Mosaic, 1 m surface model |
| Bus lines, trips and stops | OC Transpo's timetable (GTFS) for Wednesday 13 January 2027 |
| Usual temperatures | Environment and Climate Change Canada's 1991–2020 normals for the airport, as listed on [Wikipedia](https://en.wikipedia.org/wiki/Ottawa#Climate) |

Of the 4,083 buildings, 4,061 have a surveyed height. Three use OpenStreetMap's height, eight are estimated from their
storeys, mostly towers newer than the surveys, and 11 have a default.

The generated files are in the repository. To rebuild them, see the commands in [CLAUDE.md](CLAUDE.md). The plan is in
[OTTAWA_PORT.md](OTTAWA_PORT.md).

## Licence and credits

The code is under the [MIT License](LICENSE).

The new ride being built in [next/](next/README.md) runs on the engine of [Boris Bikes](https://github.com/terminum-labs/boris-bikes)
by the Boris Bikes contributors, under the [MIT License](next/LICENSE-boris-bikes). They have no part in this project.

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License (ODbL).
- Contains information licensed under the [Open Government Licence – City of Ottawa](https://open.ottawa.ca/pages/open-data-licence).
- Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- Photos of asphalt, concrete, granite, stone and brick from [Poly Haven](https://polyhaven.com/license), CC0: `asphalt_04`,
  `concrete_floor_worn_001`, `granite_tile`, `sandstone_blocks_05` and `red_bricks_04`.
- Photos of leaves, bark and grass from [ambientCG](https://docs.ambientcg.com/license/), CC0: `LeafSet002`, `010`, `014`, `016`, `019`, `023`
  and `030`, `Bark001`, `003`, `012` and `014`, and `Grass004`.
- The stars come from the catalogue of [d3-celestial](https://github.com/ofrohn/d3-celestial), © 2015 Olaf Frohn, BSD 3-Clause.
  Its licence is in `js/stars.js`.

This is an unofficial project, not affiliated with the City of Ottawa, OC Transpo, the National Capital Commission or the
Government of Canada, and not endorsed by them.
