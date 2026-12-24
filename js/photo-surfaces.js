// js/photo-surfaces.js
// Photographs of real asphalt, concrete, paving, stone and brick on the ride's surfaces (the pilot: OTTAWA_PORT.md).
//
// Each surface has two pictures (data/textures/, made by tools/fetch-textures.py from Poly Haven, CC0): `grain`, how much
// lighter or darker than its average every spot is, and `relief`, its slope and roughness. A material multiplies its own
// colour by the grain, so a beige wall stays beige.
//
// They only show around Elgin and Laurier (PILOT). A material asks photoShare() how much of the photo shows and works out
// its old look and the photo in two separate branches, so nothing is paid for twice. In a branch the graphics card can't
// tell how fine the picture may be: every sample takes its footprint (`dx`, `dy`) from outside.

import * as THREE from 'three/webgpu';
import { If, abs, cameraViewMatrix, clamp, floor, fract, fwidth, length, max, min, mix, normalView, normalize, positionView, positionWorld, sign, sin, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import { quality } from './quality.js';

/** Where the photos show: all of them within `full` metres of (x, z), none beyond `none`. The rest of the map is as before */
export const PILOT = { x: 0, z: 0, full: 215, none: 250 };
/** Metres that one picture covers */
export const TILES = { asphalt: 4, concrete: 3, slabs: 2.3, blocks: 2.1, bricks: 3 };
/** Along Laurier (towards the canal) and along Elgin (towards Gladstone), in the world's x and z: the downtown streets */
export const STREETS = { u: [0.866, -0.5], v: [0.5, 0.866] };

const COURSED = new Set(['blocks', 'bricks']);
const WAIT_MS = 20000; // (a picture that takes longer is left out, rather than keep the ride from starting)
const loaded = new Map();

function repeating(tex) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = { high: 8, medium: 4, low: 2 }[quality.built];
  tex.generateMipmaps = true;
  tex.flipY = false; // (the picture's top is v = 0)
  tex.needsUpdate = true;
  return tex;
}

// What stands in for a picture that didn't arrive: an even surface (grain 1, no slope, fairly rough)
const plain = { grain: [161, 161, 161, 255], relief: [128, 128, 215, 255] };
const evenSurface = (kind) => repeating(new THREE.DataTexture(new Uint8Array(plain[kind]), 1, 1));

async function load(name, kind) {
  const url = new URL(`../data/textures/${name}-${kind}-${quality.preset.photo}.webp`, import.meta.url);
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout?.(WAIT_MS) });
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    const image = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const tex = repeating(new THREE.Texture(image));
    tex.onUpdate = () => { Promise.resolve().then(() => image.close()); }; // (the graphics card has it; three.js still reads its size right after)
    return tex;
  } catch (error) {
    console.warn(`[photos] ${name} ${kind} left out: ${error.message}`);
    return evenSurface(kind);
  }
}

/** Fetches the pictures. Call it before any material is made: a surface without its picture stays even */
export async function loadPhotoSurfaces() {
  await Promise.all(Object.keys(TILES).flatMap((name) => ['grain', 'relief'].map(async (kind) => {
    const tex = await load(name, kind);
    tex.name = `photo ${name} ${kind}`;
    loaded.set(`${name} ${kind}`, tex);
  })));
}

function picture(name, kind) {
  const key = `${name} ${kind}`;
  if (!loaded.has(key)) loaded.set(key, evenSurface(kind));
  return loaded.get(key);
}

/** How much of the photo shows here: 1 around Elgin and Laurier, 0 further away */
export const photoShare = () => smoothstep(PILOT.full, PILOT.none, length(positionWorld.xz.sub(vec2(PILOT.x, PILOT.z)))).oneMinus();

/** Metres along the downtown streets of a world position (x, z): x along Laurier, y along Elgin */
export const alongStreets = (xz) => vec2(xz.dot(vec2(...STREETS.u)), xz.dot(vec2(...STREETS.v)));

/**
 * One photo at `at` (metres across, metres down the picture), whose change per pixel is `dx` and `dy`:
 * - grain(): the factor for the surface's colour, 1 on average
 * - relief(): the slope to the right and down the picture, then the roughness
 * Courses of bricks and blocks start somewhere else along the wall every time the picture repeats up it
 */
export function photo(name, at, dx, dy) {
  const s = 1 / TILES[name], p = at.mul(s), shift = COURSED.has(name) ? fract(sin(floor(p.y).mul(12.99)).mul(4375.85)) : 0;
  const read = (kind) => texture(picture(name, kind), vec2(p.x.add(shift), p.y)).grad(dx.mul(s), dy.mul(s));
  return {
    grain: () => { const t = read('grain').rgb.toVar(); return t.mul(t).mul(2.5); },
    relief: () => { const t = read('relief').rgb.toVar(); return vec3(t.x.mul(2).sub(1), t.y.mul(-2).add(1), t.z); }
  };
}

/**
 * The same photo once more, seven times larger, turned and blurred (from its picture of 64 pixels): multiplied in, it
 * hides that the small one repeats, and gives a street its lighter and darker stretches
 */
export function photoPatches(name, at) {
  const p = at.mul(0.137 / TILES[name]), turned = vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8)));
  const t = texture(picture(name, 'grain'), turned).level(Math.log2(quality.preset.photo / 64)).g;
  return t.mul(t).mul(2.5);
}

/** What a photo at `where` (metres) needs, worked out before any branch: its share, and the place with its change per pixel */
export function photoPlace(where, share = photoShare()) {
  const at = where.toVar();
  return { share: share.toVar(), at, dx: at.dFdx().toVar(), dy: at.dFdy().toVar(), pixel: fwidth(at).toVar() };
}
export const groundPlace = () => photoPlace(alongStreets(positionWorld.xz));

/** `before()` where no photo shows and `shown()` where one does (vec3), each worked out only there. Inside an Fn */
export function blendPhoto(share, before, shown) {
  const out = vec3(0).toVar();
  If(share.lessThan(1), () => { out.assign(before()); });
  If(share.greaterThan(0), () => { out.assign(mix(out, shown(), share)); });
  return out;
}

/**
 * The joints between slabs of `period` metres, `width` metres wide: how much of the pixel they fill (z), and which way the
 * surface leans at their edges (x, y), close by. `pixel`: its size (m)
 */
export function slabJoints(at, period, width, pixel) {
  const off = fract(at.div(period).add(0.5)).sub(0.5).mul(period).toVar(), foot = max(pixel, 0.0005).toVar(), half = width / 2;
  const cover = clamp(min(abs(off).add(foot.mul(0.5)), half).sub(max(abs(off).sub(foot.mul(0.5)), -half)), 0, width).div(foot).min(1).toVar();
  const close = smoothstep(width, width * 0.3, max(foot.x, foot.y));
  const lean = sign(off).mul(cover).mul(close).mul(-0.4);
  return vec3(lean, max(cover.x, cover.y));
}

/** The normal (view space) of `base` (view space) tilted by `slope`, a vector in the world */
export const tilt = (base, slope) => normalize(base.add(cameraViewMatrix.mul(vec4(slope, 0)).xyz));

/**
 * `base` tilted by the slope across a wall's picture (relief()). `along` grows to the right of the picture, in metres;
 * which way that is on this wall follows from how it changes over the screen
 */
export function tiltWall(base, along, relief) {
  const px = positionView.dFdx(), py = positionView.dFdy(), r1 = py.cross(normalView), r2 = normalView.cross(px);
  const grows = r1.mul(along.dFdx()).add(r2.mul(along.dFdy())).mul(px.dot(r1).sign()).toVar(), up = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  return normalize(base.add(grows.div(max(length(grows), 1e-9)).mul(relief.x)).sub(up.mul(relief.y)));
}

/** A slope across the ground's picture (relief(), read with alongStreets) as a vector in the world */
export const groundSlope = (relief) => vec3(
  relief.x.mul(STREETS.u[0]).add(relief.y.mul(STREETS.v[0])), 0, relief.x.mul(STREETS.u[1]).add(relief.y.mul(STREETS.v[1])));
