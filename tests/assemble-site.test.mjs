import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { assembleSite, withChoice } from '../tools/assemble-site.mjs';

test('the published page only uses files of its own version', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-ottawa-')), out = path.join(dir, 'site');
  try {
    await assembleSite(out, 'abc123');
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    const own = [...html.matchAll(/(?:href|src)="(\.\/[^"?]+)/g)].map((m) => m[1]);
    assert.ok(own.length > 70, `${own.length} files`);
    for (const file of own) { assert.ok(file.startsWith('./v/abc123/'), file); assert.ok(fs.existsSync(path.join(out, file)), file); }
    assert.ok(fs.existsSync(path.join(out, 'v/abc123/data/ottawa-terrain.bin'))); // (js/terrain.js: ../data/ from its own address)
    assert.ok(fs.existsSync(path.join(out, 'LICENSE')) && fs.existsSync(path.join(out, '.nojekyll')));
    assert.ok(!fs.existsSync(path.join(out, 'next')) && !html.includes('slopottawa.ride'), 'only the first ride, unless asked');
    await assert.rejects(assembleSite(out, 'abc123'), /exists/);
    await assert.rejects(assembleSite(path.join(dir, 'other'), '../x'), /version/);
    await assert.rejects(assembleSite(path.join(dir, 'other'), 'abc123', 'all'), /which rides/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('with both rides, computers go on to the new one and phones stay', () => {
  const html = withChoice(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')), script = /<head>\s*<script>([\s\S]*?)<\/script>/.exec(html)[1];
  assert.match(html, /href="\.\/\?ride=new"/);
  const kept = {}, visit = (search, coarse, broken = false) => {
    let went = 'stays';
    const localStorage = { getItem: (k) => { if (broken) throw new Error('blocked'); return kept[k] ?? null; }, setItem: (k, v) => { if (broken) throw new Error('blocked'); kept[k] = v; } };
    vm.runInNewContext(script, { URLSearchParams, localStorage, location: { search, hash: '', replace: (to) => { went = to; } }, matchMedia: (q) => ({ matches: q === '(pointer: coarse)' && coarse }) });
    return went;
  };
  assert.equal(visit('', false), './next/');
  assert.equal(visit('', true), 'stays');
  assert.equal(visit('?lang=fr', false), './next/?lang=fr');
  assert.equal(visit('?ride=first', false), 'stays'); // chosen by hand, and remembered
  assert.equal(visit('', false), 'stays');
  assert.equal(visit('?ride=new&lang=fr', true), './next/?lang=fr');
  assert.equal(visit('', true), './next/');
  assert.equal(visit('', false, true), './next/'); // where the browser keeps nothing
  assert.equal(visit('?ride=first', false, true), 'stays');
});
