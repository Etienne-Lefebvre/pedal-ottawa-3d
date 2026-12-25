// Written by tools/build-border.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL): the border between Ottawa and Gatineau, from west to east, as [x, z] in metres.
export const BORDER = [[-6930,3793],[-6786,3643],[-6607,3437],[-6464,3256],[-6281,2999],[-6110,2726],[-5952,2438],[-5837,2198],[-5653,1771],[-5615,1722],[-5530,1644],[-5460,1557],[-5417,1485],[-5352,1333],[-5265,1198],[-5172,1094],[-5065,1003],[-4959,935],[-4878,895],[-4713,838],[-4576,815],[-4401,823],[-4247,815],[-3477,606],[-3257,513],[-3160,522],[-2889,399],[-2811,376],[-2494,203],[-2315,93],[-2233,6],[-2193,8],[-2067,-11],[-1997,-41],[-1930,-83],[-1284,-263],[-1207,-326],[-874,-668],[-745,-1807],[-450,-2473],[-165,-3081],[89,-3516]];

/** Which city a place is in: the border runs down the river, Gatineau lies north of it. */
export function cityAt(x, z) {
  const last = BORDER.length - 1, ring = [...BORDER, [BORDER[last][0], -1e5], [BORDER[0][0], -1e5]]; let north = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < (ring[j][0] - ring[i][0]) * (z - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) north = !north;
  return north ? 'Gatineau' : 'Ottawa';
}
