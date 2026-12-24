// js/atmosphere.js
// The colours of a clear sky, worked out from how air, haze and ozone scatter and swallow sunlight. Only numbers, no
// three.js: js/sky.js puts them into two small pictures whenever the sun or the haze changes, which takes a few
// hundredths of a second, and the shaders look them up.
//
// The method and the values are the usual ones (Hillaire 2020, "A Scalable and Production Ready Sky and Atmosphere
// Rendering Technique"; Bruneton 2017), written from scratch. Distances in km, colours as red, green, blue where
// sunlight above the air is 1, 1, 1.

const GROUND = 6360, TOP = 6460, EYE = 0.1;
// The usual values stand for light of 680, 550 and 440 nm. A screen's red is nearer 611 nm, which ozone swallows most: with
// 680 nm the sky after sunset turns purple instead of blue. These lie in between
const AIR = [0.006, 0.0136, 0.031], AIR_HEIGHT = 8; // scattered per km at sea level, and how fast it thins out
const HAZE = 0.003996, HAZE_LOST = 0.0044, HAZE_HEIGHT = 1.2; // (HAZE_LOST: scattered or swallowed)
const OZONE = [0.0024, 0.00188, 0.0001]; // swallowed per km, 25 km up. It keeps the sky blue after sunset

const airAt = (h) => Math.exp(-h / AIR_HEIGHT), hazeAt = (h) => Math.exp(-h / HAZE_HEIGHT), ozoneAt = (h) => Math.max(0, 1 - Math.abs(h - 25) / 15);

/** How far a ray goes from `r` km from the middle of the earth, `mu` the cosine of its angle with straight up: { far, ground } */
function reach(r, mu) {
  const across = r * r * (1 - mu * mu);
  if (mu < 0 && across < GROUND * GROUND) return { far: -r * mu - Math.sqrt(GROUND * GROUND - across), ground: true };
  return { far: -r * mu + Math.sqrt(TOP * TOP - across), ground: false };
}

/**
 * The sky for one amount of haze. `haze`: 1 a clear day, 0.5 very clear air, 3 a hazy one; `ground`: how much light the
 * ground throws back (0.15 streets and trees, 0.6 snow)
 */
export function createAtmosphere({ haze = 1, ground = 0.15 } = {}) {
  // --- What is left of the sunlight at height h, by the sun's angle ---------------------------------------------------
  const HEIGHTS = 24, ANGLES = 64;
  const through = new Float32Array(HEIGHTS * ANGLES * 3);
  const horizonAt = (h) => -Math.sqrt(1 - (GROUND / (GROUND + h)) ** 2); // (the cosine towards the edge of the earth)
  const heightOf = (i) => (TOP - GROUND) * (i / (HEIGHTS - 1)) ** 2;
  for (let i = 0; i < HEIGHTS; i++) {
    const h = heightOf(i), r = GROUND + h, low = horizonAt(h);
    for (let j = 0; j < ANGLES; j++) {
      const mu = low + (1 - low) * (j / (ANGLES - 1)) ** 2, far = -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + TOP * TOP));
      // (fine steps where the air is thickest: at the start, or where a ray that goes down first comes closest to the ground)
      const lowest = Math.max(0, -r * mu);
      let a = 0, m = 0, o = 0;
      for (const [from, to] of [[lowest, 0], [lowest, far]]) for (let k = 0, before = from; k < 20; k++) {
        const t = from + (to - from) * ((k + 1) / 20) ** 2, mid = (before + t) / 2, d = Math.abs(t - before), up = Math.max(0, Math.sqrt(r * r + mid * mid + 2 * r * mu * mid) - GROUND);
        a += airAt(up) * d; m += hazeAt(up) * d; o += ozoneAt(up) * d; before = t;
      }
      for (let c = 0; c < 3; c++) through[(i * ANGLES + j) * 3 + c] = Math.exp(-(AIR[c] * a + HAZE_LOST * haze * m + OZONE[c] * o));
    }
  }
  /** Writes the sunlight left at height `h` into `out`; `mu`: the cosine of the sun's angle with straight up there */
  function sunlight(h, mu, out) {
    const low = horizonAt(h);
    // (the sun is half a degree wide: it sets over 0.009 of the cosine)
    const seen = Math.min(1, Math.max(0, (mu - low) / 0.009 + 0.5));
    if (!seen) { out[0] = out[1] = out[2] = 0; return; }
    const y = Math.min(HEIGHTS - 1.001, Math.sqrt(Math.max(0, h) / (TOP - GROUND)) * (HEIGHTS - 1)), x = Math.min(ANGLES - 1.001, Math.sqrt(Math.max(0, (mu - low) / (1 - low))) * (ANGLES - 1));
    const i = Math.floor(y), j = Math.floor(x), v = y - i, u = x - j, at = (i * ANGLES + j) * 3, below = at + ANGLES * 3;
    for (let c = 0; c < 3; c++) out[c] = seen * ((through[at + c] * (1 - u) + through[at + 3 + c] * u) * (1 - v) + (through[below + c] * (1 - u) + through[below + 3 + c] * u) * v);
  }

  // --- Light that was scattered more than once, the same in all directions ---------------------------------------------
  const LEVELS = 10, SUNS = 32, RAYS = 24, again = new Float32Array(LEVELS * SUNS * 3), sun = [0, 0, 0];
  const levelOf = (i) => 60 * (i / (LEVELS - 1)) ** 2;
  for (let i = 0; i < LEVELS; i++) for (let j = 0; j < SUNS; j++) {
    const h = levelOf(i), r = GROUND + h, muSun = -0.3 + 1.3 * j / (SUNS - 1), first = [0, 0, 0], passed = [0, 0, 0];
    for (let q = 0; q < RAYS; q++) {
      const mu = 1 - 2 * (q + 0.5) / RAYS, turn = q * 2.399963, wide = Math.sqrt(1 - mu * mu), sunWide = Math.sqrt(1 - muSun * muSun), { far, ground: hits } = reach(r, mu), left = [1, 1, 1], n = 14;
      let before = 0;
      for (let k = 1; k <= n; k++) {
        const t = far * (k / n) ** 2, mid = (before + t) / 2, d = t - before; before = t;
        const x = mid * wide * Math.cos(turn), z = mid * wide * Math.sin(turn), y = r + mid * mu, rr = Math.hypot(x, y, z), up = Math.max(0, rr - GROUND);
        sunlight(up, (x * sunWide + y * muSun) / rr, sun);
        const a = airAt(up), m = hazeAt(up) * haze, o = ozoneAt(up);
        for (let c = 0; c < 3; c++) {
          const scattered = AIR[c] * a + HAZE * m, lost = AIR[c] * a + HAZE_LOST * m + OZONE[c] * o, step = Math.exp(-lost * d), gain = left[c] * scattered * (lost > 1e-9 ? (1 - step) / lost : d);
          first[c] += gain * sun[c] / (4 * Math.PI) / RAYS; passed[c] += gain / RAYS; left[c] *= step;
        }
      }
      if (hits) {
        const x = far * wide * Math.cos(turn), z = far * wide * Math.sin(turn), y = r + far * mu, muHere = (x * sunWide + y * muSun) / Math.hypot(x, y, z);
        sunlight(0, muHere, sun);
        for (let c = 0; c < 3; c++) first[c] += left[c] * ground * Math.max(0, muHere) * sun[c] / Math.PI / RAYS;
      }
    }
    for (let c = 0; c < 3; c++) again[(i * SUNS + j) * 3 + c] = first[c] / (1 - passed[c]);
  }
  function scatteredAgain(h, muSun, out) {
    const y = Math.min(LEVELS - 1.001, Math.sqrt(Math.max(0, h) / 60) * (LEVELS - 1)), x = Math.min(SUNS - 1.001, Math.max(0, (muSun + 0.3) / 1.3 * (SUNS - 1)));
    const i = Math.floor(y), j = Math.floor(x), v = y - i, u = x - j, at = (i * SUNS + j) * 3, below = at + SUNS * 3;
    for (let c = 0; c < 3; c++) out[c] = (again[at + c] * (1 - u) + again[at + 3 + c] * u) * (1 - v) + (again[below + c] * (1 - u) + again[below + 3 + c] * u) * v;
  }

  /**
   * The light of one spot in the sky. `up`: the sine of its height above the horizon, `beside`: the cosine of the angle
   * between it and the sun along the horizon, `sunUp`: the sine of the sun's height. Into `air` goes the finished light of
   * the air, into `mist` that of the haze, still to be multiplied by how much haze throws in that direction (js/sky.js):
   * around the sun that changes too fast for a small picture.
   */
  const more = [0, 0, 0];
  function look(up, beside, sunUp, air, mist, steps = 28) {
    const r = GROUND + EYE, { far } = reach(r, Math.max(0, up)), wide = Math.sqrt(1 - up * up), sunWide = Math.sqrt(1 - sunUp * sunUp), left = [1, 1, 1];
    const toSun = up * sunUp + wide * sunWide * beside, phase = 3 / (16 * Math.PI) * (1 + toSun * toSun);
    air.fill(0); mist.fill(0);
    let before = 0;
    for (let k = 1; k <= steps; k++) {
      const t = far * (k / steps) ** 2, mid = (before + t) / 2, d = t - before; before = t;
      const x = mid * wide, y = r + mid * up, rr = Math.hypot(x, y), h = Math.max(0, rr - GROUND), muSun = (x * beside * sunWide + y * sunUp) / rr;
      sunlight(h, muSun, sun); scatteredAgain(h, muSun, more);
      const a = airAt(h), m = hazeAt(h) * haze, o = ozoneAt(h);
      for (let c = 0; c < 3; c++) {
        const lost = AIR[c] * a + HAZE_LOST * m + OZONE[c] * o, step = Math.exp(-lost * d), kept = left[c] * (lost > 1e-9 ? (1 - step) / lost : d);
        air[c] += kept * (AIR[c] * a * phase * sun[c] + (AIR[c] * a + HAZE * m) * more[c]);
        mist[c] += kept * HAZE * m * sun[c];
        left[c] *= step;
      }
    }
  }

  /**
   * The whole sky for a sun `sunUp` high (sine): { air, mist }, `width` x `height` x RGBA. Across: the angle from the sun
   * along the horizon, 0 to 180 degrees; up: from the horizon to straight up, finer near the horizon (skyPlace).
   */
  function tables(sunUp, width = 48, height = 48) {
    const air = new Float32Array(width * height * 4), mist = new Float32Array(width * height * 4), a = [0, 0, 0], m = [0, 0, 0];
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      look((j / (height - 1)) ** 2, 1 - 2 * (i / (width - 1)) ** 2, sunUp, a, m);
      const at = (j * width + i) * 4;
      for (let c = 0; c < 3; c++) { air[at + c] = a[c]; mist[at + c] = m[c]; }
      air[at + 3] = mist[at + 3] = 1;
    }
    return { air, mist, width, height };
  }

  /** What is left of the sunlight `h` km up when the sun stands `sunUp` high (sine) */
  const sunAt = (sunUp, h = EYE) => { const out = [0, 0, 0]; sunlight(h, sunUp, out); return out; };
  return { tables, sunAt, look };
}

/** Where a spot of the sky is in the tables, 0 to 1 across and up: the inverse of the steps in `tables` */
export const skyPlace = (up, beside) => [Math.sqrt(Math.max(0, (1 - beside) / 2)), Math.sqrt(Math.max(0, up))];

/** How much light haze throws at an angle to the sun (its cosine): most of it straight on. 1 / 4 pi on average */
export const hazeGlow = (toSun, g = 0.76) => 3 / (8 * Math.PI) * ((1 - g * g) * (1 + toSun * toSun)) / ((2 + g * g) * (1 + g * g - 2 * g * toSun) ** 1.5);

/** The average colour of the sky in `tables`: what lies flat gets this much light from it, divided by pi */
export function skyAverage({ air, mist, width, height }, sunUp) {
  const sum = [0, 0, 0]; let all = 0;
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const v = j / (height - 1), up = v * v, turn = (n) => 2 * Math.asin(Math.min(1, Math.max(0, n / (width - 1)))), beside = Math.cos(turn(i));
    const share = up * v * (turn(i + 0.5) - turn(i - 0.5)); // (what lies flat sees it at a slant, times the size of this spot)
    const toSun = up * sunUp + Math.sqrt(1 - up * up) * Math.sqrt(1 - sunUp * sunUp) * beside, glow = Math.min(2, hazeGlow(toSun)), at = (j * width + i) * 4;
    for (let c = 0; c < 3; c++) sum[c] += (air[at + c] + mist[at + c] * glow) * share;
    all += share;
  }
  return sum.map((v) => v / all);
}
