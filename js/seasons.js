import { uniform } from 'three/tsl';
import { iceOn, skatewayOpenOn, snowOn } from './winter.js';

// Seasons: the trees of the cantonal inventory (SITG) follow their genus through the year: leafing out in spring,
// turning in autumn (maples orange & red, limes and birches yellow, planes tan, chestnuts browning early, oaks and
// beeches bronze), shedding their leaves in late autumn and standing bare in winter; conifers & evergreens stay green.
// The day of the year is a shared uniform (default: today's date; ?jour=AAAA-MM-JJ or ?saison=printemps|ete|automne|hiver
// in the URL, or the Season menu).

import { PHENO } from './phenology.js';
export { PHENO, phenoClass, phenoState } from './phenology.js';

const DAY = 86400000;
export function dayOfYear(date) {
  return (date - new Date(date.getFullYear(), 0, 1)) / DAY;
}

export const SEASON_PRESETS = {
  aujourdhui: { en: 'Today', label: "Aujourd'hui", day: null },
  printemps: { en: 'Spring', label: 'Printemps', sub: 'fin avril', day: 115 },
  ete: { en: 'Summer', label: 'Été', sub: 'mi-juillet', day: 195 },
  automne: { en: 'Autumn', label: 'Automne', sub: 'fin octobre', day: 300 },
  hiver: { en: 'Winter', label: 'Hiver', sub: 'mi-janvier', day: 15 }
};

/** The day of the year the trees show (0..365) */
export const seasonDay = uniform(dayOfYear(new Date()));

export function setSeason(id) {
  const p = SEASON_PRESETS[id];
  seasonDay.value = p && p.day != null ? p.day : dayOfYear(new Date());
  return seasonDay.value;
}

/** Winter on screen: how much of the ground is white, how far the water is frozen, whether the canal is swept for skating */
export const snowCover = uniform(0), iceCover = uniform(0), skatewaySwept = uniform(0);
export const winter = { skating: false };
/** Follow the day of the year; `snowing`: the snow lies as it falls, in any season */
export function updateWinter(snowing = false) {
  const day = seasonDay.value;
  snowCover.value = Math.max(snowOn(day), snowing ? 0.8 : 0);
  iceCover.value = iceOn(day);
  winter.skating = skatewayOpenOn(day);
  skatewaySwept.value = winter.skating ? 1 : 0;
}

export function initSeasonFromURL() {
  const q = new URLSearchParams(location.search);
  const jour = q.get('jour');
  if (jour && !Number.isNaN(Date.parse(jour))) seasonDay.value = dayOfYear(new Date(jour + 'T12:00:00'));
  else if (q.get('saison') && SEASON_PRESETS[q.get('saison')]) setSeason(q.get('saison'));
  return seasonDay.value;
}
