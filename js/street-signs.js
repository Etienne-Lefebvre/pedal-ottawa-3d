import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CITY_DATA } from './ottawa-geodata.js';
import { signParts } from './street-names.js';
import { surfaceHeight } from './terrain.js';

// Ottawa's bilingual street name signs, two blades at each corner (placed by tools/street-signs.mjs): white on blue, the
// name in large letters between the French and the English street type. The City's emblem on the real ones is left out:
// its open data terms don't allow using it.

const CELL = { w: 512, h: 64 }, COLS = 4, ROWS = 32; // the atlas, one cell per name (128 names)
const HEIGHT = 0.3; // m, a blade
const BLUE = '#004b8d';

/** Draws every name of the signs once; returns the texture and each name's { u, v, du, dv, width in metres } */
function drawAtlas(names) {
  const canvas = document.createElement('canvas');
  canvas.width = CELL.w * COLS;
  canvas.height = CELL.h * ROWS;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  const cells = new Map();
  names.slice(0, COLS * ROWS).forEach((street, i) => {
    const { before, name, after, other } = signParts(street, CITY_DATA.meta.french[street]);
    const runs = other ? [[name, 34], ['/', 26], [other, 34]] : [[before, 27], [name, 44], [after, 27]].filter(([text]) => text);
    const font = (size, squeeze) => `700 ${size * squeeze}px Overpass, "Arial Narrow", Arial, sans-serif`;
    const measure = (squeeze) => runs.reduce((sum, [text, size]) => { ctx.font = font(size, squeeze); return sum + ctx.measureText(text).width; }, (runs.length - 1) * 12);
    const squeeze = Math.min(1, (CELL.w - 32) / measure(1)), width = measure(squeeze) + 28;
    const x0 = (i % COLS) * CELL.w, y0 = Math.floor(i / COLS) * CELL.h;
    let x = x0 + 14;
    for (const [text, size] of runs) {
      ctx.font = font(size, squeeze);
      ctx.fillText(text, x, y0 + 47);
      x += ctx.measureText(text).width + 12;
    }
    cells.set(street, { u: x0 / canvas.width, v: 1 - (y0 + CELL.h) / canvas.height, du: width / canvas.width, dv: CELL.h / canvas.height, width: (width / CELL.h) * HEIGHT });
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, cells };
}

/** Adds the signs to `group`; addPole(x, z, radius) keeps riders off the posts */
export function buildStreetSigns(group, addPole) {
  const names = CITY_DATA.roadGraph.names, signs = CITY_DATA.streetSigns;
  if (!signs?.length) return;
  const { map, cells } = drawAtlas([...new Set(signs.flatMap((s) => [names[s[3]], names[s[5]]]))]);
  const blades = [], posts = [];
  for (const [x, z, onPole, ...pair] of signs) {
    const ground = surfaceHeight(x, z), low = onPole ? 3.75 : 2.55; // (under the arm of a traffic light, over the heads)
    for (let k = 0; k < 2; k++) {
      const cell = cells.get(names[pair[k * 2]]), yaw = pair[k * 2 + 1];
      if (!cell) continue;
      const geo = new THREE.BoxGeometry(cell.width, HEIGHT, 0.03), uv = geo.attributes.uv;
      // (the sides are plain blue; both faces read the right way)
      for (let i = 0; i < uv.count; i++) {
        const face = i >= 16;
        uv.setXY(i, cell.u + (face ? uv.getX(i) : 0.02) * cell.du, cell.v + (face ? uv.getY(i) : 0.04) * cell.dv);
      }
      // On a post: centred on it, one over the other. On a traffic light's pole: beside it.
      geo.translate(onPole ? cell.width / 2 + 0.12 : 0, low + HEIGHT / 2 + (1 - k) * (HEIGHT + 0.03), 0);
      geo.rotateY(yaw);
      geo.translate(x, ground, z);
      blades.push(geo);
    }
    if (onPole) continue;
    const post = new THREE.CylinderGeometry(0.035, 0.035, low + 2 * HEIGHT + 0.03, 8);
    post.translate(x, ground + (low + 2 * HEIGHT + 0.03) / 2, z);
    posts.push(post);
    addPole(x, z, 0.06);
  }
  const signGroup = new THREE.Group();
  signGroup.name = 'StreetNameSigns';
  signGroup.userData.terrain = 'absolute';
  const add = (list, material) => {
    if (!list.length) return;
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    signGroup.add(mesh);
  };
  add(blades, new THREE.MeshStandardNodeMaterial({ map, roughness: 0.5 }));
  add(posts, new THREE.MeshStandardNodeMaterial({ color: 0x8b9094, roughness: 0.5, metalness: 0.7 }));
  group.add(signGroup);
}
