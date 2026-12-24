import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from '../tools/serve.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the local server has browsers ask again for every file, and keeps to the project folder', async () => {
  const server = createServer(root);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const at = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(`${at}/?quality=low`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /^text\/html/);
    const module = await fetch(`${at}/js/quality.js`);
    assert.match(module.headers.get('content-type'), /^text\/javascript/);
    assert.equal(module.headers.get('cache-control'), 'no-cache');
    assert.match(await module.text(), /PRESETS/);
    const again = await fetch(`${at}/js/quality.js`, { headers: { 'If-None-Match': module.headers.get('etag') } });
    assert.equal(again.status, 304);
    assert.equal((await fetch(`${at}/js/nothing.js`)).status, 404);
    assert.equal((await fetch(`${at}/..%2f..%2fsecret.txt`)).status, 403);
    assert.equal((await fetch(`${at}/`, { method: 'POST' })).status, 405);
  } finally { server.closeAllConnections(); server.close(); }
});
