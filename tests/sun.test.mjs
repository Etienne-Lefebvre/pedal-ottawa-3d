import test from 'node:test';
import assert from 'node:assert/strict';
import { clockShift, hourOf, moonAt, sinksTo, skyTurn, starAt, sunAt } from '../js/sun.js';
import { STARS } from '../js/stars.js';

const day = (month, date) => Math.round((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 1)) / 86400000);
const clock = (h) => `${Math.floor(h)}:${String(Math.floor(h * 60) % 60).padStart(2, '0')}`;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)} instead of ${b}`);

test('the sun stands as high at noon as the latitude and the season say', () => {
  // 90 - latitude + the sun's height above the equator: 23.44 degrees at the solstices, 0 at the equinoxes
  for (const [d, tilt] of [[day(6, 21), 23.44], [day(12, 21), -23.44], [day(3, 20), 0]]) {
    let best = 0; for (let h = 11; h < 14.5; h += 0.02) best = Math.max(best, sunAt(d, h).height);
    near(best, 90 - 45.42 + tilt, 0.5, `day ${d}`);
  }
});

test('noon is in the south, the evening in the west, the morning in the east', () => {
  const d = day(9, 22);
  near(sunAt(d, 12.92).bearing, 180, 2, 'noon');
  near(sunAt(d, sinksTo(d)).bearing, 270, 2, 'sunset at the equinox');
  assert.ok(sunAt(d, 8).dir[0] > 0 && sunAt(d, 17).dir[0] < 0, 'x is east');
  assert.ok(sunAt(d, 13).dir[2] > 0, 'z is south');
  near(Math.hypot(...sunAt(d, 15).dir), 1, 1e-9, 'length');
});

test('summer sun sets in the northwest, winter sun in the southwest', () => {
  near(sunAt(day(7, 15), sinksTo(day(7, 15))).bearing, 303, 1.5, 'July');
  near(sunAt(day(1, 15), sinksTo(day(1, 15))).bearing, 240, 1.5, 'January');
  assert.equal(clock(sinksTo(day(7, 15))).slice(0, 2), '20');
  assert.equal(clock(sinksTo(day(1, 15))).slice(0, 2), '16');
});

test('the clocks change on Sundays in March and November', () => {
  const on = (m, d) => clockShift(Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000), 2026);
  assert.deepEqual([on(3, 7), on(3, 8), on(10, 31), on(11, 1)], [-5, -4, -4, -5]);
});

test('each light of the menu has its sun, on every day of the year', () => {
  for (let d = 0; d < 366; d += 5) {
    const height = (light) => sunAt(d, hourOf(light, d)).height;
    assert.ok(height('midday') > 18, `midday on day ${d}`);
    assert.ok(height('golden') > 12 && height('golden') < 21, `golden hour on day ${d}: ${height('golden')}`);
    near(height('twilight'), -4, 0.05, `blue hour on day ${d}`);
    assert.ok(height('midnight') < -10, `night on day ${d}`);
    assert.ok(hourOf('golden', d) > hourOf('midday', d) && hourOf('twilight', d) > hourOf('golden', d), `the order on day ${d}`);
  }
});

test('the full moon stands high on winter nights and low on summer ones', () => {
  const height = (d) => Math.asin(moonAt(d, 23)[1]) * 180 / Math.PI;
  assert.ok(height(day(1, 15)) > 50 && height(day(7, 15)) > 10 && height(day(7, 15)) < 25, `${height(day(1, 15))}, ${height(day(7, 15))}`);
});

test('the stars are where they should be', () => {
  const at = (hundredths, turn) => starAt(hundredths[0] / 100, hundredths[1] / 100, turn), up = (dir) => Math.asin(dir[1]) * 180 / Math.PI;
  const find = (ra, dec) => { for (let i = 0; i < STARS.length; i += 4) if (Math.abs(STARS[i] / 100 - ra) < 0.1 && Math.abs(STARS[i + 1] / 100 - dec) < 0.1) return STARS.slice(i, i + 4); return assert.fail(`no star at ${ra}, ${dec}`); };
  // Polaris stands in the north, as high as the latitude, at any hour
  for (const h of [0, 7, 23]) { const p = at(find(37.95, 89.26), skyTurn(day(3, 3), h)); near(up(p), 45.42, 0.8, 'Polaris'); assert.ok(p[2] < 0 && Math.abs(p[0]) < 0.02, 'in the north'); }
  // Sirius is due south around midnight at the start of January, Vega nearly overhead on a July night
  const sirius = at(find(101.29, -16.72), skyTurn(day(1, 2), 0)); near(up(sirius), 90 - 45.42 - 16.72, 1, 'Sirius'); near(sirius[0], 0, 0.06, 'Sirius in the south');
  assert.ok(up(at(find(279.23, 38.78), skyTurn(day(7, 15), 23))) > 70, 'Vega');
  // where the sun is, seen by the stars: at the March equinox its right ascension is 0
  near(((skyTurn(day(3, 20), 13.12) + 180) % 360) - 180, 0, 1.5, 'the equinox');
});
