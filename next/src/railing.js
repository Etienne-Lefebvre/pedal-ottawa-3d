// The railings of bridges, after photographs: what fills them between their posts is drawn on one flat sheet (uv: metres along and up), because thousands of bars would cost too much. What is thinner than a pixel becomes a veil.
import * as THREE from 'three';
/** What each kind shows, as a cover between 0 and 1. H is the sheet's height */
const FILL = {
  lattice: 'k = crossing(vC.x, vC.y, .17, .17, .02);',                                             // Laurier Avenue Bridge: slanted bars, crossed
  cables: 'k = thin(vC.y, .105, .007);',                                                        // Chief William Commanda Bridge: steel cables
  mesh: 'k = crossing(vC.x, vC.y, .06, .06, .006);',
  crossed: 'k = max(thin(vC.x, .125, .016), crossing(vC.x, vC.y, 1.25, H, .035));',               // Lemieux Island: upright bars and a large cross in every panel
  panels: 'k = max(thin(vC.x + .06, .12, .022), max(band(vC.y - H * .2, .03), max(band(vC.y - H * .8, .03), ring(vC, 1.4, H * .28))));', // Portage Bridge: ornamental panels
  balusters: 'float q = abs(fract(vC.x / .26) - .5) * .26, v = vC.y / H, w = .05 + .035 * sin(clamp(v * 1.25, 0., 1.) * 3.1416) + step(.9, v) * .03 + step(v, .08) * .03, f = fwidth(vC.x); k = mix(smoothstep(w + f * .6, w - f * .6, q), .55, smoothstep(.08, .25, f)); diffuseColor.rgb *= 1. - .55 * smoothstep(.0, w, q);', // Cummings Bridge
};
export const KINDS = Object.keys(FILL);
const made = new Map();
export function railing(kind, colour, H) {
  const key = [kind, colour, H].join(); if (made.has(key)) return made.get(key); const stone = kind === 'balusters', m = new THREE.MeshStandardMaterial({ color: colour, roughness: stone ? .9 : .5, metalness: stone ? 0 : .3, side: THREE.DoubleSide, transparent: true, depthWrite: stone });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vC; const float H = ${H.toFixed(3)};
      float thin(float x, float every, float w) { float d = abs(fract(x / every) - .5) * every, f = fwidth(x), b = max(w, f); return smoothstep(b * .5 + f * .6, b * .5 - f * .6, d) * w / min(b, max(every, w)); }
      float band(float y, float w) { float f = fwidth(y), b = max(w, f); return smoothstep(b * .5 + f * .6, b * .5 - f * .6, abs(y)) * w / b; }
      float crossing(float x, float y, float ex, float ey, float w) { float s = ex / ey, t = w * sqrt(1. + s * s), a = thin(x + y * s, ex, t), b = thin(x - y * s, ex, t); return 1. - (1. - a) * (1. - b); }
      float ring(vec2 p, float every, float r) { return band(length(vec2((fract(p.x / every) - .5) * every, p.y - H * .5)) - r, .03); }`).replace('#include <color_fragment>', `#include <color_fragment>\n float k = 0.; ${FILL[kind]} diffuseColor.a *= clamp(k, 0., 1.); if (diffuseColor.a < ${stone ? '.35' : '.01'}) discard;`); };
  m.customProgramCacheKey = () => 'railing:' + kind + H; m.name = 'railing ' + kind; made.set(key, m); return m;
}
