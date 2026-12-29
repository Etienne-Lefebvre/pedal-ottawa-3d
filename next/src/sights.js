// Ottawa's landmarks, built by hand for the first ride (js/landmark-*.js): triangles in plain numbers with a colour and a few sizes on every corner.
// Here they get this ride's light. One mesh per kind of surface and landmark: cut stone, copper sheets, plain, bronze, sheets of glass, and windows, whose shape is drawn by the shader.
import * as THREE from 'three';
import { U } from './data.js';
import { land, dip } from './land.js';
import { onClosed } from './deck.js';
import { CHATEAU_TERRACE } from '../ours/js/landmark-terrace.js';
import { CHATEAU_FRAME } from '../ours/js/landmark-chateau.js';
import { LANDMARK_MODELS, MORE_LANDMARKS } from '../ours/js/landmark-models.js';
import { MEMORIAL_FRAME as MF, MEMORIAL_ARCH as MA } from '../ours/js/landmark-memorial.js';
import { churches } from './churches.js';
import { bridges } from './bridges.js';

/** One kind's list of triangles as an indexed shape. The kit writes a quad as two triangles that share two corners. */
function shape(q, zero) {
  const n = q.position.length / 9, P = q.position, A = q.aData, C = q.aColor, U2 = q.uv, N = q.normal, keep = [], I = [], same = (a, b) => { for (let k = 0; k < 3; k++) if (P[a * 3 + k] !== P[b * 3 + k]) return false; return U2[a * 2] === U2[b * 2] && U2[a * 2 + 1] === U2[b * 2 + 1]; };
  for (let t = 0; t < n; t++) { const a = t * 3, o = keep.length; keep.push(a, a + 1, a + 2); I.push(o, o + 1, o + 2); if (t + 1 < n && same(a, a + 3) && same(a + 2, a + 4)) { keep.push(a + 5); I.push(o, o + 2, o + 3); t++; } }
  const m = keep.length, p = new Float32Array(m * 3), nn = new Int8Array(m * 4), uv = new Float32Array(m * 2), c = new Uint8Array(m * 4), d = new Float32Array(m * 4);
  keep.forEach((v, i) => { p[i * 3] = P[v * 3]; p[i * 3 + 1] = P[v * 3 + 1] - zero; p[i * 3 + 2] = P[v * 3 + 2]; for (let k = 0; k < 3; k++) { nn[i * 4 + k] = Math.round(N[v * 3 + k] * 127); c[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, C[v * 3 + k])) * 255); } uv[i * 2] = U2[v * 2]; uv[i * 2 + 1] = U2[v * 2 + 1]; for (let k = 0; k < 4; k++) d[i * 4 + k] = A[v * 4 + k]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aD', new THREE.Float16BufferAttribute(d, 4)); g.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

const HEAD = `varying vec3 vC, vP; varying vec4 vD; varying vec2 vQ; uniform sampler2D tNoise; uniform float uNight, uWet, uDay, uClock;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float nz(vec3 p) { return texture2D(tNoise, (p.xz + p.y * vec2(.37, .71)) / 9.).r * 2. - 1.; } float nz2(vec2 p) { return texture2D(tNoise, p / 9.).g * 2. - 1.; }
  float fine2(vec2 p) { return smoothstep(.05, .006, fwidth(p.x) + fwidth(p.y)); } float gR = .9, gM = 0.; vec3 gE = vec3(0.); vec2 gL = vec2(0.); float is(float v, float k) { return step(abs(v - k), .5); }
  float gA = 1.; float thin(float x, float every, float w) { float e = abs(fract(x / every) - .5) * every, f = fwidth(x), b = max(w, f); return smoothstep(b * .5 + f * .6, b * .5 - f * .6, e) * w / min(b, max(every, w)); }`;
const KINDS = {
  // courses of blocks, each a little different, with darker joints that fade out before they flicker. d: course height, block length, floodlight, how alike the blocks are (2: upright ribs)
  stone: { code: `float row = floor(p.y / d.x), al = p.x / d.y + h2(vec2(row, 3.7)); vec2 id = vec2(floor(al), row); float bk = h2(id), fw = max(fwidth(p.x) / d.y, fwidth(p.y) / d.x), nr = smoothstep(.7, .18, fw), aa = fwidth(p.y) / d.x, ab = fwidth(p.x) / d.y, ey = abs(fract(p.y / d.x + .5) - .5), ex = abs(fract(al + .5) - .5);
    float jo = max(smoothstep(.011 / d.x + aa, .011 / d.x, ey), smoothstep(.011 / d.y + ab, .011 / d.y, ex)) * nr, wth = 1. + nz(vP * vec3(.16, .05, .16)) * .13 + nz(vP * 1.3) * .08, rib = step(1.5, d.w), rf = fract(p.x / d.y), rs = mix(.7, smoothstep(0., .1, rf) * smoothstep(.66, .52, rf) * .72 + .36, smoothstep(.55, .16, ab));
    float ru = clamp(1. - d.w, 0., 1.), wild = clamp(-d.w, 0., 1.), tn = mix(1., bk * (wild * .75 + .3) + .85 - wild * .4, (nr * .8 + .2) * ru); vec3 c = vC * tn * wth * mix(vec3(1.), vec3(1.05, 1., .93), h2(id.yx + 9.) * nr * ru);
    float fine = smoothstep(.03, .004, fwidth(p.x) + fwidth(p.y)); c *= 1. + fine * ru * (nz2(p * 3.1) * .16 + nz2(p * 9.7) * .14); gL = vec2(nz2(p * 2.3 + 4.), nz2(p * 2.3 + 9.)) * .22 * fine * ru + (vec2(h2(id + 3.), h2(id + 7.)) - .5) * .10 * nr * ru;
    { vec2 e = vec2(fract(al) - .5, fract(p.y / d.x) - .5), sz = vec2(d.y, d.x), ed = smoothstep(vec2(.055), vec2(0.), (.5 - abs(e)) * sz); gL += sign(e) * ed * .5 * ru * fine2(p) ; c *= 1. - (wild * .5 + .5) * ru * fine * nz2(p * 1.1 + h2(id) * 30.) * .16; }
    c = mix(c, c * .58, jo * (ru * .6 + .4) * (1. - rib)) * mix(1., rs, rib); gE = vC * vec3(1., .86, .62) * d.z * uNight * tn * .5; gR = .92;` },
  copper: { side: 1, code: `float s = p.x / d.x, fw = fwidth(s), nr = smoothstep(.6, .15, fw), sm = step(fract(s), .09) * nr, sh = step(fract(s - .09), .08) * nr, st = 1. + nz2(vec2(p.x * 1.6, p.y * .16)) * .14 + nz(vP * .22) * .14; vec3 c = vC * st * mix(1., h2(vec2(floor(s), floor(p.y / 2.4))) * .12 + .94, nr) * (1. + sm * .22) * (1. - sh * .3); gE = vC * d.z * uNight * .35; gR = .68; gM = .05;` },
  // rows of slates or shingles, each a little different. d: height of a row, width of a slate
  slate: { side: 1, code: `float row = floor(p.y / d.x), al = p.x / d.y + .5 * mod(row, 2.); vec2 id = vec2(floor(al), row); float fw = max(fwidth(p.x) / d.y, fwidth(p.y) / d.x), nr = smoothstep(.75, .2, fw), ey = fract(p.y / d.x), ex = abs(fract(al) - .5); vec3 c = vC * mix(1., h2(id) * .4 + .8, nr) * (1. + nz(vP * vec3(.4, .15, .4)) * .16 + nz2(p * .9) * .06); c *= 1. - (smoothstep(.16, .02, ey) * .42 + step(.47, ex) * .28) * nr; gL = vec2(0., (.5 - ey) * .16 * nr); gR = .7;` },
  // lamps that shine by day as well, in a tunnel or under a roof
  lamp: { side: 1, code: `vec3 c = vC * .3; gE = vC * mix(1.1, 1.7, uNight); gR = .6;` },
  plain: { side: 1, code: `vec3 c = vC * (1. + nz(vP * .7) * .10); gE = vC * d.z * uNight * .5; gR = d.x; gM = 0.;` },
  // laced bars of old steel bridges, and railings: thin bars on a sheet with nothing between them. d: width of the sheet, length of one cross (less than 0: upright bars, so far apart), length of the sheet, thickness of a bar
  lace: { side: 1, veil: 1, code: `float ev = abs(d.y), sl = ev / d.x, th = d.w * sqrt(1. + sl * sl), g1 = thin(p.x + p.y * sl, ev, th), g2 = thin(p.x - p.y * sl, ev, th); gA = d.y > 0. ? 1. - (1. - g1) * (1. - g2) : thin(p.x, ev, d.w); if (gA < .01) discard; vec3 c = vC; gR = .62;` },
  bronze: { side: 1, code: `float fo = nz(vP * vec3(7., 1.7, 7.)), sa = smoothstep(.15, .7, nz(vP * vec3(2.6, .7, 2.6) + 5.)); vec3 c = mix(vC * (1. + fo * .42), vec3(.075, .105, .085), sa * .45); gR = .46 - fo * .12; gM = .35;` },
  // sheets of glass between slim bars. d: bar spacing across and up, 0, how lit it is inside
  glass: { side: 1, code: `vec2 ce = p / d.xy, f = fract(ce), fw = fwidth(ce), w = .07 / d.xy + fw * .5; float ba = max(max(step(f.x, w.x), step(1. - w.x, f.x)), max(step(f.y, w.y), step(1. - w.y, f.y))) * (smoothstep(.9, .3, max(fw.x, fw.y)) * .75 + .25), pa = h2(floor(ce)); vec3 c = mix(vC * (pa * .35 + .8), vec3(.1, .1, .095), ba); gR = mix(.08, .5, ba); gM = .35 * (1. - ba);
    gE = vec3(1., .6, .27) * (pa * .35 + .65) * (nz(vP * vec3(.12, .3, .12)) * .6 + .75) * d.w * (1. - ba) * uNight * .55;` },
  // windows, doors, louvres, clocks and pierced ornament: one rectangle each. The shader draws the opening, the stone round it, bars and glass, and cuts the rest away (js/landmark-kit.js lists the styles)
  window: { cut: 1, code: `float H = d.y, sy = floor(d.z), seed = fract(d.z), rp = max(floor(d.w), 1.), red = step(.5, fract(d.w));
    float RECT = is(sy, 0.), POINTED = is(sy, 1.), LOUVRE = is(sy, 2.), DOOR = is(sy, 3.), ROUND = is(sy, 4.), CASEMENT = is(sy, 5.), CLOCK = is(sy, 6.), ROSE = is(sy, 7.), BLIND = is(sy, 8.), SHOP = is(sy, 9.), LATTICE = is(sy, 10.), LANCETS = is(sy, 11.), BALUSTERS = is(sy, 12.), CRESTING = is(sy, 13.), CORBELS = is(sy, 14.), PORTAL = is(sy, 15.), SEGMENTAL = is(sy, 16.);
    vec2 q = p * vec2(d.x, H); float y = q.y, px = max(fwidth(q.x), fwidth(q.y)), part = d.x / rp, across = q.x - (floor(q.x / part) + .5) * part, W = mix(d.x, part, LANCETS), x = mix(q.x - d.x * .5, across, LANCETS), li = mix(rp, 1., LANCETS), scr = min(BALUSTERS + CRESTING + CORBELS, 1.);
    float pointed = min(POINTED + LOUVRE + DOOR + BLIND + LANCETS + PORTAL, 1.), arched = min(pointed + ROUND + SEGMENTAL, 1.), circle = min(CLOCK + ROSE, 1.), t = min(W * .13, .24), ar0 = red * min(W * .17, .36), top = H - ar0, a = W * .5 - t - ar0, R = a * mix(1., 1.6, pointed), cc = R - a, rise = mix(sqrt(max(R * R - cc * cc, 0.)), a * .32, SEGMENTAL) * arched, spring = top - t - rise;
    float arc = mix(length(vec2(abs(x) + cc, max(y - spring, 0.))) - R, max(abs(x) - a, length(vec2(x, max(y - spring + a * 1.4, 0.))) - a * 1.72), SEGMENTAL), bx = max(abs(x) - a, y - (top - t)), disc = length(vec2(x, y - H * .5)) - a, sill = t * .7 * (1. - min(DOOR + PORTAL, 1.)), dist = mix(max(mix(bx, arc, arched), sill - y), disc, circle);
    float u = abs(across), v = y / H, wide = max(px * .55, .016), bal = max(max(max(step(u, part * (.16 + smoothstep(.62, .2, v) * smoothstep(0., .2, v) * .2)), step(v, .05)), step(.93, v)), step(.42, px / part) * .6);
    float spk = max(max(max(max(step(u, wide) * step(v, .98), step(v, .07)), step(abs(v - .42), wide / H)), step(abs(v - .72) * H + u, part * .24)), step(abs(length(vec2(u - part * .5, (v - .22) * H)) - part * .24), wide)), arcd = step(part * .33, length(vec2(u, max(y - H * .4, 0.)))) * step((.25 - u / part) * H * 2.4, y);
    if (mix(step(dist, mix(t, t + ar0, step(spring, y))), bal * BALUSTERS + spk * CRESTING + arcd * CORBELS, scr) < .5) discard;
    float bw = clamp(W * .022, .035, .11);
    #define LN(qq, ww) (smoothstep((ww) + px, (ww), abs(qq)) * clamp((ww) / px * 1.6, 0., 1.))
    float cell = a * 2. / li, xm = x + a - floor((x + a) / cell) * cell, mul = LN(min(xm, cell - xm), bw) * step(1.5, li), ca = cell * .5, hy = spring - cell * .35, hd = length(vec2(abs(xm - ca) + ca * .6, max(y - hy, 0.))) - ca * 1.6, heads = LN(hd, bw * .8) * step(hy, y) * step(1.5, li), ring = LN(length(vec2(x, y - (spring + rise * .5))) - a * .36, bw) * step(1.5, li);
    float cy = H * mix(.66, .5, RECT * step(li, 1.5)), tr = LN(y - cy, bw), sad = max(LN((fract(y / 1.7) - .5) * 1.7, bw * .45) * step(3., H) * (1. - SEGMENTAL), LN(y - H * .74, bw) * SEGMENTAL), pet = max(LN(sin(atan(y - H * .5, x) * 4.) * length(vec2(x, y - H * .5)) * .25, bw), LN(length(vec2(x, y - H * .5)) - a * .3, bw));
    float bars = clamp(mul * (1. - circle) * (1. - DOOR) * (1. - BLIND) + (heads + ring) * (POINTED + LOUVRE) * (1. - min(PORTAL + LATTICE, 1.)) + tr * (RECT + CASEMENT) + sad * arched * (1. - DOOR) * (1. - BLIND) + pet * ROSE, 0., 1.);
    float rev = smoothstep(0., min(.45, a * .6), -dist) * .65 + .35, pan = nz(vec3(x * .9, y * .9, seed * 40.)) * .25 + .9; vec3 gl = mix(vec3(.045, .058, .07), vec3(.1, .105, .1), seed) * pan, slats = mix(vec3(.03, .028, .025), vec3(.2, .19, .16), smoothstep(.35, .6, fract(y / .5)) * smoothstep(.35, .1, px) + smoothstep(.1, .35, px) * .35);
    float doors = mix(1., .3, smoothstep(.02, 0., abs(y / H - .46) - .05)); vec3 planks = vec3(.12, .062, .03) * (1. - step(fract(x / .28), .08) * .5) * (1. - step(abs(x), .03) * .7), shop = vec3(.07, .075, .075) * pan; vec2 ho = vec2(fract(x / .46) - .5, fract(y / .46) - .5); float tight = smoothstep(.3, .1, px);
    vec3 pie = vC * mix(.62, mix(.16, .95, smoothstep(.24, .3, length(ho))), tight) * (1. + LN((fract(y / 2.76) - .5) * 2.76, .09) * .25); float dep = -dist; vec3 ords = vC * (smoothstep(.02, .16, fract(dep / .34) * .34) * .5 + .42), way = mix(vec3(.014, .013, .012), vec3(.1, .05, .025) * (step(fract(x / 1.1), .14) * .7 + .35), step(y, H * .4)), port = mix(way, ords, step(dep, a * .34));
    vec2 ck = vec2(x, y - H * .5) / a; float r = length(ck), ink = step(.955, r); { float mk = abs(fract(atan(ck.x, ck.y) / 6.28319 * 12. + .5) - .5) * r; ink = max(ink, step(mk, .075) * step(.74, r) * step(r, .92)); for (int k = 0; k < 2; k++) { float an = uClock / (k == 0 ? 43200. : 3600.) * 6.28319, sn = sin(an), cn = cos(an), hu = ck.x * sn + ck.y * cn, hv = ck.x * cn - ck.y * sn; ink = max(ink, step(abs(hv), k == 0 ? .05 : .032) * step(-.12, hu) * step(hu, k == 0 ? .52 : .8)); } } vec3 dial = mix(vec3(.78, .76, .68), vec3(.03, .03, .035), ink);
    float pg = min(SEGMENTAL + RECT + POINTED + ROUND + CASEMENT + ROSE + LANCETS, 1.); vec3 ins = (gl * mix(1., doors, SEGMENTAL) * pg + slats * LOUVRE + planks * DOOR + vC * .72 * BLIND + shop * SHOP + pie * LATTICE + port * PORTAL) * mix(rev, 1., min(CLOCK + PORTAL, 1.)) + dial * CLOCK; ins = mix(ins, mix(vC * .85, vec3(.62, .6, .54), CASEMENT), bars);
    float fr = smoothstep(-px * .5, px * .5, dist), ed = smoothstep(.03, 0., abs(dist)) * .35 * smoothstep(.12, .02, px), an = atan(max(y - spring, 0.), abs(x) + cc) * R / .3, jt = smoothstep(.1, .02, abs(fract(an) - .5)) * smoothstep(.12, .03, px); vec3 vou = vec3(.34, .125, .07) * (1. - jt * .35) * (h2(floor(vec2(an + .5, sign(x)))) * .4 + .8), se = mix(vC * (1. - ed), vou, step(t, dist) * red);
    vec3 c = mix(mix(ins, se, fr), vC * mix(1., smoothstep(part * .5, 0., u) * .35 + .7, BALUSTERS), scr); float solid = max(bars, min(LOUVRE + DOOR + BLIND + CLOCK + LATTICE + PORTAL, 1.)); gR = mix(mix(.1, .85, solid), .9, max(fr, scr)); gP = (1. - solid) * (1. - fr) * (1. - scr);
    float lit = step(seed, .52), op = (1. - fr) * (1. - bars) * (1. - scr); vec3 warm = mix(vec3(1., .62, .3), vec3(1., .76, .48), min(seed * 1.9, 1.)); gE = uNight * (warm * (pg * lit + SHOP) * op * rev * .8 + dial * CLOCK * op * .9 + warm * PORTAL * op * step(a * .34, dep) * .22 + vC * vec3(1., .86, .62) * fr * .10);` },
};
/** The War Memorial at night, after photographs (tools/data/landmark-photos.md): lamps before and behind the group light the bronze and the inside of the arch, where the soldiers throw their shadows. Others
    light the two figures on top. The pedestal and the feet of the piers stay dark. q: metres from the middle of the arch, across, up from the ground and to the south. */
const FLOOD = `uniform vec4 uArch; uniform vec3 uFoot; vec3 flood(vec3 n, vec3 c, float metal) {
    vec2 r = vP.xz - uFoot.xz; vec3 q = vec3(dot(r, uArch.xy), vP.y - uFoot.y, dot(r, uArch.zw)), m = vec3(dot(n.xz, uArch.xy), n.y, dot(n.xz, uArch.zw)); float s = 0.;
    for (int i = 0; i < 2; i++) { vec3 l = vec3(0., 3.1, i == 0 ? 8.6 : -7.6) - q; float d = length(l); s += max(dot(m, l / d) * .8 + .2 * metal, 0.) / (1. + d * d * .02); }
    s *= smoothstep(3.2, 4.6, q.y) * smoothstep(3.4, 1.3, abs(q.x) * (1. - metal)) * smoothstep(13., 9.5, q.y);
    float dim = smoothstep(-.12, .2, nz(vec3(q.x * 1.5 + 3., q.y * 1.4, q.z * 1.5)) + (q.y - 6.6) * .5); s *= mix(mix(.12, 1., dim), 1., metal);
    float top = smoothstep(14.4, 15.2, q.y) * metal * max(dot(m, normalize(vec3(.25, -.55, .8))), dot(m, normalize(vec3(-.25, -.55, -.8)))); return (c * (1. + metal * .7) + metal * .01) * (vec3(1., .85, .6) * s * 2.2 + vec3(.92, 1., .86) * max(top, 0.) * 1.5) * uNight; }`;
function material(name, noise, clock, zero) {
  const [kind, lit] = name.split('+'), k = KINDS[kind], m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, side: k.side ? THREE.DoubleSide : THREE.FrontSide }); m.name = 'sight ' + kind; if (k.veil) { m.transparent = true; m.depthWrite = false; }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tNoise: { value: noise }, uNight: U.uNight, uWet: U.uWet, uDay: U.uDay, uClock: clock }); if (lit) Object.assign(s.uniforms, { uArch: { value: new THREE.Vector4(MF.ux, MF.uz, -MF.uz, MF.ux) }, uFoot: { value: new THREE.Vector3(MF.ox + MF.ux * MA.x - MF.uz * MA.z, MA.ground - zero, MF.oz + MF.uz * MA.x + MF.ux * MA.z) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aD; varying vec3 vC, vP; varying vec4 vD; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC.rgb * aC.rgb; vD = aD; vQ = uv; vP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + ' float gP = 0.;' + (lit ? FLOOD : '')).replace('#include <map_fragment>', '').replace('#include <color_fragment>', `{ vec2 p = vQ; vec4 d = vD; ${k.code} diffuseColor.rgb = max(c, 0.) * mix(1., mix(.68, 1., gP), uWet); gR = mix(gR, min(gR, .5), uWet * (1. - gP));${k.veil ? ' diffuseColor.a *= gA;' : ''} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;').replace('#include <normal_fragment_maps>', '{ vec3 nw = normalize(normal * mat3(viewMatrix)), ax = normalize(vec3(nw.z, 0., -nw.x) + 1e-4), up = cross(nw, ax); normal = normalize((viewMatrix * vec4(nw + ax * gL.x + up * gL.y, 0.)).xyz); }').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = gE;' + (lit ? ` totalEmissiveRadiance += flood(normalize(normal * mat3(viewMatrix)), diffuseColor.rgb, ${kind === 'bronze' ? '1.' : '0.'});` : '')); };
  m.customProgramCacheKey = () => 'sight:' + name; return m;
}

/** The Canadian flag, flying: the maple leaf's outline is the official one. */
const LEAF = 'm4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z';
function flagMaterial() {
  const k = document.createElement('canvas'); k.width = 512; k.height = 256; const c = k.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#d80621'; c.fillRect(0, 0, 128, 256); c.fillRect(384, 0, 128, 256); c.scale(512 / 9600, 256 / 4800); c.fill(new Path2D(LEAF));
  const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, roughness: .8, side: THREE.DoubleSide }); m.name = 'flag';
  m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uNight = U.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
    float sw = sin(uv.x * 9. - uTime * 5.2) * uv.x * .32 + sin(uv.x * 4. - uTime * 3.1 + uv.y) * uv.x * .2; transformed += normal * sw; transformed.y -= uv.x * uv.x * .5;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * uNight * .25;'); }; return m;
}

/** Before the ground is made: under the Château's terrace it stays below the arches. */
export const dig = zero => { const F = CHATEAU_FRAME, l = Math.hypot(F.ux, F.uz); dip.at = (x, z) => (-(x - F.ox) * F.uz + (z - F.oz) * F.ux) / l > -21 ? CHATEAU_TERRACE.bare(x, z) - zero : 1e9; };

export class Sights {
  constructor(scene, gp, streets, noise) { this.group = new THREE.Group(); this.group.name = 'sights'; scene.add(this.group); this.s = streets; this.zero = gp.head.zero; this.noise = noise; this.left = [...LANDMARK_MODELS, ...MORE_LANDMARKS, ...churches(gp.head.churches || [], this.zero), ...bridges(this.zero)]; this.list = []; this.mats = new Map(); this.clock = { value: 0 }; const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), n = t => +d.find(q => q.type === t).value || 0; this.t0 = n('hour') * 3600 + n('minute') * 60 + n('second') - performance.now() / 1000; this.clock = { get value() { return (this.t + performance.now() / 1000) % 43200; }, t: this.t0 }; }
  mat(kind) { if (!this.mats.has(kind)) this.mats.set(kind, material(kind, this.noise, this.clock, this.zero)); return this.mats.get(kind); }
  /** Builds one landmark. True once all of them stand. */
  step() {
    const l = this.left.shift(); if (!l) return true; const m = l.build(); let tris = 0;
    for (const [kind, q] of m.parts) { const g = shape(q, this.zero), o = new THREE.Mesh(g, this.mat(kind + (m.name === 'National War Memorial' && /stone|bronze/.test(kind) ? '+flood' : ''))); o.name = m.name + ' ' + kind; o.castShadow = kind !== 'window' && kind !== 'lace'; o.receiveShadow = true; o.matrixAutoUpdate = false; this.group.add(o); tris += g.index.count / 3; }
    // what is solid at the height of someone who stands beside it
    for (const c of m.colliders) { const { cx, cz, hx, cs, sn } = c.obb, at = t => [cx + cs * hx * t, cz - sn * hx * t], both = onClosed(...at(-1), ...at(1)), n = both ? Math.max(1, Math.ceil(hx / 1.5)) : 1; /* above a tunnel in short pieces: what stands over it isn't in its way */
      for (let k = 0; k < n; k++) { const L = [...at(k * 2 / n - 1), ...at((k + 1) * 2 / n - 1)]; for (const up of both ? [0, 1] : [0]) { const y = land((L[0] + L[2]) / 2, (L[1] + L[3]) / 2, up) + this.zero; if (c.maxY > y + .35 && c.minY < y + 1.6) this.s.wall(...L, up); } } }
    for (const L of m.rails || []) this.s.wall(...L, 1); // (on a bridge: beside its trusses)
    if (m.flag) { const { x, z, y, w, h } = m.flag, [X, Z] = m.world(x, z), f = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 24, 6).translate(w / 2, 0, 0).rotateY(-.45).translate(X, y + h / 2 - this.zero, Z), this.flag ||= flagMaterial()); f.name = m.name + ' flag'; f.matrixAutoUpdate = false; this.group.add(f); }
    if (m.name === 'Château Laurier terrace') { const F = CHATEAU_FRAME, l = Math.hypot(F.ux, F.uz), P = u => [F.ox + (F.ux * u + F.uz * 16.6) / l, F.oz + (F.uz * u - F.ux * 16.6) / l]; for (let u = -20; u < 82; u += 6) this.s.wall(...P(u), ...P(Math.min(82, u + 6)), 0); } /* nobody walks up the strip between the wall and the path below it, where the ground is drawn lower */
    this.list.push({ name: m.name, tris, frame: m.frame, flag: m.flag }); return !this.left.length;
  }
}
