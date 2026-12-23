import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LEVELS, PRESETS, pickLevel, pixelRatios, createGovernor } from '../js/quality.js';

test('each level asks for no more than the one above it', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    const lighter = PRESETS[LEVELS[i - 1]], fuller = PRESETS[LEVELS[i]];
    assert.deepEqual(Object.keys(lighter).sort(), Object.keys(fuller).sort());
    for (const key of Object.keys(fuller)) assert.ok(Number(lighter[key]) <= Number(fuller[key]), `${LEVELS[i - 1]} ${key}`);
  }
});

test('the level to open with: a lost graphics card, the address, the menu, an earlier step, the device', () => {
  assert.equal(pickLevel(), 'high');
  assert.equal(pickLevel({ phone: true }), 'low');
  assert.equal(pickLevel({ found: 'medium' }), 'medium');
  assert.equal(pickLevel({ chosen: 'high', found: 'low', phone: true }), 'high');
  assert.equal(pickLevel({ asked: 'medium', chosen: 'high' }), 'medium');
  assert.equal(pickLevel({ asked: 'high', chosen: 'high', fell: true }), 'low');
  assert.equal(pickLevel({ asked: 'ultra', chosen: 'nonsense', found: 'auto' }), 'high');
});

test('pixels: every one on High, capped on a big screen on Low, sharper on a dense small one', () => {
  assert.deepEqual(pixelRatios({ width: 2560, height: 1440, ...PRESETS.high }), { start: 1, max: 1 });
  const big = pixelRatios({ width: 2560, height: 1440, ...PRESETS.low });
  assert.ok(big.max < 0.8 && big.start === big.max, JSON.stringify(big));
  assert.ok(2560 * 1440 * big.max ** 2 <= PRESETS.low.pixels + 1);
  assert.deepEqual(pixelRatios({ width: 412, height: 860, density: 2.6, ...PRESETS.low }), { start: 1, max: 1.5 });
  assert.equal(pixelRatios({ width: 7680, height: 4320, ...PRESETS.low }).max, PRESETS.low.minScale);
});

// `cost(level)`: ms per frame there. Returns the level after `seconds`, and what was remembered
function ride(cost, seconds, from = 'high') {
  let level = from, now = 1, saved = null;
  const steps = [], governor = createGovernor({ from, settled: (id) => { saved = id; } });
  while (now < seconds * 1000) {
    const ms = cost(level, now);
    now += ms;
    const next = governor.update(ms, now);
    if (next) { level = next; steps.push(next); }
  }
  return { level, saved, steps, done: governor.done };
}

test('a fast computer stays on High, whatever hitches there are', () => {
  assert.deepEqual(ride((_, now) => (Math.floor(now / 16.7) % 400 === 0 ? 900 : 16.7), 120).steps, []);
});

test('a slow computer goes down until it is fast enough, and that is remembered', () => {
  assert.deepEqual(ride((l) => ({ high: 30, medium: 18, low: 12 })[l], 60), { level: 'medium', saved: 'medium', steps: ['medium'], done: false });
  const slower = ride((l) => ({ high: 60, medium: 38, low: 20 })[l], 60);
  assert.equal(slower.level, 'low');
  assert.equal(slower.saved, 'low');
  // (a very slow one: frames over 100 ms are its normal frames)
  assert.equal(ride((l) => ({ high: 140, medium: 125, low: 90 })[l], 90).level, 'low');
});

test('where lighter is not faster (a display held at 30 a second), it goes back up and leaves it', () => {
  assert.deepEqual(ride(() => 33.3, 120), { level: 'high', saved: null, steps: ['medium', 'low', 'high'], done: true });
});

test('every level is in the menu, in both languages', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['auto', ...LEVELS]) assert.match(html, new RegExp(`data-quality="${id}"[^>]*><span class="pop-name" data-fr="[^"]+">`));
});
