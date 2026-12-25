// The day of the year, and what follows from it: where the sun and the moon stand and at what hour, how much snow lies, how far the water is frozen, how green the
// lawns are, and what every kind of tree wears. The numbers are the first ride's own (js/sun.js, js/winter.js, js/phenology.js: plain numbers, tested in tests/).
import * as THREE from 'three';
import { sunAt, moonAt, sinksTo, hourOf } from '../ours/js/sun.js';
import { snowOn, iceOn, strawOn, skatewayOpenOn, usualTemperature } from '../ours/js/winter.js';
import { TREE_YEARS, yearOf } from '../ours/js/phenology.js';
import { L } from './light/chunks.js';
import { G } from './green/mat.js';

export const SEASONS = { today: { name: 'Today', fr: 'Aujourd’hui' }, spring: { name: 'Spring', fr: 'Printemps', day: 137 }, summer: { name: 'Summer', fr: 'Été', day: 195 }, autumn: { name: 'Autumn', fr: 'Automne', day: 286 }, winter: { name: 'Winter', fr: 'Hiver', day: 15 } }; // mid-May, mid-July, mid-October, mid-January
const DAY = 86400000, now = () => { const d = new Date(); return (d - new Date(d.getFullYear(), 0, 1)) / DAY; }, RAD = Math.PI / 180;

/** The hour of the clock (13.5 is half past one) that a light of the menu stands for on that day. Golden hour is two hours before sunset, as the user of the first ride chose. */
export function hourFor(light, day) {
  if (light === 'morning') { let a = 3, b = 12; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (sunAt(day, m).height > -.833) b = m; else a = m; } return b + 2.5; }
  return light === 'noon' ? hourOf('midday', day) : light === 'golden' ? hourOf('goldenHour', day) : light === 'blue' ? sinksTo(day, -4) : hourOf('midnight', day);
}
export const season = {
  id: 'summer', day: SEASONS.summer.day, snow: 0, ice: 0, straw: 0, skating: false, cold: 20, bare: false, litter: 0, drop: 0, // the last two: how much of the autumn's leaves lies on the ground, and how many are coming down, both from 0 to 1
  /** Which season; a number is a day of the year (0 is 1 January). */
  set(id) { this.id = SEASONS[id] ? id : typeof id === 'number' ? 'day' : 'today'; this.day = typeof id === 'number' ? id : SEASONS[this.id].day ?? now(); return this.day; },
  /** Puts the season on everything. falling: snow falls, and lies in any season. */
  show(falling = 0) {
    const d = this.day; this.snow = Math.max(snowOn(d), falling ? .8 : 0); this.ice = iceOn(d); this.straw = strawOn(d); this.skating = skatewayOpenOn(d); this.cold = usualTemperature(d) + (falling ? Math.min(0, -3 - usualTemperature(d)) : 0);
    L.lSnow.value.set(this.snow, this.ice, this.straw, falling ? 1 : 0); let bare = 0, n = 0, lie = 0, drop = 0;
    TREE_YEARS.forEach((q, i) => { const y = yearOf(i, d); G.uYear.value[i].set(y.leaves, y.turned, y.bloom, q.evergreen ? 1 : 0); G.uAutumn.value[i].setHex(q.autumn ?? 0x808080); G.uFlower.value[i].setHex(q.flower ?? 0xffffff); const c = new THREE.Color(q.tint ?? 0xffffff); G.uSummer.value[i].set(c.r, c.g, c.b, q.tint ? .85 : 0); if (!q.evergreen) { n++; bare += 1 - y.leaves; lie += y.turned; drop += y.turned * Math.min(1, y.leaves * 2); } });
    this.bare = bare / n; this.litter = Math.max(lie / n, bare < n / 2 ? .05 : 0); this.drop = Math.max(drop / n, bare < n / 2 ? .04 : 0) * (1 - Math.min(1, this.snow * 2)); return this;
  },
  hour(light) { return hourFor(light, this.day); },
  /** Where the light comes from: compass bearing and height in degrees; at night the moon, which is always full here and so stands across from the sun. */
  sun(light) { const h = this.hour(light); if (light !== 'night') { const q = sunAt(this.day, h); return { az: q.bearing, el: q.height, hour: h }; } const [x, y, z] = moonAt(this.day, h); return { az: (Math.atan2(x, -z) / RAD + 360) % 360, el: Math.asin(y) / RAD, hour: h }; },
};
export const YEARS = TREE_YEARS.length;
