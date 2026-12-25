// What lies over the picture: the loading screen, the street sign with its round map, the city map's labels, the camera, the menu. All of it in English and French.
import * as THREE from 'three';
import { STARTS } from './places.js';
import { TIMES, WEATHERS } from './sky.js';
import { SEASONS } from './season.js';
import { creditsHTML } from './credits.js';
import { ALBUM, JOBS, SIGHTS, THINGS } from './game.js';
import { cityAt } from '../ours/js/ottawa-border.js'; import { SAVED, clock, firstRide, lang, metres, named, near, num, place, speak, tr } from './lang.js';
const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p?.append(e); return e; }, text = (t, c, s, p) => { const e = el(t, c, '', p); e.textContent = s; return e; };
const KEY = SAVED, BLANK = { metres: 0, time: 'morning', season: 'today', rain: 0, quality: 'auto', vol: .8, city: 1, lang: 'auto', found: [], album: {}, medals: {}, best: {} };
const KEYS = () => [['W', tr('Pedal', 'Pédaler')], ['A D', tr('Steer', 'Tourner')], ['S', tr('Brake, then roll back', 'Freiner, puis reculer')], [tr('Shift', 'Maj'), tr('Stand on the pedals', 'Pédaler debout')], [tr('Space', 'Espace'), tr('Hop', 'Sauter')], ['C', tr('Skid', 'Déraper')], ['B', tr('Bell', 'Sonnette')], ['Q', tr('Look behind', 'Regarder derrière')], [tr('Drag', 'Glisser'), tr('Look around', 'Regarder autour')], ['V', tr('Change view', 'Changer de vue')], ['M', tr('City map', 'Plan de la ville')], ['P', tr('Camera', 'Appareil photo')], ['E', tr('Skates on or off, in winter', 'Mettre ou ôter les patins, l’hiver')], ['J', tr('Drop the delivery', 'Abandonner la livraison')], ['R', tr('Back to the street', 'Revenir sur la rue')], ['T', tr('Next time of day', 'Heure suivante')], ['H', tr('Hide the display', 'Cacher l’affichage')], [tr('Esc', 'Échap'), 'Menu']];

export class UI {
  constructor(root, A) {
    this.root = root; this.A = A; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} this.saved = Object.assign(structuredClone(BLANK), s); this.shots = {}; try { this.shots = JSON.parse(localStorage.getItem(KEY + '-shots')) || {}; } catch {}
    this.loadEl = root.querySelector('.load'); speak(this.saved.lang); this.head();
  }
  /** The loading screen's title and the page's own, in the language of the day. */
  head() { this.loadEl.querySelector('h1 span').textContent = tr('A ride through the city', 'Une balade en ville'); document.title = tr('Pedal Ottawa 3D: a ride through the city', 'Pedal Ottawa 3D : une balade en ville'); }
  progress(f, t) { this.loadEl.querySelector('i').style.width = (f * 100).toFixed(1) + '%'; if (t) this.loadEl.querySelector('p').textContent = t; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch {} }
  /** The album's pictures. When the browser has no more room, the oldest go. */
  saveShots() { try { localStorage.setItem(KEY + '-shots', JSON.stringify(this.shots)); } catch { const k = Object.keys(this.shots); if (k.length > 4) { for (const q of k.slice(0, 4)) delete this.shots[q]; this.saveShots(); } } }
  build(streets) {
    const r = this.root, A = this.A, button = (p, go, cls) => { const b = el('button', cls, '', p); b.onclick = go; return b; }; this.s = streets; this.say = []; const words = (e, en, fr, how = 'textContent') => { this.say.push(() => { if (how === 'textContent') e.textContent = tr(en, fr); else e.setAttribute(how, tr(en, fr)); }); return e; };
    this.where = el('div', 'where off', '<button class="mini"><canvas width="248" height="248"></canvas></button><div><div class="plate"><b></b><i></i></div><div class="near"></div></div>', r); this.mini = this.where.querySelector('canvas').getContext('2d'); const mb = this.where.querySelector('button'); mb.onclick = () => A.map(); words(mb, 'Open the city map', 'Ouvrir le plan de la ville', 'aria-label'); words(mb, 'City map (M)', 'Plan de la ville (M)', 'title');
    this.plate = this.where.querySelector('b'); this.hood = this.where.querySelector('i'); this.nearEl = this.where.querySelector('.near'); this.speed = el('div', 'speed off', '<span>0</span><small>km/h</small>', r); this.sp = this.speed.firstChild;
    this.top = el('div', 'top off', '', r); words(button(this.top, () => A.map()), 'Map', 'Plan'); words(button(this.top, () => A.photo(true)), 'Camera', 'Photo'); words(button(this.top, () => A.pause()), 'Menu', 'Menu');
    this.goalEl = el('div', 'goal off', '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10 8 8 0 4-8 8Z"/></svg><div><b></b><span></span></div>', r); { const b = button(this.goalEl, () => A.key('drop'), 'drop'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg>'; words(b, 'Drop this delivery', 'Abandonner cette livraison', 'aria-label'); }
    this.view = el('div', 'finder keep off', '<i></i><div class="tags"></div><div class="bar2"></div><p></p>', r); const bar = this.view.querySelector('.bar2'); words(button(bar, () => A.snap(), 'snap'), 'Take the photograph', 'Prendre la photo', 'aria-label'); words(button(bar, () => A.photo(false), 'done'), 'Put the camera away', 'Ranger l’appareil'); this.flash = el('div', 'flash keep', '', r);
    this.toastEl = el('div', 'toast off', '', r); this.toastEl.setAttribute('role', 'status'); this.hintEl = el('div', 'hint off', '', r); this.hintEl.onclick = () => this.hintEl.querySelector('.tap') && A.key('skate');
    this.pads = el('div', 'pads off', '', r); words(button(this.pads, () => A.key('bell')), 'Bell', 'Ding'); words(button(this.pads, () => A.key('hop')), 'Hop', 'Saut'); words(button(this.pads, () => A.key('view')), 'View', 'Vue'); const k = words(button(this.pads), 'Brake', 'Frein'); k.onpointerdown = () => A.hold('brake', 1); k.onpointerup = k.onpointercancel = k.onpointerleave = () => A.hold('brake', 0);
    this.mapEl = el('div', 'map off', '', r); this.mapEl.style.cssText = 'position:absolute;inset:0;overflow:hidden'; this.labels = [];
    this.rings = SIGHTS.map(q => { const e = button(this.mapEl, () => A.land(q.x, q.z), 'sight'); words(e, q.name, q.fr, 'title'); words(e, q.name, q.fr, 'aria-label'); this.labels.push({ e, x: q.x, z: q.z, cls: 'sight', id: q.id }); return e; });
    for (const q of STARTS) this.labels.push({ e: words(button(this.mapEl, () => A.land(q.x, q.z, q.yaw)), q.name, q.fr), x: q.x, z: q.z, cls: '' });
    const touch = matchMedia('(pointer: coarse)').matches; if (touch) words(el('p', '', '', this.mapEl), 'Choose a place, or touch any street. The rings are sights. Drag to move, spread two fingers to come closer.', 'Choisissez un lieu ou touchez une rue. Les anneaux sont des attraits. Glissez pour bouger, écartez deux doigts pour vous rapprocher.'); else words(el('p', '', '', this.mapEl), 'Choose a place, or click any street. The rings are sights. Drag to move, scroll to come closer. Press M to go back.', 'Choisissez un lieu ou cliquez sur une rue. Les anneaux sont des attraits. Glissez pour bouger, défilez pour vous rapprocher. M pour revenir.');
    { const d = el('div', 'back', '', this.mapEl); words(button(d, () => A.map()), 'Back to the ride', 'Retour à la balade'); }
    this.panel = el('div', 'panel keep off', '', r); this.panel.onclick = e => { if (e.target === this.panel) A.resume(); }; this.tab = 'ride'; if (matchMedia('(pointer: coarse)').matches) r.classList.add('touch'); this.words(); this.marks();
  }
  /** Everything that is always on the screen, in the language of the day. */
  words() { this.hint(''); this.toastEl.classList.add('off'); for (const f of this.say) f(); for (const l of this.labels) l.w = 0; this.st = this.ho = this.cr = null; this.gt = null; this.head(); }
  marks() { this.rings.forEach((e, i) => e.classList.toggle('got', this.saved.found.includes(SIGHTS[i].id))); }
  riding(on) { for (const e of [this.where, this.speed, this.top, this.pads]) e.classList.toggle('off', !on); if (!on) this.goalEl.classList.add('off'); this.on = on; }
  ready() { this.loadEl.classList.add('off'); }
  /** Takes a notice back, unless another one has replaced it. */
  hush(n) { if (n !== this.said) return; clearTimeout(this.tt); this.toastEl.classList.add('off'); }
  toast(b, s, m, ms = 6500) { this.toastEl.innerHTML = ''; for (const [t, x] of [['b', b], ['span', s], ['em', m]]) if (x) text(t, '', x, this.toastEl); this.toastEl.classList.remove('off'); clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.classList.add('off'), ms); return this.said = (this.said || 0) + 1; }
  hint(h, ms = 0) { if (h === this.h0) return; this.h0 = h; if (h) this.hintEl.innerHTML = h; this.hintEl.classList.toggle('off', !h); clearTimeout(this.ht); if (h && ms) this.ht = setTimeout(() => this.hint(''), ms); }
  /** The arrow to where the delivery goes. */
  goal(J, d, turn) {
    this.J = J;     this.goalEl.classList.toggle('off', !J || !this.on); if (!J) return; const g = this.goalEl; g.querySelector('svg').style.transform = `rotate(${turn.toFixed(3)}rad)`; const tt = tr(J.j.to[0], J.j.to[1]); if (this.gt !== tt) { this.gt = tt; g.querySelector('b').textContent = tt; }
    const s = `${metres(d)}, ${J.on ? clock(J.t) : tr('the clock starts when you pedal', 'le chrono démarre quand vous pédalez')} (${tr('gold', 'or')} ${clock(J.par)})`; if (s !== this.gs) g.querySelector('span').textContent = this.gs = s; g.classList.toggle('late', J.t > J.par * 1.7);
  }
  finder(on) { this.view.classList.toggle('off', !on); this.view.querySelector('p').textContent = this.root.classList.contains('touch') ? tr('Drag to look around', 'Glissez pour regarder autour') : tr('Drag to look around, scroll to come closer. Space takes the picture.', 'Glissez pour regarder autour, défilez pour vous rapprocher. Espace prend la photo.'); }
  /** The names in the picture; what the album has already is grey. */
  tags(L, cam, got) { const t = this.view.querySelector('.tags'); while (t.children.length < L.length) el('span', '', '', t); [...t.children].forEach((e, i) => { const s = L[i]; e.style.display = s ? '' : 'none'; if (!s) return; const v = (this.v ??= new THREE.Vector3()).set(s.x, s.y, s.z).project(cam); e.textContent = s.name; e.className = got[s.id] ? 'got' : ''; e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - v.y) / 2 * innerHeight).toFixed(0)}px) translate(-50%,-50%)`; }); }
  snapped(r) {
    this.flash.classList.remove('go'); void this.flash.offsetWidth; this.flash.classList.add('go'); const n = Object.keys(this.saved.album).length; if (!r.all.length) return this.toast(tr('Nothing with a name in this one', 'Rien qui porte un nom ici'), tr('Come closer, or point at a sight.', 'Rapprochez-vous, ou visez un attrait.'), '', 2600); const s = r.fresh.length === 1 && SIGHTS.find(q => q.id === r.fresh[0].id);
    this.toast(r.fresh.length ? r.fresh.map(s => s.name).join(', ') : r.all[0].name, r.fresh.length ? (s ? tr(s.text, s.texte) : '') : tr('Already in the album. This picture replaces the old one.', 'Déjà dans l’album. Cette photo remplace l’ancienne.'), tr(`${n} of ${ALBUM} in the album`, `${n} sur ${ALBUM} dans l’album`), 5200);
  }
  tick(B, W) { const v = Math.round(Math.abs(B.v) * 3.6); if (v !== this.v0) this.sp.textContent = this.v0 = v; const city = cityAt(B.pos.x, B.pos.z); if (W.street !== this.st || W.hood !== this.ho || W.cross !== this.cr || city !== this.ci) { this.ci = city; this.st = W.street; this.ho = W.hood; this.cr = W.cross; this.plate.textContent = place(W.street || W.hood) || city; this.hood.textContent = W.street && W.hood ? place(W.hood) : W.street || W.hood ? city : ''; this.nearEl.textContent = W.cross ? near(W.cross) : ''; } }
  dial(B) { // the round map turns with the handlebars
    const g = this.mini, S = this.s, R = 124, k = .86, dot = (x, z, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#dcd8cc'; g.fillRect(0, 0, 248, 248); g.translate(R, R + 26); g.rotate(-B.camYaw); g.scale(k, k); g.translate(-B.pos.x, -B.pos.z); if (this.water) { g.fillStyle = '#8fb0c0'; g.fill(this.water); } g.lineCap = 'round'; const seen = new Set(); for (const i of S.grid.near(B.pos.x, B.pos.z, 190)) seen.add(S.segs[i][0]);
    for (const pass of [0, 1]) for (const e of seen) { if (S.rank[e] > 6 && pass) continue; const p = S.pts.of(e); g.strokeStyle = pass ? '#fff' : '#a9a493'; g.lineWidth = S.w[e] + (pass ? 0 : 3); g.beginPath(); g.moveTo(p[0], p[1]); for (let j = 2; j < p.length; j += 2) g.lineTo(p[j], p[j + 1]); g.stroke(); }
    if (this.route) { g.strokeStyle = '#1a6fd6'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); this.route.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); const e = this.route.pts.at(-1); dot(e[0], e[1], '#ffb21e', 9); }
    for (const l of this.labels) if (l.cls && Math.hypot(l.x - B.pos.x, l.z - B.pos.z) < 170) { dot(l.x, l.z, '#fff', 9); dot(l.x, l.z, l.e.classList.contains('got') ? '#e0a800' : '#1d4b57', 6.5); }
    g.setTransform(1, 0, 0, 1, R, R + 26); g.fillStyle = '#c8102e'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill(); const a = -B.camYaw - Math.PI / 2; g.setTransform(1, 0, 0, 1, R + Math.cos(a) * 103, R + Math.sin(a) * 103); g.fillStyle = '#101010'; g.font = '700 25px Cabin, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, 0); }
  mapOn(on) { this.mapEl.classList.toggle('off', !on); if (on) this.marks(); }
  /** Puts the map's labels where their places are. Names that would lie on each other: the first of the list stays; the rings always show. */
  layout(cam) { const v = this.v ??= new THREE.Vector3(), w = innerWidth, h = innerHeight, used = []; for (const l of this.labels) { v.set(l.x, 6, l.z).project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; let on = v.z < 1 && x > -20 && x < w + 20 && y > -10 && y < h + 10; if (on && !l.cls) { l.w ||= l.e.offsetWidth || 90; const b = [x - l.w / 2 - 3, y - 17, x + l.w / 2 + 3, y + 17]; if (used.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) on = false; else used.push(b); } l.e.style.display = on ? '' : 'none'; if (on) l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } }

  open(tab = this.tab) {
    this.tab = tab; const p = this.panel, A = this.A; p.classList.remove('off'); p.innerHTML = ''; const c = el('div', 'card', '', p); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Menu'); const h = el('header', '', '<h2>Pedal Ottawa 3D</h2>', c), on = text('button', '', tr('Ride on', 'Continuer'), h); on.onclick = () => A.resume(); const n = el('nav', '', '', c);
    for (const [k, t] of [['ride', tr('Ride', 'Balade')], ['jobs', tr('Deliveries', 'Livraisons')], ['sights', tr('Sights', 'Attraits')], ['album', 'Album'], ['keys', tr('Controls', 'Touches')], ['about', tr('Credits', 'Crédits')]]) { const b = text('button', '', t, n); b.setAttribute('aria-selected', k === tab); b.onclick = () => this.open(k); }
    this['tab_' + tab](el('section', '', '', c)); on.focus({ preventScroll: true });
  }
  tab_ride(q) {
    const s = this.saved, A = this.A, row = (name, opts, cur, set) => { const d = el('div', 'row', '', q); text('span', '', name, d); for (const [k, t] of opts) { const b = text('button', '', t, d); b.setAttribute('aria-pressed', String(k) === String(cur)); b.onclick = () => { set(k); this.save(); this.open(); }; } }, of = L => Object.entries(L).map(([k, v]) => [k, named(v)]);
    row(tr('Season', 'Saison'), of(SEASONS), s.season, k => { s.season = k; A.weather(); }); row(tr('Time of day', 'Heure'), of(TIMES), s.time, k => { s.time = k; A.weather(); }); row(tr('Weather', 'Météo'), of(WEATHERS), s.rain, k => { s.rain = +k; A.weather(); }); row(tr('Traffic', 'Circulation'), [[0, tr('None', 'Aucune')], [.5, tr('Light', 'Légère')], [1, tr('Busy', 'Dense')]], s.city, k => { s.city = k; A.traffic(k); });
    { const d = el('div', 'row', '', q); text('span', '', tr('Skating', 'Patinage'), d); text('button', '', tr('Skate on the canal', 'Patiner sur le canal'), d).onclick = () => A.skate(); }
    row(tr('Graphics', 'Graphisme'), [['auto', 'Auto'], ['low', tr('Low', 'Bas')], ['medium', tr('Medium', 'Moyen')], ['high', tr('High', 'Élevé')]], s.quality, k => { s.quality = k; A.quality(k); });
    { const d = el('div', 'row', '', q); text('span', '', tr('Sound', 'Son'), d); const v = el('input', '', '', d); Object.assign(v, { type: 'range', min: 0, max: 1, step: .05 }); v.setAttribute('aria-label', tr('Sound volume', 'Volume du son')); v.value = s.vol; v.oninput = () => { s.vol = +v.value; A.volume(s.vol); this.save(); }; }
    row(tr('Language', 'Langue'), [['en', 'English'], ['fr', 'Français']], lang.id, k => { s.lang = k; speak(k); this.words(); });
    { const u = firstRide(); if (u) { const d = el('div', 'row', '', q); text('span', '', tr('First ride', 'Première balade'), d); text('button', '', tr('Open Slop Ottawa, the first ride', 'Ouvrir Slop Ottawa, la première balade'), d).onclick = () => { this.save(); location.href = u; }; } }
    const u = el('ul', 'stats', '', q), all = tr(' of ', ' sur '); for (const [b, t] of [[num(Math.max(0, s.metres) / 1000, 1), tr('km ridden', 'km parcourus')], [s.found.length + all + SIGHTS.length, tr('sights', 'attraits')], [Object.keys(s.album).length + all + ALBUM, tr('photographed', 'photographiés')], [Object.keys(s.medals).length + all + JOBS.length, tr('delivered', 'livrées')]]) { const li = el('li', '', '', u); text('b', '', String(b), li); li.append(t); }
  }
  tab_jobs(q) {
    const s = this.saved; text('p', '', tr('Pick a delivery and you start at the pick-up, with the goods on your front rack. The clock starts when you pedal.', 'Choisissez une livraison : vous partez du point de cueillette, la marchandise sur le porte-bagages. Le chrono démarre quand vous pédalez.'), q); const u = el('ul', 'jobs', '', q);
    for (const j of JOBS) { const m = s.medals[j.id], b = el('button', '', '', el('li', m ? 'm' + m : '', '', u)); text('b', '', named(j), b); text('span', '', tr(`${j.from[0]} to ${j.to[0]}`, `${j.from[1]} – ${j.to[1]}`), b); text('i', '', m ? `${['', 'Bronze', tr('Silver', 'Argent'), tr('Gold', 'Or')][m]}, ${clock(s.best[j.id])}` : tr('Not done yet', 'Pas encore faite'), b); b.onclick = () => this.A.job(j.id); }
  }
  /** A sight's text with the pages it comes from. */
  fact(s, p) { p.append(tr(s.text, s.texte) + ' '); const f = el('small', 'src', '', p); f.append(tr('Source: ', 'Source : ')); s.src.forEach(([t, u], i) => { if (i) f.append(', '); const a = text('a', '', t, f); a.href = u; a.target = '_blank'; a.rel = 'noopener'; }); }
  tab_sights(q) {
    const s = this.saved; text('p', '', tr('Ride close to a sight to find it. They are the rings on the map.', 'Passez près d’un attrait pour le découvrir. Ce sont les anneaux sur le plan.') + ` ${s.found.length}${tr(' of ', ' sur ')}${SIGHTS.length}.`, q); const u = el('ul', 'sights', '', q);
    for (const o of SIGHTS) { const got = s.found.includes(o.id), li = el('li', got ? '' : 'no', '', u); text('b', '', named(o), li); if (got) this.fact(o, li); else li.append(tr('Not found yet', 'Pas encore découvert')); }
  }
  tab_album(q) {
    const s = this.saved, p = el('p', '', '', q); p.innerHTML = tr(`${Object.keys(s.album).length} of ${ALBUM} photographed. ${this.root.classList.contains('touch') ? 'Touch Camera while riding to take one.' : 'Press <kbd>P</kbd> on the street to use the camera.'}`, `${Object.keys(s.album).length} sur ${ALBUM} photographiés. ${this.root.classList.contains('touch') ? 'Touchez Photo pendant la balade pour en prendre une.' : 'Appuyez sur <kbd>P</kbd> dans la rue pour sortir l’appareil.'}`);
    for (const [t, L] of [[tr('Sights', 'Attraits'), SIGHTS], [tr('In the street', 'Dans la rue'), THINGS]]) { text('h3', '', t, q); const u = el('ul', 'album', '', q); for (const o of L) { const b = el('button', s.album[o.id] ? '' : 'no', '', el('li', '', '', u)); if (this.shots[o.id]) { const im = el('img', '', '', b); im.src = this.shots[o.id]; im.alt = ''; } else el('div', 'ph', '', b); text('b', '', named(o), b); b.onclick = () => this.page(o); } }
  }
  /** One page of the album. */
  page(o) {
    const q = this.panel.querySelector('section'), got = this.saved.album[o.id]; q.innerHTML = ''; const b = text('button', 'back', tr('Back to the album', 'Retour à l’album'), q); b.onclick = () => this.open('album'); if (this.shots[o.id]) { const im = el('img', 'shot', '', q); im.src = this.shots[o.id]; im.alt = tr('Your picture of ', 'Votre photo : ') + named(o); } text('h3', '', named(o), q); const p = el('p', '', '', q);
    if (o.text) this.fact(o, p); else p.append(tr(o.where, o.ou)); if (!got) text('p', 'small', tr('Not photographed yet.', 'Pas encore photographié.'), q); if (o.x !== undefined) { const d = el('div', 'row', '', q); text('button', '', tr('Go there', 'Y aller'), d).onclick = () => this.A.visit(o); } this.panel.querySelector('.card').scrollTop = 0; b.focus({ preventScroll: true });
  }
  tab_keys(q) { q.innerHTML = '<ul class="keys">' + KEYS().map(([k, t]) => `<li>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}${t}</li>`).join('') + '</ul>'; text('p', 'small', tr('Arrow keys work too. On a touchscreen, hold anywhere to pedal and slide to steer.', 'Les flèches fonctionnent aussi. Sur un écran tactile, touchez pour pédaler et glissez pour tourner.'), q).style.marginTop = '18px'; }
  tab_about(q) { q.innerHTML = creditsHTML(); }
  close() { this.panel.classList.add('off'); }
}
