# Slop Ottawa

A 3D bike ride through central Ottawa in the browser, at 1:1 and on the real relief. Built with
[three.js](https://threejs.org/), WebGPURenderer and TSL.

**Ride it in your browser: https://etienne-lefebvre.github.io/slop-ottawa/** (recent Chrome, Edge or Safari on a computer).

You start by bike on Elgin Street at Laurier Avenue. The map covers 2.0 × 2.4 km: Elgin, Laurier, the Rideau Canal,
Parliament Hill, the Ottawa Locks, the ByWard Market and part of uOttawa. You can also walk, drive, ride a cargo bike, fly a
helicopter, and skate on the canal in winter. The page is in English and French.

This is a port of [Slop Geneva](https://github.com/emmanpi/slop-geneva) by emmanpi, itself based on
[Slop Zürich](https://github.com/colorfield/slop-zurich) by colorfield and
[Slop New York](https://github.com/mrdoob/slop-newyork) by mrdoob. It starts from Slop Geneva's commit `94f8819`. More
cities in [Slop Cities](https://github.com/zz85/slop-cities).

## State of the project

Working: terrain, streets, bridges, buildings, shop fronts, parks, water, trees, protected bike lanes, the canal
pathways, traffic lights, traffic, pedestrians and the street map. Centre Block and the Peace Tower, the Château Laurier,
the National Arts Centre and the Ottawa Locks are modelled in detail. OC Transpo's buses run their real lines on one day's
timetable. In winter, snow covers the city, the water freezes and the Rideau Canal Skateway opens.

Not done yet: other landmarks such as East Block, West Block and the War Memorial, live weather, and anything beyond the
edge of the map.

The outlines and heights of the landmarks come from the data below. Their windows, ornaments and ironwork are modelled
from general knowledge and simplified. Traffic lights are at the mapped junctions, but their poles stand where Ontario
usually puts them.

OpenStreetMap doesn't say what separates each bike lane from traffic, so every lane inside a street's curbs gets the same
concrete curb and white posts.

Some other things are assumptions too. Four in five small old buildings are red brick unless OpenStreetMap gives their
colour or material. Street name signs stand at the usual corners. Snow and ice come and go on typical dates, and the
skateway opens on the dates of its 2025 season. Its stairs and changing huts are where OpenStreetMap has them, but their look
is typical, not surveyed.

## Run it

```sh
npm run serve          # then open http://127.0.0.1:8766/
npm test
```

There is no build step. You need Python 3 for the local server, and a browser with WebGPU (recent Chrome, Edge or Safari).

## Data

| What | Source |
| --- | --- |
| Streets and their French names, building footprints, shops, parks, water, trees, signals, the skateway and its stairs | OpenStreetMap, 22 December 2026 (UTC) |
| Terrain | Natural Resources Canada, HRDEM Mosaic, 1 m bare-ground model averaged to 4 m |
| Building and landmark heights | HRDEM Mosaic (surface minus ground), or the City of Ottawa's 3D Buildings LOD1 where that has no answer |
| Street widths | Measured between the City of Ottawa's sidewalk outlines |
| Bridge heights | HRDEM Mosaic, 1 m surface model |
| Bus lines, trips and stops | OC Transpo's timetable (GTFS) for Wednesday 13 January 2027 |
| Usual temperatures | Environment and Climate Change Canada's 1991–2020 normals for the airport, as listed on [Wikipedia](https://en.wikipedia.org/wiki/Ottawa#Climate) |

Of the 4,082 buildings, 4,069 have a surveyed height. One uses OpenStreetMap's height, one is estimated from its storeys
and 11 have a default.

The generated files are in the repository. To rebuild them, see the commands in [CLAUDE.md](CLAUDE.md). The plan is in
[OTTAWA_PORT.md](OTTAWA_PORT.md).

## Licence and credits

The code is under the [MIT License](LICENSE).

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License (ODbL).
- Contains information licensed under the [Open Government Licence – City of Ottawa](https://open.ottawa.ca/pages/open-data-licence).
- Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

This is an unofficial project, not affiliated with the City of Ottawa, OC Transpo, the National Capital Commission or the
Government of Canada, and not endorsed by them.
