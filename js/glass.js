// js/glass.js
// The windows around Elgin and Laurier and along Elgin (js/photo-surfaces.js says where): the room behind the glass and the street in it.
//
// lookInside() follows the line of sight into a room of its own for every few windows: a home, an office or a shop, with
// furniture, blinds and lamps that are on or off. It is all made up; only the kind of room follows from the building.
//
// streetInGlass() follows the reflected line of sight over a small map of the real buildings there (how high
// and what colour, every 3 m, laid along the downtown streets) until it meets one, the street or the sky. On Low, and so
// on phones, it only knows the street and the sky; on Medium that goes for the windows in walls that aren't glass.
//
// Both give light, to add to a material's emission: a pane has no colour of its own. The materials that use them are in
// js/tsl-materials.js and js/modern-walls.js; the light of the hour comes from js/lighting.js (setGlassLight).

import * as THREE from 'three/webgpu';
import {
  Break, Fn, If, Loop, abs, cameraPosition, clamp, color, dot, float, floor, fract, int, ivec2, length, max, min, mix, normalize,
  pmremTexture, positionWorld, pow, reflect, select, sign, sin, smoothstep, step, texture, textureLoad, uniform, vec2, vec3
} from 'three/tsl';
import { eachCellIn } from './lamp-field.js';
import { STREETS, alongStreets, fromStreets, lookGrid, toStreets } from './photo-surfaces.js';
import { quality } from './quality.js';

export const HOME = 0, OFFICE = 1, SHOP = 2;

const now = {
  day: uniform(new THREE.Color(0.2, 0.2, 0.2)), // daylight just inside a window
  lamps: uniform(0.4), // light in a lit room
  lit: uniform(new THREE.Vector3(0.1, 0.7, 1)), // the share of lit homes, offices and shops
  sun: uniform(new THREE.Color()), sunDir: uniform(new THREE.Vector3(0, 1, 0)), sky: uniform(new THREE.Color()), // on what is seen in the glass
  shaded: uniform(4), // up to this height the walls across the street lie in the shade of this side (m)
  street: uniform(0), // the lamps' light on the street
  windows: uniform(0) // the lit windows across the street
};
// Lit homes, offices and shops by the hour (shops leave a lamp on in the window at night)
const LIT = { midday: [0.08, 0.72, 1], golden: [0.22, 0.68, 1], twilight: [0.68, 0.62, 1], midnight: [0.42, 0.3, 0.6] };

/** The light of the hour: `preset` as in js/lighting.js, `clear` 1 for a clear sky and 0 for a grey one */
export function setGlassLight(preset, clear = 1) {
  now.day.value.setHex(preset.hemiSky).multiplyScalar(preset.hemiIntensity * 0.25);
  now.lamps.value = 0.34 + 0.46 * preset.interiorGlow;
  now.lit.value.fromArray(LIT[preset.id] || LIT.midday);
  now.sun.value.setHex(preset.sunColor).multiplyScalar(preset.sunIntensity * clear / Math.PI);
  now.sunDir.value.copy(preset.sunDir);
  now.shaded.value = Math.max(4, 26 - 30 * preset.sunDir.y / Math.hypot(preset.sunDir.x, preset.sunDir.z)); // (houses of 26 m along a street of 30)
  now.sky.value.setHex(preset.hemiSky).multiplyScalar(preset.hemiIntensity * 1.3 / Math.PI);
  now.street.value = 0.45 * Math.min(1.25, Math.max(0, (preset.interiorGlow - 0.36) * 1.15));
  now.windows.value = 0.3 * Math.min(1, Math.max(0, preset.interiorGlow - 0.3));
}

let sky = null;
/** The picture of the sky that lights the scene, for the glass to mirror */
export const setGlassSky = (tex) => { sky = tex; };

const hash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));

// --- The room behind the glass ---------------------------------------------------------------------------------------

/**
 * The light that comes out of a window. `at`: metres along the wall and up from its foot; `win`: 0..1 across and up the
 * window; `cell`: the window's number along the wall and its storey; `size`: width of a bay and height of a storey (m);
 * `kind`: HOME, OFFICE or SHOP; `pixel`: metres per pixel; `ray`: the line of sight along the wall, up and inwards.
 */
export const lookInside = Fn(([at, win, cell, size, seed, kind, warmth, pixel, ray]) => {
  const home = step(kind, 0.5).toVar(), shop = step(1.5, kind).toVar(), office = home.add(shop).oneMinus().toVar();
  const byKind = (h, o, s) => float(h).mul(home).add(float(o).mul(office)).add(float(s).mul(shop));
  const colourByKind = (h, o, s) => h.mul(home).add(o.mul(office)).add(s.mul(shop));

  // Rooms are two to five windows wide and start somewhere else on every storey: a wall between two never meets a window
  const storeyNo = cell.y, h1 = hash(vec2(storeyNo, seed.add(41.3))), h2 = hash(vec2(seed.mul(1.7), storeyNo.add(31)));
  const bays = byKind(2, 4, 2).add(step(0.5, h1)).toVar(), roomU = at.x.div(size.x).add(floor(h2.mul(bays))).div(bays).toVar();
  const id = vec2(floor(roomU), storeyNo).toVar(), w = size.x.mul(bays).toVar(), h = size.y.mul(0.92).toVar(), deep = byKind(4.6, 7.5, 6.2).toVar();
  const r1 = hash(id.add(vec2(seed, 19.4))).toVar(), r2 = hash(id.add(vec2(seed.mul(1.9), 83.1))).toVar(), r3 = hash(id.add(vec2(63.2, seed.mul(0.7)))).toVar(), r4 = hash(id.add(vec2(seed.mul(0.3), 7.7))).toVar();

  // Where the line of sight ends: on a wall, the ceiling, the floor or the back of the room
  const from = vec2(fract(roomU).sub(0.5).mul(w), clamp(fract(at.y.div(size.y)).mul(size.y), 0.06, h.sub(0.06))).toVar();
  const tx = w.mul(0.5).sub(from.x.mul(sign(ray.x))).div(max(abs(ray.x), 1e-4)).toVar();
  const ty = select(ray.y.greaterThan(0), h.sub(from.y), from.y).div(max(abs(ray.y), 1e-4)).toVar(), tz = deep.div(ray.z).toVar();
  const t = min(min(tx, ty), tz).toVar(), p = vec3(from.x.add(ray.x.mul(t)), from.y.add(ray.y.mul(t)), ray.z.mul(t)).toVar();
  const onBack = step(tz, min(tx, ty)).toVar(), flat = step(ty, tx).mul(step(ty, tz)).mul(onBack.oneMinus()).toVar(), onCeiling = flat.mul(step(0, ray.y)).toVar(), onFloor = flat.sub(onCeiling).toVar();
  const fine = smoothstep(0.03, 0.1, pixel).oneMinus().toVar(), coarse = smoothstep(0.12, 0.45, pixel).oneMinus().toVar(); // (small things fade before they are as small as a pixel)
  const block = (v, a, b) => step(a, v).mul(step(v, b));

  const plaster = colourByKind(
    mix(mix(color(0xb8a98c), color(0x8d9aa0), r1), color(0xd2c6b0), r2.mul(0.6)), mix(color(0xd6d5cf), color(0xbfc6c9), r1), mix(color(0xd0b88e), color(0x6e5038), step(0.55, r1)));
  // The back wall of an office is often painted, or dark wood
  const accent = mix(mix(color(0x3f5f78), color(0x7a4a34), step(0.33, r4)), color(0x4d6b52), step(0.66, r4));
  const wall = mix(plaster, accent, onBack.mul(office).mul(step(0.55, r2)).mul(0.8)).toVar();
  const ground = colourByKind(mix(color(0x5a4028), color(0x7d5c3a), r1), mix(color(0x4f555c), color(0x6b6258), r1), mix(color(0x6d5236), color(0x3f3129), r2));
  const seen = mix(mix(wall, ground, onFloor), color(0xdedbd3), onCeiling).toVar(), glow = float(0).toVar();

  // Lamps in the ceiling: a round one at home, rows of panels in an office, spots in a shop
  const panel = block(abs(fract(p.x.div(2.4)).sub(0.5)), 0, 0.3).mul(block(abs(fract(p.z.div(2.1)).sub(0.5)), 0, 0.09));
  const round = smoothstep(0.3, 0.2, length(vec2(p.x, p.z.sub(2.2)))), spot = smoothstep(0.1, 0.06, length(vec2(fract(p.x.div(1.3)).sub(0.5).mul(1.3), fract(p.z.div(1.5)).sub(0.5).mul(1.5))));
  glow.assign(onCeiling.mul(home.mul(round).add(office.mul(panel)).add(shop.mul(spot).mul(1.6))).mul(coarse).mul(2.4));

  If(coarse.greaterThan(0), () => {
    // On the back wall: a door and a picture at home, a door in an office. All around a shop: shelves with goods
    const door = block(abs(p.x.sub(mix(w.mul(-0.3), w.mul(0.3), r1))), 0, 0.45).mul(step(p.y, 2.1)).mul(shop.oneMinus());
    const picture = block(abs(p.x.sub(mix(w.mul(0.25), w.mul(-0.2), r1))), 0, 0.5).mul(block(p.y, 1.3, 2)).mul(home);
    const back = mix(mix(wall, mix(color(0x5a4631), color(0xa9a49a), step(0.5, r2)), door), mix(color(0x2c3a4a), color(0xa06a40), r3), picture).toVar();
    const shelf = p.y.div(0.44), goods = vec2(floor(mix(p.z, p.x, onBack).div(0.17)), floor(shelf).add(id.x.mul(7)).add(onBack.mul(3))), g = hash(goods), g2 = hash(goods.add(5.3));
    const stock = mix(mix(color(0xa5583a), color(0xd9c9a4), step(0.22, g)), mix(color(0x53707e), color(0x65704f), step(0.84, g)), step(0.62, g)).mul(g2.mul(0.5).add(0.6));
    const onShelf = step(fract(shelf), g2.mul(0.6).add(0.25)).mul(step(0.14, g2));
    const rack = mix(color(0x2c241d), mix(color(0x8d7c66), stock, fine), mix(float(0.7), onShelf, fine));
    seen.assign(mix(seen, back, onBack.mul(coarse)));
    seen.assign(mix(seen, rack, shop.mul(flat.oneMinus()).mul(block(p.y, 0.15, 2.6)).mul(step(0.12, r3)).mul(coarse)));

    // Furniture on two upright planes in the room; the nearer one hides the other
    const stand = (z, draw) => {
      const tp = float(z).div(ray.z);
      If(tp.lessThan(t), () => {
        const x = from.x.add(ray.x.mul(tp)).add(r3.mul(9)).toVar(), y = from.y.add(ray.y.mul(tp)).toVar();
        const [cover, paint, shine] = draw(x, y), much = cover.mul(coarse).toVar();
        seen.assign(mix(seen, paint, much)); glow.assign(mix(glow, shine, much)); p.z.assign(mix(p.z, float(z), much)); p.y.assign(mix(p.y, y, much));
        onCeiling.mulAssign(much.oneMinus());
      });
    };
    stand(select(office.greaterThan(0.5), float(4.4), float(2.9)), (x, y) => {
      // A bookcase at home, more desks in an office, a counter in a shop
      const u = fract(x.div(3.1)).mul(3.1);
      const cover = byKind(block(u, 0.3, 1.4).mul(step(y, 1.9)), block(fract(x.div(1.9)), 0.08, 0.92).mul(step(y, 0.74)), block(u, 0.4, 2.7).mul(step(y, 1.05)));
      return [cover, colourByKind(mix(color(0x4a3828), color(0x9b8a70), step(0.5, hash(vec2(floor(u.mul(9)), floor(y.mul(3)))))), color(0xa9a59b), mix(color(0x6b4a30), color(0xc9c2b4), step(0.5, r4))), float(0)];
    });
    stand(select(office.greaterThan(0.5), float(1.6), float(1.1)), (x, y) => {
      // A sofa and a lamp at home; desks with screens in an office; in a shop, goods on stands in the window
      const u = fract(x.div(3.7)).mul(3.7), sofa = block(u, 0.5, 2.3).mul(step(y, 0.8)), pole = block(abs(u.sub(3)), 0, 0.02).mul(step(y, 1.4)), shade = block(abs(u.sub(3)), 0, 0.17).mul(block(y, 1.35, 1.65));
      const d = fract(x.div(1.9)).mul(1.9), desk = block(d, 0.15, 1.75).mul(block(y, 0.68, 0.74)).add(block(d, 0.15, 0.55).mul(step(y, 0.68))), screen = block(abs(d.sub(1)), 0, 0.29).mul(block(y, 0.86, 1.2)), chair = block(abs(d.sub(1.2)), 0, 0.24).mul(block(y, 0.4, 0.98));
      const s = floor(x.div(0.9)), e = fract(x.div(0.9)), tall = hash(vec2(s, r1.mul(17))), plinth = block(e, 0.18, 0.82).mul(step(y, 0.5)), piece = block(abs(e.sub(0.5)), 0, tall.mul(0.18).add(0.1)).mul(block(y, 0.5, tall.mul(0.9).add(0.7)));
      const cover = byKind(max(max(sofa, pole), shade), max(max(min(desk, 1), screen), chair), max(plinth, piece));
      const cloth = mix(mix(color(0x6d5a4a), color(0x4d6472), r2), color(0x8c8375), step(0.7, r3));
      const wares = mix(mix(color(0x9c3b2e), color(0x2f5a6e), step(0.4, tall)), color(0xcdb98f), step(0.75, tall));
      return [cover, colourByKind(mix(cloth, color(0xe9d9b0), shade), mix(mix(color(0x8c8880), color(0x26282c), chair), color(0x1a2430), screen), mix(color(0xd8d2c6), wares, piece)),
        byKind(shade.mul(1.6), screen.mul(0.7).mul(step(0.4, hash(vec2(floor(x.div(1.9)), r4)))), 0)];
    });
  });

  // Daylight fades into the room; a lamp that is on lights all of it, some rooms brighter than others
  const far = smoothstep(0.35, 0.9, pixel.div(size.x)).toVar(), share = dot(now.lit, vec3(home, office, shop)).toVar();
  const lit = mix(step(share.oneMinus(), r3), share, far).toVar(), strong = mix(r4.mul(r4).mul(0.95).add(0.4), 0.75, far);
  const warm = mix(color(0xffc27a), color(0xffe2b8), r1), white = mix(color(0xfff1dc), color(0xe4eeff), r2);
  const lampColour = mix(white, warm, step(warmth.mul(byKind(1.1, 0.35, 1)).oneMinus(), r2)).toVar();
  const corner = min(smoothstep(0, 0.5, w.mul(0.5).sub(abs(p.x))).mul(0.35).add(0.65), smoothstep(0, 0.6, deep.sub(p.z)).mul(0.25).add(0.75));
  const byDay = now.day.mul(p.z.div(2.6).pow(2).add(1).reciprocal()).mul(corner), byLamp = lampColour.mul(now.lamps).mul(lit).mul(strong).mul(shop.mul(0.7).add(1)).toVar();
  const room = seen.mul(byDay.add(byLamp.mul(corner).mul(mix(p.y.div(h).mul(0.35).add(0.65), 0.8, onCeiling)))).add(byLamp.mul(glow)).toVar();

  // Curtains at home, some of them drawn; blinds in an office, let down some of the way; nothing in a shop
  const c1 = hash(cell.add(vec2(seed.mul(0.8), 41.2))).toVar(), c2 = hash(cell.add(vec2(17.9, seed.mul(1.3)))).toVar();
  const drawn = step(0.72, r2).mul(lit).toVar(), side = c1.mul(c1).mul(0.3).add(0.05);
  const curtain = max(drawn, step(win.x, side).add(step(side.oneMinus(), win.x)).min(1)).mul(step(0.25, r1)), blind = step(win.y.oneMinus(), step(0.5, r4).mul(c2.mul(0.35).add(r1.mul(0.55))));
  const cover = mix(home.mul(curtain).add(office.mul(blind)), home.mul(0.3).add(office.mul(0.2)), far).mul(shop.oneMinus());
  const folds = sin(win.x.mul(40).add(c1.mul(6.28))).mul(0.12).mul(home).add(sin(at.y.mul(125)).mul(0.1).mul(office)).mul(fine).add(1);
  const cloth = mix(mix(color(0xcabfa6), color(0x7c8b92), step(0.5, r1)), mix(color(0x9a6a52), color(0xe0dace), step(0.4, r3)), step(0.6, r2));
  const cloths = mix(cloth, color(0xd3d0c8), office).mul(folds);
  return mix(room, cloths.mul(now.day.mul(0.8).add(byLamp.mul(0.42))), cover);
});

// --- The street in the glass -----------------------------------------------------------------------------------------

const CELL = 3, LOW = -10, SPAN = 130; // m per cell, and the heights the map holds (world)
const STEPS = 20; // cells that a reflection is followed over
const { s0: S0, q0: Q0, cols: COLS, rows: ROWS } = lookGrid(CELL, 100); // (100 m: as far as a lamp is looked for behind a building)
const cells = new Uint8Array(COLS * ROWS * 4), map = new THREE.DataTexture(cells, COLS, ROWS);
map.name = 'buildings in the glass';
// The same cells once more, blended by the graphics card: built on or not, for soft edges (builtOn), and the height of the ground
const EARTH = 64; // m from LOW up that the ground's height reaches
const taken = new Uint8Array(COLS * ROWS * 2), outlines = new THREE.DataTexture(taken, COLS, ROWS, THREE.RGFormat);
outlines.minFilter = outlines.magFilter = THREE.LinearFilter;
outlines.name = 'outlines of the buildings';
const TALL = 6; // m over the ground that a building needs to stand in the way of a street lamp

/**
 * Puts the buildings on the map: `list` of { ring, holes, top, colour }, where top(x, z) is the roof's height in the world
 * and colour a THREE.Color. Later ones go over earlier ones where they are higher. ground(x, z): the ground's height
 */
export function mapForGlass(list, ground) {
  const middle = (c, r) => fromStreets(S0 + (c + 0.5) * CELL, Q0 + (r + 0.5) * CELL);
  const turned = (ring) => { const out = []; for (let i = 0; i < ring.length; i += 2) out.push(...toStreets(ring[i], ring[i + 1])); return out; };
  for (const { ring, holes = [], top, colour } of list) {
    const [a, b] = toStreets(ring[0], ring[1]);
    if (a < S0 - 150 || b < Q0 - 150 || a > S0 + COLS * CELL + 150 || b > Q0 + ROWS * CELL + 150) continue;
    eachCellIn(turned(ring), holes.map(turned), S0, Q0, COLS, ROWS, CELL, (c, r) => {
      const i = (r * COLS + c) * 4, [x, z] = middle(c, r);
      const height = Math.max(1, Math.min(255, Math.round((top(x, z) - LOW) / SPAN * 255)));
      if (height < cells[i + 3]) return;
      cells[i] = Math.round(Math.sqrt(colour.r) * 255); cells[i + 1] = Math.round(Math.sqrt(colour.g) * 255); cells[i + 2] = Math.round(Math.sqrt(colour.b) * 255); cells[i + 3] = height;
    });
  }
  for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i++) {
    const foot = ground(...middle(c, r));
    taken[i * 2] = cells[i * 4 + 3] / 255 * SPAN + LOW > foot + TALL ? 255 : 0;
    taken[i * 2 + 1] = Math.max(0, Math.min(255, Math.round((foot - LOW) / EARTH * 255)));
  }
  map.needsUpdate = outlines.needsUpdate = true;
  return { cells, taken, s0: S0, q0: Q0, cols: COLS, rows: ROWS, cell: CELL };
}

const onMap = (xz) => texture(outlines, alongStreets(xz).sub(vec2(S0, Q0)).div(vec2(CELL * COLS, CELL * ROWS))).level(0);
/** Whether a spot is inside a building: 0 to 1, over about 3 m at its walls */
export const builtOn = (xz) => onMap(xz).r;
/** The height of the ground there (world) */
const groundUnder = (xz) => onMap(xz).g.mul(EARTH).add(LOW);

/** What is seen from `start` (world) in the direction `dir`: the sky, the street or, from the setting `least` on, a building */
const streetInGlass = (least) => Fn(([start, dir]) => {
  const foot = groundUnder(start.xz).toVar();
  const u = vec2(...STREETS.u), v = vec2(...STREETS.v), out = vec3(0).toVar(), found = float(0).toVar();
  const run = vec2(dir.xz.dot(u), dir.xz.dot(v)).toVar(); // (metres along the streets for each metre of the way)
  const toGround = select(dir.y.lessThan(-0.01), start.y.sub(foot).div(dir.y.negate().max(0.01)), float(1e4)).toVar();
  if (quality.preset.mirror >= least) If(length(positionWorld.sub(cameraPosition)).lessThan(260), () => {
    const p = alongStreets(start.xz).sub(vec2(S0, Q0)).div(CELL).toVar();
    const inv = max(abs(run), 1e-4).reciprocal().toVar(), way = sign(run).toVar(), cell = floor(p).toVar();
    const next = way.mul(cell.sub(p)).add(way.mul(0.5).add(0.5)).mul(inv).toVar(); // (how far to the next border, in cells, each way)
    Loop({ start: int(0), end: int(STEPS), type: 'int', condition: '<' }, () => {
      const across = step(next.x, next.y).toVar(), gone = min(next.x, next.y).toVar(), y = start.y.add(dir.y.mul(gone).mul(CELL)).toVar();
      cell.addAssign(vec2(across, across.oneMinus()).mul(way)); next.addAssign(vec2(across, across.oneMinus()).mul(inv));
      If(gone.mul(CELL).greaterThan(toGround).or(y.greaterThan(LOW + SPAN)).or(min(cell.x, cell.y).lessThan(0)).or(cell.x.greaterThan(COLS - 1)).or(cell.y.greaterThan(ROWS - 1)), () => { Break(); });
      const read = textureLoad(map, ivec2(cell)).toVar();
      If(read.a.mul(SPAN).add(LOW).greaterThan(y), () => {
        // A wall that faces along one of the streets, with windows of its own
        const spot = p.add(run.mul(gone)).mul(CELL), s = mix(spot.x, spot.y, across), up = y.sub(foot).toVar();
        const facing = u.mul(across.mul(way.x).negate()).add(v.mul(across.oneMinus().mul(way.y).negate()));
        const direct = max(dot(vec3(facing.x, 0, facing.y), now.sunDir), 0).mul(smoothstep(now.shaded, now.shaded.add(18), up)); // (the lower storeys are in the shade of this side)
        const light = now.sky.mul(smoothstep(0, 45, up).mul(0.5).add(0.5)).add(now.sun.mul(direct)).add(vec3(1, 0.86, 0.66).mul(now.street).mul(smoothstep(14, 2, up)));
        const at = vec2(s.div(3.1), up.div(3.6)), n = hash(floor(at).add(read.xy.mul(37))), f = fract(at);
        const sharp = smoothstep(0.35, 1.1, length(positionWorld.sub(cameraPosition)).add(gone.mul(CELL)).mul(1 / 700)).oneMinus();
        const pane = mix(float(0.26), step(0.2, f.x).mul(step(f.x, 0.8)).mul(step(0.28, f.y)).mul(step(f.y, 0.8)), sharp);
        const inPane = now.sky.mul(0.3).mul(n.mul(0.8).add(0.4)).add(mix(vec3(1, 0.72, 0.42), vec3(0.9, 0.93, 1), step(0.6, n.mul(7.3).fract())).mul(now.windows).mul(mix(float(0.3), step(0.66, n), sharp)));
        out.assign(mix(read.rgb.mul(read.rgb).mul(light), inPane, pane));
        found.assign(1);
        Break();
      });
    });
  });
  If(found.lessThan(0.5), () => {
    If(toGround.lessThan(400), () => { out.assign(color(0x6b6a68).mul(now.sky.add(now.sun.mul(0.35)).add(vec3(1, 0.86, 0.66).mul(now.street).mul(0.8)))); })
      .Else(() => { out.assign(sky ? pmremTexture(sky, normalize(vec3(dir.x, max(dir.y, 0.02), dir.z)), float(0.05)).rgb.min(vec3(1.7)) : now.sky); }); // (the glow around a low sun would drown the street)
  });
  return out;
});

/**
 * The light that a pane sends to the camera: `inside` through it, and the street in it. `normal`: the wall's (world);
 * `strength`: what it reflects looked at straight on; `tint`: the colour of coated glass; `bend`: how far this spot of the
 * pane is turned to the side and up
 */
const paneLightOf = (inGlass) => Fn(([inside, normal, strength, tint, bend]) => {
  const view = normalize(cameraPosition.sub(positionWorld)).toVar(), side = vec3(normal.z.negate(), 0, normal.x);
  const n = normalize(normal.add(side.mul(bend.x)).add(vec3(0, 1, 0).mul(bend.y))).toVar(), facing = clamp(dot(view, n), 0, 1).toVar();
  const mirrored = float(strength).add(float(strength).oneMinus().mul(pow(facing.oneMinus(), 5))).toVar();
  const dir = reflect(view.negate(), n).toVar(), out = dir.add(normal.mul(max(float(0.03).sub(dot(dir, normal)), 0))).normalize();
  const start = positionWorld.add(normal.mul(2.6));
  return inside.mul(tint).mul(mirrored.oneMinus()).add(inGlass(start, out).mul(mirrored).mul(mix(vec3(1), tint, 0.4)));
});
// (by `mirror` in js/quality.js: glass towers are where you see it most, a window in a stone wall reflects little)
export const paneLight = { tower: paneLightOf(streetInGlass(1)), wall: paneLightOf(streetInGlass(2)) };
