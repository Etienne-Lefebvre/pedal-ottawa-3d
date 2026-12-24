import assert from 'node:assert/strict';
import test from 'node:test';
import { createAtmosphere, hazeGlow, skyAverage, skyPlace } from '../js/atmosphere.js';
import { cloudNoise } from '../js/cloud-noise.js';

const sin = (degrees) => Math.sin(degrees * Math.PI / 180);
const air = createAtmosphere();
const look = (up, beside, sun) => { const a = [0, 0, 0], m = [0, 0, 0]; air.look(up, beside, sun, a, m); return a.map((v, i) => v + m[i] / (4 * Math.PI)); };

test('the midday sky is blue overhead, paler and brighter near the horizon', () => {
  const top = look(1, 1, sin(55)), low = look(sin(2), -1, sin(55));
  assert.ok(top[2] > 2 * top[0] && top[2] > 1.4 * top[1]);
  assert.ok(low[0] > 3 * top[0]);
  assert.ok(low[2] / low[0] < 0.6 * top[2] / top[0]);
});

test('sunlight turns red as the sun sinks, and goes out below the horizon', () => {
  const high = air.sunAt(sin(60)), low = air.sunAt(sin(4)), gone = air.sunAt(sin(-3));
  assert.ok(high.every((v) => v > 0.6 && v < 1));
  assert.ok(low[0] > 4 * low[2] && low[0] < high[0]);
  assert.deepEqual(gone, [0, 0, 0]);
});

test('after sunset the sky overhead stays blue, not purple', () => {
  const [red, green, blue] = look(1, 1, sin(-4));
  assert.ok(blue > 1.5 * red && blue > green && green > 0.8 * red);
});

test('the tables hold the sky where the shaders look for it', () => {
  const size = 48, sun = sin(36), table = air.tables(sun, size, size), a = [0, 0, 0], m = [0, 0, 0];
  for (const [up, beside] of [[sin(3), 0.9], [sin(20), -0.4], [sin(70), 0.2]]) {
    const [u, v] = skyPlace(up, beside), x = u * (size - 1), y = v * (size - 1), i = Math.floor(x), j = Math.floor(y);
    const at = (k) => { const p = (dx, dy) => table.air[((j + dy) * size + i + dx) * 4 + k]; return (p(0, 0) * (1 - x + i) + p(1, 0) * (x - i)) * (1 - y + j) + (p(0, 1) * (1 - x + i) + p(1, 1) * (x - i)) * (y - j); };
    air.look(up, beside, sun, a, m);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(at(k) / a[k] - 1) < 0.03, `${up} ${beside} ${at(k)} ${a[k]}`);
  }
});

test('the average of the sky is between its darkest and its brightest spot, and haze throws 1 in all', () => {
  const sun = sin(55), [red, , blue] = skyAverage(air.tables(sun), sun);
  assert.ok(red > look(1, 1, sun)[0] * 0.8 && blue < look(sin(2), 1, sun)[2]);
  let all = 0;
  for (let n = 0; n < 4000; n++) all += hazeGlow(-1 + (n + 0.5) / 2000) * 2 * Math.PI / 2000;
  assert.ok(Math.abs(all - 1) < 0.01);
});

test('the noise of the clouds repeats without a seam, and every value is as common as any other', () => {
  const size = 32, noise = cloudNoise(size), at = (x, y, z, c) => noise[(((z % size) * size + (y % size)) * size + (x % size)) * 2 + c];
  for (const c of [0, 1]) {
    let within = 0, across = 0;
    const share = [0, 0, 0, 0];
    for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) {
      within += Math.abs(at(15, y, z, c) - at(16, y, z, c)) + Math.abs(at(y, 15, z, c) - at(y, 16, z, c)) + Math.abs(at(y, z, 15, c) - at(y, z, 16, c));
      across += Math.abs(at(31, y, z, c) - at(32, y, z, c)) + Math.abs(at(y, 31, z, c) - at(y, 32, z, c)) + Math.abs(at(y, z, 31, c) - at(y, z, 32, c));
      for (let x = 0; x < size; x++) share[Math.min(3, at(x, y, z, c) >> 6)]++;
    }
    assert.ok(across < 1.3 * within, `${across} ${within}`);
    for (const n of share) assert.ok(Math.abs(n / size ** 3 - 0.25) < 0.02, String(share));
  }
});
