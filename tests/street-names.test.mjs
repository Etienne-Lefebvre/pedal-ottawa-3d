import assert from 'node:assert/strict';
import test from 'node:test';
import { signParts } from '../js/street-names.js';
import { CITY_DATA } from '../js/ottawa-geodata.js';
import { placeStreetSigns } from '../tools/street-signs.mjs';

const read = ({ before, name, after }) => [before, name, after].filter(Boolean).join(' ');

test('the signs read as in the by-law: the French type before the name, the English one after it', () => {
  assert.equal(read(signParts('Sparks Street', 'rue Sparks')), 'rue Sparks St.');
  assert.equal(read(signParts('LeBoutillier Avenue', 'avenue LeBoutillier')), 'av. LeBoutillier Ave.');
  assert.equal(read(signParts('Louis-Forget Road', 'chemin Louis-Forget')), 'ch. Louis-Forget Rd.');
  assert.equal(read(signParts('Laurier Avenue West', 'avenue Laurier Ouest')), 'av. Laurier Ave. W./O.');
  assert.equal(read(signParts('Laurier Avenue East', 'avenue Laurier Est')), 'av. Laurier Ave. E.');
  assert.equal(read(signParts('Mackenzie King Bridge', 'pont Mackenzie-King')), 'pont Mackenzie King Bridge');
});

test('a name without a French twin stands as it is', () => {
  assert.deepEqual(signParts('The Driveway'), { before: '', name: 'The Driveway', after: '' });
  assert.deepEqual(signParts('ByWard Market Square', 'Place du marché By'), { before: '', name: 'ByWard Market Square', after: '', other: 'Place du marché By' });
});

test('one sign at a corner, off the road, its blades along the two streets', () => {
  const ways = [
    { nodes: [1, 9, 2], pts: [[0, 60], [0, 0], [0, -60]], width: 10, name: 'Elgin Street' },
    { nodes: [3, 9, 4], pts: [[-60, 0], [0, 0], [60, 0]], width: 8, name: 'Lewis Street' }
  ];
  const onRoad = (x, z) => Math.abs(x) < 5.5 || Math.abs(z) < 4.5;
  const [sign, ...more] = placeStreetSigns({ ways, onRoad });
  assert.equal(more.length, 0); assert.equal(sign.pole, false);
  assert.ok(!onRoad(sign.x, sign.z) && Math.hypot(sign.x, sign.z) < 9);
  assert.deepEqual(sign.blades.map((b) => b.name), ['Elgin Street', 'Lewis Street']);
  assert.ok(Math.abs(Math.cos(sign.blades[0].yaw)) < 1e-9 && Math.abs(Math.sin(sign.blades[1].yaw)) < 1e-9);
  // on the traffic light's pole where there is one
  const [lit] = placeStreetSigns({ ways, onRoad, poles: [[6, -5]] });
  assert.ok(lit.pole && lit.x === 6 && lit.z === -5);
});

test('Ottawa: the main streets have their French name and signs at their corners', () => {
  const { french } = CITY_DATA.meta;
  assert.equal(french['Bank Street'], 'rue Bank');
  assert.equal(french['Laurier Avenue West'], 'avenue Laurier Ouest');
  assert.equal(french['Ottawa River'], 'Rivière des Outaouais');
  const names = CITY_DATA.roadGraph.names, at = CITY_DATA.streetSigns.map((s) => [names[s[3]], names[s[5]]].sort().join(' & '));
  assert.ok(at.includes('Elgin Street & Laurier Avenue West') && at.includes('Bank Street & Wellington Street'));
  assert.ok(CITY_DATA.streetSigns.length > 150, `${CITY_DATA.streetSigns.length} signs`);
});
