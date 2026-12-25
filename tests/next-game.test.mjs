// The new ride's game in plain numbers and texts: sights with their sources, deliveries, both languages.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { SIGHTS, THINGS } from '../next/src/sightlist.js';
import { JOBS, medal, par } from '../next/src/jobs.js';
import { clock, lang, metres, named, near, num, speak, tr } from '../next/src/lang.js';
import { AREA } from '../js/ottawa-area.js';
// inside the outline of the map, as in tests/next-map.test.mjs
const inside = (x, z) => { let w = false; for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) { const [ax, az] = AREA[i], [bx, bz] = AREA[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) w = !w; } return w; };

test('every sight stands on the map, has both languages and says where its text comes from', () => {
  assert.equal(new Set(SIGHTS.map(s => s.id)).size, SIGHTS.length);
  for (const s of SIGHTS) {
    // two stand just past the outline and count as found from further off
    assert.ok(inside(s.x, s.z) || Array.from({ length: 36 }, (_, i) => i * Math.PI / 18).some(a => inside(s.x + Math.cos(a) * (s.r || 0) * .9, s.z + Math.sin(a) * (s.r || 0) * .9)), s.id);
    for (const k of ['name', 'fr', 'text', 'texte']) assert.ok(s[k]?.length > 3, `${s.id} ${k}`);
    assert.ok(s.src.length && s.src.every(([t, u]) => t && /^https:\/\//.test(u)), s.id + ' source');
    assert.deepEqual((s.text.match(/\d[\d.,]*\d|\d/g) || []).map(n => n.replace(/\D/g, '')).filter(n => n.length > 2).sort(), (s.texte.replace(/(\d)[\s\u00a0\u202f](\d{3})/g, '$1$2').match(/\d[\d.,]*\d|\d/g) || []).map(n => n.replace(/\D/g, '')).filter(n => n.length > 2).sort(), s.id + ': the same years and numbers in both languages');
  }
  for (const t of THINGS) assert.ok(t.name && t.fr && t.where && t.ou, t.id);
});
test('every delivery goes from one place on the map to another, in both languages', () => {
  assert.equal(new Set(JOBS.map(j => j.id)).size, JOBS.length); const goods = fs.readFileSync(new URL('../next/src/goods.js', import.meta.url), 'utf8');
  for (const j of JOBS) { for (const k of ['name', 'fr', 'go', 'va', 'end', 'fin']) assert.ok(j[k]?.length > 3, `${j.id} ${k}`); assert.match(goods, new RegExp(`\\n  ${j.item}: \\(`), j.item); for (const [n, f, x, z] of [j.from, j.to]) assert.ok(n && f && inside(x, z), j.id); assert.ok(Math.hypot(j.from[2] - j.to[2], j.from[3] - j.to[3]) > 300, j.id); }
});
test('medals', () => { assert.equal(par(900), 112); assert.deepEqual([100, 112, 130, 170, 400].map(t => medal(t, 112)), [3, 3, 2, 1, 0]); });
test('the two languages', () => {
  speak('fr'); assert.equal(lang.id, 'fr'); assert.equal(tr('a', 'b'), 'b'); assert.equal(named({ name: 'Night', fr: 'Nuit' }), 'Nuit'); assert.equal(near('rue Bank'), 'près de la rue Bank'); assert.equal(near('avenue Laurier'), 'près de l’avenue Laurier'); assert.equal(near('Pont Alexandra'), 'près du Pont Alexandra'); assert.equal(num(1.5, 1), '1,5');
  speak('en'); assert.equal(near('Bank Street'), 'near Bank Street'); assert.equal(clock(125), '2:05'); assert.equal(metres(123), '120 m'); assert.equal(metres(1240), '1.2 km');
});
test('streets and districts have French names', () => { const d = JSON.parse(fs.readFileSync(new URL('../next/data/french.json', import.meta.url), 'utf8')); assert.equal(d.fr['Elgin Street'], 'rue Elgin'); assert.equal(d.fr.Centretown, 'Centre-ville'); assert.equal(d.en['Byward Market'], 'ByWard Market'); });
