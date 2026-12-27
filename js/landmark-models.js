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
import { buildGallery, buildHundredFootLine, buildMaman } from './landmark-national-gallery.js';
import { buildHistoryMuseum } from './landmark-museum-history.js';
import { buildSupremeCourt } from './landmark-supreme-court.js';
import { buildNatureMuseum } from './landmark-museum-nature.js';
import { buildWarMuseum } from './landmark-war-museum.js';
import { buildTabaret } from './landmark-tabaret.js';
import { buildSenate } from './landmark-senate.js';
import { buildRogersCentre } from './landmark-rogers-centre.js';
import { buildAberdeen } from './landmark-aberdeen.js';
import { buildSouthStand } from './landmark-south-stand.js';
import { buildNorthStand } from './landmark-north-stand.js';
import { buildMint } from './landmark-mint.js';
import { buildObservatory } from './landmark-observatory.js';
import { buildChinatownArch } from './landmark-chinatown.js';
import { buildRideauHall } from './landmark-rideau-hall.js';
import { buildStation } from './landmark-station.js';
import { buildUnderpass } from './landmark-uottawa.js';
import { buildUOttawaStation } from './landmark-uottawa-station.js';
import { buildCorktown } from './landmark-corktown.js';
import { buildBayview, buildCarleton, buildCorsoItalia, buildDowsLakeStation, buildHurdman, buildLees, buildPimisi, buildTremblay, buildTunneys } from './landmark-stations.js';
import { buildUsEmbassy } from './landmark-us-embassy.js';
import { buildDowsLake } from './landmark-dows-lake.js';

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

/** The same beyond the first ride's small map, for the new ride alone (heights checked in tests/more-landmarks.test.mjs) */
export const MORE_LANDMARKS = [
  { build: buildGallery, buildings: ['w39036376'] },
  { build: buildMaman, buildings: [] },
  { build: buildHundredFootLine, buildings: [] },
  { build: buildHistoryMuseum, buildings: ['w68588595', 'w68588601'] },
  // (with the terraces at its corners, which are mapped as buildings of their own)
  { build: buildSupremeCourt, buildings: ['r2894646', 'w953823792', 'w953823793'] },
  { build: buildNatureMuseum, buildings: ['w222839600'] },
  { build: buildWarMuseum, buildings: ['w103438401'] },
  { build: buildTabaret, buildings: ['w68665449'] },
  { build: buildSenate, buildings: ['w68588701'] },
  { build: buildRogersCentre, buildings: ['w264535169'] },
  { build: buildAberdeen, buildings: ['w68586146'] },
  { build: buildSouthStand, buildings: ['w352063024'] },
  { build: buildNorthStand, buildings: ['w163034507'] },
  { build: buildUsEmbassy, buildings: ['w264388274'] },
  { build: buildStation, buildings: ['w110560917'] },
  // (the tunnel and the winding ramp below the station: js/underpass.js)
  { build: buildUnderpass, buildings: [] },
  { build: buildUOttawaStation, buildings: [], open: ['w415389923'] },
  { build: buildCorktown, buildings: [] },
  // the O-Train's other stations above the ground
  { build: buildPimisi, buildings: [], open: ['w9933590', 'w668486968'] },
  { build: buildBayview, buildings: [], open: ['w668491621', 'w668491623', 'w1267718231', 'w1270365185'] },
  { build: buildTunneys, buildings: [], open: ['r21864577'] },
  { build: buildLees, buildings: [], open: ['w407674267', 'w482314670'] },
  { build: buildHurdman, buildings: [], open: ['w637672996'] },
  { build: buildTremblay, buildings: [], open: ['w407674239'] },
  { build: buildDowsLakeStation, buildings: [], open: ['w258068928', 'w521708775'] },
  { build: buildCarleton, buildings: [], open: ['w574515790', 'w574515791'] },
  { build: buildCorsoItalia, buildings: [], open: ['w1267721874'] },
  { build: buildDowsLake, buildings: ['w68660933'] },
  // (the gate alone: it stands before the plain building)
  { build: buildMint, buildings: [] },
  // (the front with its porch: it stands before the plain building)
  { build: buildRideauHall, buildings: [] },
  // (across Somerset Street: a new thing of its own)
  { build: buildChinatownArch, buildings: [] },
  // (drum, dome and stair tower: they stand on the plain building, whose parts are in js/newer-buildings.js)
  { build: buildObservatory, buildings: [] }
];
