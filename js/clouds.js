// js/clouds.js
// The clouds: real shapes with a lit and a shaded side, drifting with the wind. They are made up: this isn't live weather.
//
// Working them out for every pixel of every frame would cost far too much. Instead a line of sight is followed through
// the layer of clouds for every spot of one square picture of the sky, a strip at a time, over a second or two. While the
// new picture is being made the last one is shown, moved along with the wind; then one fades into the other. So a pixel of
// the sky only has to look up two pictures (cloudsAt), and js/sky.js gives them their light.
//
// In the picture: red the sunlight on the cloud, green the light of the sky on it, alpha how much of the sky it hides,
// blue the thin veils far above. Red and green are already multiplied by alpha. Distances in km.

import * as THREE from 'three/webgpu';
import {
  Break, Fn, If, Loop, abs, clamp, dot, exp, float, fract, int, max, min, mix, normalize, pow, screenCoordinate, select, sin, smoothstep, sqrt,
  texture, texture3D, uniform, uv, vec2, vec3, vec4
} from 'three/tsl';
import { cloudNoise } from './cloud-noise.js';

const FLOOR = 1.3, CEILING = 2.9; // the layer of heaped clouds, over the city
const VEILS = 8.5; // the thin ones
const EARTH = 6371;

/** Spreads the half of all directions that go up over a square, with the horizon along its edges, and back */
const toSquare = (across, up) => { const p = across.div(abs(across.x).add(abs(across.y)).add(up)); return vec2(p.x.add(p.y), p.x.sub(p.y)).mul(0.5).add(0.5); };
const fromSquare = (at) => { const e = at.mul(2).sub(1), x = e.x.add(e.y).mul(0.5), z = e.x.sub(e.y).mul(0.5); return normalize(vec3(x, max(0.0004, float(1).sub(abs(x)).sub(abs(z))), z)); };

/** `size`: pixels across the picture; `steps`: how finely the layer is followed; `strips`: in how many frames it is renewed;
 * `fine`: fray the edges once more for every pixel */
export function createClouds(renderer, { size = 768, steps = 48, strips = 96, cells = 64, fine = true } = {}) {
  const noise = new THREE.Data3DTexture(cloudNoise(cells), cells, cells, cells);
  noise.format = THREE.RGFormat;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;
  const volume = (at) => texture3D(noise, at, int(0)).rg;

  const sky = {
    sunDir: uniform(new THREE.Vector3(0, 1, 0)),
    cover: uniform(0.4), // the share of the sky with heaped clouds
    veils: uniform(0.3), // and with thin ones
    deck: uniform(0), // 1: one grey ceiling from edge to edge instead
    folds: uniform(0.5), // how much that ceiling varies
    moved: uniform(new THREE.Vector2()), // how far the wind has carried them (km, against the wind)
    grown: uniform(0) // how far they have changed
  };

  // --- What is where -----------------------------------------------------------------------------------------------------
  /** How dense the clouds are at `p` (km, moved with the wind), `height` 0 to 1 in the layer; `fray` for the fine edges */
  const density = Fn(([p, height, fray]) => {
    const thick = float(0).toVar();
    // a footprint on the ground: banks of clouds and gaps many km wide, single clouds within them
    const foot = volume(vec3(p.x.div(7.6), sky.grown.mul(0.05), p.z.div(7.6))).x, bank = volume(vec3(p.z.div(31), 0.37, p.x.div(31))).x;
    const over = foot.mul(0.72).add(bank.mul(0.42)).sub(float(1.09).sub(sky.cover.mul(0.9)));
    If(over.greaterThan(-0.2), () => {
      // the denser the footprint, the higher the cloud; lumps on its sides, a flat floor
      const lump = volume(vec3(p.x.div(2.3), p.y.div(2.3).sub(sky.grown.mul(0.35)), p.z.div(2.3))).x;
      const shape = over.mul(2.3).sub(height.mul(1.05)).add(lump.sub(0.5).mul(mix(0.3, 0.85, smoothstep(0, 0.3, height))).mul(smoothstep(-0.06, 0.16, over))).toVar(); // (no lumps without a cloud under them)
      If(shape.greaterThan(0).and(fray.greaterThan(0)), () => {
        const edge = volume(p.div(1.15).add(vec3(0, sky.grown.mul(-0.6), 0))).y;
        shape.subAssign(float(1).sub(edge).mul(0.24).mul(fray).mul(smoothstep(0.7, 0, shape)));
      });
      thick.assign(smoothstep(0.02, 0.42, shape).mul(smoothstep(0, 0.07, height)).mul(smoothstep(1, 0.85, height)));
    });
    return thick;
  });

  const heap = Fn(([dir]) => {
    const up = dir.y, bend = float(1).sub(up.mul(up)).div(2 * EARTH); // (the layer follows the round earth: at the horizon it is far, not endless)
    const reach = (h) => { const b = up.mul(EARTH); return sqrt(b.mul(b).add(2 * EARTH * h + h * h)).sub(b); };
    const near = reach(FLOOR).toVar(), far = min(reach(CEILING), near.add(30)).toVar();
    // Long steps through the open air; at the first bit of cloud one step back, and on in short ones
    const short = clamp(near.mul(0.018), 0.045, 0.32).toVar(), long = max(short.mul(1.6), far.sub(near).div(steps * 0.75)).toVar(), inside = float(0).toVar();
    const start = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453));
    const toSun = dot(dir, sky.sunDir);
    // how a cloud throws the sunlight: much of it straight on, some back; after a few bounces almost the same everywhere
    const lobe = (g) => float(1 - g * g).div(pow(float(1 + g * g).sub(toSun.mul(2 * g)), 1.5));
    const glow = lobe(0.72).mul(0.42).add(lobe(-0.25).mul(0.58)), softer = lobe(0.35).mul(0.6).add(lobe(-0.1).mul(0.4));
    const t = near.add(long.mul(start.mul(0.2).add(0.1))).toVar(), left = float(1).toVar(), sunny = float(0).toVar(), dim = float(0).toVar();
    Loop({ start: int(0), end: int(steps), type: 'int', condition: '<' }, () => {
      const high = up.mul(t).add(t.mul(t).mul(bend)), height = high.sub(FLOOR).div(CEILING - FLOOR);
      const p = vec3(dir.x.mul(t).add(sky.moved.x), high, dir.z.mul(t).add(sky.moved.y)).toVar();
      // (no fine edges far away: they would only be grain)
      const here = density(p, height, smoothstep(24, 7, t)).toVar();
      If(here.greaterThan(0.004).and(inside.lessThan(0.5)), () => {
        // where exactly does it begin? Halve the last long step a few times
        const open = t.sub(long).toVar();
        Loop({ start: int(0), end: int(4), type: 'int', condition: '<', name: 'n' }, () => {
          const middle = open.add(t).mul(0.5).toVar(), h = up.mul(middle).add(middle.mul(middle).mul(bend));
          If(density(vec3(dir.x.mul(middle).add(sky.moved.x), h, dir.z.mul(middle).add(sky.moved.y)), h.sub(FLOOR).div(CEILING - FLOOR), smoothstep(24, 7, middle)).greaterThan(0.004), () => { t.assign(middle); }).Else(() => { open.assign(middle); });
        });
        inside.assign(1); t.addAssign(short.mul(0.35));
      }).ElseIf(here.greaterThan(0.004), () => {
        // how much cloud lies between here and the sun
        const shade = float(0).toVar();
        for (const [d, w] of [[0.04, 0.07], [0.12, 0.1], [0.26, 0.19], [0.52, 0.33], [1.05, 0.6]]) {
          const q = p.add(sky.sunDir.mul(d)), h = q.y.sub(FLOOR).div(CEILING - FLOOR);
          shade.addAssign(density(q, h, float(0)).mul(w));
        }
        const depth = shade.mul(30);
        const light = exp(depth.negate()).mul(glow).add(exp(depth.mul(-0.28)).mul(softer).mul(0.55)).add(exp(depth.mul(-0.07)).mul(0.3));
        // (the light that has bounced around inside is missing right at the edges: that draws the folds)
        const within = float(1).sub(exp(here.mul(-7))).mul(0.55).add(0.45);
        const taken = float(1).sub(exp(here.mul(short).mul(-30))).mul(left);
        sunny.addAssign(taken.mul(light).mul(within));
        dim.addAssign(taken.mul(mix(float(0.42), 1, smoothstep(-0.05, 0.75, height))).mul(mix(float(1), 0.72, here)));
        left.subAssign(taken);
        t.addAssign(short);
      }).Else(() => { t.addAssign(select(inside.greaterThan(0.5), short, long)); inside.mulAssign(select(inside.greaterThan(0.5), 0.8, 0)); }); // (a few short ones before it is really over)
      If(left.lessThan(0.015).or(t.greaterThan(far)), () => { Break(); });
    });
    return vec3(sunny, dim, float(1).sub(left));
  });

  /** Thin veils of ice, drawn out by the wind up there */
  const veil = Fn(([dir]) => {
    const t = float(VEILS).div(dir.y.add(0.06)), p = dir.xz.mul(t).add(sky.moved.mul(1.6)), along = p.x.mul(0.82).add(p.y.mul(0.57)), across = p.y.mul(0.82).sub(p.x.mul(0.57));
    const bent = across.add(volume(vec3(along.div(90), 0.2, across.div(90))).x.mul(4));
    const where = volume(vec3(along.div(95), 0.7, across.div(60))).x, wisps = volume(vec3(along.div(80), 0.45, bent.div(26))).x, fibres = volume(vec3(along.div(34), 0.8, bent.div(8))).x;
    const patch = smoothstep(float(1.3).sub(sky.veils), float(2.1).sub(sky.veils), where.mul(1.1).add(wisps.mul(0.8)));
    return patch.mul(mix(float(0.55), 1, fibres)).mul(0.5);
  });

  /** One grey ceiling: how bright it is, 0.5 on average */
  const ceiling = Fn(([dir]) => {
    const t = float(0.9).div(dir.y.add(0.045)), p = dir.xz.mul(t).add(sky.moved);
    const bend = volume(vec3(p.x.div(9), 0.15, p.y.div(9))).x.sub(0.5), q = p.add(vec2(bend, bend.negate()).mul(0.9));
    const wide = volume(vec3(q.x.div(13), sky.grown.mul(0.03).add(0.55), q.y.div(13))).x, rolls = volume(vec3(q.x.div(4.4), sky.grown.mul(0.06).add(0.3), q.y.div(3.1))).x, rags = volume(vec3(q.x.div(2.6), sky.grown.mul(0.1), q.y.div(2.6))).y;
    const sum = wide.mul(0.45).add(rolls.mul(0.37)).add(rags.mul(0.18));
    return mix(float(0.5), smoothstep(0.08, 0.92, sum), sky.folds.mul(smoothstep(0, 0.12, dir.y)));
  });

  const material = new THREE.NodeMaterial();
  material.fragmentNode = Fn(() => {
    const dir = fromSquare(uv()).toVar(), out = vec4(0).toVar();
    // (a breath of noise, or the 256 steps of the picture would show in a smooth grey sky)
    const breath = fract(sin(dot(screenCoordinate.xy, vec2(39.346, 11.135))).mul(24634.6345)).sub(0.5).div(255);
    If(sky.deck.greaterThan(0.5), () => { out.assign(vec4(0, ceiling(dir).add(breath), 0, 1)); })
      .Else(() => { const h = heap(dir); out.assign(vec4(sqrt(h.x.mul(0.5)), h.y, veil(dir).add(breath), h.z)); });
    return clamp(out, 0, 1);
  })();
  material.depthTest = material.depthWrite = false;
  const quad = new THREE.QuadMesh(material);

  // --- Two pictures by turns ---------------------------------------------------------------------------------------------
  const picture = () => {
    const target = new THREE.RenderTarget(size, size, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    target.texture.name = 'Clouds';
    return { target, at: new THREE.Vector2(), shift: uniform(new THREE.Vector2()) };
  };
  const drift = uniform(new THREE.Vector2()), pictures = [picture(), picture()], second = uniform(0); // (how much of the second picture shows)
  const high = uniform(1.7); // (how high the clouds are that the wind carries along the sky)
  const wind = new THREE.Vector2(0.004, -0.004), carried = new THREE.Vector2(); // km a second, km
  let shown = 0, strip = 0, fade = -1, age = 0, state;

  function draw(index, from, to) {
    const { target, at } = pictures[index];
    if (from === 0) { at.copy(carried); sky.grown.value = age; }
    sky.moved.value.copy(at);
    target.scissorTest = to - from < size;
    target.scissor.set(0, from, size, to - from);
    state = THREE.RendererUtils.resetRendererState(renderer, state);
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    quad.render(renderer);
    THREE.RendererUtils.restoreRendererState(renderer, state);
  }
  /** Draws the whole sky at once, after the light or the weather has changed */
  function redraw() {
    draw(shown, 0, size);
    strip = 0; fade = -1; wait = 0;
    second.value = shown;
    place();
    drawShade();
  }
  const place = () => { drift.value.set(carried.x % 62, carried.y % 62); for (const p of pictures) p.shift.value.copy(carried).sub(p.at).divideScalar(high.value); };

  /** Every frame: the wind, and the next strip of the picture that isn't shown yet */
  function update(dt) {
    age += dt / 100;
    carried.addScaledVector(wind, -dt);
    if (fade < 0) {
      const row = (n) => Math.round(size * n / strips);
      draw(1 - shown, row(strip), row(strip + 1));
      if (++strip === strips) { strip = 0; fade = 0; }
    } else {
      fade = Math.min(1, fade + dt / 1.5);
      const eased = fade * fade * (3 - 2 * fade);
      second.value = shown ? 1 - eased : eased;
      if (fade === 1) { shown = 1 - shown; fade = -1; }
    }
    place();
    drawShade();
  }

  /** The clouds in a direction (`up` at least a little): sunlight and skylight on them, veils, how much of the sky they hide */
  const cloudsAt = (dir) => {
    const up = max(dir.y, 0.0004), one = (p) => texture(p.target.texture, toSquare(dir.xz.add(p.shift.mul(up)), up), 0);
    const both = mix(one(pictures[0]), one(pictures[1]), second).toVar(), light = vec4(both.r.mul(both.r).mul(2), both.gba).toVar();
    if (!fine) return light;
    // The picture has a third of the screen's pixels or less: overhead, where clouds are near, their edges get frayed again
    const place = dir.xz.div(up).mul(FLOOR + 0.5).add(drift), grain = volume(vec3(place.x.div(0.62), 0.5, place.y.div(0.62))).y.sub(0.5).mul(smoothstep(0.12, 0.45, up)).mul(float(1).sub(sky.deck));
    const hides = clamp(light.a.add(grain.mul(light.a).mul(float(1).sub(light.a)).mul(1.8)), 0, 1), same = hides.div(max(light.a, 0.004));
    return vec4(light.rg.mul(same).mul(grain.mul(0.11).add(1)), light.b, hides);
  };

  // --- Their shadows on the city -----------------------------------------------------------------------------------------
  // A small map of the city, drawn again every few frames: for each spot, whether a cloud stands between it and the sun in
  // the pictures of the sky. So the sun goes behind the very cloud that throws the shadow
  const SPAN = 3.2, MIDDLE = FLOOR + 0.5; // km across, and how high the clouds are for this
  const shading = uniform(0); // how dark the shadows are, 0 for none
  let shade = null, wait = 0;
  function drawShade() {
    if (!shade || !shading.value || wait-- > 0) return;
    wait = 4;
    state = THREE.RendererUtils.resetRendererState(renderer, state);
    renderer.setRenderTarget(shade.target);
    shade.quad.render(renderer);
    THREE.RendererUtils.restoreRendererState(renderer, state);
  }
  /** How much of the sunlight the clouds let through at a place of the city (m) */
  function sunThrough(place) {
    if (!shade) {
      const target = new THREE.RenderTarget(192, 192, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
      target.texture.name = 'CloudShadows';
      const m = new THREE.NodeMaterial(), at = uv().sub(0.5).mul(SPAN), toCloud = sky.sunDir.mul(float(MIDDLE).div(max(sky.sunDir.y, 0.1)));
      m.fragmentNode = Fn(() => { const seen = cloudsAt(normalize(vec3(at.x.add(toCloud.x), MIDDLE, at.y.add(toCloud.z)))); return vec4(vec3(float(1).sub(smoothstep(0.05, 0.8, seen.a)).mul(float(1).sub(seen.b.mul(0.3)))), 1); })();
      m.depthTest = m.depthWrite = false;
      shade = { target, quad: new THREE.QuadMesh(m) };
    }
    return mix(float(1), texture(shade.target.texture, place.div(SPAN * 1000).add(0.5), 0).r, shading);
  }

  return { sky, wind, high, shading, sunThrough, noise, volume, redraw, update, cloudsAt, pictures, layer: { FLOOR, CEILING } };
}
