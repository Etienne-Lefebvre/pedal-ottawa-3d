import assert from 'node:assert/strict';
import test from 'node:test';
import { isFlat, roofAt } from '../js/building-shapes.js';
import { hex, mappedPart, metres } from '../tools/mapped-parts.mjs';

const near = (a, b, e = 0.03) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const ring = [[100, 100], [120, 100], [120, 108], [100, 108]]; // 20 m east-west, 8 m north-south
const part = (tags, r = ring) => mappedPart({ ring: r, tags: { 'building:part': 'yes', ...tags } });

test('tags become numbers and colours', () => {
  assert.equal(metres('12,5 m'), 12.5); assert.equal(metres(undefined), null);
  assert.equal(hex('LightGrey'), '#d3d3d3'); assert.equal(hex('#4682B4'), '#4682b4'); assert.equal(hex('patina'), null);
});

test('a skillion roof falls towards its direction', () => {
  const p = part({ height: '10', 'roof:shape': 'skillion', 'roof:height': '4', 'roof:direction': '180' }); // south
  near(roofAt(p, 110, 100), 10); near(roofAt(p, 110, 108), 6);
  near(roofAt(part({ height: '10', 'roof:shape': 'skillion', 'roof:height': '4', 'roof:direction': 'E' }), 120, 104), 6);
});

test('gables run along the longer side unless they run across', () => {
  const tags = { height: '10', 'roof:shape': 'gabled', 'roof:height': '4' }, along = part(tags), across = part({ ...tags, 'roof:orientation': 'across' });
  near(roofAt(along, 101, 104), 10); near(roofAt(along, 101, 100), 6);
  near(roofAt(across, 110, 101), 10); near(roofAt(across, 100, 104), 6);
  const hip = part({ ...tags, 'roof:shape': 'hipped' });
  near(roofAt(hip, 110, 104), 10); near(roofAt(hip, 100, 104), 6);
});

test('spires, domes and flat tops', () => {
  const square = [[0, 0], [6, 0], [6, 6], [0, 6]];
  const spire = part({ height: '50', min_height: '30', 'roof:shape': 'pyramidal', 'roof:height': '20' }, square);
  near(roofAt(spire, 3, 3), 50); near(roofAt(spire, 0, 3), 30); near(roofAt(spire, 1.5, 3), 40); assert.equal(spire.y, 30);
  const dome = part({ height: '10', 'roof:shape': 'dome', 'roof:height': '3' }, square);
  near(roofAt(dome, 3, 3), 10); assert.ok(roofAt(dome, 1, 3) > 9 && roofAt(dome, 0.1, 3) < 8.6);
  const box = part({ height: '10', 'roof:shape': 'quadruple_saltbox', 'roof:height': '2' });
  near(roofAt(box, 110, 104), 10); near(roofAt(box, 110, 100), 8); near(roofAt(box, 110, 101), 9);
  const mansard = part({ height: '10', 'roof:shape': 'mansard', 'roof:height': '4' });
  near(roofAt(mansard, 110, 104), 10); near(roofAt(mansard, 110, 101.2), 9);
});

test('a cornice or a canopy is a slab, not a wall down to the ground', () => {
  const cornice = part({ 'building:part': 'roof', height: '19' });
  near(cornice.y, 18.1); near(roofAt(cornice, 110, 104), 19);
  near(part({ 'building:part': 'roof', height: '19', 'roof:shape': 'gabled', 'roof:height': '4' }).y, 14.1);
  near(part({ 'building:part': 'roof', height: '19', min_height: '3' }).y, 3); // (mapped: used as it is)
  assert.ok(!part({ height: '19' }).y);
});

test('no height is made up where a part has none', () => {
  assert.equal(part({}), null);
  assert.equal(mappedPart({ ring, tags: { 'building:part': 'yes', 'building:levels': '3' } }, () => 11.5).p[0][0], 11.5);
  const plain = part({ height: '7', 'building:material': 'glass', 'roof:material': 'copper' });
  assert.ok(isFlat(plain)); assert.equal(plain.g, 1); assert.equal(plain.t, 'copper');
  assert.equal(part({ height: '1', 'building:part': 'steps' }).n, 1);
});
