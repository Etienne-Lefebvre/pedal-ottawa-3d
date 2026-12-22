import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { WORLD_BOUNDS } from '../js/ottawa-frame.js';
import { BUSES } from '../js/ottawa-buses.js';

// (bus-lines.js draws its signs with three.js, which Node doesn't have: only the function on its own)
const source = fs.readFileSync(new URL('../js/bus-lines.js', import.meta.url), 'utf8');
const expandTimetable = new Function(`${source.match(/export function expandTimetable[\s\S]*?\n\}\n/)[0].replace('export ', '')}return expandTimetable;`)();

test('a pattern unfolds into its trips, with the times at every stop', () => {
  const { trips, lines, stops } = expandTimetable({ stops: [['A', '1', 0, 0], ['B', '2', 100, 0], ['C', '3', 200, 5]], lines: ['6'], signs: ['Rockcliffe'], patterns: [[0, 0, [0, 30, 60, 1, 0, 90, 2, 0], [1000, 2000]]] });
  assert.deepEqual(trips, [[0, 'Rockcliffe', 0, [0, 970, 1000, 1, 1060, 1060, 2, 1150, 1150]], [0, 'Rockcliffe', 0, [0, 1970, 2000, 1, 2060, 2060, 2, 2150, 2150]]]);
  assert.deepEqual(lines, [{ ref: '6', kind: 'bus' }]);
  assert.deepEqual(stops[2], ['C', 200, 5]);
});

test("OC Transpo's day in central Ottawa: real lines, stops on the map, buses all day", () => {
  const [minX, minZ, maxX, maxZ] = WORLD_BOUNDS;
  assert.ok(BUSES.stops.every(([name, code, x, z]) => name && /^\w{4,5}$/.test(code) && x > minX && x < maxX && z > minZ && z < maxZ));
  for (const line of ['6', '7', '11', '14']) assert.ok(BUSES.lines.includes(line), `line ${line}`);
  const { trips } = expandTimetable(BUSES);
  assert.ok(trips.length > 1000, `${trips.length} trips`);
  for (const [, , , flat] of trips) for (let i = 3; i < flat.length; i += 3) assert.ok(flat[i + 1] >= flat[i - 1], 'time runs forward');
  for (const hour of [8, 12.5, 16.75, 17.75, 23]) {
    const now = hour * 3600, running = trips.filter(([, , , f]) => f[1] <= now && f[f.length - 1] >= now).length;
    assert.ok(running >= (hour < 20 ? 15 : 4), `${running} buses under way at ${hour} h`);
  }
});
