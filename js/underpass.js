// Below: footbridges with a model of their own, and the ground at their ends (at the end of this file). First:
// Tunnels for bicycles with a hollow at the end, where the ground lies on two levels: what is around and above the hollow is the upper one. Pure data, read by the map (next/tools/underpass.py)
// and by the model that lines the tunnel (js/landmark-uottawa.js). [x, z] and [x, z, height] in the coordinates of the ride, heights in metres above H0 (js/ottawa-frame.js).
//
// uOttawa: the tunnel from the light on Colonel By Drive below Nicholas Street and the O-Train station, and the ramp that winds up from it to the campus. Outlines after OpenStreetMap and the federal survey of 1 m,
// where the hollow is plain to see; heights after that survey; the tunnel's width and height (6 m, 2.8 m) after a photograph, "UOttawa Station 2589" (tools/data/landmark-photos.md).
/** Pimisi's own axes: along the tracks towards the east-north-east from the middle of the northern track above the passage's western side, and across them to the south */
export const PIMISI_FRAME = { ox: -1648.3, oz: 818.3, ux: 0.9131, uz: -0.4077 };
const PIMISI = (L) => L.map(([a, b]) => [PIMISI_FRAME.ox + PIMISI_FRAME.ux * a - PIMISI_FRAME.uz * b, PIMISI_FRAME.oz + PIMISI_FRAME.uz * a + PIMISI_FRAME.ux * b].map((v) => Math.round(v * 100) / 100));

export const UNDERPASSES = [{
  name: 'uOttawa',
  // the middle of the tunnel, from its portal to the hollow, and half its width
  axis: [[792.4, 57.6, 24.75], [805, 44.5, 24.86], [820.4, 23.3, 24.98]], half: 3, high: 2.8,
  // the ramp from the tunnel's mouth to the campus, every 3 m; from metre `up` on it lies on the upper level
  ramp: [[819.4, 20.1, 24.98], [820.95, 17.45, 25.11], [823.35, 15.55, 25.28], [826.4, 15.05, 25.47], [829.54, 15.33, 25.63], [832.37, 16.25, 25.78], [835.12, 17.45, 25.92], [838.08, 17.93, 26.03], [841.05, 17.71, 26.15], [843.63, 16.22, 26.28], [845.45, 13.87, 26.43], [846.29, 11.02, 26.58], [846.28, 8.06, 26.73], [845.2, 5.29, 26.86], [843.23, 3.09, 26.99], [840.54, 1.77, 27.12], [837.64, 1.07, 27.24], [834.7, 1.54, 27.33], [832.31, 3.34, 27.41], [830.13, 5.4, 27.51], [827.93, 7.43, 27.61], [825.48, 9.15, 27.72], [822.69, 10.15, 27.84], [819.72, 10.31, 27.99], [816.83, 9.59, 28.17], [814.33, 7.97, 28.36], [812.84, 5.43, 28.53], [812.32, 2.49, 28.67], [812.7, -0.48, 28.77], [813.69, -3.31, 28.81], [814.79, -6.1, 28.82], [815.15, -7.03, 28.83]], up: 57.2, wide: 4,
  // the hollow under the open sky
  open: [[820.8, 12.6], [817.3, 12.1], [814.9, 11.1], [814.1, 10.5], [812.9, 11.4], [812.9, 17.3], [817.97, 21.36], [822.83, 25.23], [825.1, 27], [825.4, 24.9], [826.9, 22.6], [830.4, 22.6], [832.8, 25.1], [835.2, 22.9], [831.8, 19.3], [821.8, 19.3], [821.7, 18.8], [826.3, 17.5], [828.2, 17.3], [834.2, 18.4], [834, 19.3], [837.5, 20.1], [841.1, 20], [843, 19.3], [844.3, 18.4], [845.7, 17.3], [846.7, 16.1], [847.9, 13.7], [848.6, 10], [848.5, 8.2], [847.8, 5.6], [846.6, 3.5], [845.3, 1.9], [842.7, .3], [840.3, -.7], [837.5, -1.1], [835.7, -.9], [833.7, -.4], [830.5, 2], [828.5, 4], [831.5, 7], [829.9, 8.7], [827.3, 10.6], [824.3, 12.1]],
  // the lawn that the ramp goes round
  island: [[830.6, 13.5], [831.6, 13.7], [835.7, 15.5], [838, 15.9], [840.3, 15.8], [841.1, 15.5], [842, 15], [842.6, 14.4], [843.3, 13.7], [844, 12.4], [844.5, 9.8], [844.4, 8.8], [844, 7.2], [843.2, 5.9], [842.5, 5], [841, 4.1], [839.1, 3.3], [837.3, 3], [836.3, 3.2], [835.5, 3.4], [834.6, 4.1], [832.8, 5.5], [833.2, 6], [833.4, 6.5], [833.5, 7.1], [833.4, 7.6], [833, 8.3], [831.2, 10.1]],
  // the foot of the walls on Colonel By Drive, with the ground on the upper level to the left of it, and the height of the ground before them
  front: [[772.5, 50.8, 24.9], [777.5, 55.3, 24.9], [780.5, 57.4, 24.8], [787.2, 57.8, 24.75], [789.4, 54.72, 24.75], [790.24, 55.52, 24.75], [794.56, 59.68, 24.75], [795.2, 60.3, 24.75], [794, 62.5, 24.7], [793.9, 67.5, 24.6], [795.3, 70.6, 24.6], [799.5, 74.8, 24.6], [804.5, 79.3, 24.6], [812, 84.5, 24.7]],
  // the stairs from the mouth to the campus: [from, to, height at the foot, at the top], and the landing between them. Their heights are the survey's; it leaves room for more steps than the six and six of the map
  stairs: [[[823.86, 24.33], [826, 20.95], 25, 26.7], [[831.1, 20.95], [834, 24], 26.7, 28.45]], landing: [[826, 20.95], [831.1, 20.95], 26.7],
  // the City's lines of the two lanes don't lie in the tunnel's middle: these points of OpenStreetMap move by up to a metre
  moved: { 11867219463: [791.32, 56.56], 6260288332: [803.85, 43.54], 7380723802: [809.07, 36.36], 307091904: [819.4, 20.1], 1116090491: [820.8, 17.6], 11867219454: [822.6, 16], 7017569452: [823.9, 15.4], 5680729057: [825.8, 15.1], 9351357730: [793.48, 58.64], 11867225669: [806.15, 45.46], 12193194763: [809.24, 41.2], 9351357726: [811.7, 37.8], 9351357723: [822.7, 23.3] },
  tunnels: ['w27955871', 'w1013581188'],
  // two small trees on the lawn and two between the ramp's walls, as a photograph shows them: [x, z, height, width of the crown]
  trees: [[837.2, 6.2, 3.6, 2.2], [840.6, 9.4, 3.4, 2.1], [819.4, 14.4, 3.8, 2.4], [823.4, 13.4, 3.2, 2]]
}];

/** Stations on a base of concrete that the survey's bare earth leaves out, with a path below their tracks. The base is an upper level with one height; below it lies the ground of the survey. poly: its outline, below:
 *  the ways that pass under it, path: the middle of that passage and half its width, mouths: where one rides in and out. The model (js/landmark-stations.js) brings its walls and railings */
export const BASES = [{
  // Pimisi: the tracks lie level at 14.2 (the survey's surface west and east of it); towards Booth Street's bridge plain ground at that height goes on (MOUNDS), because the two upper levels may not come near each other. The passage and the station: OpenStreetMap
  name: 'Pimisi', base: true, top: 14.2, slab: 0.7,
  poly: PIMISI([[-36, -4.2], [6.9, -4.2], [6.9, -6.5], [43.5, -6.5], [43.5, 15.3], [-36, 15.3]]), below: ['w724818604', 'w725237387'],
  path: PIMISI([[2.4, -4.2], [2.4, 15.3]]), half: 2.5, mouths: PIMISI([[2.4, -4.2], [2.4, 15.3]])
}];

/** Footbridges with a model of their own (js/landmark-*.js), which brings the railings and whatever carries the deck. By OpenStreetMap id. ys: heights of the deck, evenly spaced along the bridge, in metres
 *  above H0, from the surface of the federal 1 m survey with the railings taken off. centre: a yellow line along its middle, after a photograph */
export const FOOTBRIDGES = {
  // Corktown: a hump of 1.3 m, which OpenStreetMap doesn't have
  w264164459: { ys: [29.35, 29.6, 29.85, 30.07, 30.25, 30.4, 30.52, 30.6, 30.62, 30.6, 30.52, 30.4, 30.2, 29.97, 29.75, 29.52, 29.3], slab: 0.45, centre: true }
};

/** Streets that go on at the height of their bridge, between walls (RAISED_STREETS in next/tools/build_map.py), from a to b and `half` metres to both sides. js/terrain.js raises the ground to meet the end of a bridge; here it
 *  doesn't, because that would lean a hill against the walls which the survey doesn't show */
export const RAMPS = [{ name: 'Booth Street, from its bridge at Pimisi down to Fleet Street', a: [-1606.7, 733.3], b: [-1658.7, 602.3], half: 14 }];

/** Raised ground that the survey's bare earth leaves out, because it has walls around it. lines: [x, z, height] along what one rides and walks on; the ground takes their heights up to `reach` metres from them,
 *  and between them inside `fill`. trees: [x, z, height, crown, shape, genus] as the City's list of trees has them */
export const MOUNDS = [{
  // the survey took the ramp for a bridge and shows the ground 3 m below it; these are its surface
  name: 'City Centre Avenue, the ramp up to the bridge beside Somerset Street West',
  lines: [[[-1916.7, 1478.7, 16.25], [-1928, 1483.5, 17.2], [-1936, 1486.9, 17.65], [-1950, 1492.9, 18.28], [-1965, 1499.3, 18.68], [-1980, 1505.7, 19.38], [-1990, 1509.9, 19.98]]],
  reach: 4.6, fill: [[-1915.5, 1481.5], [-1988.8, 1512.7], [-1991.2, 1507.1], [-1917.9, 1475.9]], trees: []
}, {
  // behind that bridge the lane goes on for 250 m on the upper level of a building, which the ride doesn't have: it is only level for its first metres
  name: 'City Centre Avenue, behind the bridge', lines: [[[-2018.9, 1505.2, 20.63], [-2023, 1498.2, 20.4]]], reach: 3.2, fill: [[-2016.5, 1503.8], [-2021.3, 1506.6], [-2025.4, 1499.6], [-2020.6, 1496.8]], trees: []
}, {
  name: 'Pimisi, the tracks below Booth Street', lines: [[...PIMISI([[42, 0], [86, 0]]).map((p) => [...p, 14.2])], [...PIMISI([[42, 12.9], [84, 12.9]]).map((p) => [...p, 14.2])]], reach: 4, fill: PIMISI([[42, -4], [86, -4], [84, 15], [42, 15]]), trees: []
}, {
  name: 'Corktown Footbridge, eastern landing',
  // the landing from the bridge to its end, which the survey shows 0.4 m higher: so close above the lower arm of the ramp the ride's grid of 4 m would tilt that arm; then the ramp, down to the lawn, and the steps
  lines: [[[688, 40.9, 29.3], [694.2, 35.3, 28.8]], [[688, 40.9, 29.3], [674.7, 25.6, 28.65], [678.6, 21.8, 28.6], [693, 30.75, 28.2], [702.6, 36.7, 27.7]], [[694.2, 35.3, 28.8], [700.4, 39.5, 27.65]]],
  reach: 3.6, fill: [[688, 40.9], [674.7, 25.6], [678.6, 21.8], [702.6, 36.7], [700.4, 39.5], [694.2, 35.3]],
  // low pines in the bed between the two arms of the ramp, after a photograph; where each one stands is a guess
  trees: [[686.6, 34.6, 1.7, 1.9, 7, 1], [688.6, 32.7, 1.5, 1.8, 7, 1], [685.2, 31.6, 1.9, 2, 7, 1], [683.1, 30.6, 1.4, 1.7, 7, 1], [681.6, 28, 1.8, 1.9, 7, 1], [685.4, 29, 1.5, 1.7, 7, 1], [690.6, 34.3, 1.4, 1.7, 7, 1]]
}];
