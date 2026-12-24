// Many phones have no WebGPU and draw with WebGL instead, where some things only work when asked for.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const folder = new URL('../js/', import.meta.url);
const sources = readdirSync(folder).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, folder), 'utf8')]);

test('tables that shaders read by number are textures on WebGL', () => {
  // (three.js ignores the number there without setPBO(true): the crowd became shapes hundreds of metres wide)
  let found = 0;
  for (const [file, text] of sources) for (const line of text.split('\n')) {
    if (!/\b(attributeArray|instancedArray)\(/.test(line)) continue;
    found++;
    assert.match(line, /\.setPBO\(true\)/, `${file}: ${line.trim()}`);
  }
  assert.ok(found > 0);
});

test('a table that changes is sent to that texture too', () => {
  const text = sources.find(([f]) => f === 'pedestrians.js')[1];
  assert.match(text, /attr\.pbo\.needsUpdate = true/);
});
