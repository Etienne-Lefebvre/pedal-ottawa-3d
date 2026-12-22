import { buildParliament } from './landmark-parliament.js';
import { buildChateau } from './landmark-chateau.js';

/** The hand-built landmarks, and the mapped buildings each one stands in for (their plain blocks are not drawn) */
export const LANDMARK_MODELS = [
  // Centre Block, the Peace Tower, the Library of Parliament and the front steps
  { build: buildParliament, buildings: ['w68588665', 'w128127767', 'w128127770', 'w1117689261'] },
  { build: buildChateau, buildings: ['w68588409'] }
];
