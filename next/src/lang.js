// English and French, as in the first ride. Every text the ride shows is written in both, side by side: tr('Map', 'Carte').
// What has a name has a French one beside it: { name, fr }. The French names of streets and districts are data (next/data/french.json, from OpenStreetMap).
export const lang = { id: 'en', choice: 'auto' };
const own = () => typeof navigator !== 'undefined' && /^fr/i.test(navigator.language || '') ? 'fr' : 'en';
/** k: 'en', 'fr', or 'auto' for the browser's own language. */
export function speak(k) { lang.choice = k === 'en' || k === 'fr' ? k : 'auto'; lang.id = lang.choice === 'auto' ? own() : lang.choice; if (typeof document !== 'undefined') document.documentElement.lang = lang.id === 'fr' ? 'fr-CA' : 'en-CA'; return lang.id; }
export const tr = (en, fr) => lang.id === 'fr' ? fr : en;
/** Where the ride keeps what it remembers (ui.js). It has the ride's old name, so that nobody loses the sights they found before the new one. */
export const SAVED = 'slop-ottawa-next';
/** The language chosen on an earlier visit, for what the page says before the rest of the program is there. */
export function speakAsBefore() { let k; try { k = JSON.parse(localStorage.getItem(SAVED))?.lang; } catch { /* nothing kept */ } return speak(k); }
export const named = o => lang.id === 'fr' ? o.fr ?? o.name : o.name;

let names = { fr: {}, en: {} };
export async function loadNames() { try { names = await (await fetch('./data/french.json')).json(); } catch (e) { console.warn('no French street names', e.message); } }
/** A street or district in the language of the day. */
export const place = n => (lang.id === 'fr' ? names.fr : names.en)[n] ?? n;

/** "near rue Bank" wants its article in French: près de la rue Bank, de l’avenue Gladstone, du pont Alexandra. */
export const near = n => { const t = place(n); if (lang.id !== 'fr') return 'near ' + t; const w = t.split(' ')[0].toLowerCase(); return 'près ' + (/^(rue|route|promenade|place|ruelle|passerelle)$/.test(w) ? 'de la ' + t : /^(avenue|autoroute|allée)$/.test(w) ? 'de l’' + t : /^(chemin|pont|parc|sentier|croissant|privé)$/.test(w) ? 'du ' + t : 'de ' + t); };

export const num = (x, digits = 0) => x.toLocaleString(lang.id === 'fr' ? 'fr-CA' : 'en-CA', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const metres = d => d < 950 ? `${Math.max(0, Math.round(d / 10) * 10)} m` : `${num(d / 1000, 1)} km`;
/** Where the archived first ride is on the published site (next/build.mjs writes it into the page). Empty while the ride runs from its own files. */
export const firstRide = () => document.querySelector('meta[name="first-ride"]')?.content || '';
