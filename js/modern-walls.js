import * as THREE from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, attribute, color, uniform, positionWorld, positionGeometry, normalWorldGeometry, normalGeometry, cameraPosition,
  abs, clamp, dot, floor, fract, fwidth, length, max, min, mix, mod, normalize, pow, reflect, smoothstep, step
} from 'three/tsl';
import { BALCONY } from './balconies.js';
import {
  bumpNormal, canyonSkyAONode, cityUniforms, facadeCell, filteredPulse, hash2D, noise2D, windowLight
} from './tsl-materials.js';
import { photo, photoPlace } from './photo-surfaces.js';
import { OFFICE, SHOP } from './glass.js';

// js/modern-walls.js
// The walls of Ottawa's office and apartment towers of the 1960s and later: concrete, precast panels and smooth brick with
// bands of windows, a grid of deep ones, or ribs, and homes with sliding windows and balconies. The older walls and the
// glass ones are Geneva's (js/tsl-materials.js), and which building has which is in js/wall-colours.js.

const cache = new Map();

/**
 * One storey of one bay is a cell. The window leaves `side` of its width free on either side, `sill` of its height below
 * and `head` above, stands `reveal` metres back in the wall, and has `panes` lights. `spandrel` paints the wall above and
 * below it, `rib` metres is how far the wall between two windows stands out. With `balconies`, the bays that
 * balconyBays() picks have a glass door instead.
 */
export function createModernWallMaterial(opts = {}) {
  const {
    wallColor = 0xbfb7a8, spandrelColor = 0x4c5054, glass = [0x1c2a33, 0x2f2a24],
    windowWidth = 3, floorHeight = 3.7, side = 0.14, sill = 0.26, head = 0.12, reveal = 0.1, panes = 1,
    spandrel = 0, rib = 0, balconies = 0, litProbability = 0.5, warmth = 0.6, seed = 1
  } = opts;
  const key = JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.85 });

  // (uniforms, not constants: all these styles share one shader)
  const appearance = attribute('facadeAppearance', 'vec4');
  // (a little darker than the colour itself: these walls have none of the soot and shade the older ones have)
  const cWall = mix(uniform(new THREE.Color(wallColor)), appearance.xyz, step(0, appearance.x)).mul(0.8);
  const cSpandrel = uniform(new THREE.Color(spandrelColor));
  const cGlassA = uniform(new THREE.Color(glass[0])), cGlassB = uniform(new THREE.Color(glass[1]));
  const uBay = uniform(windowWidth), uFloor = uniform(floorHeight), uReveal = uniform(reveal), uPanes = uniform(panes);
  const uSide = uniform(side), uSill = uniform(sill), uHead = uniform(head), uSpandrel = uniform(spandrel), uRib = uniform(rib);
  const uBalconies = uniform(balconies), uLit = uniform(litProbability), uWarmth = uniform(warmth), uSeed = uniform(seed);
  const cWarmLight = color(0xffe1a6);

  mat.aoNode = canyonSkyAONode();

  const cell = facadeCell(uBay, uFloor, true, BALCONY.pier);
  const { isRoof, uCoord, vCoord, cellId, cellUV, fw, bayWidth, bayIdx, bays, isGroundFloor, lobby, floor0, solid, door, tone, coping, storey } = cell;
  const cGlass = mix(cGlassA, cGlassB, step(0.55, tone));
  const one = float(1);
  // Shop fronts and entrances: glass from the ground up
  const atStreet = max(isGroundFloor, door);
  // The bays with a balcony (the same rule as balconyBays in js/balconies.js)
  const four = mod(bayIdx, 4);
  const balcony = uBalconies.mul(step(0.5, four)).mul(step(four, 2.5)).mul(step(bayIdx, bays.sub(1.5))).mul(one.sub(floor0)).mul(one.sub(solid));

  const x0 = mix(mix(uSide, float(0.05), balcony), float(0.03), atStreet);
  const y0 = mix(mix(uSill, float(0.05), balcony), float(0.03), atStreet);
  const y1 = mix(one.sub(uHead), float(0.8), atStreet);
  const revealX = min(uReveal, 0.4).div(bayWidth).mul(step(0.005, x0)), revealY = min(uReveal, 0.4).div(storey);
  const wall = one.sub(isRoof).mul(one.sub(solid)).mul(one.sub(coping));
  const opening = filteredPulse(cellUV.x, x0, one.sub(x0), fw.x).mul(filteredPulse(cellUV.y, y0, y1, fw.y)).mul(wall);
  const glazing = filteredPulse(cellUV.x, x0.add(revealX), one.sub(x0).sub(revealX), fw.x)
    .mul(filteredPulse(cellUV.y, y0.add(revealY.mul(0.5)), y1.sub(revealY), fw.y)).mul(wall);
  const winUV = clamp(vec2(cellUV.x.sub(x0).div(one.sub(x0.mul(2))), cellUV.y.sub(y0).div(y1.sub(y0))), vec2(0), vec2(1));
  // Frames: around every light, and a rail across tall windows and shop fronts
  const lights = mix(uPanes, float(2), max(balcony, atStreet)), across = winUV.x.mul(lights), lightWidth = bayWidth.mul(one.sub(x0.mul(2))).div(lights);
  const frameX = float(0.032).div(lightWidth), frameY = float(0.04).div(storey.mul(y1.sub(y0)));
  const inLight = filteredPulse(fract(across), frameX, one.sub(frameX), fw.x.mul(lights).div(one.sub(x0.mul(2))))
    .mul(filteredPulse(winUV.y, frameY, one.sub(frameY), fw.y.div(y1.sub(y0))))
    .mul(one.sub(filteredPulse(winUV.y, 0.76, 0.785, fw.y.div(y1.sub(y0))).mul(atStreet)));
  const pane = glazing.mul(inLight);

  // (homes have balconies here, and offices none)
  const { seen: room, near: inPilot } = windowLight({
    facade: cell, winUV, glass: pane, seed: uSeed, warmth: uWarmth, lit: uLit.mul(0.62), kind: mix(max(uBalconies.oneMinus(), door).mul(OFFICE), float(SHOP).sub(lobby), isGroundFloor), // (an office is SHOP - 1)
    strength: float(0.13), tint: vec3(0.8, 0.86, 0.83)
  });
  const shopLit = step(0.24, hash2D(cellId.add(vec2(uSeed, 19.4))));

  const viewDir = normalize(cameraPosition.sub(positionWorld));
  const fresnel = pow(clamp(one.sub(abs(dot(viewDir, normalWorldGeometry))), 0, 1), 2.2);

  mat.colorNode = Fn(() => {
    // The wall: panels as wide as a bay and as high as a storey, each a shade of its own, with streaks where rain runs down
    const near = one.sub(smoothstep(0.3, 0.9, max(fw.x, fw.y)));
    const shade = hash2D(cellId.add(vec2(uSeed, 5.3))).sub(0.5).mul(0.06).mul(near);
    const streaks = noise2D(vec2(uCoord.mul(1.3), vCoord.mul(0.06))).sub(0.5).mul(one.sub(smoothstep(0.4, 1.2, fwidth(uCoord)))).mul(0.12);
    const grain = noise2D(vec2(uCoord, vCoord).mul(6)).sub(0.5).mul(one.sub(smoothstep(0.05, 0.2, fwidth(uCoord)))).mul(0.07).toVar();
    const place = photoPlace(vec2(uCoord, vCoord.negate())); // (around Elgin and Laurier, real concrete)
    If(place.share.greaterThan(0), () => { grain.assign(mix(grain, photo('concrete', place.at, place.dx, place.dy).grain().g.sub(1), place.share)); });
    const jointX = float(0.012).div(bayWidth), jointY = float(0.014).div(storey);
    const joint = max(
      one.sub(filteredPulse(cellUV.x, jointX, one.sub(jointX), fw.x)),
      one.sub(filteredPulse(cellUV.y, jointY, one.sub(jointY), fw.y))
    ).mul(0.4);
    const inBay = filteredPulse(cellUV.x, x0, one.sub(x0), fw.x).mul(one.sub(solid)).mul(one.sub(atStreet));
    const painted = mix(cWall, mix(cSpandrel, cWall, 0.18), inBay.mul(uSpandrel).mul(one.sub(coping)));
    // Over the shop windows, a dark band for the signs
    const fascia = atStreet.mul(step(0.5, cellUV.y)).mul(0.45);
    // Under a balcony little of the sky reaches the wall
    const sheltered = balcony.mul(smoothstep(0.35, 1, cellUV.y).mul(0.4).add(0.12));
    const plain = painted.mul(one.add(shade).add(streaks).add(grain)).mul(one.sub(joint)).mul(one.sub(fascia)).mul(one.sub(sheltered));

    // The sides of the opening: the top one dark, the sill light
    const inTop = smoothstep(y1.sub(revealY).sub(fw.y), y1.sub(revealY).add(fw.y), cellUV.y);
    const inSill = one.sub(smoothstep(y0.add(revealY.mul(0.5)).sub(fw.y), y0.add(revealY.mul(0.5)).add(fw.y), cellUV.y));
    const sides = painted.mul(mix(mix(float(0.66), 0.4, inTop), 1.02, inSill)).mul(one.sub(sheltered));
    const frames = mix(color(0x2b2d2f), color(0x8f9396), step(0.5, fract(tone.mul(7.3)))).mul(0.8);

    // Glass: some of the room behind it, some of the sky in front of it
    const wobble = vec2(hash2D(cellId.add(vec2(uSeed, 3.7))), hash2D(cellId.add(vec2(11.3, uSeed)))).sub(0.5).mul(0.05);
    const mirrored = reflect(viewDir.negate(), normalize(normalWorldGeometry.add(vec3(wobble.x, wobble.y, wobble.x))));
    const up = clamp(mirrored.y.mul(0.8).add(0.3), 0, 1);
    const sky = mix(cityUniforms.uSkyHorizonColor.mul(mix(float(0.55), 1, smoothstep(0.18, 0.42, up))), cityUniforms.uSkyTopColor, up);
    const shelves = one.sub(step(0.78, fract(winUV.y.mul(3))).mul(0.35));
    const shop = cWarmLight.mul(shelves).mul(mix(float(0.05), 0.2, shopLit)).mul(winUV.y.mul(0.7).add(0.4)); // (dark by day; the lamps are in emissiveNode)
    const behind = mix(mix(room.xyz.mul(color(0xb6c6bf)), cGlass, 0.55), mix(cGlass, shop, 0.5), atStreet);
    const shadow = smoothstep(y1.sub(revealY).sub(uReveal.mul(1.3).div(storey)), y1.sub(revealY), cellUV.y).mul(min(uReveal.mul(2.2), 0.6));
    const glassCol = mix(behind, sky, fresnel.mul(0.62).add(0.16).add(atStreet.mul(0.06))).mul(one.sub(max(shadow, sheltered.mul(1.4))));

    const withOpening = mix(plain, sides, opening);
    const withGlass = mix(withOpening, mix(frames, mix(glassCol, vec3(0.015), inPilot), inLight), glazing); // (around the corner the glass is all in emissiveNode)
    const capped = mix(withGlass, mix(cWall, color(0x9a9da0), 0.5).mul(0.8), coping);
    return mix(capped, color(0x5c5a56), isRoof);
  })();

  mat.roughnessNode = mix(float(0.88), 0.09, pane);

  // Ribs, panel edges and openings catch the light; all of it fades before it is as small as a pixel
  mat.normalNode = Fn(() => {
    const fade = one.sub(smoothstep(18, 150, length(positionWorld.sub(cameraPosition)))).mul(one.sub(isRoof)).mul(one.sub(smoothstep(0.03, 0.1, max(fw.x, fw.y))));
    const ramp = fw.mul(2).max(0.012);
    const inX = filteredPulse(cellUV.x, x0, one.sub(x0), ramp.x), inY = filteredPulse(cellUV.y, y0, y1, ramp.y);
    const ribs = one.sub(inX).mul(uRib).mul(one.sub(atStreet)).mul(wall);
    return bumpNormal(ribs.add(one.sub(inX.mul(inY).mul(wall)).mul(0.02)).mul(fade));
  })();

  mat.emissiveNode = Fn(() => {
    const shelves = one.sub(step(0.78, fract(winUV.y.mul(3))).mul(0.32));
    const glow = mix(room.xyz.mul(room.w), cWarmLight.mul(shopLit).mul(shelves).mul(smoothstep(0.3, 1.2, cityUniforms.uInteriorGlow).mul(0.28).add(0.08)).mul(winUV.y.mul(0.9).add(0.35)), atStreet);
    const shaded = one.sub(max(smoothstep(y1.sub(revealY).sub(uReveal.mul(1.3).div(storey)), y1.sub(revealY), cellUV.y).mul(min(uReveal.mul(2.2), 0.6)), balcony.mul(smoothstep(0.35, 1, cellUV.y)).mul(0.4)));
    return mix(glow.mul(one.sub(fresnel.mul(0.7))).mul(cityUniforms.uInteriorGlow).mul(0.72), room.xyz.mul(shaded), inPilot).mul(pane);
  })();

  cache.set(key, mat);
  return mat;
}

/** The balconies of js/balconies.js: a concrete slab with a railing of glass, metal bars or panels, by building */
function createBalconyMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const look = attribute('balconyRailing', 'vec4'), size = attribute('balconySize', 'vec2'), rail = attribute('balconyPart', 'float'); // rail: 1 on the railing, 0 on the slab
  const slab = attribute('balconySlab', 'vec3');
  const glazed = step(1.5, look.w), barred = step(0.5, look.w).mul(step(look.w, 1.5));
  mat.colorNode = Fn(() => {
    const p = positionGeometry, along = mix(p.x.mul(size.x), p.z.mul(size.y), step(0.5, abs(normalGeometry.x)));
    const bar = along.div(0.12), w = fwidth(bar);
    const railingTop = smoothstep(0.93, 0.95, p.y.sub(BALCONY.slab).div(BALCONY.rail - BALCONY.slab));
    // (between the bars you see the shaded wall and the floor behind them: a dark colour stands in for those)
    const bars = mix(slab.mul(0.34), look.xyz, max(filteredPulse(fract(bar), 0.3, 0.7, w), railingTop));
    const glass = mix(mix(look.xyz, cityUniforms.uSkyHorizonColor, 0.12), color(0xa9adb0), railingTop);
    const railing = mix(mix(look.xyz, bars, barred), glass, glazed);
    const under = step(normalGeometry.y, -0.5).mul(0.35);
    return mix(slab.mul(float(1).sub(under)), railing, rail);
  })();
  mat.roughnessNode = mix(float(0.85), 0.12, glazed.mul(rail));
  return mat;
}

// One balcony, a metre wide and a metre deep, against the plane z = 0
function balconyGeometry() {
  const { slab: s, rail: r } = BALCONY, position = [], normal = [], part = [];
  const quad = (points, n, railing) => {
    for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...points[i]); normal.push(...n); part.push(railing); }
  };
  quad([[-0.5, s, 0], [-0.5, s, 1], [0.5, s, 1], [0.5, s, 0]], [0, 1, 0], 0);
  quad([[-0.5, 0, 0], [0.5, 0, 0], [0.5, 0, 1], [-0.5, 0, 1]], [0, -1, 0], 0);
  quad([[-0.5, 0, 1], [0.5, 0, 1], [0.5, s, 1], [-0.5, s, 1]], [0, 0, 1], 0);
  quad([[0.5, 0, 1], [0.5, 0, 0], [0.5, s, 0], [0.5, s, 1]], [1, 0, 0], 0);
  quad([[-0.5, 0, 0], [-0.5, 0, 1], [-0.5, s, 1], [-0.5, s, 0]], [-1, 0, 0], 0);
  quad([[-0.495, s, 0.98], [0.495, s, 0.98], [0.495, r, 0.98], [-0.495, r, 0.98]], [0, 0, 1], 1);
  quad([[0.495, s, 0.98], [0.495, s, 0], [0.495, r, 0], [0.495, r, 0.98]], [1, 0, 0], 1);
  quad([[-0.495, s, 0], [-0.495, s, 0.98], [-0.495, r, 0.98], [-0.495, r, 0]], [-1, 0, 0], 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('balconyPart', new THREE.Float32BufferAttribute(part, 1));
  return geometry;
}

/**
 * All balconies in one mesh, { x, y, z, w, nx, nz, slab, railing, look } each: y is the floor it belongs to, (nx, nz) points away
 * from the wall, `slab` and `railing` are colours and `look` is what the railing is made of (js/balconies.js).
 */
export function createBalconies(items) {
  const geometry = balconyGeometry(), n = items.length, of = (size) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
  const railing = of(4), slab = of(3), size = of(2), mesh = new THREE.InstancedMesh(geometry, createBalconyMaterial(), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  items.forEach((b, i) => {
    mesh.setMatrixAt(i, m.compose(p.set(b.x, b.y - BALCONY.slab, b.z), q.setFromAxisAngle(up, Math.atan2(b.nx, b.nz)), s.set(b.w, 1, BALCONY.depth)));
    railing.setXYZW(i, b.railing.r, b.railing.g, b.railing.b, b.look);
    slab.setXYZ(i, b.slab.r, b.slab.g, b.slab.b);
    size.setXY(i, b.w, BALCONY.depth);
  });
  geometry.setAttribute('balconyRailing', railing);
  geometry.setAttribute('balconySlab', slab);
  geometry.setAttribute('balconySize', size);
  mesh.name = 'Balconies';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
