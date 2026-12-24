// js/tree-leaves.js
// The pictures of the trees' leaves and bark (data/textures/leaves-*.webp and bark-*.webp, made by
// tools/fetch-tree-photos.py from ambientCG's photos, CC0), as js/tsl-materials.js reads them.
//
// Leaves: two channels, how bright and how much covered. Below 0.2 it is a twig, from 0.28 on a leaf, whose colour comes from
// the tree. Smaller copies for further away are made here, because each has to stay as full as the picture itself: made the
// usual way, a crown gets thinner with every metre and then vanishes.
import * as THREE from 'three/webgpu';
import { quality } from './quality.js';
import { LEAF_TILES } from './tree-shapes.js';

const WAIT_MS = 20000; // (as in js/photo-surfaces.js)
const CUTOFF = 128;
let leaves = null, bark = null;

/** The grey picture `name` as { data, width, height }, one value per pixel */
async function grey(name) {
  const answer = await fetch(new URL(`../data/textures/${name}.webp`, import.meta.url), { signal: AbortSignal.timeout?.(WAIT_MS) });
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  const image = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const canvas = document.createElement('canvas'), { width, height } = image;
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  image.close();
  const rgba = c.getImageData(0, 0, width, height).data, data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4];
  canvas.width = canvas.height = 0; // (gives its memory back)
  return { data, width, height };
}

/** The picture and its halves down to one pixel, two values per pixel: each tile stays covered as much as it is at first */
export function leafMips(first, width, height) {
  const levels = [{ data: first, width, height }];
  const share = (data, w, k) => {
    const [x, y, size] = LEAF_TILES[k].map((v) => Math.round(v * w / 2048));
    let n = 0;
    for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) if (data[(j * w + i) * 2 + 1] >= CUTOFF) n++;
    return n / (size * size);
  };
  const wanted = Object.fromEntries(Object.keys(LEAF_TILES).map((k) => [k, share(first, width, k)]));
  for (let src = first, w = width, h = height; w > 1 || h > 1;) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), dst = new Uint8Array(nw * nh * 2);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const a = (Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2)) * 2, b = (Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2 + 1)) * 2;
      const c = (Math.min(h - 1, y * 2 + 1) * w + Math.min(w - 1, x * 2)) * 2, d = (Math.min(h - 1, y * 2 + 1) * w + Math.min(w - 1, x * 2 + 1)) * 2, o = (y * nw + x) * 2;
      dst[o] = (src[a] + src[b] + src[c] + src[d] + 2) >> 2;
      dst[o + 1] = (src[a + 1] + src[b + 1] + src[c + 1] + src[d + 1] + 2) >> 2;
    }
    for (const k of Object.keys(LEAF_TILES)) {
      const [x, y, size] = LEAF_TILES[k].map((v) => v * nw / 2048);
      if (size < 2) continue;
      if (k === 'bare') {
        // twigs: one of the four instead of their average, or the densest spots run together into blots that look like dry leaves
        for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) { const one = (Math.imul(i * 73856093 ^ j * 19349663, 0x5bd1e995) >>> 13) & 3; dst[(j * nw + i) * 2 + 1] = src[((j * 2 + (one >> 1)) * w + i * 2 + (one & 1)) * 2 + 1]; }
        continue;
      }
      const counts = new Uint32Array(256);
      for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) counts[dst[(j * nw + i) * 2 + 1]]++;
      let level = 255;
      for (let sum = counts[255]; level > 1 && sum < wanted[k] * size * size; ) sum += counts[--level];
      const more = Math.min(6, CUTOFF / level);
      for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) { const o = (j * nw + i) * 2 + 1; dst[o] = Math.min(255, Math.round(dst[o] * more)); }
    }
    levels.push({ data: dst, width: nw, height: nh });
    [src, w, h] = [dst, nw, nh];
  }
  return levels;
}

function leafTexture(data, width, height) {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGFormat, THREE.UnsignedByteType);
  tex.mipmaps = leafMips(data, width, height);
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  tex.name = 'leaves';
  return tex;
}

function barkTexture(data, size) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  tex.name = 'bark';
  return tex;
}

/** Fetches the pictures. Call it before the trees are made: without them the leaves are round spots and the bark is even */
export async function loadTreeLeaves() {
  const size = quality.preset.leaves;
  await Promise.all([
    grey(`leaves-${size}`).then(({ data, width, height }) => {
      const half = height / 2, both = new Uint8Array(width * half * 2);
      for (let i = 0; i < width * half; i++) { both[i * 2] = data[i]; both[i * 2 + 1] = data[i + width * half]; }
      leaves = leafTexture(both, width, half);
    }).catch((error) => console.warn(`[photos] leaves left out: ${error.message}`)),
    grey(`bark-${size / 2}`).then(({ data, width }) => {
      // the four barks lie side by side, two by two: one per channel, so that each can repeat
      const n = width / 2, four = new Uint8Array(n * n * 4);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) four[(y * n + x) * 4 + k] = data[((k >> 1) * n + y) * width + (k & 1) * n + x];
      bark = barkTexture(four, n);
    }).catch((error) => console.warn(`[photos] bark left out: ${error.message}`))
  ]);
}

export function leafPicture() {
  if (leaves) return leaves;
  const w = 128, h = 64, data = new Uint8Array(w * h * 2).fill(150);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[(y * w + x) * 2 + 1] = Math.hypot(x % 8 - 3.5, y % 8 - 3.5) < 3.4 ? 255 : 0;
  return (leaves = leafTexture(data, w, h));
}
export const barkPicture = () => (bark ??= barkTexture(new Uint8Array(4).fill(128), 1));
