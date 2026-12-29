// The names of the streets on the city map and on the small round one: which of them are written where. ui.js draws them.
// Every street becomes one or more chains, its pieces from crossing to crossing in a row. On a chain lie anchors, places in the city where its name may stand: in the middle, at the quarters, at the eighths …
// A name keeps to an anchor, so it moves with the map and doesn't jump. Main streets choose first; where a name would touch another one, a sign or a ring, the next anchor gets its turn.
import { lang, place, tr } from './lang.js';

const EN = { Street: 'St', Avenue: 'Ave', Road: 'Rd', Drive: 'Dr', Boulevard: 'Blvd', Crescent: 'Cres', Parkway: 'Pkwy', Private: 'Pvt', Terrace: 'Terr', Place: 'Pl', Court: 'Crt', Square: 'Sq', Circle: 'Cir', Highway: 'Hwy' }, ENDS = { North: 'N', South: 'S', East: 'E', West: 'W' };
const FR = { avenue: 'av.', boulevard: 'boul.', chemin: 'ch.', promenade: 'prom.', place: 'pl.', autoroute: 'aut.', croissant: 'crois.', terrasse: 'terr.' }, BOUTS = { Nord: 'N.', Sud: 'S.', Est: 'E.', Ouest: 'O.' };
const LONE = 'Lane|Way|Pathway|Driveway|Bridge|Walk|Row|Gate|Loop|Trail|Path|Mews|Grove|Park', KIND = new RegExp(`^(.+) (${Object.keys(EN).join('|')}|${LONE})( (?:${Object.keys(ENDS).join('|')}))?$`), SORTE = new RegExp(`^(rue|ruelle|passerelle|pont|sentier|privé|allée|cour|montée|impasse|route|${Object.keys(FR).join('|')}) (?:de la |de l[’']|des |du |de |d[’'])?(.+?)( (?:${Object.keys(BOUTS).join('|')}))?$`, 'i');
/** Is a name French? In Ottawa their first word is small (avenue Park), in Gatineau it isn't (Rue Laurier) */
const french = n => /^(rue|ruelle|passerelle|pont|sentier|privé|allée|cour|montée|impasse|route|avenue|boulevard|chemin|promenade|place|croissant|terrasse) /.test(n) || /^(Rue|Ruelle|Chemin|Montée|Impasse|Allée|Boulevard) /.test(n) || /^(Avenue|Promenade|Place) d/.test(n);
/** A street's name as maps write it: Bank St, Laurier Ave W, boul. des Allumettières */
export function short(name) {
  const e = !french(name) && KIND.exec(name); if (e) return `${e[1]} ${EN[e[2]] || e[2]}${e[3] ? ' ' + ENDS[e[3].trim()] : ''}`; const f = SORTE.exec(name); if (!f) return name;
  let t = name; const k = f[1], a = FR[k.toLowerCase()]; if (a) t = (/^[A-ZÉ]/.test(k) ? a[0].toUpperCase() + a.slice(1) : a) + t.slice(k.length); return f[3] ? t.slice(0, -f[3].length) + ' ' + BOUTS[f[3].trim()] : t;
}
/** The name alone, for the small map: Bank, Laurier, Allumettières */
export function core(name) { const e = !french(name) && KIND.exec(name); if (e) return /^(The|Avenue|Sentier|Place|Boulevard|Park|Bridge)$/.test(e[1]) ? short(name) : e[1]; const f = SORTE.exec(name); return f ? f[2] : name; }

/** The pieces of every street in rows: [{ name, rank, p: [x, z, …], s: metres along it, L }]. more: rows that aren't in the streets' network, such as Highway 417 */
export function chains(S, more = []) {
  const by = new Map(), out = [], used = new Uint8Array(S.n); for (let e = 0; e < S.n; e++) if (S.name[e] && S.rank[e] < 7) { if (!by.has(S.name[e])) by.set(S.name[e], []); by.get(S.name[e]).push(e); }
  const add = (name, rank, q) => { const p = [q[0], q[1]], s = [0]; for (let i = 2; i < q.length; i += 2) { const d = Math.hypot(q[i] - p.at(-2), q[i + 1] - p.at(-1)); if (d > .5) { p.push(q[i], q[i + 1]); s.push(s.at(-1) + d); } } if (s.length > 1) out.push({ name, rank, p, s, L: s.at(-1) }); };
  /** The direction in which piece e leaves its start (or its end): over its first 15 m */
  const leave = (e, end) => { const p = S.pts.of(e), n = p.length / 2, at = i => end ? n - 1 - i : i, x = p[at(0) * 2], z = p[at(0) * 2 + 1]; let i = 1; while (i < n - 1 && Math.hypot(p[at(i) * 2] - x, p[at(i) * 2 + 1] - z) < 15) i++; const a = p[at(i) * 2] - x, b = p[at(i) * 2 + 1] - z, l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  for (const [n, E] of by) {
    const at = new Map(); for (const e of E) for (const v of [S.a[e], S.b[e]]) { if (!at.has(v)) at.set(v, []); at.get(v).push(e); } E.sort((a, b) => S.len[b] - S.len[a]);
    for (const e0 of E) { if (used[e0]) continue; used[e0] = 1; const row = [[e0, false]], long = {}; long[S.rank[e0]] = S.len[e0];
      for (const back of [false, true]) for (;;) { // first onwards from its end, then from its start
        const [e, turned] = back ? row[0] : row.at(-1), end = back === turned, v = end ? S.b[e] : S.a[e], d = leave(e, end); let best = null, most = .5; for (const o of at.get(v)) { if (used[o]) continue; for (const oe of [false, true]) if ((oe ? S.b[o] : S.a[o]) === v) { const q = leave(o, oe), c = -(q[0] * d[0] + q[1] * d[1]); if (c > most) { most = c; best = [o, oe]; } } }
        if (!best) break; used[best[0]] = 1; const r = S.rank[best[0]]; long[r] = (long[r] || 0) + S.len[best[0]]; if (back) row.unshift([best[0], !best[1]]); else row.push(best); }
      const q = []; for (const [e, turned] of row) { const p = S.pts.of(e); if (turned) for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); else q.push(...p); } add(S.names[n - 1], +Object.entries(long).sort((a, b) => b[1] - a[1])[0][0], q); }
  }
  for (const m of more) add(m.name, 0, m.p); return out;
}

const LEAST = [0, 0, .12, .28, .42, .42, .42], CLOSE = 20; // from which scale on (pixels a metre) streets of a rank show their names; metres between the last anchors
export class Names {
  constructor(S, more) {
    this.rows = chains(S, more); const A = []; this.rows.forEach((c, i) => { for (let step = c.L; step > (step === c.L ? 0 : CLOSE); step /= 2) for (let s = step / 2; s < c.L; s += step) { const [x, z] = this.at(c, s); A.push({ i, c, s, step, x, z, key: Math.min(4, c.rank) }); } });
    this.anchors = A.sort((a, b) => a.key - b.key || b.step - a.step); this.shown = []; this.wide = new Map();
  }
  /** The point s metres along a row, and in `out` the number of the piece it lies on */
  at(c, s, out) { let a = 0, b = c.s.length - 1; while (b - a > 1) { const m = a + b >> 1; if (c.s[m] <= s) a = m; else b = m; } const f = (s - c.s[a]) / (c.s[b] - c.s[a]), p = c.p; if (out) out.k = a; return [p[a * 2] + (p[b * 2] - p[a * 2]) * f, p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * f]; }
  /** Where each letter ends, for a text one unit high. measure(text): its width */
  letters(text, measure) { let w = this.wide.get(text); if (!w) { const L = [...text]; w = { L, to: L.map((_, i) => measure(L.slice(0, i + 1).join(''))) }; w.all = w.to.at(-1); this.wide.set(text, w); } return w; }
  /** Which names stand where in a picture. v: { to(x, z): a point of the city in the picture, or null; k: pixels a metre; w, h: its size; text(name), size(rank), measure(text); gap: pixels between two of the same name; close: pixels between the places that are tried; anchors: only these; m: what remembers the names that stand there now; boxes: [x0, y0, x1, y1] to keep clear of; inside(x, y); least: LEAST by default }
      Gives [{ text, size, rank, x, y, a }] with letters: [[letter, x, y, angle], …] where the street bends */
  put(v) {
    const out = [], full = new Map(), cell = 48, names = new Map(), least = v.least || LEAST, in_ = v.inside || ((x, y) => x > 4 && y > 4 && x < v.w - 4 && y < v.h - 4), touches = (x, y, r) => { for (const b of v.boxes || []) if (x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]) return true; const i = Math.floor(x / cell), j = Math.floor(y / cell); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const q of full.get(i + a + (j + c) * 4096) || []) if (Math.hypot(q[0] - x, q[1] - y) < q[2] + r) return true; return false; };
    const m0 = v.m || this, before = new Set(m0.shown), shown = [], one = q => {
      const o = v.to(q.x, q.z); if (!o || !in_(o[0], o[1])) return; const name = q.c.name, near = names.get(name); if (near?.some(p => Math.hypot(p[0] - o[0], p[1] - o[1]) < v.gap)) return; const text = v.text(name), size = v.size(q.c.rank), T = this.letters(text, v.measure), half = T.all * size / 2; if (q.c.L * v.k * 1.6 < half * 2) return;
      const line = this.line(q, v, half + size * .4); if (!line) return; const { P, D, mid } = line, spot = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const f = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; };
      let a = spot(mid - half), b = spot(mid + half), turn = b[0] < a[0] - .02 * Math.abs(b[1] - a[1]); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < half * 1.7) return; /* it bends back */ let off = 0; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, m = Math.max(3, Math.ceil(half * 2 / size)), C = []; for (let i = 0; i <= m; i++) { const c = spot(mid - half + half * 2 * i / m); C.push(c); off = Math.max(off, Math.abs((c[0] - a[0]) * uy - (c[1] - a[1]) * ux)); }
      const r = size * .56; for (const c of C) if (!in_(c[0], c[1]) || touches(c[0], c[1], r)) return; const L = { text, size, rank: q.c.rank, name, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(turn ? a[1] - b[1] : b[1] - a[1], turn ? a[0] - b[0] : b[0] - a[0]) };
      if (off > size * .16) { const G = []; let last = null; for (let i = 0; i < T.L.length; i++) { const e = ((i ? T.to[i - 1] : 0) + T.to[i]) / 2 * size, d = turn ? mid + half - e : mid - half + e, g = spot(d), p = spot(d - size * .7), n = spot(d + size * .7), w = turn ? Math.atan2(p[1] - n[1], p[0] - n[0]) : Math.atan2(n[1] - p[1], n[0] - p[0]); if (last !== null && Math.abs(Math.atan2(Math.sin(w - last), Math.cos(w - last))) > .42) return; last = w; G.push([T.L[i], g[0], g[1], w]); } L.letters = G; }
      for (const c of C) { const i = Math.floor(c[0] / cell) + Math.floor(c[1] / cell) * 4096; if (!full.has(i)) full.set(i, []); full.get(i).push([c[0], c[1], r]); } if (near) near.push(o); else names.set(name, [o]); shown.push(q); out.push(L); };
    // by rank; in each rank first those that were there a moment ago
    const old = new Map(); for (const q of m0.shown) { if (!old.has(q.key)) old.set(q.key, []); old.get(q.key).push(q); } let key = -1; for (const q of v.anchors || this.anchors) { if (v.k < least[q.c.rank]) continue; if (q.key !== key) { key = q.key; for (const o of old.get(key) || []) if (v.k >= least[o.c.rank]) one(o); } if (before.has(q) || q.step * v.k < (v.close || 36) && q.step < q.c.L) continue; one(q); }
    m0.shown = shown; return out;
  }
  /** The street around an anchor in the picture, `reach` pixels to both sides: its points, their distances, and where the anchor lies. null if the street ends before that */
  line(q, v, reach) {
    const c = q.c, o = {}; const m = v.to(...this.at(c, q.s, o)), go = (i, d) => { const L = []; let p = m, l = 0; for (; i >= 0 && i < c.s.length; i += d) { const n = v.to(c.p[i * 2], c.p[i * 2 + 1]); if (!n) return null; const k = Math.hypot(n[0] - p[0], n[1] - p[1]); if (l + k >= reach) { const f = (reach - l) / k; L.push([p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f]); return L; } l += k; L.push(p = n); } return null; };
    const a = go(o.k, -1), b = a && go(o.k + 1, 1); if (!b) return null; const P = [...a.reverse(), m, ...b], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, mid: D[a.length] };
  }
}
/** What a street is called on the city map, in the language of the day */
export const onMap = n => n === '417' ? tr('Highway 417', 'Autoroute 417') : short(place(n)), onDial = n => n === '417' ? '417' : core(place(n));
export const language = () => lang.id;
