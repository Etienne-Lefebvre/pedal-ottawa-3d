import { buildParliament } from './landmark-parliament.js';
import { buildEastBlock } from './landmark-east-block.js';
import { buildWestBlock } from './landmark-west-block.js';
import { buildMemorial, buildTomb } from './landmark-memorial.js';
import { buildChateau } from './landmark-chateau.js';
import { buildTerrace } from './landmark-terrace.js';
import { buildArtsCentre } from './landmark-arts-centre.js';
import { buildLocks } from './landmark-locks.js';
import { buildCityHall } from './landmark-city-hall.js';
import { buildCityHallBridge, buildNormalSchool } from './landmark-normal-school.js';

/** The hand-built landmarks, and the mapped buildings each one stands in for (their plain blocks are not drawn; those
 *  under `open` can be entered, the model says where they are solid) */
export const LANDMARK_MODELS = [
  // Centre Block, the Peace Tower, the Library of Parliament and the front steps
  { build: buildParliament, buildings: ['w68588665', 'w128127767', 'w128127770', 'w1117689261'] },
  { build: buildEastBlock, buildings: ['r2187815'] },
  { build: buildWestBlock, buildings: ['w68588556'] },
  { build: buildMemorial, buildings: ['w948187547'] },
  { build: buildTomb, buildings: [] },
  { build: buildChateau, buildings: ['w68588409'] },
  // (with the glass pavilion of 1 Wellington Street)
  { build: buildTerrace, buildings: [], open: ['w171724837'] },
  { build: buildArtsCentre, buildings: ['w68588621'] },
  { build: buildLocks, buildings: [] },
  { build: buildCityHall, buildings: ['w68588664'] },
  { build: buildNormalSchool, buildings: ['w68588510'] },
  { build: buildCityHallBridge, buildings: [] }
];
