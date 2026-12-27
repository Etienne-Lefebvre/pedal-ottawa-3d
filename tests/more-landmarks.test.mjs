import test from 'node:test';
import assert from 'node:assert/strict';
import { MORE_LANDMARKS } from '../js/landmark-models.js';

// The landmarks of the large map. Its buildings aren't in Git, so what they have to match is written down here: the highest point in the
// federal surface survey, in metres above FRAME.H0, and the west, north, east and south end of the outline OpenStreetMap has for them.
const KNOWN = {
  'National Gallery of Canada': { top: 68, box: [-526, -1014, -335, -878] },
  'Canadian Museum of History': { top: 41, box: [-1320, -1153, -1137, -834] },
  'Supreme Court of Canada': { top: 67, box: [-1016, -157, -927, -64] },
  'Canadian Museum of Nature': { top: 66, box: [277, 876, 400, 971] },
  'Canadian War Museum': { top: 38, box: [-2047, 335, -1755, 518] },
  'Tabaret Hall': { top: 52, box: [479, -436, 572, -331] },
  'Senate of Canada Building': { top: 56, box: [-88, -437, 19, -355] },
  'Rogers Centre': { top: 54, box: [92, -416, 209, -296] },
  // (the survey ends at the dome's lantern, 61 m: its thin point follows the photographs)
  'Aberdeen Pavilion': { top: 64.5, box: [732, 2296, 836, 2379] },
  // (the outline goes 18 m farther west, where there is only a grassy slope with steps)
  'TD Place south stand': { top: 55.5, box: [688, 2536, 836, 2647] },
  'TD Place north stand': { top: 53.5, box: [597, 2396, 772, 2537] },
  'Embassy of the United States': { top: 60, box: [-245, -822, -167, -711] },
  // (with its terraces, which OpenStreetMap doesn't have)
  "Dow's Lake Pavilion": { top: 34, box: [-1026, 2697, -974, 2767] },
  'Royal Canadian Mint': { top: 38 },
  'Ottawa Station': { top: 34.5, box: [3163.4, 482.2, 3304.4, 590] },
  // (to the top of the flagpole; the ridge lies at 45)
  'Rideau Hall': { top: 54.6 },
  // (the ridge of its middle roof; the survey takes one height a metre)
  'Chinatown Royal Arch': { top: 47.5 },
  // (the O-Train's stations that the survey knows: the highest point of their roofs without the masts and wires beside them)
  'uOttawa station': { top: 37.4 }, 'Pimisi station': { top: 32 }, 'Bayview station': { top: 33 }, "Tunney's Pasture station": { top: 28.3 }, 'Lees station': { top: 26 }, 'Hurdman station': { top: 33.5 }, 'Tremblay station': { top: 32.7 },
  // (those of line 2, rebuilt since the survey: after photographs)
  "Dow's Lake station": { top: 26.8 }, 'Carleton station': { top: 24.5 }, 'Corso Italia station': { top: 28.2 },
  // (the survey's deck, 30.6, with its railing, and the plaza above the tunnel, 29, with the railing on the wall)
  'Corktown Footbridge': { top: 32 }, 'uOttawa underpass': { top: 30.1 },
  'Dominion Observatory': { top: 64 },
  // (these two hardly show in a survey with one height a metre: the ground there and their published heights, 9.27 and 30.5 m)
  'Maman': { top: 33 },
  'One Hundred Foot Line': { top: 58.8 }
};

for (const { build, buildings } of MORE_LANDMARKS) {
  const m = build(), known = KNOWN[m.name];
  test(`${m.name}: a sound model, as high as the survey, on its mapped footprint`, () => {
    assert.ok(known, 'its height is written down above'); let top = -Infinity; const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [kind, p] of m.parts) {
      assert.ok(['stone', 'copper', 'plain', 'bronze', 'glass', 'window', 'slate', 'lamp'].includes(kind), kind); const n = p.position.length / 3;
      assert.deepEqual([p.normal.length, p.uv.length, p.aColor.length, p.aData.length], [n * 3, n * 2, n * 3, n * 4]); for (const list of Object.values(p)) assert.ok(list.every(Number.isFinite), `${kind}: only numbers`);
      for (let i = 0; i < p.position.length; i += 3) { const [x, y, z] = p.position.slice(i, i + 3); top = Math.max(top, y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); }
    }
    assert.ok(Math.abs(top - known.top) < 2.5, `its highest point is ${top}, not ${known.top}`); assert.ok(m.triangles < 60000, `${m.triangles} triangles`);
    assert.equal(!!known.box, buildings.length > 0); known.box?.forEach((v, i) => assert.ok(Math.abs(box[i] - v) < 5, `side ${i} of its box is at ${box[i]}, not ${v}`));
  });
}
