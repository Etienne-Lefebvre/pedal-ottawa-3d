// Every bike path of the map can be ridden from end to end, in both directions, on the ground and the bridges as they are delivered (next/data). What only the finished ride knows, buildings and furniture,
// is left to next/check-paths.mjs, which needs a browser. Needs the city data the map was made from (tools/data/cache/wide, not in Git) and the engine (node next/fetch-engine.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const { ridePaths, SOURCE } = await import('../next/tools/path-rider.mjs').catch((e) => { if (e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
const there = SOURCE && fs.existsSync(SOURCE) ? {} : { skip: 'the city data or the engine is not on this computer' };
const rides = there.skip ? [] : await ridePaths(), told = (l) => l.map((r) => `${r.id}${r.back ? ' back' : ''} ${r.name}: ${r.done} %, stopped at ${r.stuck || r.wrong || r.rough} by ${r.why}`).join('\n');

// Paths that are right to end where they do, or that the data can't tell better
const ENDS = {
  w724814934: 'a platform inside Tunney’s Pasture Station', w724814936: 'a platform inside Tunney’s Pasture Station',
  w725237389: 'the platform of Pimisi Station', w725237387: 'a door between the passage and Pimisi Station',
  w1339655282: 'a sidewalk that ends below a bridge'
};

test('no path is blocked', there, () => {
  const stopped = rides.filter((r) => r.done < 97 && !ENDS[r.id]);
  assert.ok(rides.length > 4500, `only ${rides.length} rides`);
  assert.deepEqual(stopped, [], told(stopped));
});

test('whoever rides below a bridge stays below it, and on a bridge on it', there, () => {
  const wrong = rides.filter((r) => r.wrong && !ENDS[r.id]);
  assert.deepEqual(wrong, [], told(wrong));
});
