// Ottawa's street names in both languages, the way the City signs them: the French street type before the name, the
// English one after it, both smaller than the name ("rue Sparks St.", "av. LeBoutillier Ave.": Municipal Addressing
// By-law 2014-78, schedule B). The French names come from OpenStreetMap (name:fr).

const FRENCH = { rue: 'rue', avenue: 'av.', chemin: 'ch.', promenade: 'prom.', place: 'pl.', ruelle: 'ruelle', privé: 'privé', pont: 'pont', passerelle: 'passerelle' };
const ENGLISH = { Street: 'St.', Avenue: 'Ave.', Road: 'Rd.', Drive: 'Dr.', Driveway: 'Dwy.', Place: 'Pl.', Lane: 'Lane', Private: 'Private', Bridge: 'Bridge', Footbridge: 'Footbridge' };
const WAYS = { North: ['N.', 'Nord'], South: ['S.', 'Sud'], East: ['E.', 'Est'], West: ['W.', 'Ouest'] };

/**
 * A street's bilingual sign: { before, name, after }. Without a French name, or when the two names have no core in
 * common, the English name stands alone (with `other`, the French name).
 */
export function signParts(en, fr = '') {
  const alone = { before: '', name: en, after: '', ...(fr && fr !== en && { other: fr }) };
  if (!fr) return alone;
  const e = en.split(' '), f = fr.split(' ');
  const before = FRENCH[f[0].toLowerCase()];
  let way = '';
  if (WAYS[e[e.length - 1]] && e.length > 2) {
    const [short, french] = WAYS[e.pop()];
    if (f[f.length - 1] !== french) return alone;
    f.pop();
    way = french[0] === short[0] ? ` ${short}` : ` ${short}/${french[0]}.`;
  }
  const after = ENGLISH[e[e.length - 1]];
  if (!before || !after || e.length < 2 || f.length < 2) return alone;
  const name = e.slice(0, -1).join(' '), plain = (s) => s.toLowerCase().replace(/-/g, ' ');
  if (plain(name) !== plain(f.slice(1).join(' '))) return alone;
  return { before, name, after: after + way };
}
