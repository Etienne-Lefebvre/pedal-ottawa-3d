// The names over the shops of one block, all on one sheet: 8 to a row, each row 48 dots high. A name gets its place when a shop front first asks for it,
// so only names that can be read somewhere take up room, and two branches of a chain share one. Every name is OpenStreetMap's.
import * as THREE from 'three';
import { hash } from './data.js';
const COLS = 8, MAX = 1000; // the shader counts names up to 1023
const FONTS = ['600 37px Georgia, serif', '700 33px "Gill Sans", "Gill Sans Nova", Optima, sans-serif', '500 36px Baskerville, Georgia, serif', '700 31px "Helvetica Neue", Arial, sans-serif', '700 32px "Helvetica Neue", Arial, sans-serif'];
/** n: how many names there may be. */
export function makeSigns(n) {
  const c = document.createElement('canvas'); c.width = COLS * 512; c.height = Math.max(1, Math.ceil(Math.min(n, MAX) / COLS)) * 48; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.format = THREE.RedFormat; const have = new Map(); let left = 0;
  return { tex: t, get count() { return have.size; }, get left() { return left; },
    /** Where a name stands on the sheet, or -1. */
    cell(name) {
      if (!name) return -1; const s = name.trim(); if (have.has(s)) return have.get(s); if (have.size >= MAX) { left++; return -1; } const i = have.size, k = Math.floor(hash(i, 54) * FONTS.length), up = (k === 1 || k === 3) && s.length < 22; have.set(s, i);
      g.font = FONTS[k]; const T = up ? s.toUpperCase() : s, w = g.measureText(T).width, q = Math.min(1, 480 / w); g.save(); g.translate(i % COLS * 512 + 256, Math.floor(i / COLS) * 48 + 25); g.scale(q, Math.max(q, .72)); g.fillText(T, 0, 0); g.restore(); return i;
    },
    dispose() { t.dispose(); },
    /** All names are written: the sheet goes to the graphics card and leaves the memory. */
    done() { t.needsUpdate = true; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; } };
}
