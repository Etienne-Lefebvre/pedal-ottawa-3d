// Ottawa's winter by the calendar (pure data and arithmetic: js/seasons.js puts it on screen, tests/winter.test.mjs).
// Days of the year count from 0 on 1 January, as in js/seasons.js.

// Mean temperature of each month at Ottawa's airport, °C (Environment Canada, normals of 1991-2020)
const MONTHLY_MEAN = [-10.0, -8.5, -2.4, 5.9, 13.6, 18.7, 21.2, 20.1, 15.3, 8.2, 1.7, -5.8];
const MONTH_MIDDLE = 365 / 12;

/** The usual temperature of a day of the year, °C: the monthly means joined up */
export function usualTemperature(day) {
  const m = day / MONTH_MIDDLE - 0.5, i = Math.floor(m), t = m - i;
  return MONTHLY_MEAN[(i + 12) % 12] * (1 - t) + MONTHLY_MEAN[(i + 13) % 12] * t;
}

/** The temperature a chosen weather (js/weather.js) brings on that day, °C */
export function temperatureOn(weather, day) {
  const usual = usualTemperature(day);
  if (weather === 'beau') return usual + 2;
  if (weather === 'bise') return usual - 6;
  if (weather === 'pluie') return Math.max(2, usual - 2);
  if (weather === 'neige') return Math.min(-3, usual);
  return usual;
}

const ramp = (from, to, day) => Math.max(0, Math.min(1, (day - from) / (to - from)));

// Typical, not a record of one winter: the ground turns white while the mean temperature is below freezing
const SNOW = { falls: [331, 349], melts: [74, 94] }; // 28 November to 16 December, 16 March to 5 April
const ICE = { sets: [345, 362], breaks: [74, 86] }; // 12 to 29 December, 16 to 28 March
// The Rideau Canal Skateway: open from 11 January to 10 March, its season of 2025 (National Capital Commission)
const SKATEWAY = { opens: 10, closes: 69 };

/**
 * How far the lawns have turned to straw, 0..1, by the usual temperature of a week or two before (assumed, not measured):
 * in spring grass grows from about 5 °C and is green by 10 °C, in autumn it fades slowly and keeps some green until the snow
 */
export const strawOn = (day) => 1 - (day < 200 ? ramp(4, 10, usualTemperature(day - 7)) : ramp(-4, 8, usualTemperature(day - 14)));

/** How much of the ground lies under snow, 0..1 */
export const snowOn = (day) => (day > 200 ? ramp(...SNOW.falls, day) : 1 - ramp(...SNOW.melts, day));
/** How far the canal and the river are frozen, 0..1 */
export const iceOn = (day) => (day > 200 ? ramp(...ICE.sets, day) : 1 - ramp(...ICE.breaks, day));
/** Whether one can skate on the canal */
export const skatewayOpenOn = (day) => day >= SKATEWAY.opens && day < SKATEWAY.closes;
