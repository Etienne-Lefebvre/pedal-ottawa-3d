// Ottawa's street name signs, two blades at each corner: white on blue, the name between the French and the English kind of street ("rue Bank St."). Where they
// hang comes from tools/street-signs.mjs. The City's emblem on the real ones is left out: the terms of its open data don't allow using it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { land } from './land.js';
import { KERB } from './ground.js';
const W = 512, H = 64, COLS = 4, TALL = .3, FONT = '"Overpass", "Arial Narrow", Arial, sans-serif';

const POST = new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: .5, metalness: .6 });
/** Those of one block. list: [x, z, on a traffic light's pole, [French kind, name, English kind, the other name], yaw, name, yaw]. Gives what has to go when the block does. */
export function nameSigns(list, group) {
  if (!list.length) return null; const names = new Map(); for (const s of list) for (const n of [s[3], s[5]]) if (!names.has(n.join('|'))) names.set(n.join('|'), { n, i: names.size });
  const c = document.createElement('canvas'), rows = Math.ceil(names.size / COLS); c.width = W * COLS; c.height = H * rows; const g = c.getContext('2d'); g.fillStyle = '#004b8d'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff';
  for (const o of names.values()) { const [before, name, after, other] = o.n, runs = other ? [[name, 34], ['/', 26], [other, 34]] : [[before, 27], [name, 44], [after, 27]].filter(r => r[0]), font = (z, q) => g.font = `700 ${z * q}px ${FONT}`, wide = q => runs.reduce((s, [t, z]) => { font(z, q); return s + g.measureText(t).width; }, (runs.length - 1) * 12), q = Math.min(1, (W - 32) / wide(1));
    o.w = wide(q) + 28; o.x = o.i % COLS * W; o.y = Math.floor(o.i / COLS) * H; let x = o.x + 14; for (const [t, z] of runs) { font(z, q); g.fillText(t, x, o.y + 47); x += g.measureText(t).width + 12; } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.onUpdate = () => { c.width = c.height = 1; map.onUpdate = null; };
  const blades = [], posts = []; for (const [x, z, on, ...two] of list) { const y = land(x, z) + KERB, low = on ? 4.72 : 2.55; // above the head on the pole, or above people's heads
    for (const k of [0, 1]) { const o = names.get(two[k * 2].join('|')), w = o.w / H * TALL, b = new THREE.BoxGeometry(w, TALL, .025), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >= 16; uv.setXY(i, (o.x + (f ? uv.getX(i) : .02) * o.w) / (W * COLS), 1 - (o.y + H - (f ? uv.getY(i) : .04) * H) / (H * rows)); }
      b.translate(on ? w / 2 + .13 : 0, low + TALL / 2 + (1 - k) * (TALL + .03), 0); b.rotateY(two[k * 2 + 1]); b.translate(x, y, z); blades.push(b); }
    if (on) continue; const h = low + TALL * 2 + .05; posts.push(new THREE.CylinderGeometry(.032, .032, h, 8).translate(x, y + h / 2, z)); }
  const add = (L, m, name) => { if (!L.length) return; const q = new THREE.Mesh(mergeGeometries(L), m); q.name = name; q.receiveShadow = true; q.castShadow = true; q.matrixAutoUpdate = false; group.add(q); }, sheet = new THREE.MeshStandardMaterial({ map, roughness: .5 });
  add(blades, sheet, 'street name signs'); add(posts, POST, 'sign posts'); return { map, dispose() { map.dispose(); sheet.dispose(); } };
}
