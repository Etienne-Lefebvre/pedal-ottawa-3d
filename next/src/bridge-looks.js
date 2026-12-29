// What the known bridges look like at the rider's height: one line per deck, found by a point on it, so that a new build of the map may number them differently. The steel, arches and piers of those with an `id` are in bridges.js.
// Sources: photographs under free licences, listed in tools/data/landmark-photos.md. A bridge that isn't here gets the plain look at the end.
//   at     a point on the deck                   thick  metres from its surface down to its underside
//   line   its middle line, for bridges.js       curb   height of the concrete under the railing, wide: how broad that is
//   rail   [kind, colour, height, metres between posts, thickness of the posts, colour of the posts]; the kinds are in railing.js
//   edge   concrete, pale, stone or steel; `rust` under a deck of steel
export const LOOKS = [
  { id: 'alexandra', at: [-900, -1034], line: [[-1189.2, -1189.7], [-681.5, -919.8]], thick: .35, curb: .12, wide: .2, edge: 0x7f847c, rail: ['bars', 0x8b908a, 1.15, 2.4, .08] },
  { id: 'commandaN', at: [-2845, 298], line: [[-2921.5, 122.5], [-2766.3, 479.6]], thick: .3, curb: .1, wide: .15, edge: 0x54382d, rail: ['cables', 0x9aa0a0, 1.2, 1.8, .07] },
  { id: 'chaudiere', at: [-1995, -85], line: [[-2059.3, -233.2], [-2053.6, -223.7], [-2020.4, -138.5], [-2003.1, -95.4], [-1961.7, -9.1], [-1958.4, -1.2]], thick: .4, curb: .5, wide: .35, edge: 'concrete', rail: ['tubes', 0x9aa0a0, 1.15, 2.4, .1] },
  { id: 'mintoE', at: [158, -2130], line: [[173.3, -2142.9], [142.2, -2118.2]], thick: .35, curb: .12, wide: .2, edge: 0xc9ccc8, rail: ['lattice', 0xd2d5d2, 1.15, 2.4, .08] },
  { id: 'mintoM', at: [89, -2073], line: [[119.8, -2099.5], [56.6, -2049.3]], thick: .35, curb: .12, wide: .2, edge: 0xc9ccc8, rail: ['lattice', 0xd2d5d2, 1.15, 2.4, .08] },
  { id: 'mintoW', at: [10, -1913], line: [[12.11, -1943.94], [6.85, -1882.51]], thick: .35, curb: .12, wide: .2, edge: 0xc9ccc8, rail: ['lattice', 0xd2d5d2, 1.15, 2.4, .08] },
  { id: 'laurier', at: [300, -167.6], line: [[356.1, -198.5], [244.6, -136.7]], thick: .5, curb: .2, wide: .35, edge: 'concrete', rail: ['lattice', 0x9a9d94, 1.2, 2.9, .24] },
  { id: 'bank', at: [635, 2730], line: [[606.8, 2659.7], [663.3, 2799.7]], thick: .55, curb: .5, wide: .4, edge: 'pale', rail: ['slots', 0xb9b6ac, 1.1, 2.9, .55] },
  { id: 'plaza', at: [-140, -400], line: [[-91, -401.3], [-125.4, -361]], thick: 1.15, curb: 1.1, wide: .3, edge: 'stone', rail: ['wall', 0xb9ae98, 1.1, 3, .4] },
  { id: 'pretoria', at: [755, 1060], line: [[798.4, 1047.5], [711, 1072.5]], thick: .5, curb: .25, wide: .35, edge: 'pale', rail: ['bars', 0x23272b, 1.15, 2.2, .14] },
  { id: 'king', at: [138.5, -261.7], line: [[377.2, -408], [84.9, -228.9]], thick: .45, curb: .3, wide: .35, edge: 'concrete', rail: ['bars', 0x1f2326, 1.2, 2.6, .16] },
  { id: 'cartier', at: [-770, -1786], line: [[-1081.1, -1905.5], [-458.1, -1666.3]], thick: .5, curb: .35, wide: .35, edge: 'pale', rail: ['bars', 0x6f7678, 1.2, 2.6, .1] },
  { id: 'portageN', at: [-1602, -160], line: [[-1629, -252.7], [-1575.8, -67.2]], thick: .55, curb: .3, wide: .4, edge: 'pale', rail: ['panels', 0x8c9193, 1.2, 3.6, .5, 'stone'] },
  { id: 'portageS', at: [-1497, 91.6], line: [[-1531, 32.2], [-1463.8, 151]], thick: .55, curb: .3, wide: .4, edge: 'pale', rail: ['panels', 0x8c9193, 1.2, 3.6, .5, 'stone'] },
  { id: 'champlain', at: [-5288, 1139], line: [[-5540.7, 926.6], [-5034.7, 1351.1]], thick: .5, curb: .35, wide: .4, edge: 'pale', rail: ['tubes', 0xb9bdbd, 1.35, 2.6, .12] },
  { id: 'champlainM', at: [-4963, 1450], line: [[-4997.6, 1397.1], [-4928.7, 1503.1]], thick: .5, curb: .35, wide: .4, edge: 'pale', rail: ['tubes', 0xb9bdbd, 1.35, 2.6, .12] },
  { id: 'champlainS', at: [-4858, 1722], line: [[-4867.5, 1645.6], [-4848.8, 1797.7]], thick: .5, curb: .35, wide: .4, edge: 'pale', rail: ['tubes', 0xb9bdbd, 1.35, 2.6, .12] },
  { id: 'flora', at: [925, 1773.9], line: [[860.4, 1769.7], [989.9, 1778]], thick: .4, curb: .12, wide: .2, edge: 'pale', rail: ['bars', 0xc6cac9, 1.3, 2.4, .06] },
  { id: 'adawe', at: [1801, -574.4], line: [[1851.4, -615.8], [1751.1, -533]], thick: .3, curb: .1, wide: .15, edge: 0x3d4246, rail: ['cables', 0xb4b9b9, 1.35, 2, .06] },
  { id: 'lemieux', at: [-2979, 795.5], line: [[-3011.8, 674], [-2946.7, 916.9]], thick: .5, curb: .25, wide: .3, edge: 'pale', rail: ['crossed', 0x1b1e20, 1.15, 2.5, .1] },
  { id: 'cummings', at: [1707, -1343], line: [[1609.7, -1381.7], [1804.8, -1304.9]], thick: .6, curb: .2, wide: .3, edge: 'pale', rail: ['balusters', 0xbfbbb0, 1.1, 3.4, .42, 'stone'] },
  { id: 'billings', at: [1150, 3532], line: [[1110.5, 3488.2], [1208.4, 3587.8]], thick: .34, curb: .25, wide: .3, edge: 'concrete', rail: ['bars', 0x47685c, 1.15, 2.4, .1] },
  { id: 'smyth', at: [1748, 2406.6], line: [[1637.3, 2365], [1860.2, 2448.3]], thick: .45, curb: .75, wide: .3, edge: 'concrete', rail: ['tubes', 0x8b9191, 1.25, 2.6, .1] },
  { id: 'dunbar', at: [317.7, 4230], line: [[250.9, 4093], [384.5, 4367.1]], thick: .55, curb: .5, wide: .35, edge: 'pale', rail: ['slots', 0xc9c4b6, 1.1, 3.4, .5] },
  { id: 'pooleys', at: [-1389, 481.7], line: [[-1369, 473.7], [-1409, 489.8]], thick: .45, curb: 1, wide: .4, edge: 'stone', rail: ['wall', 0x8b7f6c, 1.1, 3, .4] },
  { id: 'oconnor', at: [515.1, 1585.1], line: [[512.1, 1579.7], [518.2, 1590.6]], thick: .4, curb: .3, wide: .35, edge: 'pale', rail: ['slots', 0xbdb9ae, 1.05, 1.5, .4] },
  { id: 'montcalm', at: [-2669.7, -983.1], line: [[-2687.6, -991.3], [-2651.8, -975]], thick: .35, curb: .25, wide: .35, edge: 'pale', rail: ['crossed', 0x3b4749, 1.15, 2.6, .16] },
  { at: [-653, 5014.4], thick: .42, curb: .15, wide: .3, edge: 'pale', girders: 1, rail: ['bars', 0xdadcd8, 1.2, 1.9, .12] }, // Heron Road, the two bridges beside each other
  { at: [-656.6, 5044.4], thick: .42, curb: .15, wide: .3, edge: 'pale', girders: 1, rail: ['bars', 0xdadcd8, 1.2, 1.9, .12] },
  { id: 'commandaS', at: [-2580, 905], line: [[-2643.4, 759.7], [-2517.9, 1048.4]], thick: .3, curb: .1, wide: .15, edge: 0x54382d, rail: ['cables', 0x9aa0a0, 1.2, 1.8, .07] },
];
/** The plain look: a thin edge of concrete over girders, with a railing of upright bars */
export const PLAIN = { thick: .42, curb: .32, wide: .3, edge: 'concrete', girders: 1, rail: ['bars', 0x4a5053, 1.1, 2.4, .07] };
