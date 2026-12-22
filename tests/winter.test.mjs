import assert from 'node:assert/strict';
import test from 'node:test';
import { iceOn, skatewayOpenOn, snowOn, temperatureOn, usualTemperature } from '../js/winter.js';

const day = (month, date) => (Date.UTC(2027, month - 1, date) - Date.UTC(2027, 0, 1)) / 86400000;

test('the usual temperatures follow the monthly means', () => {
  assert.ok(Math.abs(usualTemperature(day(1, 16)) + 10) < 0.3);
  assert.ok(Math.abs(usualTemperature(day(7, 17)) - 21.2) < 0.3);
  // (no jump over the new year)
  assert.ok(Math.abs(usualTemperature(364.9) - usualTemperature(0)) < 0.2);
});

test('rain never freezes and snow never melts as it falls', () => {
  for (let d = 0; d < 365; d += 5) {
    assert.ok(temperatureOn('pluie', d) > 0.8);
    assert.ok(temperatureOn('neige', d) <= 0.8);
  }
});

test('snow, ice and skating come and go in order', () => {
  assert.equal(snowOn(day(7, 15)), 0);
  assert.equal(iceOn(day(10, 20)), 0);
  assert.equal(snowOn(day(1, 15)), 1);
  assert.equal(iceOn(day(1, 15)), 1);
  assert.equal(snowOn(day(12, 25)), 1);
  for (let d = 0; d < 365; d++) if (skatewayOpenOn(d)) assert.equal(iceOn(d), 1, `day ${d}`);
  assert.ok(skatewayOpenOn(day(1, 11)) && skatewayOpenOn(day(3, 10)));
  assert.ok(!skatewayOpenOn(day(1, 10)) && !skatewayOpenOn(day(3, 11)) && !skatewayOpenOn(day(12, 25)));
});
