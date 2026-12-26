// js/newer-buildings.js — the heights of buildings the map's height data gets wrong. The federal survey was flown before some buildings stood or were finished, so it shows the
// ground, the house that was there before, or half a tower. Each of those is here with its storeys and where they are written. next/tools/gather.mjs corrects the ride's buildings with it.
//   storeys: their number; h: the height in metres where the source gives one; steps: [storeys, from, to, side] pieces of the outline where the building steps back:
//   from and to are shares of its length, counted from its first corner, and side is how far a piece stands back from the long walls (metres)
const OSM = 'OpenStreetMap, building:levels';
export const NEWER = {
  w1144573701: { storeys: 27, steps: [[6, 0, 1, 0], [27, .2, .88, 2]], along: 1, what: '180 Metcalfe, a tower on the old Medical Arts Building', source: 'https://obj.ca/council-green-lights-plan-for-27-storey-tower-at-metcalfe-street-medical-arts-building-site' },
  w1298616534: { storeys: 29, what: 'The Dale, 99 Parkdale', source: 'https://skyscraperpage.com/b38153' },
  w640599271: { storeys: 25, h: 79, what: 'The Emmy, 75 Slater', source: 'https://skyscraperpage.com/b134325' },
  w1335967351: { storeys: 17, h: 52, what: 'The Clemow, 275 Carling', source: 'https://skyscraperpage.com/forum/showthread.php?p=10276046' },
  w1594180065: { storeys: 22, steps: [[7, 0, 1, 0], [10, .16, 1, 0], [22, .36, 1, 0]], along: 0, what: 'behind the Major building, 126 York (the steps after the drawing there)', source: 'https://bpa.ca/projects/126-york-street-hotel-and-apartments/' },
  w993680644: { storeys: 15, what: 'Aalto', source: 'https://skyscraperpage.com/b135438' },
  w1204686455: { storeys: 12, what: 'rue Champlain', source: OSM },
  w1056537122: { storeys: 9, what: 'Recital, 36 Robinson', source: 'https://obj.ca/developer-pitches-nine-storey-apartment-building-in-sandy-hill/' },
  w951334418: { storeys: 8, h: 32, what: 'offices at Zibi', source: OSM },
  w975128320: { storeys: 6, what: 'John Howard Society, 289 Carling', source: 'https://glebeannex.ca/archives/3428' },
  w1206600094: { storeys: 6, h: 19, what: 'The Posthouse, 377 Winona', source: 'https://skyscraperpage.com/forum/showthread.php?p=10096662' },
  w686654019: { storeys: 6, what: 'Dwell Hintonburg, 92 Hinton', source: OSM },
  w1372703545: { storeys: 6, what: 'near 171 Armstrong, counted on the photograph', source: 'f mDcj4XrTaT7BGkelpDmwmrLZ' },
  w1056537121: { storeys: 5, what: 'Recital, 19 Robinson', source: 'https://www.rew.ca/rentals/6290352/36-robinson-avenue-ottawa-on' },
  w1213165314: { storeys: 4, what: 'The Livmore Westboro Village, 300 McRae', source: OSM },
  w386102600: { storeys: 4, what: '157 Holland', source: OSM },
  w1504087596: { storeys: 4, what: '52 Garland', source: OSM },
  w1562193651: { storeys: 4, what: 'apartments in Hull', source: OSM },
  w1249183636: { storeys: 3, h: 11.5, what: '212 Donald', source: 'https://skyscraperpage.com/forum/showthread.php?p=10021879' },
  w478970317: { storeys: 3, what: '370 Athlone', source: OSM }
};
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
  const h = n.h ?? metres(n.storeys), up = s => s === n.storeys ? h : metres(s); let parts = null;
  if (n.steps) { /* four corners: along 0 follows the first side, 1 the second */ const p = flat(ring), [a, b, c, d] = n.along ? [p[1], p[2], p[3], p[0]] : [p[0], p[1], p[2], p[3]], W = Math.hypot(d[0] - a[0], d[1] - a[1]), at = (u, v) => { const q = i => (a[i] + (b[i] - a[i]) * u) * (1 - v) + (d[i] + (c[i] - d[i]) * u) * v; return [q(0), q(1)]; };
    parts = n.steps.map(([s, from, to, side], i) => { const e = side / W; return { r: [at(from, e), at(to, e), at(to, 1 - e), at(from, 1 - e)].flat().map(v => Math.round(v * 100) / 100), y: i ? up(n.steps[i - 1][0]) : 0, p: [[up(s), 0, 0]] }; }); }
  return { h, levels: n.storeys, parts };
}
