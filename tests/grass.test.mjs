// tests/grass.test.mjs
// The lawns through the year (js/winter.js) and the plots that the blades of grass stand in (js/grass-plots.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLOT, lawnPlots, plotOfBlades } from '../js/grass-plots.js';
import { strawOn } from '../js/winter.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';

test('lawns are straw when the snow melts, green from May to October and fading before the snow', () => {
  assert.equal(strawOn(94), 1); // 5 April
  for (let day = 130; day < 290; day++) assert.ok(strawOn(day) < 0.1, `day ${day}`); // 11 May to 17 October
  assert.ok(strawOn(318) > 0.15 && strawOn(318) < 0.45); // 15 November
  assert.ok(strawOn(334) > strawOn(318)); // 1 December
});

test('the plots with lawn are those inside its outline and along it, without its holes', () => {
  const plots = lawnPlots([{ ring: [1, 1, 21, 1, 21, 13, 1, 13], holes: [[7, 5, 15, 5, 15, 11, 7, 11]] }]);
  assert.ok(plots.has(1, 1) && plots.has(0, 0) && plots.has(10, 6));
  assert.ok(!plots.has(12, 3) && !plots.has(-1, 0) && !plots.has(5, 8));
  assert.ok(!plots.has(5, 3), 'the middle of the hole');
  assert.ok(lawnPlots([{ ring: [-9, -9, -1, -9, -1, -1, -9, -1] }]).has(-3, -3), 'west and north of the origin too');
});

test('every blade of grass in a park starts in a plot that counts as lawn', () => {
  const park = CITY_DATA.parks.find((p) => p.name === 'Confederation Park'), plots = lawnPlots([park]);
  let area = 0;
  for (let i = 0; i < park.ring.length; i += 2) { const j = (i + 2) % park.ring.length; area += park.ring[i] * park.ring[j + 1] - park.ring[j] * park.ring[i + 1]; }
  assert.ok(plots.size * PLOT * PLOT > Math.abs(area / 2) * 0.98 && plots.size * PLOT * PLOT < Math.abs(area / 2) * 1.12);
});

test('a plot close by has the blades of one further away, and extra ones after them', () => {
  const far = plotOfBlades(1200, 0), close = plotOfBlades(1800, 1, { steady: 1200 });
  for (let b = 0; b < 1800; b++) {
    const [x, z] = close.blade.subarray(b * 20), [turn, high] = close.kind.subarray(b * 20);
    if (b < 1200) assert.deepEqual([x, z, turn, high], [...far.blade.subarray(b * 12, b * 12 + 2), ...far.kind.subarray(b * 12, b * 12 + 2)]);
    else assert.ok(high < 0);
  }
});

test('one plot of blades is filled evenly, and the blades are as high as a mown lawn', () => {
  for (const joints of [0, 1]) {
    const { blade, kind, index } = plotOfBlades(900, joints), corners = joints ? 5 : 3, quarters = [0, 0, 0, 0];
    assert.equal(blade.length, 900 * corners * 4);
    assert.equal(index.length, 900 * (joints ? 9 : 3));
    assert.ok(Math.max(...index) < 900 * corners);
    for (let b = 0; b < 900; b++) {
      const [x, z] = blade.subarray(b * corners * 4), high = kind[b * corners * 4 + 1];
      assert.ok(Math.abs(x) <= 1 && Math.abs(z) <= 1);
      assert.ok(high >= 0.035 && high <= 0.08);
      quarters[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)]++;
    }
    for (const n of quarters) assert.ok(n > 200 && n < 250, String(quarters));
  }
});
