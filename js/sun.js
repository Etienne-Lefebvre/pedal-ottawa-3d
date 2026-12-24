// js/sun.js
// Where the sun stands over Ottawa on a day of the year and at an hour of the clock, and which hours the four lights of
// the menu stand for. Only numbers, no three.js. The formulas are NOAA's short ones, good to about half a degree; a day of
// the year stands for any year.

const LATITUDE = 45.4186, LONGITUDE = -75.6919; // Laurier at Elgin (js/ottawa-frame.js)
const RAD = Math.PI / 180;

/** Hours between Ottawa's clock and Greenwich: summer time from the second Sunday of March to the first of November */
export function clockShift(day, year = new Date().getFullYear()) {
  const sunday = (month, nth) => { const first = new Date(Date.UTC(year, month, 1)).getUTCDay(); return Date.UTC(year, month, 1 + ((7 - first) % 7) + 7 * (nth - 1)); };
  const date = Date.UTC(year, 0, 1 + Math.floor(day));
  return date >= sunday(2, 2) && date < sunday(10, 1) ? -4 : -5;
}

/** The sun's height above the equator (radians) and how far a sundial is ahead of the clock (minutes) */
function orbit(day) {
  const g = 2 * Math.PI / 365 * (day - 0.5);
  return {
    tilt: 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g),
    ahead: 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  };
}

/**
 * The sun on a day of the year (0 is 1 January, js/seasons.js) at an hour of the clock (13.5 is half past one):
 * `height` above the horizon and `bearing` clockwise from north in degrees, `dir` as the ride's x (east), y (up), z (south).
 * (The map's north is half a degree off the real one, which is left out.)
 */
export function sunAt(day, hour) {
  const whole = Math.floor(day), shift = clockShift(whole), { tilt, ahead } = orbit(whole + (hour - shift) / 24);
  const turn = ((hour - shift) * 15 + LONGITUDE + ahead / 4 - 180) * RAD, lat = LATITUDE * RAD;
  const up = Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn);
  const east = -Math.cos(tilt) * Math.sin(turn), south = Math.sin(lat) * Math.cos(tilt) * Math.cos(turn) - Math.cos(lat) * Math.sin(tilt);
  return { height: Math.asin(up) / RAD, bearing: (Math.atan2(east, -south) / RAD + 360) % 360, dir: [east, up, south] };
}

/** The hour of the clock when the sun goes down to `height` degrees in the afternoon (sunset as calendars give it: -0.833) */
export function sinksTo(day, height = -0.833) {
  let from = 12, to = 23.9;
  for (let i = 0; i < 30; i++) { const mid = (from + to) / 2; if (sunAt(day, mid).height > height) from = mid; else to = mid; }
  return (from + to) / 2;
}

/** How long before sunset the golden hour of the menu is (hours). ?golden=2 for another, until one is chosen */
export const GOLDEN = Number(new URLSearchParams(globalThis.location?.search ?? '').get('golden')) || 1;

/** The hour of the clock a light of the menu stands for on that day (js/lighting.js, js/sim-clock.js) */
export function hourOf(light, day) {
  if (light === 'midday') return 13.5;
  if (light === 'midnight') return 23;
  if (light === 'twilight') return sinksTo(day, -4);
  return sinksTo(day) - GOLDEN;
}
