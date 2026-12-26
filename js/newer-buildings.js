// js/newer-buildings.js — the heights of buildings the map's height data gets wrong. The federal survey was flown before some buildings stood or were finished, so it shows the
// ground, the house that was there before, or half a tower. Each of those is here with its storeys and where they are written. next/tools/gather.mjs corrects the ride's buildings with it.
//   storeys: their number; parts: its shape as in js/building-shapes.js, where it is written out; h: the height in metres where the source gives one; steps: [storeys, from, to, side] pieces of the outline where the building steps back:
//   from and to are shares of its length, counted from its first corner, and side is how far a piece stands back from the long walls (metres)
const OSM = 'OpenStreetMap, building:levels';
export const NEWER = {
  // (these two were drawn as one block up to their highest point. Their parts are read off the federal survey)
  w491014703: { storeys: 2, h: 12.2, what: 'the Dominion Observatory, without its dome (js/landmark-observatory.js)', source: 'c Dominion Observatory Ottawa 2022.jpg', parts: [
    { r: [-1691.5, 3027.1, -1691.5, 3026.4, -1691.1, 3025.7, -1690.7, 3025.3, -1690, 3025, -1689.2, 3025, -1688.6, 3025.1, -1688, 3025.5, -1687.6, 3026.2, -1682.1, 3022.9, -1682.6, 3022.1, -1677.5, 3019.2, -1675.3, 3022.9, -1673.1, 3021.7, -1670.5, 3025.9, -1673.1, 3027.4, -1670.8, 3031.3, -1675.9, 3034.3, -1676.8, 3032.9, -1682, 3035.9, -1681.4, 3036.8, -1680.9, 3037.8, -1680.7, 3038.9, -1680.7, 3040, -1681.3, 3042, -1681.7, 3042.9, -1682.4, 3043.8, -1683.1, 3044.3, -1684, 3044.9, -1685, 3045.3, -1686.2, 3045.4, -1687.3, 3045.4, -1689.5, 3044.7, -1690.4, 3044.1, -1691.2, 3043.2, -1692.1, 3040.9, -1692.3, 3039.7, -1692.2, 3038.4], p: [[12.2, 0, 0]] },
    { r: [-1704.1, 3025.3, -1698.1, 3025.4, -1698.1, 3027, -1691.5, 3027.1, -1692.2, 3038.4, -1698.3, 3038.2, -1698.3, 3039.9, -1704, 3039.7], p: [[11, 0, 0]] },
    { r: [-1719.3, 3024.7, -1713, 3024.8, -1713, 3026.6, -1704.1, 3026.8, -1703.9, 3035.1, -1705.9, 3035, -1713.1, 3034.8, -1713.1, 3036.9, -1719.4, 3036.8], p: [[5.4, 0, 0]] }] },
  w17677547: { storeys: 3, h: 15.3, what: 'Ottawa Stadium: the building along the street, and its stands', source: 'c Ottawa Stadium exterior baseball Raymond Chabot Grant Thornton Park.jpg', parts: [
    { r: [3029.1, 115.6, 3038.5, 118, 3037, 130, 3039, 143, 3045, 156, 3053, 166, 3063, 173, 3075, 178, 3089.5, 179.5, 3088.1, 193.2, 3083.8, 193.3, 3074.4, 192.1, 3064.3, 188.7, 3055.1, 184.2, 3048.6, 184, 3038.6, 177.6, 3030.6, 165.2, 3027, 157, 3026, 146, 3023, 130, 3024, 118], p: [[15.3, 0, 0]] },
    { r: [3021.4, 124.3, 3023.2, 130, 3026, 146, 3026.6, 156, 3020.3, 155.7, 3010.8, 150.8], p: [[4.4, 0, 0]] },
    { r: [3018.4, 154.8, 3024.5, 155.8, 3026, 163.5, 3019.7, 164.9, 3018, 162.9], p: [[19.5, 0, 0]] },
    { r: [3051.9, 73.2, 3067, 79, 3051, 121, 3035.8, 115.1], p: [[8.6, -0.44, -0.17]] },
    { r: [3038.5, 118, 3049, 120, 3047, 130, 3049, 141, 3039, 143, 3037, 130], p: [[7, -0.55, 0]] },
    { r: [3039, 143, 3049, 141, 3054, 151, 3045, 156], p: [[7, -0.47, 0.22]] },
    { r: [3045, 156, 3054, 151, 3060, 159, 3068, 165, 3063, 173, 3053, 166], p: [[7.5, -0.36, 0.38]] },
    { r: [3063, 173, 3068, 165, 3078, 169, 3075, 178], p: [[7, -0.2, 0.5]] },
    { r: [3078, 170, 3126, 170, 3126, 189, 3088.7, 189, 3089.5, 179.5, 3075, 178], p: [[1, 0, 0.47]] }] },
  w1144573701: { storeys: 27, steps: [[6, 0, 1, 0], [27, .2, .88, 2]], along: 1, what: '180 Metcalfe, a tower on the old Medical Arts Building', source: 'https://obj.ca/council-green-lights-plan-for-27-storey-tower-at-metcalfe-street-medical-arts-building-site' },
  w1298616534: { storeys: 29, what: 'The Dale, 99 Parkdale', source: 'https://skyscraperpage.com/b38153' },
  w640599271: { storeys: 25, h: 79, what: 'The Emmy, 75 Slater', source: 'https://skyscraperpage.com/b134325' },
  w1335967351: { storeys: 17, h: 52, what: 'The Clemow, 275 Carling', source: 'https://skyscraperpage.com/forum/showthread.php?p=10276046' },
  w1594180065: { storeys: 22, steps: [[7, 0, 1, 0], [10, .16, 1, 0], [22, .36, 1, 0]], along: 0, what: 'behind the Major building, 126 York (the steps after the drawing there)', source: 'https://bpa.ca/projects/126-york-street-hotel-and-apartments/' },
  w993680644: { storeys: 15, what: 'Aalto', source: 'https://skyscraperpage.com/b135438' },
  // (OpenStreetMap has the outline only, and the survey saw the houses that were there before)
  w1204686454: { storeys: 15, h: 47, what: 'Éléonore, 225 rue Laurier', source: 'https://www.e-architect.com/canada/eleonore-residential-building-gatineau-quebec' },
  w1581345349: { storeys: 6, what: 'the student residence of the Université du Québec en Outaouais', source: 'https://uqo.ca/sites/default/files/163210340premiere-pelletee-de-terre-residences-etudiantes.pdf' },
  w1204686455: { storeys: 12, what: 'rue Champlain', source: OSM },
  w1056537122: { storeys: 9, what: 'Recital, 36 Robinson', source: 'https://obj.ca/developer-pitches-nine-storey-apartment-building-in-sandy-hill/' },
  w951334418: { storeys: 8, h: 32, what: 'offices at Zibi', source: OSM },
  w975128320: { storeys: 6, what: 'John Howard Society, 289 Carling', source: 'https://glebeannex.ca/archives/3428' },
  w1206600094: { storeys: 6, h: 19, what: 'The Posthouse, 377 Winona', source: 'https://skyscraperpage.com/forum/showthread.php?p=10096662' },
  w686654019: { storeys: 6, what: 'Dwell Hintonburg, 92 Hinton', source: OSM },
  w1372703545: { storeys: 6, what: 'near 171 Armstrong, counted on the photograph', source: 'f mDcj4XrTaT7BGkelpDmwmrLZ' },
  w1056537121: { storeys: 5, what: 'Recital, 19 Robinson', source: 'https://www.rew.ca/rentals/6290352/36-robinson-avenue-ottawa-on' },
  // (the city approved three equal buildings: https://obj.ca/?p=89141)
  w1056536866: { storeys: 5, what: 'Recital, 29 Robinson', source: 'https://property.ca/ottawa/29-robinson-avenue-ottawa' },
  w1585721303: { storeys: 5, what: 'Recital, 134 Robinson', source: 'https://property.ca/ottawa/29-robinson-avenue-ottawa' },
  w1213165314: { storeys: 4, what: 'The Livmore Westboro Village, 300 McRae', source: OSM },
  w386102600: { storeys: 4, what: '157 Holland', source: OSM },
  w1504087596: { storeys: 4, what: '52 Garland', source: OSM },
  w1562193651: { storeys: 4, what: 'apartments in Hull', source: OSM },
  w1249183636: { storeys: 3, h: 11.5, what: '212 Donald', source: 'https://skyscraperpage.com/forum/showthread.php?p=10021879' },
  w478970317: { storeys: 3, what: '370 Athlone', source: OSM },
  // (no height is written anywhere: 8 m is judged by eye on the photograph)
  w1298616591: { storeys: 2, h: 8, what: "Tunney's Pasture Energy Centre", source: 'f nnJCPm9jBS5LgLi5FQuLXCAS' },
  // (most of it lies below a garden; 5 m is judged by eye on the drawing, for the walls that stand above the ground)
  w1338938023: { storeys: 1, h: 5, what: 'Gatineau Energy Centre', source: 'https://www.constructioncanada.net/?p=72877' },
  // (a row of houses on the map; the photograph shows one apartment building in their place)
  w620210011: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w620210010: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w620210009: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w481793806: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w620210008: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w481793780: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  w620210016: { storeys: 4, h: 14, what: 'apartments on Empress Avenue North', source: 'c Downtown Ottawa Aug 2026.jpg' },
  /* built since the City's survey, whose highest point there is the limit tools/build-ottawa-geodata.mjs keeps to */
  w242712137: { storeys: 5, h: 22, what: 'ARISE Building, Carleton University (its height: the federal survey)', source: 'https://carleton.ca/campus/buildings/arise-building/' },
  w620209991: { storeys: 5, steps: [[4, 0, 1, 0], [5, .08, .92, 2]], what: 'One Seventy Preston, its top storey set back', source: 'https://www.condodork.com/en/ottawa/one-seventy-preston-170-preston-st' },
  /* the City's model has the towers' height over their garage too: the federal survey sees its roof about level with the street */
  w681288913: { storeys: 1, h: 3, what: 'parking garage between 170 and 180 Lees Avenue', source: 'the federal height survey' },
  w681295658: { storeys: 4, h: 15.5, what: 'new building beside Greenfield Place', source: 'the federal height survey' },
  /* the survey measured the trees over this house; the slope of its roof is read off the photograph */
  w477886877: { storeys: 2, h: 8.5, what: 'house at 243-245 rue Champlain', source: 'c 243-245, rue Champlain.jpg', parts: [{ r: [-1447.8, -1415.6, -1447.2, -1421.4, -1445.6, -1421.1, -1445.1, -1426, -1434, -1424.6, -1434.3, -1422.2, -1433, -1422, -1433.7, -1416.7, -1435.2, -1416.9, -1435.6, -1414.2, -1442.8, -1414.9, -1444.2, -1415], p: [[6.15, 0, -.5], [10.8, 0, .5]] }] },
  /* trees and the flat hall behind it hid this church's shape from tools/shape-buildings.mjs: nave, transept and hall are written out by hand from the federal survey */
  w68661171: { storeys: 3, h: 15.3, what: 'Fourth Avenue Baptist Church', source: 'c Fourth Avenue Baptist Church – The Glebe.jpg', parts: [{ r: [359.27, 2060.62, 367.6, 2075.33, 347.16, 2086.91, 346.76, 2086.22, 341.03, 2083.81, 340.15, 2089.96, 332.21, 2075.96], p: [[6.228, 0.532, 0.94], [24.372, -0.532, -0.94]] },
    { r: [348.49, 2089.26, 341.87, 2093.01, 340.15, 2089.96, 341.03, 2083.81, 346.76, 2086.22], p: [[6.98, -1.218, 0.69], [17.62, 1.218, -0.69]] },
    { r: [338.35, 2061.44, 343.09, 2069.79, 332.21, 2075.96, 341.09, 2091.62, 338.56, 2093.05, 338.91, 2093.65, 330.64, 2098.34, 316.64, 2073.63], p: [[5.3, 0, 0]] },
    { r: [362.31, 2063.96, 366.25, 2070.92, 365.38, 2071.41, 361.44, 2064.45], p: [[5, 0, 0]] },
    { r: [358.34, 2060, 358.83, 2060.87, 354.74, 2063.19, 354.25, 2062.32], p: [[6, 0, 0]] }] }
};
/** Buildings over which the height survey still has what stood there before: tools/missing-blocks.mjs leaves them alone */
export const LEAVE = new Set(['w1282487454' /* the Cliff Energy Centre, in place of the old heating plant */]);
/** Outlines that leave something out on the map: id → [corners to take away, corners in their place]. The former Erskine church lacks the corner its tower stands on; the height survey has the tower there. */
export const OUTLINES = { w68588553: [[-951, 1142.5, -947.2, 1140.5, -946.9, 1140.9, -945.4, 1140.1, -948.6, 1134.3, -949.1, 1133.5], [-951.4, 1143.1, -954.6, 1137.3, -948.8, 1134.1]] };
/** The outline with that corner. Throws when the map has changed: then the correction has to be looked at again. */
export function wholeOutline(id, ring) {
  const o = OUTLINES[id]; if (!o) return ring; const [out, put] = o, n = ring.length; for (let i = 0; i < n; i += 2) if (out.every((v, k) => Math.abs(ring[(i + k) % n] - v) < .06)) { const rest = Array.from({ length: n - out.length }, (_, k) => ring[(i + out.length + k) % n]); return [...put, ...rest]; }
  throw new Error(`${id}: its outline has changed, js/newer-buildings.js no longer fits`);
}
/**
 * Buildings that OpenStreetMap still calls building sites, but that a photograph shows standing and clad. Their outlines come from there; h and the parts
 * were read off the photograph, with the camera's place worked out from the buildings around (metres; parts as in js/building-shapes.js).
 */
const DRONE = 'c Downtown Ottawa Aug 2026.jpg';
export const RISEN = {
  // (the map gives this one 31 storeys and its neighbour 36. On the photograph this one, the western, is the higher)
  w1594175942: { storeys: 36, h: 127, kind: 'apartments', what: 'Odenak, western tower', source: DRONE, parts: [
    { r: [-1478.1, 814, -1474.9, 818.4, -1521.1, 845, -1540.1, 824.3, -1506.2, 789.7, -1493.4, 790.5], p: [[14.5, 0, 0]] },
    { r: [-1524.5, 807.5, -1508.8, 824.5, -1486.5, 815, -1502.2, 798], y: 14.5, p: [[127, -0.1513, 0.1397]] }] },
  w1594175941: { storeys: 31, h: 110, kind: 'apartments', what: 'Odenak, eastern tower', source: DRONE, parts: [
    { r: [-1481.5, 771, -1436.1, 738.5, -1413, 778.8, -1421, 787.5, -1443.4, 799.8, -1469.5, 794], p: [[5, 0, 0]] },
    { r: [-1446, 785, -1439.6, 796.5, -1421.2, 787.2, -1413.4, 778.8, -1420.4, 766.2, -1436, 770], y: 5, p: [[8.1, 0, 0]] },
    { r: [-1441.5, 781, -1434.4, 793.3, -1421.5, 786.8, -1413.9, 778.8, -1420.6, 766.6, -1436, 770], y: 8.1, p: [[11.3, 0, 0]] },
    { r: [-1434, 775, -1428.2, 789.6, -1421.8, 786.4, -1414.4, 778.8, -1420.8, 767, -1432, 771], y: 11.3, p: [[14.5, 0, 0]] },
    { r: [-1478, 770.5, -1462, 780.5, -1448, 773, -1456, 755.5], y: 5, p: [[14.5, 0, 0]] },
    { r: [-1456, 754.5, -1442.5, 779, -1426, 774.5, -1439.5, 750], y: 5, p: [[110, -0.0976, 0.0538]] }] },
  w1271833261: { storeys: 6, h: 26, kind: 'library', what: 'Ādisōke, the library of the City and of Library and Archives Canada', source: DRONE },
  // (its lower levels are open to cars: https://www.ottawahospital.on.ca/en/patients-and-visitors/parking)
  r19545068: { storeys: 4, h: 13, kind: 'parking', what: 'the parking garage of the new Civic hospital at Dows Lake', source: 'f sopJyZeWhFBtnzIRGuxLxdJ0' }
};
/** Roofs the fit made too steep: the part that lies over the point `at` gets these faces, read off the federal height survey again */
export const PITCHED = {
  // (Rideau Hall's front block: eaves at 14.7 m, ridge at 19.8 m, as its pediment. The fit had taken the flagpole for the ridge)
  w68586153: [{ at: [578, -2600], p: [[14.69, 0.104, -0.334], [24.92, -0.104, 0.334]] }]
};
/** The same as buildings of the city data. at: turns a longitude and latitude into [x, z]; osm: OpenStreetMap's things; known: the ids the city has already */
export function risenBuildings(osm, at, known) {
  const idOf = (e) => e.type[0] + e.id, flat = (g) => g.slice(0, -1).flatMap((p) => at(p.lon, p.lat).map((v) => Math.round(v * 10) / 10)), rings = (e, role) => e.type === 'way' ? (role === 'outer' && e.geometry?.length > 3 ? [flat(e.geometry)] : []) : (e.members || []).filter((m) => m.role === role && m.geometry?.length > 3).map((m) => flat(m.geometry));
  return osm.filter((e) => RISEN[idOf(e)] && !known.has(idOf(e)) && rings(e, 'outer').length === 1).map((e) => {
    const id = idOf(e), n = RISEN[id], [ring] = rings(e, 'outer');
    return { id, ring, holes: rings(e, 'inner'), h: n.h, roofHeight: 0, roofShape: 'flat', levels: n.storeys, name: e.tags?.name || '', kind: n.kind, heightSource: 'photograph', ...(n.parts && { parts: n.parts }) };
  });
}
/** A guess where nobody says how high a building is, by what the map calls it: two storeys for a house, one for a station or a pavilion. */
export function assumedHeight(kind, area) {
  if (/^(garage|garages|shed|carport|service|hut)$/.test(kind)) return area > 400 ? 6 : 3;
  if (/^(train_station|pavilion|kiosk|roof)$/.test(kind)) return area < 40 ? 3 : 5.5;
  if (/^(industrial|commercial|retail|warehouse)$/.test(kind)) return area < 120 ? 4 : 8;
  if (kind === 'parking') return 9;
  if (/^(apartments|hospital|hotel|office|university|school|college|dormitory)$/.test(kind)) return area < 160 ? 9 : 14;
  return area < 40 ? 3 : area < 70 ? 4.5 : 7.5;
}
const flat = r => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]), metres = s => Math.round((s * 3.1 + 1.5) * 10) / 10;
/** What the ride should draw for a building of the map: { h, levels, parts } where the map's own height is wrong or missing, else null. ring: its outline [x, z, …]; shaped: has it parts with heights of their own on the map? */
export function corrected(id, ring, kind, area, heightSource, shaped = false) {
  const n = NEWER[id]; if (!n) return heightSource === 'default' && !shaped ? { h: assumedHeight(kind, area), levels: 0, parts: null } : null;
  const h = n.h ?? metres(n.storeys), up = s => s === n.storeys ? h : metres(s); let parts = n.parts || null;
  if (n.steps) { /* four corners: along 0 follows the first side, 1 the second */ const p = flat(ring), [a, b, c, d] = n.along ? [p[1], p[2], p[3], p[0]] : [p[0], p[1], p[2], p[3]], W = Math.hypot(d[0] - a[0], d[1] - a[1]), at = (u, v) => { const q = i => (a[i] + (b[i] - a[i]) * u) * (1 - v) + (d[i] + (c[i] - d[i]) * u) * v; return [q(0), q(1)]; };
    parts = n.steps.map(([s, from, to, side], i) => { const e = side / W; return { r: [at(from, e), at(to, e), at(to, 1 - e), at(from, 1 - e)].flat().map(v => Math.round(v * 100) / 100), y: i ? up(n.steps[i - 1][0]) : 0, p: [[up(s), 0, 0]] }; }); }
  return { h, levels: n.storeys, parts };
}
