// The map data for contributors (next/fetch-map-data.mjs): they arrive whole, replace only what was fetched before, and belong to the map in next/data
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { LIST, fetchMapData, sha256 } from '../next/fetch-map-data.mjs';
const list = JSON.parse(fs.readFileSync(LIST, 'utf8')), wide = path.join(process.env.OTTAWA_CACHE || path.join(import.meta.dirname, '../tools/data/cache'), 'wide'), built = fs.existsSync(path.join(wide, 'ottawa.json')) && !fs.existsSync(path.join(wide, 'from-github.json'));

test('the list names a release of this repository', () => { assert.match(list.url, /^https:\/\/github\.com\/Etienne-Lefebvre\/pedal-ottawa-3d\/releases\/download\/map-data-[\w-]+\/[\w.-]+$/); assert.ok(list.bytes > 1e6); for (const h of [list.sha256, ...Object.values(list.files)]) assert.match(h, /^[0-9a-f]{64}$/); });
test('the data on GitHub are those of the newest map', built ? {} : { skip: 'only the computer that built the map can tell' }, () => {
  for (const [n, h] of Object.entries(list.files)) assert.equal(sha256(path.join(wide, n)), h, `${n} is newer than what contributors get: node next/tools/pack-map-data.mjs <folder>`);
});
test('fetching: once, whole, again when the list is newer, and never over data built here', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'map-data-test-')), cache = path.join(dir, 'cache'), at = n => path.join(cache, 'wide', n), read = n => fs.readFileSync(at(n), 'utf8'), say = () => {}; let asked = 0, archive;
  const server = http.createServer((q, r) => { asked++; if (q.url !== '/data') { r.writeHead(404); return r.end(); } r.end(fs.readFileSync(archive)); }); await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const make = (v, text) => { const from = path.join(dir, v); fs.mkdirSync(path.join(from, 'built'), { recursive: true }); fs.writeFileSync(path.join(from, 'a.json'), text); fs.writeFileSync(path.join(from, 'built/b.bin'), text + text); execFileSync('tar', ['czf', 'x.tar.gz', 'a.json', 'built/b.bin'], { cwd: from }); archive = path.join(from, 'x.tar.gz');
    return { date: v, bytes: 1, url: `http://127.0.0.1:${server.address().port}/data`, sha256: sha256(archive), files: { 'a.json': sha256(path.join(from, 'a.json')), 'built/b.bin': sha256(path.join(from, 'built/b.bin')) } }; };
  try {
    const one = make('one', 'first'); assert.equal(await fetchMapData({ cache, list: one, say }), 'fetched'); assert.equal(read('built/b.bin'), 'firstfirst'); assert.equal(await fetchMapData({ cache, list: one, say }), 'there'); assert.equal(asked, 1);
    const two = make('two', 'second'); await assert.rejects(fetchMapData({ cache, list: { ...two, sha256: one.sha256.replace(/^./, c => c === '0' ? '1' : '0') }, say }), /damaged/); await assert.rejects(fetchMapData({ cache, list: { ...two, url: two.url + 'x' }, say }), /404/); assert.equal(read('a.json'), 'first'); // a failed try leaves the old data
    assert.equal(await fetchMapData({ cache, list: two, say }), 'fetched'); assert.equal(read('a.json'), 'second'); assert.ok(!fs.existsSync(path.join(cache, 'map-data-new')));
    fs.rmSync(at('from-github.json')); const before = asked; assert.equal(await fetchMapData({ cache, list: one, say }), 'own'); assert.equal(read('a.json'), 'second'); assert.equal(asked, before);
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
