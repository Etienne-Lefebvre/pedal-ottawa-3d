// Sky, sun, clouds, haze and rain. How light falls on things is in src/light/chunks.js, the finishing pass in src/light/finish.js; docs/LIGHT.md explains them. The clouds are photographs (public/data/sky-*.webp), with a drawn sky until they arrive.
import * as THREE from 'three';
import { U, lerp, clamp, project, hash } from './data.js';
import { L, HAZE } from './light/chunks.js';
import { Town, FarShade } from './light/town.js';
import { Finish, LOOK } from './light/finish.js';
import { Beams } from './light/beams.js';
import { land } from './land.js';
import { season } from './season.js';
export { Finish };
export const WEATHERS = [{ name: 'Dry', fr: 'Sec' }, { name: 'Rain', fr: 'Pluie' }, { name: 'Snow', fr: 'Neige' }, { name: 'Fog', fr: 'Brouillard' }];
const HALOS = 5000; // how many lamps may glow at once
const SUN = { morning: 24, noon: 44, golden: 12, night: 38, rain: 45 }; // how high the sun (or the moon) stands in each photograph

// Where the sun stands comes from the season (season.js); az and el here only serve tools that ask for a light without one. az is measured clockwise from north, like a compass. si: sun, amb: skylight, exp: exposure, fog: haze per metre, pg: brightness of the photograph, eg: how strongly it lights the town
// look: con film contrast, sat colour, cool blue in the shade, warm in the light, bloom glow, key how bright the eye wants the street
export const TIMES = {
  morning: { name: 'Morning', fr: 'Matin', az: 118, el: 24, sun: 0xffedd6, si: 9.6, zen: 0x4a7fb8, hor: 0xc9d7df, glow: 0xffe3bf, amb: .95, exp: 1.62, cloud: .47, night: 0, fog: .00042, pg: 1, eg: 1, look: { con: 1.68, sat: 1.15, cool: 1.1, warm: .9, bloom: .03, key: .45 } },
  noon: { name: 'Midday', fr: 'Midi', az: 196, el: 44, sun: 0xfff7ee, si: 9.8, zen: 0x3a73b4, hor: 0xc3d5e2, glow: 0xfff3dd, amb: .95, exp: 1.2, cloud: .5, night: 0, fog: .0003, pg: 1, eg: .9, look: { con: 1.6, sat: 1.16, cool: .9, warm: .45, bloom: .026, key: .34 } },
  golden: { name: 'Golden hour', fr: 'Heure dorée', az: 248, el: 12, sun: 0xffc07c, si: 9.6, zen: 0x4a6f9f, hor: 0xe6cdb2, glow: 0xffbe7c, amb: .9, exp: 1.55, cloud: .45, night: .12, fog: .0007, pg: [1, .97, 1.04], eg: .95, look: { con: 1.75, sat: 1.14, cool: 1.9, warm: 1.1, bloom: .05, key: .4 } },
  blue: { name: 'Blue hour', fr: 'Heure bleue', az: 262, el: 1, pic: 'golden', sun: 0x000000, si: 0, zen: 0x1c3a78, hor: 0x5e6d99, glow: 0xff8a5c, amb: 1, exp: 1.5, cloud: .45, night: .72, fog: .0006, pg: [.21, .25, .5], eg: .95, look: { con: 1.6, sat: 1.16, cool: 1.5, warm: .5, bloom: .1, key: .24 } },
  night: { name: 'Night', fr: 'Nuit', az: 140, el: 38, sun: 0x8fa6d8, si: .3, zen: 0x080d1c, hor: 0x2b2b3a, glow: 0x4a4458, amb: .85, exp: 1.72, cloud: .5, night: 1, fog: .0007, pg: .075, eg: .42, look: { con: 1.74, sat: 1.1, cool: 1.1, warm: .1, bloom: .12, key: .18 } },
};

// Fetches one photographed sky. Each covers the upper half, sun in the middle, with a small overlap at both ends.
const PAD = 16 / 4096;
async function picture(id) {
  const r = await fetch(`./data/sky-${id}.webp`); if (!r.ok) throw new Error('sky ' + r.status); const b = await r.blob(); let im;
  try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); URL.revokeObjectURL(im.src); }
  const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

export class Sky {
  constructor(renderer, scene, noise) {
    this.r = renderer; this.scene = scene; this.wet = 0; this.wetTo = 0;
    this.u = { lGlow: L.lGlow, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, cov: { value: .5 }, grey: { value: 0 }, env: { value: 0 }, night: U.uNight, t: U.uTime, tN: { value: noise }, tP: { value: noise }, pic: { value: 0 }, turn: { value: 0 }, pg: { value: new THREE.Vector3(1, 1, 1) }, eg: { value: 1 }, haze: { value: new THREE.Color() }, lift: { value: new THREE.Vector2(.27, .27) } /* the sun's height, and its height in the picture */, thick: { value: 16 } /* how far up the haze reaches: 16 only at the horizon, 1 all over */, white: { value: 0 } /* snow on the ground */ };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen, hor, glow, sunC, dir; uniform vec2 lift; uniform float cov, grey, night, t, env, pic, turn, eg, thick, white; uniform vec3 pg, haze; uniform vec4 lGlow; uniform sampler2D tN, tP; ${HAZE}
      float cl(vec2 p) { return texture2D(tN, p).r * .55 + texture2D(tN, p * 2.7 + .3).g * .28 + texture2D(tN, p * 7.1).r * .12 + texture2D(tN, p * 19.).a * .05; }
      vec3 photo(vec3 v, float s) { // clouds sway a little with the wind, but never next to the sun
        v = normalize(v + vec3(.8, 0., .6) * .07 * sin(t * .009) * (v.y + .04) * (1. - smoothstep(.8, .985, s))); vec2 q = vec2(fract((atan(v.x, -v.z) - turn) / 6.2831853 + .5) * ${(1 - 2 * PAD).toFixed(7)} + ${PAD.toFixed(7)}, asin(clamp(v.y, 0., 1.)) / 1.5707963); q.y = clamp(1. - (q.y < lift.x ? q.y * lift.y / lift.x : mix(lift.y, 1., (q.y - lift.x) / (1. - lift.x))), .0005, .9995); // the picture is drawn up or down until its sun stands where ours does
       
        vec3 p = texture2D(tP, q).rgb + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; return p * p * 1.8 * pg; }
      vec3 drawn(vec3 v, float y, float s) { vec3 c = mix(hor, zen, 1. - exp(-y * 3.6)); c += glow * (pow(s, 6.) * .22 + pow(s, 48.) * .4) * (1. - grey * .8) * (1. - night * .6);
        c += sunC * smoothstep(.99965, .9998, s) * 26. * (1. - grey) * (1. - night * .75);
        if (night > .5) { vec3 g = floor(v * 260.); float st = fract(sin(dot(g, vec3(12.98, 78.23, 37.7))) * 43758.5); c += vec3(.8, .85, 1.) * step(.9988, st) * .35 * y; }
        if (v.y > .012) { vec2 p = v.xz / (v.y + .11) * .062 + t * .00016; float n = cl(p), k = mix(cov, .3, grey), a = smoothstep(k, k + .17, n), n2 = cl(p + dir.xz * .012), sh = clamp((n - n2) * 6. + .62, 0., 1.); vec3 lit = mix(mix(hor, zen, .3) * .82, sunC * .62 + hor * .42, sh); lit = mix(lit, vec3(dot(hor, vec3(.33))) * mix(.62, .96, sh), grey); lit += glow * pow(s, 5.) * .3 * (1. - a * .6); lit *= mix(1., .55, night); c = mix(c, lit, a * smoothstep(.012, .13, v.y) * .95); } return c; }
      void main() { vec3 v = normalize(d), c = vec3(0.); float y = max(v.y, 0.), s = max(dot(v, dir), 0.); if (pic < 1.) c = drawn(v, y, s);
        if (pic > 0.) { vec3 p = photo(v, s); float q = length(v - dir), k = (1. - grey) * (1. - night * .75);
          if (night > .5) { vec3 g = floor(v * 260.); float st = fract(sin(dot(g, vec3(12.98, 78.23, 37.7))) * 43758.5); p += vec3(.8, .85, 1.) * step(.9988, st) * .3 * y * (1. - smoothstep(.3, .46, dot(p / pg, vec3(.3, .59, .11)))); }
          if (env > .5) p *= eg; else { float b = dot(p / pg, vec3(.3, .59, .11)), up = 1. - night, low = 1. - smoothstep(.15, .55, dir.y); p = mix(p, pg * 1.1, grey * .5 * up) * (1. + .35 * grey * up); // the small file could not hold how bright a sunlit cloud is; air near the ground is pale
            p *= mix(1., 1.2 + 1.5 * (1. - .45 * low) * smoothstep(.3, 1.25, b) * (1. - grey), up); p = mix(p, vec3(dot(p, vec3(.3, .59, .11))) * mix(vec3(1., 1.02, 1.05), hor / dot(hor, vec3(.3, .59, .11)), .7) * 1.25, up * (.42 * exp(-y * 5.) + .1) * (1. - .5 * low)); p = mix(p, mix(vec3(1.), glow, .45) * 1.7, up * (1. - grey) * (.5 * pow(s, 7.) + .12 * pow(s, 2.)) * (1. - .75 * low)); p += sunC * k * (smoothstep(.0088, .0068, q) * 26. + (exp(-q * 60.) * 7. * up + exp(-q * 85.) * 1.6 * night + exp(-q * 13.) * mix(1.1, .45, night) + exp(-q * 4.) * .16 * up) * (1. - night * .7)); }
          c = mix(c, p, pic); } if (env < .5) c = mix(c, hazeAt(v, haze, dir, lGlow), exp(-y * thick)); else c = mix(c, haze, exp(-y * 20.));
        if (v.y < 0.) c = haze; if (env > .5) { float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(l) * vec3(1.04, 1., .95), mix(.5, .28, pic)); if (v.y < 0.) c = mix(c, vec3(dot(hor, vec3(.33))) * mix(vec3(.34, .31, .27), vec3(.8, .84, .88), white) * mix(1., .6, night), smoothstep(0., -.25, v.y)); } gl_FragColor = vec4(c, 1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(4096, 4096); sh.camera.near = 1; sh.camera.far = 900; sh.bias = -.00018; sh.normalBias = .035; sh.radius = 2.2; scene.add(this.sun, this.sun.target); this.half = 0; this.setReach(82);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x665f55, .3); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0005);
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, this.dome.material); this.envDome.frustumCulled = false; this.envScene.add(this.envDome);
    this.rain = this.makeRain(); this.flakes = this.makeSnow(); scene.add(this.rain, this.flakes); this.beams = new Beams(scene); this.pics = new Map(); this.set('morning', 0); this.live = true;
  }
  setReach(h) { if (h === this.half) return; this.half = h; const c = this.sun.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); }
  /** Readies the light map of the town round the rider. lamps, trees: grids; the houses come block by block (town.add). */
  raise(o) { this.town = new Town(this.r, o); this.far = new FarShade(this.r, this.town); this.town.sun(this.dir); this.lamps = o.lamps; this.scene.add(this.halo = this.halos()); this.halo.visible = this.t.night > .5; }
  /** The light of the hour, a key of TIMES, and the weather: a place in WEATHERS. */
  set(key, weather = this.weather ?? 0) {
    const at = season.sun(key), T0 = TIMES[key], t = this.t = { ...T0, az: at.az, el: key === 'blue' ? 1 : key === 'night' ? clamp(at.el, 14, 75) : Math.max(4, at.el) }; this.key = key; this.weather = weather; this.hour = at.hour; const wet = weather > 0 ? 1 : 0, rain = weather === 1 ? 1 : 0, dim = [1, .74, .93, .98][weather], white = L.lSnow.value.x; this.wet = wet; this.raining = rain; U.uWet.value = rain; // wet: a grey sky, whatever falls from it
    if (key === 'noon' || key === 'morning') { t.sun = new THREE.Color(T0.sun).lerp(new THREE.Color(0xffd3a0), clamp((30 - t.el) / 26, 0, 1) * .6); t.si = T0.si * lerp(1, .85, clamp((26 - t.el) / 20, 0, 1)); } t.pic = T0.pic || (key === 'noon' && t.el < 33 ? 'morning' : key); this.u.white.value = white; U.uNight.value = t.night; U.uDay.value = 1 - t.night;
    const az = t.az * Math.PI / 180, el = t.el * Math.PI / 180; this.dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); this.u.dir.value.copy(this.dir); this.town?.sun(this.dir);
    const g = c => { const q = new THREE.Color(c), l = q.r * .3 + q.g * .59 + q.b * .11; return q.lerp(new THREE.Color(l, l * 1.01, l * 1.04), wet * .85); };
    this.u.zen.value.copy(g(t.zen)).lerp(g(t.hor), wet * .55).multiplyScalar(wet ? dim * .97 : 1); this.u.hor.value.copy(g(t.hor)).multiplyScalar(dim); this.u.glow.value.set(t.glow); this.u.sunC.value.set(t.sun); this.u.cov.value = t.cloud; this.u.grey.value = wet;
    this.sun.color.set(t.sun); this.sun.intensity = t.si * lerp(1, .03, wet); this.hemi.color.copy(this.u.zen.value).lerp(this.u.hor.value, .5); this.hemi.color.lerp(new THREE.Color(1, 1, 1).multiplyScalar(.7), t.night ? 0 : .6); this.hemi.intensity = t.night > .5 ? .3 : .12; this.hemi.groundColor.set(0x665f55).lerp(new THREE.Color(0xdfe6ee), white * .8); this.scene.fog.color.copy(this.u.hor.value).lerp(this.u.zen.value, .12); this.fog = [t.fog, t.fog * 2, .0042, .0125][weather]; this.u.thick.value = [16, 16, 5, 1.3][weather]; this.scene.fog.density = this.fog; this.exposure = t.exp * lerp(1, [1, 1.6, 1.32, 1.36][weather], 1 - t.night) * lerp(1, .84, white * (1 - t.night));
    this.u.haze.value.copy(this.scene.fog.color); const dry = 1 - wet * .92, gl = L.lGlow.value, sc = this.sun.color, si = this.sun.intensity; L.lSun.value.set(this.dir.x, this.dir.y, this.dir.z, t.night > .5 ? 0 : si); L.lSunC.value.set(sc.r, sc.g, sc.b).multiplyScalar(si); gl.set(this.u.glow.value.r, this.u.glow.value.g, this.u.glow.value.b, 0).multiplyScalar(dry * lerp(.75, .1, t.night)); L.lAir.value.set(weather === 3 ? 45 : 90, t.night, rain, 0); L.lSh.value.z = t.night > .3 ? 8 : 0; Object.assign(LOOK, t.look); if (wet > .5) { LOOK.sat *= .92; LOOK.warm *= .4; LOOK.bloom *= 1.25; } this.tint();
    this.falls(null); if (this.halo) this.halo.visible = t.night > .5; this.id = wet > .5 ? 'rain' : t.pic; this.u.lift.value.set(key === 'blue' ? 0 : t.el / 90, SUN[this.id] / 90); if (wet > .5) this.u.lift.value.set(.5, .5); this.u.turn.value = az; this.u.eg.value = t.eg / (wet > .5 ? lerp(1, .9, t.night) : 1); if (wet > .5) this.u.pg.value.setFromColor(this.u.hor.value).multiplyScalar(lerp(1.15, 2.4, t.night)); else this.u.pg.value.set(...(Array.isArray(t.pg) ? t.pg : [t.pg, t.pg, t.pg]));
    const p = this.pics.get(this.id); if (p?.isTexture) this.hang(p, 1); else { this.u.pic.value = this.show = this.at = 0; this.light(); if (this.live) this.load(); }
  }
  /** Rain or snow round whoever looks: at is null when only the weather changed. */
  falls(at, high = 0) { for (const [m, on] of [[this.rain, this.raining], [this.flakes, this.weather === 2]]) { m.visible = !!on && high < 60; if (at && m.visible) m.material.uniforms.c.value.copy(at); } }
  makeSnow() { // flakes that sink and sway; near ones are soft discs, far ones a pixel or two
    const n = 20000, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = hash(i, 97); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const size = { value: 700 };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.uTime, c: { value: new THREE.Vector3() }, n: U.uNight, size }, vertexShader: 'uniform float t, size, n; uniform vec3 c; varying float a; void main() { vec3 b = vec3(38., 19., 38.), r = position, q = r * b; float f = fract(r.x * 71.3 + r.z * 13.7); q.y -= t * (.9 + .8 * f); q.x += t * .55 + sin(t * (.6 + f) + r.y * 40.) * .35; q.z += cos(t * (.5 + f) + r.x * 40.) * .35; vec3 w = mod(q - c, b) - b * .5 + c; vec4 m = viewMatrix * vec4(w, 1.); float d = -m.z; gl_Position = projectionMatrix * m; float s = size * (.016 + .02 * f) / max(d, .3); gl_PointSize = clamp(s, 1.6, 22.); a = min(1., s / 1.6) * smoothstep(19., 12., d) * smoothstep(.35, 1.2, d) * mix(.85, .5, n) * mix(1., .55, smoothstep(6., 20., s)); }', fragmentShader: 'varying float a; uniform float n; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(mix(vec3(.95, .97, 1.) * 1.1, vec3(.42, .44, .5), n), a * smoothstep(1., .35, d)); }' }));
    m.onBeforeRender = r => { const t = r.getRenderTarget(); size.value = t ? t.height : r.domElement.height; }; m.frustumCulled = false; m.renderOrder = 20; m.visible = false; return m;
  }
  load() { // only the sky that is wanted now
    const id = this.id; this.asked = true; if (this.pics.has(id)) return; const w = picture(id); this.pics.set(id, w);
    w.then(t => { if (this.id === id) { this.r.initTexture(t); this.hang(t, 0); } else { t.image.close?.(); this.pics.delete(id); } }).catch(() => this.pics.delete(id));
  }
  hang(t, k) { // light the town by the picture, then fade it in
    this.pics.delete(this.id); this.pics.set(this.id, t); for (const [i, q] of this.pics) if (this.pics.size > 2 && q.isTexture && i !== this.id) { q.dispose(); q.image.close?.(); this.pics.delete(i); }
    this.u.tP.value = t; this.u.pic.value = 1; this.measure(t); this.tint(); this.light(); this.u.pic.value = k; this.show = k; this.at = performance.now(); this.asked = true;
  }
  /** The sky's mean colour lights whatever cannot see the sky, after a bounce or two off the walls. */
  tint() { const m = this.mean?.[this.id] || [.42, .47, .52], p = this.u.pg.value, k = Math.PI * this.t.amb * .19; L.lSky.value.set(m[0] * p.x, m[1] * p.y, m[2] * p.z).multiplyScalar(k); }
  measure(t) { this.mean ??= {}; if (this.mean[this.id]) return; try { const c = new OffscreenCanvas(32, 16), g = c.getContext('2d'); g.drawImage(t.image, 0, 0, 32, 16); const d = g.getImageData(0, 0, 32, 16).data, s = [0, 0, 0]; let w = 0; for (let i = 0; i < 512; i++) { const e = (1 - ((i >> 5) + .5) / 16) * 1.5708, k = Math.sin(e) * Math.cos(e); w += k; for (let q = 0; q < 3; q++) s[q] += (d[i * 4 + q] / 255) ** 2 * 1.8 * k; } this.mean[this.id] = s.map(q => q / w); } catch { } }
  light() {
    const t = this.t, wet = this.wet, old = this.scene.environment; this.u.env.value = 1; const rt = this.pm.fromScene(this.envScene, .02, .1, 9000); this.u.env.value = 0; this.scene.environment = rt.texture; this.scene.environmentIntensity = t.amb * lerp(1, 1.32, wet); this.rt?.dispose(); this.rt = rt; if (old && old !== rt.texture) old.dispose?.();
  }
  /** The lamps within sight of x, z. */
  glow(x, z) {
    if (this.lit && Math.hypot(this.lit[0] - x, this.lit[1] - z) < 40 && this.lit[2] === this.lamps.n) return; this.lit = [x, z, this.lamps.n]; const g = this.halo.geometry, A = g.attributes.a.array, C = g.attributes.c.array; let n = 0;
    for (const o of this.lamps.near(x, z, 640)) { if (n === HALOS) break; A[n * 3] = o.lx; A[n * 3 + 1] = o.tall - .2 + land(o.x, o.z, o.up); A[n * 3 + 2] = o.lz; C[n++] = hash(o.id, 71); } g.instanceCount = n; for (const k of 'ac') { const q = g.attributes[k]; q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
  }
  /** The glow in the air round every street lamp, one draw for all; far lamps stay visible as points of light. */
  halos() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, w] of [['a', 3], ['c', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(HALOS * w), w).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    // alpha is a note to the finishing pass, so it is left alone
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { n: U.uNight, w: U.uWet }, vertexShader: 'attribute vec3 a; attribute float c; uniform float w; varying vec2 v; varying vec3 k; void main() { v = position.xy; k = c < .18 ? vec3(1., .42, .12) : c < .55 ? vec3(1., .6, .26) : vec3(1., .8, .56); vec4 p = viewMatrix * vec4(a, 1.); float d = -p.z; if (d < 1. || d > 600.) { gl_Position = vec4(0., 0., 2., 1.); return; } p.xyz *= 1. - .35 / d; float r = max(1.5 + w * .9, d * .014); p.xy += position.xy * r; k *= smoothstep(1.5, 7., d) * smoothstep(600., 350., d); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 v; varying vec3 k; uniform float n, w; void main() { float d = length(v); if (d > 1.) discard; float e = 1. - d; gl_FragColor = vec4(k * n * (exp(-d * d * 90.) * 2. + e * e * e * (.2 + w * .08)), 0.); }' }));
    m.frustumCulled = false; m.renderOrder = 12; return m;
  }
  makeRain() {
    const n = 5200, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); for (let k = 0; k < 2; k++) { p.set([x, y, z], i * 6 + k * 3); e[i * 2 + k] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.uTime, c: { value: new THREE.Vector3() }, n: U.uNight }, vertexShader: 'attribute float e; uniform float t; uniform vec3 c; varying float a; void main() { vec3 b = vec3(34., 20., 34.), q = position * b; q.y -= t * (17. + position.x * 5.); q.x += t * 1.6; vec3 w = mod(q - c, b) - b * .5 + c; w.y += e * .42; w.x -= e * .035; vec4 m = viewMatrix * vec4(w, 1.); a = smoothstep(17., 5., -m.z) * smoothstep(.3, 2., -m.z); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; uniform float n; void main() { gl_FragColor = vec4(mix(vec3(.8, .84, .88), vec3(.5, .5, .5), n), a * .26); }' }));
    m.frustumCulled = false; m.renderOrder = 20; return m;
  }
  follow(at, fx, fz, high = 0) { // keep the shadow box on the rider, snapped to its own texels
    if (!this.asked) this.load(); if (this.at && this.show < 1) { this.show = Math.min(1, (performance.now() - this.at) / 900); this.u.pic.value = this.show * this.show * (3 - 2 * this.show); }
    this.setReach(high > 60 ? 900 : high > 14 ? 260 : 82); const h = this.half, a = high > 14 ? 0 : h * .62, tx = at.x + fx * a, tz = at.z + fz * a, s = h * 2 / (this.res || 4096), d = this.dir; const r = new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = new THREE.Vector3().crossVectors(d, r); const c = new THREE.Vector3(tx, land(tx, tz), tz), cr = Math.round(c.dot(r) / s) * s, cu = Math.round(c.dot(u) / s) * s, cd = c.dot(d); c.copy(r).multiplyScalar(cr).addScaledVector(u, cu).addScaledVector(d, cd);
    this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(d, h > 300 ? 800 : 420); const cam = this.sun.shadow.camera; const f = h > 300 ? 1900 : 900; if (cam.far !== f) { cam.far = f; cam.updateProjectionMatrix(); } if (high < 60) this.sun.shadow.autoUpdate = true; /* the horizon stops the shadow map high up, and starts it again only if a frame falls between 20 and 60 m: after a jump to the street all sun shadows stayed those of the air */
    this.sun.shadow.normalBias = h > 300 ? 1.3 : h > 100 ? .25 : .035; this.town?.tick(at.x, at.z, !this.building); if (this.halo?.visible) this.glow(at.x, at.z); this.beams.update(this.cars, at.x, at.z, this.t.night > .5 && high < 60); if (high < 200) this.far?.update(at.x + fx * 200, at.z + fz * 200, d); const q = this.res || 4096; L.lSh.value.x = .5 / h; L.lSh.value.y = 1 / (f - 1); L.lQ.value.set(q > 3500 ? 3 : 1, this.far && q > 2500 ? 1 : 0, q > 2500 ? 1 : 0, 1);
    L.lAir.value.w = land(at.x, at.z); this.scene.fog.density = high > 60 ? Math.max(this.fog * .45, .00021) : this.fog;
  }
}
