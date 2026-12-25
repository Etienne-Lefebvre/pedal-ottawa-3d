import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { ARCHIVED, MOVED, writeArchive } from '../tools/assemble-site.mjs';

test('the archived first ride has all its files, and a link to the new ride', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-ottawa-')), out = path.join(dir, 'first');
  try {
    writeArchive(out);
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    const own = [...html.matchAll(/(?:href|src)="(\.\/[^"?]+)/g)].map((m) => m[1]);
    assert.ok(own.length > 70, `${own.length} files`);
    for (const file of own) assert.ok(fs.existsSync(path.join(out, file)), file);
    assert.ok(fs.existsSync(path.join(out, 'data/ottawa-terrain.bin')) && fs.existsSync(path.join(out, 'LICENSE')));
    assert.match(html, /<meta name="robots" content="noindex"/);
    assert.match(html, /<a class="attribution-btn" href="\.\.\/" data-fr="La nouvelle balade">The new ride<\/a>/);
    // every byte as it was at the tag, binary files too
    const kept = execFileSync('git', ['rev-parse', `${ARCHIVED}:data/ottawa-terrain.bin`], { encoding: 'utf8' }).trim();
    assert.equal(execFileSync('git', ['hash-object', '--no-filters', path.join(out, 'data/ottawa-terrain.bin')], { encoding: 'utf8' }).trim(), kept);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the old test address passes visitors on to the start page', () => {
  let went = '';
  vm.runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(MOVED)[1], { location: { search: '?at=1,2,3', hash: '#x', replace: (to) => { went = to; } } });
  assert.equal(went, '../?at=1,2,3#x');
});
