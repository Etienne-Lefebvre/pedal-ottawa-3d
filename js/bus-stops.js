import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUSES } from './ottawa-buses.js';
import { nearestGenevaRoad } from './ottawa-geometry.js';
import { surfaceHeight } from './terrain.js';

// OC Transpo's bus stops where the timetable has them (js/ottawa-buses.js): a pole at the curb with a flag, the lines
// that stop there on it and the stop's number (without the emblem, which isn't free to use).

const CELL = { w: 128, h: 176 }, COLS = 16, FLAG = { w: 0.46, h: 0.63 };

function drawFlags(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = CELL.w * COLS;
  canvas.height = CELL.h * Math.ceil(stops.length / COLS);
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  stops.forEach(({ code, lines }, i) => {
    const x = (i % COLS) * CELL.w, y = Math.floor(i / COLS) * CELL.h;
    ctx.fillStyle = '#f4f4f1';
    ctx.fillRect(x, y, CELL.w, CELL.h);
    ctx.fillStyle = '#c4161c';
    ctx.fillRect(x, y, CELL.w, 66);
    // a bus from the front
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 45, y + 9, 38, 42);
    ctx.fillRect(x + 49, y + 50, 8, 8);
    ctx.fillRect(x + 71, y + 50, 8, 8);
    ctx.fillStyle = '#c4161c';
    ctx.fillRect(x + 50, y + 17, 28, 16);
    ctx.fillRect(x + 50, y + 40, 6, 5);
    ctx.fillRect(x + 72, y + 40, 6, 5);
    // the lines, up to three to a row
    ctx.fillStyle = '#17191c';
    const rows = [];
    for (let k = 0; k < lines.length && rows.length < 3; k += 3) rows.push(lines.slice(k, k + 3).join('  '));
    ctx.font = `700 ${rows.length > 2 ? 24 : 29}px Arial, sans-serif`;
    rows.forEach((text, k) => ctx.fillText(text, x + 64, y + 108 + (k - (rows.length - 1) / 2) * 27, CELL.w - 12));
    ctx.font = '600 17px Arial, sans-serif';
    ctx.fillText(code, x + 64, y + 163);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, w: canvas.width, h: canvas.height };
}

/** Adds the stops to `group`; addPole(x, z, radius) keeps riders off them */
export function buildBusStops(group, addPole) {
  const at = BUSES.stops.map(([name, code, x, z]) => ({ name, code, x, z, lines: new Set() }));
  for (const [line, , course] of BUSES.patterns) for (let i = 0; i < course.length; i += 3) at[course[i]].lines.add(BUSES.lines[line]);
  const stops = at.map((s) => ({ ...s, lines: [...s.lines].sort((a, b) => a.length - b.length || (a < b ? -1 : 1)) }));
  const { map, w, h } = drawFlags(stops);
  const flags = [], poles = [];
  stops.forEach((stop, i) => {
    // To the curb nearest to the surveyed place, on its side of the street
    let { x, z } = stop, yaw = 0;
    const road = nearestGenevaRoad(x, z, 30);
    if (!road) return;
    const nx = -road.uz, nz = road.ux, side = (x - road.x) * nx + (z - road.z) * nz < 0 ? -1 : 1;
    const out = Math.max(road.width / 2 + 0.8, Math.min(road.distance, road.width / 2 + 2.5));
    x = road.x + nx * side * out;
    z = road.z + nz * side * out;
    yaw = Math.atan2(road.ux, road.uz); // (its faces look up and down the street)
    const ground = surfaceHeight(x, z);
    const flag = new THREE.BoxGeometry(FLAG.w, FLAG.h, 0.025), uv = flag.attributes.uv;
    const u = ((i % COLS) * CELL.w) / w, v = 1 - ((Math.floor(i / COLS) + 1) * CELL.h) / h;
    for (let k = 0; k < uv.count; k++) {
      const face = k >= 16;
      uv.setXY(k, u + ((face ? uv.getX(k) : 0.03) * CELL.w) / w, v + ((face ? uv.getY(k) : 0.03) * CELL.h) / h);
    }
    flag.translate(-side * (FLAG.w / 2 + 0.03), 2.65, 0);
    flag.rotateY(yaw);
    flag.translate(x, ground, z);
    flags.push(flag);
    const pole = new THREE.CylinderGeometry(0.03, 0.03, 3, 8);
    pole.translate(x, ground + 1.5, z);
    poles.push(pole);
    addPole(x, z, 0.06);
  });
  const stopGroup = new THREE.Group();
  stopGroup.name = 'BusStops';
  stopGroup.userData.terrain = 'absolute';
  for (const [list, material] of [[flags, new THREE.MeshStandardNodeMaterial({ map, roughness: 0.5 })],
    [poles, new THREE.MeshStandardNodeMaterial({ color: 0x8b9094, roughness: 0.5, metalness: 0.7 })]]) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = mesh.receiveShadow = true;
    stopGroup.add(mesh);
  }
  group.add(stopGroup);
}
