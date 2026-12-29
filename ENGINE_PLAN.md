# A new Ottawa, built on the Boris Bikes engine

**Approved by the user on 24 December 2026. Step 1, the proof, is done. Step 2, the map, is done too: the user said "the map works" the same day and approved the next steps for the night. What each step brought is under its results below. On 25 December 2026 the user said that the new ride looks good and works well on their phone, and decided to archive the first ride and to build only on this one. Where this plan keeps the first ride for phones, that no longer holds: see step 10.**

[Boris Bikes](https://github.com/terminum-labs/boris-bikes) is a bike ride through London, published the same day under the MIT licence. The "engine" below is everything in it that isn't London: how light, walls, streets, people, cars, sound and riding work.

## The recommendation

1. **Build the new Ottawa on their engine**, with our map, hills, landmarks and seasons. Don't rebuild their effects inside our engine.
2. **Build it beside the current ride.** The published site stays as it is until you prefer the new one.
3. **Phones keep the current ride.** Theirs doesn't open on phones: visitors there see "Best on a laptop for now".
4. **Start with a proof** (step 1). It answers the two questions that could sink the plan: does their flat world take Ottawa's hills, and does it run well on your computer? If not, we fall back to the smaller plan at the end.

## Why

Pictures side by side: [london-and-ottawa.jpg](screenshots/london-and-ottawa.jpg). Ours were taken without people, so the gap there looks larger than it is.

Their picture is good because light, walls, shops, people and ground were made for each other. In code, the best of theirs is drawing instructions, and the best of ours is data and calculations. Data moves easily. Drawing instructions don't: theirs are in another language than ours, up to about 250 KB of them, and our High setting has almost no time left per picture to add them to.

Measured on your computer at 2560 × 1440:

| | London, their engine | Ottawa now |
|---|---|---|
| Time until you can ride, without the download | 40 to 51 s | 12 to 14 s |
| Graphics memory, everything included | 3.2 GB | 1.4 GB |
| One picture on High (16.7 ms = 60 a second) | 16 to 25 ms | 13.6 to 16.5 ms |
| One picture on Low | 12 to 15 ms | 5.6 ms |
| Map | 30 km², flat | 4.8 km², with hills |

So their engine is heavier. London is six times our map and brings 114 landmarks of its own, so Ottawa should start faster and need less memory. How much less, nobody knows yet: step 1 measures it.

## What happens to the work done so far

| Moves over | Has to be written again | Replaced by theirs |
|---|---|---|
| Streets, widths, 4,083 buildings with measured roofs | Snow, clouds, moon and stars | Street and sidewalk surfaces |
| The 183 buildings we looked up, with their sources | Ice, the skateway and skating | Windows, shops and lamplight |
| Hills, bridges, canal and locks (as heights) | Leaves by season | People, cars, bike and hands |
| Landmarks and churches (shapes move, surfaces need adapting) | | Sound |
| Where the sun stands, the seasons, OC Transpo's timetable, French street names | | |

The photo surfaces, the windows, the new tree leaves and the blades of grass from the last days would then live on in the phone version only. For trees we compare theirs and ours on a picture, and you choose.

## The steps

Each step ends the way you approved for the pilot: tests, speed check, pictures before and after, then you look and ride. Nothing is pushed or published without your OK.

| | Step | What you can look at afterwards |
|---|---|---|
| 1 | **Proof** (details below) | London's streets on Ottawa's hills, and the measured speed |
| 2 | **The map.** Our streets, sidewalks, buildings and hills in their engine, driving on the right. Real positions from OpenStreetMap for street lamps (4,253), crossings (889), bike racks (888), benches (806) and bus stops (155) | A first ride from Laurier and Elgin, with London-style walls |
| 3 | **Bridges, canal, locks and river paths**, riding over and under. Protected bike lanes and Ontario road markings | Laurier Bridge, Corktown, the canal paths |
| 4 | **Ottawa's walls.** 8 to 10 building styles: red-brick house, walk-up, main-street shops, office towers of three periods, apartments with balconies, glass condos, sandstone Gothic. The 183 researched buildings keep their colour, storeys and shops | Elgin, Bank and Lisgar |
| 5 | **Landmarks and churches**: Parliament, Château Laurier, City Hall, Arts Centre, War Memorial, Bytown Museum | Wellington Street and Confederation Square |
| 6 | **Street life.** Ontario traffic lights, street signs in both languages, OC Transpo buses on their timetable, parked cars, Ontario plates, winter clothes, sound without London's bells | A busy Elgin by day and at night in the rain |
| 7 | **Sky and seasons.** The real sun by date and hour, blue hour, four seasons, snow | The same corner in July, October and January |
| 8 | **Skating on the canal** | The skateway |
| 9 | **Menus and game**, in English and French: map, start points, a photo album of Ottawa sights, deliveries. Every fact gets a source | The whole game |
| 10 | **Speed, start and publishing.** Computers get the new ride, phones the current one | A test address first, then the site |

**Time:** the batches so far took me about 1 to 3 hours each. By that measure this is roughly 25 to 40 hours of my work, over several sessions. The first Ottawa you can ride comes after step 2, at about 5 to 8 hours. These are estimates.

## Step 1, the proof

1. Lay 500 × 500 m of finished London over Ottawa's real ground: the canal's banks, the slope of Laurier, and 14 % on Colonel By Drive. Any fault then comes from the hills alone. Lower one street under a bridge.
2. Cut London down to Ottawa's size, without its landmarks, and measure it on your computer.

| Question | Passes if |
|---|---|
| Ground | Drawn ground and riding height agree within 2 cm; nothing floats or sinks by more than 5 cm; no gaps under walls |
| Light and rain | Level streets look as before (within 3 %), by day, at night and in the rain |
| Bridges | You and the cars can go over and under |
| Cost of the hills | At most 10 % more time per picture |
| Speed | 60 pictures a second by day on High or Medium, at least 45 at night in the rain |
| Start and memory | Ready within 25 s, at most 2 GB of graphics memory |

### Results, 24 December 2026

| Question | Result | |
|---|---|---|
| Ground | Drawn ground and riding height differ by 1.3 cm at most. No new gaps under walls. 99 of 100 things stand within 1.5 cm and 99 of 100 car wheels within 2.5 cm, but on rough ground single ones reach 11 and 19 cm | Passed, with one job for step 2 |
| Light and rain | Level streets differ by at most 1 % overall, by day, at night and in the rain. Paint holds still as before | Passed |
| Bridges | The rider goes under and over. In three minutes 15 cars went under and 17 over, and none touched or waited for one on the other level | Passed |
| Cost of the hills | 0.5 to 8 % more time per picture | Passed |
| Speed on High | By day 63 to 74 pictures a second, 56 in the rain; at night 61, in the rain 47 to 57 | Passed |
| Speed on Medium | By day 67 to 77, 58 in the rain; at night 65, in the rain 50 to 60 | Passed |
| Start | Ready in 16 to 23 s, everything in place after 27 to 37 s | Passed |
| Graphics memory | 2.2 to 2.5 GB. The limit was 2 GB | **Not passed** |

- **Memory.** 720 MB of it are photos kept uncompressed. Compressing half of them saved 190 MB in a test, so all of them should bring it to about 2 GB: that has to be proven. Your card has 8 GB, and the current ride needs 1.4 GB.
- **For step 2: smooth streets.** On the raw survey ground, 1 in 120 car places on Ottawa's own streets would be off by more than 5 cm, mostly beside bridges. Every street needs a surface of its own, level across and smooth along its length.
- **Not done yet:** puddles and mirror images don't follow a slope exactly, rain falls under a bridge too, and the plaques and the game's markers ignore the hills. All small.

- **Everything passes:** on to step 2.
- **Only the bridges fail:** you decide whether the paths under bridges may be closed.
- **Hills or speed fail:** the fallback below.

## Step 2, the map

### Results, 24 December 2026

On your computer at 2560 × 1440:

| Question | Result |
|---|---|
| Speed on High | 75 to 92 pictures a second by day and at night, 61 to 68 in the rain |
| Speed on Medium | 83 to 99, 61 to 75 in the rain |
| Speed on Low | 139 to 200 |
| Start | Ready in 10 to 13 s, everything in place after 15 to 19 s, without the download |
| Graphics memory | 1.5 GB right after the start, 1.1 GB when it has settled. The limit was 2 GB, so the memory question of step 1 is solved without compressing the photos |
| Ground | Drawn ground and riding height differ by 0.6 cm at most. Each street has a smooth surface of its own |
| Robot rider | 89 km of streets: no post, lamp or tree on a street lane. Four spots on small private streets still touch a wall |
| Researched buildings | All 183 keep their storeys and colour (`tests/next-map.test.mjs`) |

What is real: streets with their widths and lanes, 4,083 buildings with measured heights and roofs, the City's trees, lamps, benches, bike racks, bus stops, crosswalks, signals, stop signs, and the names of the shops, all where the data has them.

What is assumed, because no data says it:

- Around houses the ground is grass, around commercial buildings paving, where nothing is mapped.
- A lamp without a recorded kind is tall along a street and low on a path. 68 lamps on walls aren't drawn.
- About 30 % of the bike racks have bikes. How busy the sidewalks are is a guess too.
- Meadow and river beyond the edge of the map are only there so that it doesn't end in a cliff. Nobody can ride there.
- Slopes steeper than 36 % are grass (since the night of 24 December 2026, above about 50 degrees grey limestone).

What was still missing then. It came with steps 3 to 6, in the night of 24 December 2026, except the retaining walls:

- **Step 3:** the bridges of Laurier, Mackenzie King, Alexandra, Corktown and Highway 417. The streets end there. To reach the east side, take Wellington and Rideau: Plaza Bridge is solid ground for now. Under the end of Laurier's bridge, Colonel By Drive has a bump of 59 cm. Bike lanes, railway, stairs and retaining walls come with this step too.
- **Step 4:** the walls are London's styles, chosen by material, height and size. Shop fronts nobody mapped are offices.
- **Step 5:** Parliament, the churches and the other landmarks have their real shape but plain walls.
- **Step 6:** traffic lights and number plates are still British. No buses, no parked cars, no letterboxes.

### Results of step 3, night of 24 December 2026

| Check | Result |
|---|---|
| Bridges | 56 rides over and under all ten bridges reach their end. Nothing is lower than 2.6 m overhead |
| Bike paths and footpaths | 192 paths with 18.7 km ridden by the robot. One can't be ridden: the terrace of the Château Laurier |
| Protected and painted lanes | 13.1 km, 4.0 km of them inside a street, with curbs, posts, bicycle symbols and 46 crossings |
| Stairs, rails, highway | 242 stairs, 1.2 km of light rail, Highway 417 with its lines and underpasses |

What is assumed here, because no data says it:

- Where the bridges' piers stand, and what their railings look like.
- Every protected lane has the same concrete curb with white posts.
- Stairs without a counted number of steps have steps of about 16 cm.
- Laurier Bridge is 9 m longer than in OpenStreetMap, and the short bridges of Highway 417 reach 7 m further onto their banks. Otherwise the street under them runs into a slope.
- The light rail has no overhead wires: they aren't in the data.
- You can't cross the canal on the gates of the locks.

What is missing: retaining walls along the canal and beside some paths. They aren't in the downloaded data, so the ground slopes there.

### Results of step 4, night of 24 December 2026

| Check | Result |
|---|---|
| Buildings | 4,047 plain buildings in ten Ottawa styles, none of London's left. The 183 researched ones keep their colour, storeys and shops (a test compares them) |
| Speed at 2560 × 1440 | High 60 to 80 pictures a second, Medium 61 to 88, Low 125 to 172 |
| Memory | +1.2 GB on the graphics card once settled |

What is assumed here: for the other buildings, the style follows from their kind, height and size. Porches, balconies, doors, cornices and the equipment on roofs aren't in any data. They only follow what is usual in Ottawa for that kind of building.

### Results of step 5, night of 24 December 2026

- All twelve landmark models stand, by day with their stone, copper and windows, at night with lit windows and floodlight. The Bytown Museum and the lock office are stone.
- 24 churches with their measured towers and spires, and roofs of slate or copper. Their windows, doors and buttresses are assumed, as in the current ride.
- Canadian flags fly on the Peace Tower, East Block, West Block and at the Château.
- The slope in front of the Château's terrace is cleared, so its arches show.

### Results of step 6, night of 24 December 2026

| Check | Result |
|---|---|
| Traffic lights | Yellow Ontario signals over the street at the end of an arm, with a second one on the pole, a walking person and a flashing hand. The green lasts as long as before |
| Street name signs | On every corner with a named street, in English and French ("Laurier Ave. W./O.") |
| Buses | OC Transpo's 524 courses of one weekday (1,435 trips) drive on their timetable, with number and destination on the front, side and back. Where you ride they served their stops within 8 seconds of it, apart from a few that came up to 70 seconds early or 30 late |
| Parking | 5,197 stalls in 409 mapped parking lots, and 5.3 km of parked rows on the 39 streets where OpenStreetMap has them |
| Speed at 2560 × 1440 | High 58 to 83 pictures a second, Medium 60 to 89, Low 122 to 175. The slowest is Elgin in the rain at night |

What is assumed or left out here:

- 64 % of the stalls are taken. No data says how many are.
- Plates look like Ontario's (blue on white, four letters and three digits). The letters start with ones that Ontario hasn't given out yet, and the crown is left out. Buses carry no logo.
- The crossing sound: Ottawa's lights call like a cuckoo for north and south, and play a melody for east and west. I didn't find its notes, so east and west stay silent.
- 807 of the 5,437 stops are out of reach, most of them on Waller Street, where the map has no street for them. The bus drives past.
- Winter clothes come with the seasons, in step 7.

### Results of step 7, night of 24 December 2026

| Check | Result |
|---|---|
| Sun and moon | They stand where they really stand over Ottawa for the date and the hour, worked out as in the current ride. Golden Hour is two hours before sunset, as you chose |
| Seasons | Today, spring, summer, autumn or winter. Trees leaf out, turn and drop by species, lawns go to straw, the river and the canal freeze |
| Weather | Dry, rain, snow and fog, each with its own sky. Snow lies on roofs, lawns, branches and railings, and is cleared from the streets |
| People | They dress for the temperature. Below 6 °C you wear gloves and a knitted hat too |
| Speed at 2560 × 1440 | High 55 to 80 pictures a second, Medium 57 to 89, Low 111 to 169. The slowest is Bank in the rain at night |

What is assumed or left out here:

- The ride opens on today's date, so in December it opens in winter. "Summer" is one click away in the menu.
- How much snow lies follows the usual winter, not this year's weather.
- Which clothes go with which temperature is a guess.
- Stairs in the parks stay free of snow, and the canal looks full in April, when it is really still low.

### Results of step 8, night of 24 December 2026

| Check | Result |
|---|---|
| The canal | 2.0 km of ice on this map, skated both ways by a robot without getting stuck or leaving the ice. It is open from 11 January to 10 March, as in the current ride |
| Ways onto the ice | All nine stairs on the map work: the bike waits at the top, and you find it there again. Two outdoor rinks can be skated as well |
| You | On skates you push, glide, lean and stop, seen from behind or through your own eyes |
| Others | Up to 52 skaters near you, alone and in pairs. They keep right and pass bridge piers |

What is assumed or left out here:

- Ice, stairs, huts and rinks lie where OpenStreetMap has them. What the stairs, huts and signs look like is typical, not surveyed.
- How many people skate is a guess.
- Bridge piers in the canal now follow the water. Where exactly they stand is still a guess.

### Results of step 9, night of 24 December 2026

| Check | Result |
|---|---|
| Sights | 27, each with a short text in English and French and a link to the page it comes from. A robot found all of them from a street |
| Album | The camera (P) names what is in the picture. 34 things to photograph: the 27 sights and seven from the street, such as a squirrel or an OC Transpo bus. Every sight can be photographed from a street |
| Deliveries | Nine, from 630 m to 2 km, with a blue line on the round map. A robot finished all of them. Gold needs about 60 % of its speed |
| Languages | Everything in English and French, street names too. The ride follows the browser's language, and the menu changes it |

What is assumed or left out here:

- The deliveries' little stories are made up. Their places are real.
- The Supreme Court is no sight, because it stands on the very edge of the map. Nor is the Centennial Flame, because neither ride has a model of it.
- The colours of the menu and the street sign on the screen are ours, no longer those of Boris Bikes.
- The French was written by me. Please have a look at it.

### Results of step 10, night of 24 December 2026

Published at the test address on 25 December 2026, when the user asked for it. The start page then still opened the first ride. Later that day, also at the user's request, the new ride with the larger map became the start page. At the test address both rides opened without errors, and a browser that has never seen the new ride needs about 20 seconds. The flight down to the bike then takes 6.5 seconds, and the keys work after it.

| Check | Result |
|---|---|
| Size | One folder of 24 MB. A first visit fetches 18 MB until the ride begins |
| First start | About 17 seconds on your computer in a browser that has never seen it, 19 on a line of 25 Mbit/s. It was 28: one drawing program kept the graphics driver busy for 7 seconds, and files now arrive ahead. Later visits take about 12 |
| Missing files | None, on a tour through all seasons, lights and qualities, a delivery, the camera and the menus. No errors |
| Speed | High 51 to 79 pictures a second at 2560 × 1440, Medium 57 to 88, Low 112 to 172. The slowest place is Bank Street in the rain at night |

How publishing goes, each time only when you say so. Both rides side by side, computers on the new one and phones on the first, was the plan until 25 December 2026. Now one run puts these in place:

- **The start page** opens the new ride on every device. Its menu has a link to the first one, and so has the message that appears where the new one can't open.
- **`first/`** is the archived first ride, taken from the Git tag `first-ride`, so that later changes can't break it.
- **`next/`**, the old test address, passes visitors on to the start page.

GitHub only lets the branch `main` publish, so what is new has to be merged into `main` first.

On the user's Android phone (Galaxy S25 FE) the new ride works well, tried on 25 December 2026. Not tried by us yet: an iPhone, a Mac or a weaker computer (a friend's iPhone and iPad failed, see 28 December). The typefaces come from Google Fonts, as in the first ride.

### Repairs after the reviews, night of 24 December 2026

An agent reviewed every step and tested the ride. What it called a must-fix is repaired. After that these were done too:

- Banks steeper than about 50 degrees are grey limestone, no longer stretched lawn: Nepean Point, the cliffs along the river, the banks by the locks.
- The canal's wall has a smooth edge.
- A neighbourhood's name is on the street sign only near its point in OpenStreetMap. Elsewhere the sign says Ottawa.
- The shop windows mirror a row of Bank Street. It was a street in London with made-up shop names. The bills that belonged to Britain are drawn anew, in English and French. The posters, menus and the lettering on the glass are still English only. London's burglar alarm boxes and iron wall plates are gone.

Seven more things were repaired in the night of 25 December 2026:

- **National Arts Centre, canal side:** the lane stands on a wall 3.6 m above a paved terrace, as in the federal 1 m survey and in photographs. Nobody on the lane can ride through the building's wall. The openings in the wall and the planters follow a photo; their number and the kind of trees are a guess.
- **Canal bank between the Mackenzie King and Laurier bridges:** the path is level over its whole width, which the City's outlines give. Trees on the asphalt of a path, here and on the rest of the map, stand beside it. About 15 found no free spot within 4 m and stayed.
- **Nepean Point:** nothing steeper than about 35 degrees is paved any more, except the mapped paths themselves. There it is grey limestone.
- **Argyle:** the row of houses has windows towards Elgin, and so has every red-brick wall that faces a street.
- **Buses** have a driver.
- **War Memorial:** a floodlight at night, as in two photographs.
- **Jolts:** the ground is ironed wherever a street or path bends sharply under a wheel, by at most 45 cm. The worst places were on the ramps to Mackenzie King Bridge (Slater Street -23,-130, Albert Street 36,-211 and 80,-239) and on Alexandra Bridge (-972,-1076).

What still isn't right: the boundary between rock and lawn is patchy close up, for example at -516,-1315. A bicycle rack at 8,-304 and benches at the lookout at -686,-899 stand on ground that is too steep for them.

### The larger map, night of 25 December 2026

The user drew a red line on a map of Ottawa and asked for everything inside it. It replaces the earlier decision to keep the map as it was. The outline is in `js/ottawa-area.js`: from Lac Leamy and Beechwood in the north to Vincent Massey Park in the south, and from the Champlain Bridge to St. Laurent, about 10 × 8 km with Hull on the other side of the river.

| | Before | Now |
|---|---|---|
| Area | 4.8 km² | 52 km² |
| Streets and paths | 90 km | 874 km |
| Buildings | 4,083 | 43,208 |
| Skateway | 2.1 km, up to the edge of the map | 6.2 km, all of it from the locks to Hartwells, with the arm on Dow's Lake |
| Sights, deliveries, start places | 27, 9, 10 | 47, 15, 24 |
| Buses | what crosses the centre | 4,539 trips on 73 lines |
| Map files | all of it at the start | 6.6 MB at the start, then 59 kB for every 512 m block one comes near; 22 MB in all |
| Speed at 2560 × 1440 | High 49 to 97 pictures a second, Medium 51 to 100, Low 97 to 204. The slowest is still Bank Street in the rain at night; the new districts are as fast as the centre or faster |
| Memory | 1.8 GB on the graphics card right after the start, 1.0 GB at a phone's settings. The page itself takes about 410 to 430 MB at a phone's settings, 80 more than the small map, and about 500 after seven districts, then no more |

**How.** The city is cut into blocks of 512 m. The rules of the game (streets, signals, heights) are known everywhere from the start, the walls of the houses once their block has been built for the first time; shapes exist only within about 900 m of the rider and are built in small steps between two pictures. Beyond that stand plain houses on a coarse ground.

**What there is no data for:**

- **Gatineau.** The City of Ottawa's lists end at the river: no sidewalk outlines, no list of trees with their species, no building heights of its own. There the streets have usual widths, trees stand where OpenStreetMap or the federal survey sees them, and heights come from the survey. The buses of the STO aren't in OC Transpo's timetable, so none drive there.
- **Walls** outside the old map follow from a building's kind, age where it is known, height and size. The 183 researched buildings are all in the centre. Since 25 December many more follow photographs, see "Buildings from photographs" below.
- **The landmarks out there** were plain buildings on 25 December in the morning. Sixteen have models of their own since then, see below.

**What still isn't right on the larger map:**

- Boulevard des Allumettières leaves the map on a bridge at its western edge (-4276,-1305). A rider meets the railing there.
- The ground's heights are 4 m apart. Where two streets lie closer than that at different heights, with a wall between them, the edge of one lane tilts: Leslie Avenue above the Transitway (1784,3237), Rue Vaudreuil (-2211,-811) and Echo Drive above Colonel By Drive (1088,2520). `node next/check-steps.mjs` lists such places. For the same reason 65 bridge ends start 3 to 23 m earlier than in OpenStreetMap.
- Bridges have one level above the ground, not two. The small bridges over Brewery Creek at Boulevard Montclair, which pass below the motorway's, lie on the ground.
- Where mapped paving runs onto a steep bank, its edge follows squares of 4 m. From above that looks ragged west of the Supreme Court and beside West Block.
- Buses can't reach 523 of the 32,876 stops in their timetable and go on without them. Most lie behind the tunnel on Boulevard Maisonneuve, which the ride leaves out, or on private ground.
- The survey of the canal south of Pretoria Bridge was flown on another day, with the water a metre lower. The ride gives the canal one level from the locks to Hartwells, as it has when it is open, and raises the banks where they would stand under water.

### The bike network, 25 December 2026

**Asked for:** bike infrastructure as it really is, with the scenery of the pathways: the railing and lamps of the canal, the trees of the river path.

**Looked at:** the five projects the user named. BikeOttawa's maps and tagging guide say how to read the bike tags of OpenStreetMap. The City's cycling network says which lanes and paths are its own and which it clears of snow. The photographs are listed in `tools/data/landmark-photos.md`. No code or picture of theirs is in the ride.

**What the ride has now:**

- **Lanes** as mapped: width, side, direction, and what protects them: a curb, posts, parked cars or nothing. 21 crossings are painted green where OpenStreetMap says so.
- **Along the pathways:** railings, fences, walls and hedges by their kind. The canal's concrete posts with their steel rails stand on the edge of its wall for 13.3 km. The lamps have their real form: the single globe of the canal, the double one, the four- and five-globe lamps of the centre, plain poles elsewhere.
- **Trees:** 160,000 instead of 45,000. About 115,000 of them are on no list: the federal laser survey sees them, and `tools/find-trees.mjs` finds their tops. The woods along the river path come from there.
- **Winter:** 128 km of paths that nobody clears lie under snow, as the City's list says. The others are ploughed.
- **Riders:** people and cyclists on the pathways, repair stands, water taps and picnic tables. A jump on the map lands on a pathway if one is closer than the street.

**What is assumed:** the species of the trees that only the survey sees (they take after the listed ones nearby). The height of a railing where OpenStreetMap gives none. How many people are on a path.

**Where the City and OpenStreetMap disagree** about a protected lane, the ride follows OpenStreetMap: Sherwood Drive (1,124 m), Aylmer Avenue (893 m), Carruthers Avenue (187 m) and York Street (132 m). Someone who rides there would know.

**Speed**, measured one after the other on the user's computer at the highest setting: 58 to 72 pictures a second at eight places in the centre, against 62 to 76 before.

### Buildings from photographs, 25 December 2026

**Asked for:** buildings that look like the real ones, each after a public photograph if possible. The user named two that were wrong: the Pearkes Building at 101 Colonel By and the Wentworth Plaza at 257 Lisgar.

**What the ride has now:**

| Where a wall comes from | Buildings |
|---|---|
| A model of its own, after photographs, outside the centre (`MORE_LANDMARKS`) | 15 and two sculptures. Of the Mint only the gate, of the Dominion Observatory only the dome, the stair tower and the door |
| Described after a photograph: storeys, windows, balconies, ground floor, colours (`js/seen-walls.js`) | 2,737: 1,170 from KartaView, 587 from Wikimedia Commons, 180 from Fotoshi, 104 from the City's Heritage Register, 696 from pages of landlords, sellers, builders, architects and newspapers and from public notices of the City of Gatineau |
| Walls, porch, paint and gable read off the City's photograph of the house (`js/heritage-houses.js`) | 2,749 |
| Kind of roof, dormers and gabled bays as the register names them (`js/heritage-roofs.js`), fitted to the federal survey | 3,172; 1,788 roofs changed, the others were right already or didn't agree with the survey |
| Front towards the street of the address in OpenStreetMap | 38,219; 4,690 without an address towards the nearest street |
| Surface and colour read off a street photo (`js/seen-houses.js`) | 1,053 houses |
| Like the photographed house it is built against | 550 houses |
| **Assumed:** like one of the photographed houses near it, drawn by lot | about 32,000 houses |
| Looked up earlier (`js/known-walls.js`), where no photograph was described since | 11 of the 183 |
| **Guessed** from kind, age, height and size | the others: mostly sheds, garages, shops and larger buildings no free photo shows |

**How.** KartaView has street photos along most main streets, but often without the direction they look in. The tools compare the skyline in a photo with the federal survey, find how the phone sat in its holder on every ride, and draw the outline of a building into the photo, so that one sees whether it is the right one. Then the wall was described by eye, in the words of `js/look.js`. For 126 buildings around Albert, Bronson and LeBreton Flats two drone photographs from Wikimedia Commons did the same from above. No picture is in the ride.

**What is assumed or uncertain:**

- A photograph shows one or two sides of a building. The others are drawn like them, except for 18 buildings whose sides were seen to differ (` / ends …` in `js/look.js`).
- Some towers were still being built when the federal survey was flown, or have no photograph anybody may look at by program. For these a builder's drawing was used (Relevé, Claridge Royale, Capital Hall, Soba, The Slater, Bowery, Gotham, James House, Hideaway, Stone Abbey, St. Charles Market, Yard Station, 364 Queen Elizabeth, EDGE at LeBreton, 192 Forward, Claridge Moon, SoHo Champagne II, Claridge Hintonburg, Maison Riverain, Parkdale Collective, Westboro Connection, Le W/E, Les Terrasses Francesca, Livmore Westboro, 180 Metcalfe, 126 York, 88 Beechwood, The Charlotte, The Spencer, The Lennox, 545 Rideau, three buildings on Robinson Avenue, Aalto II and O at Zibi, and in Gatineau Loggia sur le Parc, Bloome, the UQO residence and the energy centre). The building may have been built a little differently.
- Colours were judged by eye from photos in all kinds of light.
- Of ordinary houses, the sizes of windows are still the ride's own, and so are porches outside the Heritage Register. Dormers are drawn where the register names them (694 buildings) and on every mansard roof. Their place and size, and those of gables over bays, are assumed.
- The steep roofs of 35 O'Connor Street and of the Four Corners Building on Sparks Street, and of two houses in Hull, aren't in the register. They follow photographs, and their height and slope were judged by eye.
- 62 roofs stay as the survey has them, because the kind in the register is clearly farther from it.
- The register's photographs of Sandy Hill are captures of Google Street View. They weren't used: those houses follow the register's written description where that names the colour of the brick, otherwise the houses near them.
- 19 churches are still assumed to be plain red brick: no photograph of them was found, on 26 December either.
- **Towers that were missing.** `tools/fit-roofs.mjs` stops after a few blocks, and a roof full of machines is too rough for it. So the Civic hospital, Minto Place, Place du Portage III and IV, The Carlisle, the Pearson Building and others kept only their low base in some places. `tools/missing-blocks.mjs` now adds what the federal survey has there, on 22 buildings. Its blocks are upright and level, so bevelled corners and narrow strips along a wall are left out.
- The two stands of TD Place have models of their own (`js/landmark-south-stand.js`, `js/landmark-north-stand.js`). Outlines, roofs, tiers and the eight frames of the north stand are measured. The bulge of the wooden veil, its slats, the press box, the ramps' storeys and the pattern of red and black seats follow photographs by eye. The western end of the north stand is assumed to be like the eastern one.
- Trees spoiled the shape of two buildings. Fourth Avenue Baptist on Bank Street stood there as a flat box: its nave, transept and hall are written out by hand from the federal survey. The house at 243-245 rue Champlain in Hull was a small tower: its roof follows a photograph.
- The minaret of the Ottawa Mosque and the spire of the former Erskine church on Bronson Avenue are as high as they look in photographs, because the survey blurs such points. The steep crossed gables on Fourth Avenue Baptist's tower are drawn as a low point.
- 35 heights of newer buildings are corrected after their storeys, and 140 are assumed by kind (`js/newer-buildings.js`). Of the energy centres at Tunney's Pasture and in Gatineau no height is written anywhere: 8 and 5 m are judged by eye. 290 small buildings were as high as the tree or tower beside them and are lower now, and 795 pitched roofs that reached the ground have eaves: how high those are is assumed.
- 4 buildings that OpenStreetMap calls building sites stand in the ride, because photographs of 2025 and 2026 show them finished on the outside: both Odenak towers at LeBreton Flats, the Ādisōke library beside them and the parking garage at Dow's Lake. The towers' footprints and heights were read off the drone photograph (127 and 110 m, give or take a few). OpenStreetMap gives the two towers each other's number of storeys. The library isn't open yet, and the garage lacks its park on the roof. Other sites that are still being built were left out: Rowan Residences, Ryse, Renaissance Ottawa, Gladstone Village and the 23 storeys at Zibi.
- Seven small houses on Empress Avenue North are one apartment building of four storeys now. The ride draws it on the houses' outlines, so it is less deep than the real one.
- The short ends of the Aberdeen Pavilion, the small slits in the War Museum's fin and the profile of the Rogers Centre's glass weren't in any photograph or survey.
- Most of KartaView's photos are of 2016 to 2019. What was built, painted or torn down since then only shows where a newer photograph was found.

**Repaired on the way:** a house got its door and porch on its longest wall along any street, often the back or, on a corner, the wrong side. Now the address decides. The survey took the grass roof of the War Museum for ground, so the museum lay under a hill (`GRASS_ROOFS` in `tools/build-wide-ground.py`). Where a photograph shows another material on the lowest or highest storeys, piers and bands covered it up in 32 descriptions. In 130 buildings that rise from a podium or have deep eaves, the known number of storeys was squeezed into the low part.

### The bike paths repaired, trains, and small things, 26 December 2026

Published the same evening, after the user had looked at it.

**Asked for:** repair the 46 bike paths that a rider couldn't follow to the end, starting with the canal, and make the ride more realistic.

**The bike paths.** `next/check-paths.mjs` rides every path of the map in both directions: 4,724 rides, 452 km. On the map published before it, 53 paths and sidewalks were blocked. Ten are left, and each of them ends where it should or can't be told better from the data:

| Path | Why it stays |
|---|---|
| w574515785, w574515787 | lead onto a platform of Carleton Station, whose edge has a wall |
| w1314854162 | ends at the stairs of a tunnel |
| w724814934, w724814936 | platforms inside Tunney's Pasture Station |
| w725237387, w725237389 | the door from the passage into Pimisi Station, and its platform |
| w789366477 | a wheelchair ramp at uOttawa Station that doubles back on itself, too tight for the test's bicycle |
| w1561066239 | a covered walk inside Place du Portage |
| w1339655282 | a short sidewalk that ends below a bridge |

What was wrong: the 4 m grid of heights can't hold two levels that lie close together. So `build_map.py` now knows 19 tunnels with the ground over them, 85 bridges start a little earlier, and 304 pieces of streets and sidewalks that the map doesn't call a bridge have become one, because a path passes below. `ground.mjs` levels the ground across a path, presses the corners of cliffs down to a path at their foot, and gives a path that ends on a bridge the bridge's height. The last metres of a street before its bridge stay as high as the street, also where the path below runs at an angle. At Pretoria Bridge the published ride had the canal's railing across the street; now the bridge reaches from one side to the other, with its sidewalk round the corner. Passages through buildings follow the bends of the path. `tests/next-paths.test.mjs` keeps it that way.

**New in the ride,** where OpenStreetMap has it:

- **The O-Train:** lines 1 and 2 with their tracks, bridges, platforms and overhead line, and the trains of OC Transpo's timetable at their real minute. People wait on the platforms, a red ring stands beside the entrances, and the station buildings follow photographs. Line 2 isn't electric, line 1 is.
- **Power lines:** 54 towers and 146 poles with their wires.
- **Sports and play:** 81 tennis courts, 47 soccer fields, 31 baseball diamonds, 25 basketball courts and others, with the lines, nets, hoops and backstops the rules ask for, and 249 playgrounds.
- **Small things:** 773 fire hydrants, 329 mailboxes, 219 flagpoles, 241 information boards, 241 speed humps, 132 swimming pools, 119 flower beds, 18 fountains, 24 splash pads, 28 bleachers, 40 lift gates, 20 chargers and 44 monuments.
- **Open roofs:** gas stations with their pumps, shelters and platforms stand on posts. They were solid blocks.
- **The Chinatown Royal Arch** across Somerset Street West (`js/landmark-chinatown.js`), **Ottawa Station** (`js/landmark-station.js`) and the front of **Rideau Hall** (`js/landmark-rideau-hall.js`), after photographs.
- **Summer clothes:** above 17 °C ten new people in T-shirts, shorts and dresses take the place of those in coats. They were made with the engine's own workshop (`next/tools/people.mjs`) and MakeHuman's body data, which is free of rights (CC0).

- **Docks:** 32 at Dow's Lake, in Hull and along the rivers, with boats at the two marinas in summer. Also 24 floodlights of sports fields, two radio masts and a chimney.
- **The Centennial Flame** on Parliament Hill (`next/src/road/flame.js`), after photographs. It burns day and night, in winter too.
- **Patios:** 378 tables with chairs, a parasol and people, from late April to mid-October, in front of the cafés, restaurants and bars that OpenStreetMap gives outdoor seating.

**Asked for the same evening,** after a first look: the canal pathway and the lane on O'Connor Street as wide as they are, a more realistic Corktown Footbridge, the tunnel at uOttawa station with its winding ramp, and all other O-Train stations above ground, with their tunnels and overpasses.

- **Widths:** the canal's pathways and the protected lanes keep their full width all along, also where a slope begins beside them, and the yellow line runs in the middle.
- **Corktown Footbridge** (`js/landmark-corktown.js`): the hump of its deck after the federal survey, the flat arch with two ribs, the railings that lean outwards, and the landing on the university's side with its ramp and steps.
- **The tunnel at uOttawa** (`js/underpass.js`, `js/landmark-uottawa.js`): from the light on Colonel By Drive below Nicholas Street and the station into the hollow, and up the curved ramp to the campus. You can ride all of it. Three trees of the lists are left out there: they would stand on the stairs, on a wall and in the entrance. The station above it is a model of its own (`js/landmark-uottawa-station.js`).
- **Nine more stations** (`js/landmark-stations.js`): Pimisi with the pathway below its tracks, Bayview with the hall over both lines and the bridge over line 2, Tunney's Pasture, Lees with the river pathway beside its platform, Hurdman with the walkway through it, Tremblay, Dow's Lake, Carleton with the pathway below the tracks, and Corso Italia, whose hall crosses the trench. Outlines are OpenStreetMap's, the roofs are fitted to the federal survey, the rest follows photographs (`tools/data/landmark-photos.md`).

**Repaired on the way:** dormers and cross gables that hung in the air beside a house whose front steps back. About 1,000 "trees" that the survey sees were really towers, wires or masts, or stood on a track. The figures' pictures, some 130 MB, stayed in the page's memory for nothing.

**What is assumed:**

- Tunnels and bridges: how thick a bridge is, and that the ground over a tunnel is as the survey has it. The bike tunnel below Kichi Zībī Mīkan at -5189,2263 (w1302393714) is newer than the survey and stays left out.
- Trains: where masts and piers stand, how thick the rail bridges are, the roofs over the platforms, that line 1 always runs two coupled trains, 24 seconds at each station, how high a station hall stands over the rails (5.1 m) and its posts, on which side of the door the red ring stands, and how many people wait.
- Stations: what no photograph shows, above all the rooms behind the glass, the backs, and how many columns and stairs there are. Dow's Lake, Carleton and Corso Italia were rebuilt after the survey, so their heights are read off photographs. "Coordinated Movement", the work of art at Hurdman, is only hinted at: its place and colours are right, its form isn't.
- The tunnel at uOttawa: OpenStreetMap counts 6 and 6 steps from the hollow to the campus, but the survey shows 3.4 m of height, for which some 20 are needed. The ride follows the survey. The landing of the Corktown Footbridge ends 0.4 m lower than the survey has it, because the ramp passes close below and the ride knows heights only every 4 m.
- Power lines: the shape of towers and poles, how far the wires sag, and the telephone cables below them.
- Small things: which way they face, their sizes, the equipment of the playgrounds, the colours of courts and flowers, the jets of the fountains, the asphalt and pumps of gas stations and the posts of roofs. On a plinth always stands the same figure.
- The station: how deep its trusses are, the pylons at the back and the east wing.
- What people wear.
- Docks: that they lie half a metre over the water and are 2 m wide where nobody says, that they stay in the water in winter, and all boats: canoes at Dow's Lake, motorboats in Hull. The shape of masts, and 15 m for a floodlight the survey missed.
- The Centennial Flame: its heights, and that the basin has a side for each of the 13 shields.
- Patios: how many tables a place has (up to three), where exactly they stand along the wall, their model and the colours of the parasols, and the months.

**What there is no source for:** 19 churches still have no photograph and stay plain red brick. Commons has nothing near them. Gatineau's inventory of modern heritage has 76 sheets with photographs of Hull, but its website doesn't allow programs to fetch them.

**Speed**, this version and the one published before it, one after the other on the user's computer at the highest setting: both take 15.8 ms for a picture in the middle of all places measured (63 a second), and 20 ms at the slowest, in rain at night. With the stations, the tunnel and the footbridge it stays the same: 15.4 ms in the middle, 19.6 at the slowest, and 11.5 to 13.7 at uOttawa, Pimisi and Hurdman.

**What still isn't right:** the Brewery Creek pathway drops steeply for 3 m before its underpass (-2700,-1290). The edge of the Queen Elizabeth Driveway dips by some 45 cm at 217,2900, because the canal path lies 2.5 m lower only a few metres beside it. `check-steps.mjs` also finds a step of 1 m at the corner of Promenade du Portage and Rue de l'Hôtel-de-Ville (-1627,-734), which didn't show in the pictures taken there, and one on the Kichi Zībī Parkway (-5301,2761), 240 m outside the map's line.

### 26 and 27 December 2026: the blocked lane and the steep steps

Asked for after the version of 26 December was published. Published on 28 December 2026 with the user's OK.

- **The lane beside RCGT Park** (3031,196): it was mapped 1 m from the wall of a ramp. The survey shows level ground up to a curb 9 m away, and the lane now runs in the middle of that (`LANES` in `build_map.py`).
- **Steps between path and bridge.** The survey leaves bridges out of its ground and follows the bank down beside them, so some footbridges ended up to 4.5 m too low, and those at Tunney's Pasture 1 to 3 m too high. They now have the height of the survey's surface (`DECKS`): both bridges of Hampton Park, Tunney's Pasture station, Brewery Creek north of the museum, the one beside Chaudière Private and Riverside station. What was left of a step spreads over 6 m on both sides (`next/tools/gates.mjs`): 27 places.
- **A footbridge that shares its deck with a street** but runs apart from it keeps its own height (15 of them).
- **Somerset Street West** between its two bridges had a dip of 3 m that isn't there, and its sidewalk a step. Street and both sidewalks now run on level, between walls (`RAISED_STREETS`), and the ramp of City Centre Avenue beside them climbs evenly as in the survey.
- **A new search,** `node next/tools/edges.mjs`, finds steps at the edge of a bridge and streets with a bridge's wall in them. `tests/next-gates.test.mjs` runs it on the finished map and names the nine places where a bridge really ends above the ground, or the ride can't show it better.

The notes on Tremblay Road (3285,326) and Wellington Street at Pimisi (-1324,208) were out of date: the first was already smooth, the second has a step of 8 cm.

**What is assumed:** that Somerset Street stands on solid ground between its bridges. That the deck at Riverside station, hidden below its roof, is level with the doors. That the bridge of City Centre Avenue begins 8 m earlier than mapped. Behind it, the lane goes on for 250 m on the upper level of a building; the ride doesn't have that level, so the lane goes down to the ground there.

**Speed:** 15.2 ms in the middle, 19.5 at the slowest, as before.

### 28 December 2026: Booth Street's ramp

Asked for on 28 December 2026. Published the same day with the user's OK.

- **The fault:** north of Pimisi station (-1619,714) the street fell 8 m within 40 m, ran along the field and climbed again. The survey took the ramp for a bridge and left it out of its ground, as on Somerset Street.
- **Now** the street, both bike tracks and both sidewalks fall evenly by 5 m over 141 m, as high as the survey's surface every 10 m (`RAISED_STREETS`). The ramp stands between walls, because the survey shows it falling on both sides as abruptly as the bridge itself, by up to 7 m. Where its ground and its surface meet, each street, track and sidewalk is split in two (`split_at`); `next/tools/moved.mjs` tells the other tools.
- **Trees on it.** The City's list has twelve trees on the ramp. Until now the map left out every tree on a bridge; here they stand on the ramp's level.
- **A hill at the end of the bridge** that the survey doesn't have is gone. `js/terrain.js` raises the ground to meet the end of every bridge; `RAMPS` in `js/underpass.js` says where the street goes on between walls instead.
- `tests/next-raised.test.mjs` compares the ramp with the survey and looks for its trees.

**What is assumed:** the look of the walls and railings, and that the strip between the two directions is paved. The bridge itself, south of the ramp, lies up to 1 m lower than the survey's surface in its middle. It is smooth, and Pimisi's entrances are built to its height, so it stayed as it is.

**Speed:** 15.8 ms in the middle, 20 at the slowest, as on 26 December.

### 28 December 2026: a lighter start for iPhones and iPads

Asked for on 28 December 2026, after a friend of the user wrote that the ride opens neither on their iPhone nor on their iPad (Safari, version 27.03), with "an error with the GitHub page". Published the same day with the user's OK. The exact message isn't known, so the cause isn't proven. Two things fit:

- **Memory.** At an iPhone's settings the ride held up to 1,095 MB while loading, 756 of them on the graphics card. Safari stops a page that takes too much, and after a few tries it shows its own error.
- **A setting that was left behind.** The first ride had the same trouble on an iPhone 15 Pro. Part of its fix was to say which corner of a triangle gives the values that are the same all over it, because Safari can lose the graphics card otherwise ([286297](https://bugs.webkit.org/show_bug.cgi?id=286297)). The user remembers that the fix worked. The engine of Boris Bikes doesn't have this setting, and it wasn't carried over. The other part, WebGL instead of WebGPU, holds here anyway.

**Now:**

- **The setting is there,** for every device. Six pictures drawn with and without it are the same in every pixel.
- **A lighter start** (`next/src/gentle.js`): large pictures at half their size, the city built nearer round the rider, drawing programs made a few at a time, shapes sent in small loads, graphics on Low, but sharper. An iPhone now holds up to 772 MB (467 on the graphics card), an iPad 788. In pictures of the same places it can hardly be told from the usual version.
- **If a start fails all the same,** the next one is lighter still, on every device. After the lightest, the page says so in English or French, names the step it reached and offers the first ride. Before, it reloaded for ever when the graphics card was lost.
- **Closing or reloading the page** gives the graphics memory back at once.
- `?gentle=0`, `1` or `2` in the address forces a level. `node next/check-start.mjs` and `tests/next-gentle.test.mjs` check all this.

**What is assumed:** that one of the two causes above is the right one. No iPhone was at hand: Chrome pretended to be one, and WebKit, the engine of Safari, opened the ride on Windows. Neither shows how much memory a real iPhone allows.

**Not much lighter yet:** the lightest level saves only about 40 MB more. The rest is the map itself, the people and the shapes near the rider.

### 28 December 2026: Highway 417

Asked for on 28 December 2026: "It should look like it does in real life. For most of the section in the map it's an overpass highway. It should have cars going on it, with clear exit and entry ramps."

**The faults:** each direction was drawn as a street, with its bridges as thin ribbons over a ground that dipped between them. The survey takes much of the highway's bank for a bridge and leaves it out of its ground. There were no barriers, no signs and no cars.

**Now:**

- **The bank** is back in the ground, as high as the survey's surface, with even slopes (`banks` in `tools/build-wide-ground.py`).
- **Lanes.** As many as OpenStreetMap says at each point, 3.65 m wide, beginning at the barrier the survey shows in the middle. 35 ramps leave from the outermost lane or join it, with the lines a ramp has in Ontario (`next/tools/highway.py`).
- **Where a street runs right below the edge of the lanes** there is no room for a bank. There the road stands on a wall: 6 stretches, 611 m, at Chamberlain Avenue and Catherine Street for example. Where the gap is wider, the ground falls evenly from the lanes to the street. Beside Young Street, which lies 4 m above the lanes, it rises evenly. Riverside Drive's bridges over the 417 start a few metres earlier, because the ramps pass right below their ends (`BESIDE` in `next/tools/build_map.py`).
- **Bridges** over the streets, with concrete parapets. The barrier in the middle and the walls along the sides stand where the survey shows them, 3.9 km of them noise walls.
- **23 frames with 28 green signs.** The frames stand where the survey shows them. The signs give the exits' numbers and names from OpenStreetMap.
- **Cars, vans, trucks and semi-trailers** (`next/src/freeway.js`). They keep their distance, change lanes, leave by the ramps, wait at the lights below and come up again. They exist within 430 m of the rider, fewer at night.
- **In winter** it is ploughed from edge to edge.
- **No bikes.** The rider can't get onto the ramps. Whoever tries reads "No bikes on the 417". Streets that pass below stay open (`tests/next-highway.test.mjs`).

**What is assumed:** how many cars there are and how fast they drive, which exits they take, how the signs are laid out, where steel rails stand instead of concrete, the barriers where a street ends beside the lanes and the survey shows nothing, and the look of the barriers' joints. The pictures behind the rest are in `tools/data/landmark-photos.md`.

**Checked:** all bike paths ridden, eight places watched for 90 seconds each (no car touches another, none gets stuck), and as fast as before: 88 pictures a second at Bronson Avenue, 84 before (`next/measure.mjs`, places `highway` and `kent`). Not tried on a phone yet.

**What still isn't right:** the ground's grid of 4 m shows as gentle waves in the lanes and the barrier where the bank is steep, for example beside Young Street.

**Not changed:** the highways of Gatineau. They only got the new lines.

**Found on the way:** cars no longer stopped the bike when one rode into them. The check compared a value that was never set (`hit` in `next/src/traffic.js`).

### 28 December 2026: Bridges

Asked for on 28 December 2026: "can you make the bridges look more realistic. None of the current bridges resemble the real ones"

**The faults:** nearly every bridge was the same thick slab with the same dark railing, on rectangular blocks. The steel of the Alexandra, Chief William Commanda, Chaudière and Minto bridges was missing, and so were all arches. Long bridges ran in one straight line from end to end, because OpenStreetMap has no heights between them.

**Now:**

- **22 bridges have a model of their own** (`next/src/bridges.js`): Alexandra, Macdonald-Cartier, Chief William Commanda, Chaudière, Portage, Champlain, Lemieux Island, Plaza, Mackenzie King, Laurier, Pretoria, Bank Street, Flora, O'Connor Street at Patterson Creek, Pooley's, Minto, Cummings, Adàwe, George McIlraith (Smyth Road), Billings, George Dunbar (Bronson Avenue) and Rue Montcalm.
- **Thinner decks** on girders. The known bridges have the kind of railing in their photographs: lattice, cables, mesh, crossed bars, panels, balusters or stone (`next/src/bridge-looks.js`, `next/src/railing.js`). Heron Road has its white railing.
- **Slopes.** 34 streets on long bridges climb and fall as the survey shows (`tools/deck-profiles.py`).
- **Lanes between trusses.** The lanes and the boardwalk of the Alexandra Bridge and Union Street's bridge moved by a metre at most, so that they fit between the steel.
- **Piers** of the known bridges stand in no street and in no bike path below. `tests/next-bridges.test.mjs` checks the streets, and that nothing hangs into a lane above.

**Measured in the survey:** where the trusses of the Alexandra, Chief William Commanda, Chaudière and Minto bridges begin and end, how high they are and how far apart they stand, and the frames over the lanes of the Champlain Bridge.

**From photographs** (`tools/data/landmark-photos.md`): the pattern of the bars, the shapes and number of arches where they can be counted, the kind of piers, railings, lamps and colours.

**What is assumed:**

- the size of single bars, and how many lamps there are;
- where the piers stand on the Macdonald-Cartier, Portage, Champlain, Lemieux Island, Smyth Road, Bronson Avenue and Billings bridges, and the columns below Mackenzie King. Their number and spacing follow the photographs where one shows them;
- which two of Pretoria Bridge's four towers carry the rooms;
- everything below these bridges, for which I found no free photograph: St. Patrick Street, Somerset Street, Sussex Drive, Booth Street, Max Keeping, Pìdàban and Jackie Holzman. They have the plain look: girders, round columns and a railing of upright bars.

**Checked:** every street, bike path and bridge ridden, over and under, with the same results as before; skating, buses and deliveries; pictures by day, at night, in winter and in the lighter mode for phones. Nearly as fast as before: 85 pictures a second in front of the Minto Bridges (89 before), 73 at Laurier Avenue Bridge (74), 77 at Bank Street Bridge (75). Not tried on a phone yet.

**What still isn't right:** the bank under the eastern end of Cummings Bridge lies higher than the real one, so its last arch is half buried.

### 28 December 2026: Street names on the maps

Asked for on 28 December 2026: "on the map can you label the streets, so that it's easy to orient yourself"

- **City map:** every street's name is written along the street and follows its curves. Main streets come first, side streets as one zooms in. Highway 417 is green like its signs. A name never covers a place sign, a sight or another name.
- **Where you are:** a red arrow shows your place and the way you look. This wasn't asked for, but the city map had no such mark.
- **Round map:** short names of the streets around you ("Bank", "Elgin"), and Highway 417 as a green band.
- Names come from OpenStreetMap, in English or French like the rest. They are shortened as maps do it: St, Ave, av., boul.

### 28 December 2026: Calmer sound

Asked for on 28 December 2026: "I feel like the audio is too busy, it has too many sounds at the same time and it sounds too chaotic. The sounds should be quieter and more bike like. It sounds a bit like a motorcycle right now."

**Why it sounded like a motorcycle:** the tyres rumbled around 200 Hz, and their pitch climbed with the speed, as an engine's does. A deep roar of wind and a drone of far-off engines came on top. 36 % of the bike's own sound lay below 300 Hz.

**Why it was chaotic:** about ten cars and buses sounded at once, and footsteps, birds, glasses, laughter and horns each ran on a clock of their own: over 100 footsteps in ten seconds on Bank Street.

**Now:**

- **The bike:** a soft hiss of thin tyres, the whirr of the chain, and the clicks of the freewheel when you let it roll. Nothing deep, and the pitch hardly changes with the speed.
- **Motors:** only the nearest three, far quieter, and they no longer rev up.
- **Single sounds** (birds, horns, glasses, laughter) come one after the other, with at least four seconds between them. No footsteps while riding.
- **Everything else** (wind, rain, leaves, river, crowd, trains, sirens, bumps, brakes, bell) is quieter.

Measured with `node next/sound.mjs`, in LUFS (10 less sounds about half as loud):

| | Before | Now |
|---|---|---|
| Bank Street | -27, 10 motors at once | -35, 3 motors |
| Along the canal | -27 | -35 |
| Letting it roll | -28 | -35 |
| Standing at Laurier and Elgin | -30 | -42 |
| Bank Street in the rain | -25 | -31 |

How it sounds can only be judged by listening: the user has to say.

## What changes in the way we work

- **Two versions side by side.** The new one gets its own branch and folder (`next/`) in the same repository, and its own local address.
- **One file per thing.** In their engine, each building style, object and landmark is a file of its own. Each is photographed alone and compared with real photos before it goes into the city. Several agents can then work at once without getting in each other's way.
- **A robot rider.** It rides every street and reports walls, posts and trees in the lane. Ours finds such things only by calculation.
- **Our research is protected.** Their engine likes to vary heights and colours. A test compares all 183 researched buildings with our list after every build.
- **A build step.** GitHub does it when publishing. For you only the start command changes.

## What we don't take

- London itself: map, landmarks, sights, district names, the 24 scanned models by other authors.
- Hire docks. Ottawa has had no bike share since 2018 (a new one is only proposed), so stations would be invented.
- Invented shop names. Shops get their OpenStreetMap name or stay without one.
- The film, the tour of startups, the visitor counter, their host's badge, and the name "Boris Bikes".

**Licence:** their code may be reused if their copyright and licence text stay with it. They would be credited in the README and in the ride, next to Slop Geneva, Zürich and New York.

## Risks

- **Your computer.** Their High is slower than ours today. Step 1 decides, and the limits stay in force for every later step.
- **iPhones and iPads:** see the lighter start of 28 December 2026.
- **Two versions** mean later changes may have to be made twice. I'd keep the phone version as it is, apart from repairs.
- **Their code is one day old** and very dense. We'd take one fixed state of it (`bcf2465`) and look after it ourselves.
- **Where cars park isn't in any data I found.** Only 46 streets have parking information, so the rest would be an assumption.
- **A long stretch with less.** Winter, skating and French come back only in steps 7 to 9. Until then the published ride is the complete one.

## The fallback: improving the current ride

If step 1 fails, these parts of theirs still work in our engine, in this order:

1. Ontario traffic lights. Ours still show red and amber together before green, a Swiss habit.
2. Riding feel: leaning, gears, the road coming up through the frame, a camera that avoids walls.
3. Sound: 81 sounds worked out by the computer, no recordings.
4. Real lamps, benches, bike racks and crossings from OpenStreetMap. The lamps would also replace the 198 posts that stand on lanes.
5. Light: walls that hide the sky and throw sunlight back, softer shadows, a better film curve.
6. Parked cars, better cars, better people close by.

It would look better than today, but not like London.

## The reviews behind this

Six reviewers each read one area of both projects: map data, light, buildings, street life, game and loading, ground heights. Taken alone, their areas were split: light and buildings lean towards the new engine, the other three areas towards staying, and the ground decides nothing either way. The reasons to stay were the hills, winter, phones and languages. This plan answers them with the proof, steps 7 to 9, and the current ride on phones. Their notes, with file and line numbers, are in `tools/data/cache/boris-review/` (not in Git).
