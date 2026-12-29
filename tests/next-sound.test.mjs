// The sound of the ride (next/src/sound): the bike must not sound like an engine, and the town must not drown it
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';

const load = async () => { const { ride } = await import('../next/tools/node-ride.mjs'), { bands, loudness } = await import('../next/sound.mjs'); return { ...await ride('sound/cook.js'), bands, loudness }; };
const W = await load().catch(e => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; }), there = W ? {} : { skip: 'the engine is not on this computer' };
const cook = k => { const g = W.RECIPES[k](); for (;;) { const q = g.next(); if (q.done) return q.value; } };
/** A loop played for 4 s at 48 kHz, `rate` times as fast */
const play = ({ sr, ch }, rate = 1) => [0, 1].map(c => { const d = ch[c] || ch[0]; return Float32Array.from({ length: 192000 }, (_, i) => { const x = i * sr * rate / 48000, j = Math.floor(x); return d[j % d.length] + (d[(j + 1) % d.length] - d[j % d.length]) * (x - j); }); });

test('the loops of the bike and the town are whole', there, () => {
  for (const k of ['tyre', 'chain', 'wind', 'hum', 'setts7', 'paving7', 'hub6', 'gravel', 'leaves', 'river']) { const { ch, loop } = cook(k); assert.ok(loop, k); for (const d of ch) { let s = 0; for (let i = 1; i < d.length; i++) { assert.ok(Number.isFinite(d[i]), k + ' has a hole'); s += (d[i] - d[i - 1]) ** 2; } assert.ok(Math.abs(d[0] - d.at(-1)) < 6 * Math.sqrt(s / d.length), k + ' clicks where it starts again'); } }
});
test('a bicycle hisses, whirrs and clicks: hardly anything of it is as deep as an engine', there, () => {
  for (const [k, most] of [['tyre', 6], ['chain', 6], ['hub6', 3]]) { const [a, b] = W.bands(play(cook(k))); assert.ok(a + b <= most, `${k}: ${a + b} % of its power lies below 300 Hz`); }
  const car = W.bands(play(cook('petrol'))); assert.ok(car[0] + car[1] > 40, 'an engine is deep'); // so the measure can tell them apart
});
test('the sound of the wheels grows louder with the speed, not higher', there, () => {
  const src = fs.readFileSync(new URL('../next/src/sound/ears.js', import.meta.url), 'utf8'), rate = k => { const m = new RegExp(`m\\.set\\('${k}', [^;]*?, (\\.\\d+) \\+ v \\* (\\.\\d+),`).exec(src); assert.ok(m, k); return [+m[1], +m[2]]; };
  for (const k of ['tyre', 'wind']) { const [a, b] = rate(k), slow = a + 2 * b, fast = a + 11 * b; assert.ok(fast / slow < 1.12, `${k}: ${((fast / slow - 1) * 100).toFixed(0)} % higher at 40 km/h than at 7`); }
});
