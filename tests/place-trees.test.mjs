// The ride's trees: which ones, how tall, how wide (tools/place-trees.mjs, js/phenology.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { heightByTrunk, kindOf, measureTree, placeTrees, sizeOf } from '../tools/place-trees.mjs';
import { TREE_SHAPES, TREE_YEARS, yearOf } from '../js/phenology.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';

const names = (kind) => kind && [TREE_SHAPES[kind[0]], TREE_YEARS[kind[1]].name];
// A crown of 8 m across and 10 m high at the origin, on empty ground
const crown = (x, z) => (Math.hypot(x, z) < 4 ? 10 - Math.hypot(x, z) : 0), nothing = () => false;

test("the City's names of species lead to a shape and a year", () => {
  assert.deepEqual(names(kindOf('Maple Sugar')), ['maple', 'sugar maple']);
  assert.deepEqual(names(kindOf('Locust Honey')), ['locust', 'honey locust']);
  assert.deepEqual(names(kindOf('Mountain Ash Oakleaf')), ['small', 'serviceberry']);
  assert.deepEqual(names(kindOf('Ash White')), ['linden', 'birch']);
  assert.deepEqual(names(kindOf('Spruce Blue/Colorado')), ['spruce', 'evergreen']);
  assert.equal(kindOf('Other'), null);
});

test('a crown is measured from above', () => {
  const { top, width } = measureTree(0, 0, crown, nothing);
  assert.ok(Math.abs(top - 10) < 0.01 && Math.abs(width - 8) <= 1, `${top} m high, ${width} m wide`);
  assert.ok(Number.isNaN(measureTree(0, 0, crown, () => true).top)); // (inside a building there is nothing to see)
});

test('the trunk tells whether to believe the survey', () => {
  const maple = TREE_SHAPES.indexOf('maple');
  assert.ok(heightByTrunk(10) < heightByTrunk(30) && heightByTrunk(30) < heightByTrunk(90));
  assert.equal(sizeOf({ top: 11, width: 9 }, 30, maple).h, 11);
  assert.equal(sizeOf({ top: 60, width: 9 }, 30, maple).h, heightByTrunk(30)); // the tower beside it
  assert.equal(sizeOf({ top: 0.2, width: NaN }, 30, maple).h, heightByTrunk(30)); // not there yet when it was measured
  assert.ok(sizeOf({ top: 11, width: 40 }, 30, maple).w < 14); // several crowns grown together
});

test("the City's list of 2013 is left out, and so is a tree mapped twice", () => {
  const trees = placeTrees({
    city: [{ x: 0, z: 0, species: 'Maple Red', trunk: 25 }, { x: 40, z: 0, species: 'Linden Littleleaf', trunk: 12 }],
    others: [{ x: 1, z: 1 }, { x: 20, z: 0, ref: '12' }, { x: 0, z: 40 }, { x: 0, z: 80, conifer: true }],
    buildings: [{ ring: [37, -10, 43, -10, 43, 1, 37, 1], holes: [], h: 12 }], at: crown
  });
  assert.equal(trees.length, 4);
  const linden = trees.find((t) => t[4] === TREE_SHAPES.indexOf('linden') && t[0] > 30);
  assert.ok(linden[1] >= 1.8 && linden[3] <= 4, 'it stands outside the building and its crown keeps off the wall');
  assert.equal(TREE_SHAPES[trees[3][4]], 'spruce');
});

test('the trees of the ride', () => {
  const trees = CITY_DATA.trees, heights = trees.map((t) => t[2]).sort((a, b) => a - b);
  assert.ok(trees.length > 5000 && trees.length < 7000);
  assert.ok(heights[0] >= 2.5 && heights.at(-1) <= 26 && heights[heights.length >> 1] > 6 && heights[heights.length >> 1] < 10);
  assert.ok(trees.every(([, , h, w, shape, year]) => w >= 1 && w < h * 1.4 && TREE_SHAPES[shape] && TREE_YEARS[year]));
});

test('the year of a tree', () => {
  const maple = TREE_YEARS.findIndex((y) => y.name === 'sugar maple'), crab = TREE_YEARS.findIndex((y) => y.name === 'crabapple');
  assert.ok(yearOf(maple, 195).leaves === 1 && yearOf(maple, 195).turned === 0);
  assert.ok(yearOf(maple, 286).turned > 0.95 && yearOf(maple, 286).leaves > 0.8, 'orange around Thanksgiving');
  assert.equal(yearOf(maple, 15).leaves, 0);
  assert.ok(yearOf(crab, 137).bloom > 0.95 && yearOf(crab, 195).bloom === 0);
  assert.equal(yearOf(1, 15).leaves, 1); // evergreens
});
