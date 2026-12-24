import { uniform } from 'three/tsl';
import { iceOn, skatewayOpenOn, snowOn, strawOn } from './winter.js';

// Seasons: the trees follow their species through the year (js/phenology.js): leafing out in spring, some in flower,
// turning in autumn, shedding their leaves in late autumn and standing bare in winter; evergreens stay green.
// The day of the year is a shared uniform (default: today's date; ?jour=AAAA-MM-JJ or ?saison=printemps|ete|automne|hiver
// in the URL, or the Season menu).


const DAY = 86400000;
export function dayOfYear(date) {
  return (date - new Date(date.getFullYear(), 0, 1)) / DAY;
}

export const SEASON_PRESETS = {
  aujourdhui: { en: 'Today', label: "Aujourd'hui", day: null },
  printemps: { en: 'Spring', label: 'Printemps', sub: 'mi-mai', day: 137 },
  ete: { en: 'Summer', label: 'Été', sub: 'mi-juillet', day: 195 },
  automne: { en: 'Autumn', label: 'Automne', sub: 'mi-octobre', day: 286 },
  hiver: { en: 'Winter', label: 'Hiver', sub: 'mi-janvier', day: 15 }
};

/** The day of the year the trees show (0..365) */
export const seasonDay = uniform(dayOfYear(new Date()));

/** How far the lawns have turned to straw */
export const lawnStraw = uniform(0).onRenderUpdate(() => strawOn(seasonDay.value));

export function setSeason(id) {
  const p = SEASON_PRESETS[id];
  seasonDay.value = p && p.day != null ? p.day : dayOfYear(new Date());
  return seasonDay.value;
}

/** Winter on screen: how much of the ground is white, how far the water is frozen; whether one can skate on the canal */
export const snowCover = uniform(0), iceCover = uniform(0);
export const winter = { skating: false };
/** Follow the day of the year; `snowing`: the snow lies as it falls, in any season */
export function updateWinter(snowing = false) {
  const day = seasonDay.value;
  snowCover.value = Math.max(snowOn(day), snowing ? 0.8 : 0);
  iceCover.value = iceOn(day);
  winter.skating = skatewayOpenOn(day);
}

export function initSeasonFromURL() {
  const q = new URLSearchParams(location.search);
  const jour = q.get('jour');
  if (jour && !Number.isNaN(Date.parse(jour))) seasonDay.value = dayOfYear(new Date(jour + 'T12:00:00'));
  else if (q.get('saison') && SEASON_PRESETS[q.get('saison')]) setSeason(q.get('saison'));
  return seasonDay.value;
}
