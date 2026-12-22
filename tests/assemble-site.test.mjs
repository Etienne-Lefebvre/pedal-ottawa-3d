import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assembleSite } from '../tools/assemble-site.mjs';

test('the published page only uses files of its own version', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-ottawa-')), out = path.join(dir, 'site');
  try {
    assembleSite(out, 'abc123');
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    const own = [...html.matchAll(/(?:href|src)="(\.\/[^"?]+)/g)].map((m) => m[1]);
    assert.ok(own.length > 70, `${own.length} files`);
    for (const file of own) { assert.ok(file.startsWith('./v/abc123/'), file); assert.ok(fs.existsSync(path.join(out, file)), file); }
    assert.ok(fs.existsSync(path.join(out, 'v/abc123/data/ottawa-terrain.bin'))); // (js/terrain.js: ../data/ from its own address)
    assert.ok(fs.existsSync(path.join(out, 'LICENSE')) && fs.existsSync(path.join(out, '.nojekyll')));
    assert.throws(() => assembleSite(out, 'abc123'), /exists/);
    assert.throws(() => assembleSite(path.join(dir, 'other'), '../x'), /version/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
