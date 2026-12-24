import * as THREE from 'three/webgpu';
import { Fn, attribute, color, diffuseColor, faceDirection, float, fwidth, length, materialMetalness, materialRoughness, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, step } from 'three/tsl';
import { snowCover } from './seasons.js';
import { bumpNormal, noise2D } from './tsl-materials.js';

// Snow on the static scenery. Every surface that faces the sky turns white with the season (js/seasons.js snowCover),
// in its own shader: roofs, lawns, walls' tops, branches; nothing is added to the scene. What gets cleared or trodden
// keeps some of its own colour: a material says so with `userData.snow`, one of the kinds below ('none': no snow).

const FRESH = 0xe9eef4, TRODDEN = 0xc9ccd0, SLUSH = 0x9b9c9d;
// [the least and the most of the surface the snow hides once it lies, the size of its patches (m), its colour]
const KINDS = {
  full: { least: 1, most: 1, patch: 3, tint: FRESH },
  walk: { least: 0.45, most: 0.95, patch: 2.6, tint: TRODDEN }, // sidewalks and paths: ploughed, then trodden
  road: { least: 0.1, most: 0.62, patch: 5, tint: SLUSH }, // streets: ploughed and salted
  track: { least: 0.05, most: 0.4, patch: 4, tint: SLUSH } // bike lanes and markings
};

const skyward = (from, to) => smoothstep(from, to, normalWorldGeometry.y.mul(faceDirection));

function coverOf(kind) {
  const { least, most, patch } = KINDS[kind];
  return Fn(() => {
    const p = positionWorld.xz;
    const patches = noise2D(p.div(patch)).mul(0.65).add(noise2D(p.div(patch * 0.23)).mul(0.35));
    // the first snow lies in patches, and the last
    const lies = smoothstep(patches.mul(0.75), patches.mul(0.75).add(0.25), snowCover);
    return lies.mul(least === most ? float(most) : mix(float(least), float(most), smoothstep(0.35, 0.68, patches))).mul(skyward(0.45, 0.8));
  })();
}

// The trees (js/tsl-materials.js createTreeMaterial): white along the tops of the boughs, laden needles, frosted twigs
function coverOfTrees() {
  const leaf = attribute('aTree', 'vec4').x, evergreen = step(attribute('aTreePheno', 'vec4').w, -0.5);
  const up = normalWorldGeometry.y;
  return snowCover.mul(mix(smoothstep(0.1, 0.6, up).mul(0.92), mix(float(0.22), smoothstep(-0.2, 0.85, up).mul(0.7), evergreen), leaf));
}

// A soft surface over the joints and grain of the ground beneath, trodden or drifted
export const snowNormal = Fn(() => {
  const p = positionWorld.xz, near = smoothstep(0.12, 0.02, length(fwidth(p)));
  return bumpNormal(noise2D(p.mul(0.8)).mul(0.05).add(noise2D(p.mul(5.5)).mul(0.012).mul(near)));
})();

function setupDiffuseColorWithSnow(builder) {
  THREE.NodeMaterial.prototype.setupDiffuseColor.call(this, builder);
  const { cover, tint } = this.userData.snowLaid;
  diffuseColor.rgb.assign(mix(diffuseColor.rgb, tint, cover));
}

function laySnowOn(material) {
  const kind = material.userData.snow ?? 'full';
  if (material.userData.snowLaid || kind === 'none' || !material.isMeshStandardNodeMaterial || (material.transparent && !material.userData.snow)) return false;
  const cover = kind === 'trees' ? coverOfTrees() : coverOf(kind);
  material.userData.snowLaid = { cover, tint: color(kind === 'trees' ? FRESH : KINDS[kind].tint) };
  // (over the finished base colour, after the vertex and instance colours that three.js multiplies in)
  material.setupDiffuseColor = setupDiffuseColorWithSnow;
  material.roughnessNode = mix(material.roughnessNode ?? materialRoughness, float(0.88), cover);
  material.metalnessNode = float(material.metalnessNode ?? materialMetalness).mul(cover.oneMinus());
  if (material.normalNode && kind !== 'trees') material.normalNode = normalize(mix(material.normalNode, snowNormal, cover));
  return true;
}

/** Let it snow on everything static under `root` (before its first frame: this changes the shaders) */
export function laySnow(root) {
  let count = 0;
  root.traverse((object) => {
    if (!object.isMesh || !object.geometry?.attributes.normal) return;
    for (const material of [object.material].flat()) if (material && laySnowOn(material)) count++;
  });
  return count;
}
