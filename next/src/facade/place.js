// What a wall is made of, by the map's numbers, and roughly when a building went up. The ages are a guess for the styles to work with: no data has them.
import { hash } from '../data.js';
export const MATS = ['stock', 'red', 'stucco', 'stone', 'glass', 'concrete', 'old', 'metal'];
export function era(mat, h, area, seed) {
  const r = hash(seed, 73); if (mat === 4 || mat === 7) return 'modern'; if (mat === 5) return r < .7 ? 'postwar' : 'modern'; if (mat === 3) return h > 17 ? (r < .5 ? 'edwardian' : 'interwar') : r < .6 ? 'victorian' : 'edwardian';
  return h > 18 || area > 900 ? (r < .35 ? 'edwardian' : r < .6 ? 'interwar' : 'postwar') : r < .6 ? 'victorian' : r < .85 ? 'edwardian' : 'interwar';
}
