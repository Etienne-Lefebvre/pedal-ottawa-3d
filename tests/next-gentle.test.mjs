// The lighter start (next/src/gentle.js): when a device gets it, and what follows from a start that failed.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { after, by, gentle, halved, isApple, stopped } from '../next/src/gentle.js';

const NOW = 1.8e12, DAY = 864e5, phone = { touch: true, now: NOW }, iphone = { base: 1, touch: true, now: NOW }, desk = { now: NOW };
/** What the page notes when it is stopped without a word, at the level that `r` gave it */
const killed = (r, more = {}) => ({ level: r.level, fails: r.fails, until: r.until, open: true, at: NOW - 1000, fine: false, step: 'Trees 40 %', ...more });

test('iPhones and iPads are known, also an iPad that says it is a Mac', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15';
  assert.ok(isApple({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 }));
  assert.ok(isApple({ userAgent: mac, maxTouchPoints: 5 })); assert.ok(!isApple({ userAgent: mac, maxTouchPoints: 0 }));
  assert.ok(!isApple({ userAgent: 'Mozilla/5.0 (Linux; Android 16; SM-S731B) AppleWebKit/537.36 Chrome/147.0 Mobile Safari/537.36', maxTouchPoints: 5 }));
  assert.ok(!isApple({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/147.0 Safari/537.36', maxTouchPoints: 10 }));
});

test('without a note, every device starts as it should', () => {
  assert.deepEqual([after({}, desk).level, after({}, phone).level, after({}, iphone).level], [0, 0, 1]);
  assert.equal(gentle, 0); assert.equal(stopped, null); assert.equal(by('usual', 'light', 'lightest'), 'usual'); // (outside a page)
});

test('an iPhone goes to the lightest start after one that failed, and then says so instead of trying for ever', () => {
  const a = after({}, iphone), b = after(killed(a), iphone), c = after(killed(b), iphone);
  assert.deepEqual([a.level, b.level, b.stop, c.level, c.stop], [1, 2, false, 2, true]); assert.deepEqual(c.last, { step: 'Trees 40 %', why: 'page' });
});

test('another phone has two lighter starts to go, a computer needs two failed starts for each', () => {
  const run = o => { const L = []; let r = after({}, o); for (let i = 0; i < 12 && !r.stop; i++) { L.push(r.level); r = after(killed(r), o); } return L.join(''); };
  assert.equal(run(phone), '012'); assert.equal(run(desk), '001122');
});

test('a page that was closed, or that was stopped long ago, is no failed start', () => {
  assert.equal(after({ open: false, at: NOW - 1000, fails: 1 }, phone).level, 0);
  assert.equal(after({ open: true, at: NOW - 2 * DAY }, phone).level, 0);
});

test('what helped is kept for a month, and a ride that ran for a while is never called impossible', () => {
  const b = after(killed(after({}, phone)), phone), closed = { level: b.level, until: b.until, open: false, at: NOW };
  assert.equal(after(closed, { ...phone, now: NOW + 29 * DAY }).level, 1); assert.equal(after(closed, { ...phone, now: NOW + 31 * DAY }).level, 0);
  const late = after({ level: 2, until: NOW + DAY, open: true, at: NOW - 1000, fine: true, fails: 0 }, iphone); assert.deepEqual([late.level, late.stop], [2, false]);
});

test('pictures of plain numbers are halved by the mean of four', () => {
  const d = new Uint8Array(4 * 2 * 4 * 2).fill(8); d.set([0, 0, 0, 0], 0); // two pictures of 4 × 2
  const o = halved(d, 4, 2, 2); assert.equal(o.length, 2 * 1 * 4 * 2); assert.deepEqual([...o.slice(0, 8)], [6, 6, 6, 6, 8, 8, 8, 8]);
});

test('the ride sets which corner of a triangle gives its constant value, as Safari needs it', () => assert.match(fs.readFileSync(new URL('../next/src/main.js', import.meta.url), 'utf8'), /FIRST_VERTEX_CONVENTION_WEBGL/));
