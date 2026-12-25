// World frame for Ottawa. 1 unit = 1 m, x = east, z = south, y = height above FRAME.H0.
// Projection: UTM zone 18N on the WGS84 ellipsoid (EPSG:32618).
const A = 6378137, F = 1 / 298.257223563, K0 = 0.9996, FE = 500000, LON0 = -75;
const N1 = F / (2 - F), N2 = N1 * N1, N3 = N2 * N1, N4 = N3 * N1;
const R = (A / (1 + N1)) * (1 + N2 / 4 + N4 / 64);
const E2 = Math.sqrt(F * (2 - F));
const ALPHA = [N1 / 2 - (2 * N2) / 3 + (5 * N3) / 16, (13 * N2) / 48 - (3 * N3) / 5, (61 * N3) / 240];
const BETA = [N1 / 2 - (2 * N2) / 3 + (37 * N3) / 96, N2 / 48 + N3 / 15, (17 * N3) / 480];
const rad = Math.PI / 180;

export function wgs84ToUtm(lon, lat) {
  const phi = lat * rad, lam = (lon - LON0) * rad, s = Math.sin(phi);
  const t = Math.sinh(Math.atanh(s) - E2 * Math.atanh(E2 * s));
  const xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.hypot(1, t));
  let x = xi, y = eta;
  ALPHA.forEach((a, i) => {
    const k = 2 * (i + 1);
    x += a * Math.sin(k * xi) * Math.cosh(k * eta);
    y += a * Math.cos(k * xi) * Math.sinh(k * eta);
  });
  return { E: FE + K0 * R * y, N: K0 * R * x };
}

export function utmToWgs84(E, N) {
  const x = N / (K0 * R), y = (E - FE) / (K0 * R);
  let xi = x, eta = y;
  BETA.forEach((b, i) => {
    const k = 2 * (i + 1);
    xi -= b * Math.sin(k * x) * Math.cosh(k * y);
    eta -= b * Math.cos(k * x) * Math.sinh(k * y);
  });
  const chi = Math.asin(Math.sin(xi) / Math.cosh(eta));
  let phi = chi; // conformal latitude back to geodetic latitude
  for (let i = 0; i < 6; i++) phi = Math.asin(Math.tanh(Math.atanh(Math.sin(chi)) + E2 * Math.atanh(E2 * Math.sin(phi))));
  return { lon: LON0 + Math.atan2(Math.sinh(eta), Math.cos(xi)) / rad, lat: phi / rad };
}

export const FRAME = {
  name: 'Ottawa · Centre',
  E0: 445776, // Laurier Ave W at Elgin St
  N0: 5029957,
  H0: 41.45, // the lowest ground in the frame (the Ottawa River), CGVD2013
  utm: [444800, 5028900, 446800, 5031300], // [minE, minN, maxE, maxN]: 2.0 x 2.4 km
  wide: [439632, 5024837, 450128, 5033029], // the whole map of the new ride: 10.5 x 8.2 km around the outline in js/ottawa-area.js
  terrainCell: 4
};

export const utmToWorld = (east, north) => ({ x: east - FRAME.E0, z: FRAME.N0 - north });
export const worldToUtm = (x, z) => ({ E: FRAME.E0 + x, N: FRAME.N0 - z });
export const lonLatToWorld = (lon, lat) => { const p = wgs84ToUtm(lon, lat); return utmToWorld(p.E, p.N); };
export const worldToLonLat = (x, z) => { const p = worldToUtm(x, z); return utmToWgs84(p.E, p.N); };

/** The data tools build the whole map (tools/wide.mjs sets this) or the centre alone, the first ride's map */
export const WIDE = globalThis.process?.env?.OTTAWA_MAP === 'wide';
const [MIN_E, MIN_N, MAX_E, MAX_N] = WIDE ? FRAME.wide : FRAME.utm;
// World bounds [minX, minZ, maxX, maxZ]
export const WORLD_BOUNDS = [MIN_E - FRAME.E0, FRAME.N0 - MAX_N, MAX_E - FRAME.E0, FRAME.N0 - MIN_N];
