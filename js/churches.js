import { WINDOW, outward } from './landmark-kit.js';

// The churches: walls of stone or brick, arched windows between buttresses, and the towers and spires.
//
// Data: the outlines are OpenStreetMap's and the shapes of the naves and aisles the federal survey's, as for every other
// building (tools/shape-buildings.mjs). The towers are measured in that survey, their width at every height; the tips
// come from the City's 3D buildings, which have the highest point. What the walls are made of was looked up where it says
// so (`known`). Windows, doors, buttresses, crosses and the colours of the roofs are assumptions.

const GREY = { color: [0.3, 0.292, 0.268], data: [0.3, 0.62, 0.05, 0.1], trim: [0.44, 0.43, 0.4] }; // Gloucester limestone
const NEPEAN = { color: [0.34, 0.288, 0.215], data: [0.28, 0.6, 0.05, 0.05], trim: [0.48, 0.44, 0.36] };
const DARK = { color: [0.1, 0.085, 0.063], data: [0.28, 0.6, 0.05, 0.05], trim: [0.2, 0.178, 0.143] }; // Nepean stone, darkened by a century
const RED = { color: [0.185, 0.066, 0.045], data: [0.076, 0.22, 0.04, 0.45], trim: [0.42, 0.38, 0.31] };
const BUFF = { color: [0.42, 0.33, 0.22], data: [0.3, 0.62, 0.05, 0.3], trim: [0.52, 0.45, 0.34] };
const { POINTED, ROUND, RECT, LOUVRE, DOOR, ROSE } = WINDOW;
const SLATE = '#4b5056', PALE = '#8b9093';

// Towers: at: its centre, turn: the direction of its u axis (radians, x towards z), u and v: its sides from there, top:
// the height its walls end at above the ground, then `spire` (its point; sides 8 or 4), `tip` (the cross), or
// battlements, with a pinnacle on every corner unless `pinnacles` is false; `bends`: [height, share of the width] where a spire isn't straight.
export const CHURCHES = {
  // First Baptist, Laurier at Elgin (OpenStreetMap: grey stone; its green spire: tools/data/landmark-photos.md)
  w68588391: { walls: GREY, arch: POINTED, buttress: true, known: true, towers: [{ at: [-5.6, 20.2], turn: -0.5292, u: [-2.7, 3.1], v: [-2.8, 2.9], top: 23.5, spire: 45.2, tip: 47.7, copper: true }] },
  // St. Theresa, Cartier at Somerset: Romanesque Revival, 1933
  w68588402: { walls: GREY, arch: ROUND, towers: [{ at: [369.8, 239.4], turn: -0.5372, u: [-3.7, 2.7], v: [-3.6, 2.7], top: 17.6, spire: 23.3, sides: 4 }] },
  // Knox Presbyterian, Elgin at Lisgar: Nepean stone, 1932
  w68588519: { walls: DARK, arch: POINTED, buttress: true, known: true, towers: [{ at: [144.7, 216.3], turn: -0.5265, u: [-3.7, 4.1], v: [-4.6, 4.7], top: 23.2, pinnacles: false }] },
  // The church at Elgin and Lewis: grey rubble stone under a steep dark roof (seen on a photograph)
  w257710773: { walls: { ...GREY, color: [0.16, 0.158, 0.15] }, arch: POINTED, roof: '#46484b', known: true, towers: [] },
  // St. Peter and St. Paul's, Metcalfe at Gloucester
  w68588614: { walls: GREY, arch: POINTED, buttress: true, towers: [{ at: [-137.7, 155.9], turn: -0.5269, u: [-2.6, 4.4], v: [-3.4, 3.6], top: 24.4 }] },
  // Carleton Dominion-Chalmers Centre, O'Connor at Cooper (OpenStreetMap: beige stone)
  w68588634: { walls: BUFF, arch: ROUND, known: true, towers: [{ at: [-164.3, 455.9], turn: -0.5355, u: [-2.4, 3.1], v: [-3.1, 2.3], top: 20.8, spire: 24.3, sides: 4 }] },
  // Notre-Dame Cathedral Basilica (its parts, spires included, are modelled in OpenStreetMap)
  w68588635: { walls: GREY, arch: POINTED, buttress: true, roof: PALE, towers: [] },
  // St. Andrew's Presbyterian, Wellington at Kent: Gothic Revival, 1874
  w68588638: { walls: GREY, arch: POINTED, buttress: true, towers: [{ at: [-857, 35.3], turn: -0.5559, u: [-3.3, 3.3], v: [-3.5, 3.3], top: 22, spire: 47.5, tip: 50.8 }] },
  // Ottawa Chinese-Canadian Heritage Centre
  w68588675: { walls: RED, arch: POINTED, buttress: true, towers: [{ at: [-258, 999.6], turn: -0.5224, u: [-2.8, 2.8], v: [-3.4, 3.1], top: 18 }] },
  // The former St. Brigid's: rusticated Gloucester limestone, Romanesque Revival, two unequal towers, the taller one
  // under a kind of bishop's mitre
  w68588704: {
    walls: GREY, arch: ROUND, known: true, towers: [
      { at: [201.1, -1169.8], turn: -0.5123, u: [-5.9, 1.1], v: [-0.2, 6.8], top: 31.5, spire: 47.6, tip: 49.2, bends: [[37, 0.8], [43, 0.52]] },
      { at: [201.1, -1169.8], turn: -0.5123, u: [-21.6, -16.2], v: [-0.2, 5.2], top: 21.3, spire: 31.6, tip: 32.8, bends: [[25, 0.78]] }]
  },
  // Sacré-Coeur, rebuilt plainer after the fire of 1978
  w68665279: { walls: RED, arch: RECT, towers: [] },
  // St. Alban's, Daly at King Edward: courses of rubble limestone, 1867
  w68665459: { walls: GREY, arch: POINTED, buttress: true, known: true, towers: [] },
  // St. Joseph's, Laurier at Cumberland: Neo-Gothic, after the fire of 1930. (Its highest point is over one corner.)
  w68665520: { walls: GREY, arch: POINTED, buttress: true, towers: [{ at: [631.3, -486.9], turn: -0.5326, u: [-4.1, 4.1], v: [-2.9, 5.2], top: 32.4, turret: 38.3 }] },
  // St. Paul Lutheran, Wilbrod at King Edward
  w87372325: { walls: GREY, arch: POINTED, buttress: true, towers: [{ at: [730.3, -556.9], turn: -0.5293, u: [-2.6, 2.4], v: [-2.6, 2.4], top: 15.6, spire: 31, tip: 33 }] },
  // First Church of Christ, Scientist, Metcalfe: Neoclassical, 1914
  w131639146: { walls: BUFF, arch: ROUND, towers: [] },
  // St. Barnabas, James at Kent: Byzantine and Romanesque, 1931
  w242719863: { walls: RED, arch: ROUND, towers: [] },
  // St. John the Evangelist, Somerset at Elgin: red brick, 1890 (its battlements: photographs; the survey rounds them off)
  w257697210: { walls: RED, arch: POINTED, buttress: true, known: true, towers: [{ at: [230.4, 361.1], turn: -0.5284, u: [-3.5, 2.7], v: [-2.8, 3.4], top: 17, pinnacles: false }] },
  // St. Patrick's Basilica, Kent at Nepean: Gothic Revival, a central tower with a copper spire
  w313341879: { walls: GREY, arch: POINTED, buttress: true, towers: [{ at: [-596.1, 482.6], turn: -0.5353, u: [-4, 4], v: [-3.6, 4.3], top: 27, spire: 54, tip: 56, copper: true }] },
  // Église Unie St-Marc, once St. Paul's-Eastern United, Daly at Cumberland: stone, Romanesque
  w485206961: { walls: GREY, arch: ROUND, known: true, towers: [{ at: [536.6, -624.7], turn: -0.4748, u: [-2, 3.2], v: [1.1, 6.1], top: 15.4, spire: 19, sides: 4 }] },
  // Kingdom Hall of Jehovah's Witnesses and the Chinese Bible Church
  w305170193: { walls: RED, arch: RECT, towers: [] },
  w167484409: { walls: RED, arch: RECT, towers: [] }
};
const PLAIN = { walls: RED, arch: POINTED, towers: [] };

export const isChurch = (building) => /^(church|cathedral)$/.test(building.kind);
export const churchLook = (building) => { const look = CHURCHES[building.id] ?? PLAIN; return { roof: SLATE, ...look }; };

const at = ({ at: [x, z], turn }, u, v) => [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)];
/** The four corners of a tower in the world, or of a square `by` metres wider all round */
export const towerCorners = (t, by = 0) => outward([[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => at(t, t.u[i] + (i ? by : -by), t.v[j] + (j ? by : -by))));
const inTower = (t, x, z, by = 0) => { const dx = x - t.at[0], dz = z - t.at[1], u = dx * Math.cos(t.turn) + dz * Math.sin(t.turn), v = -dx * Math.sin(t.turn) + dz * Math.cos(t.turn); return u > t.u[0] - by && u < t.u[1] + by && v > t.v[0] - by && v < t.v[1] + by; };

/** The parts of a church without the ones the survey made of its towers */
export const besideTowers = (parts, { towers }) => parts.filter(({ r }) => {
  const corners = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
  return !towers.some((t) => corners.every(([x, z]) => inTower(t, x, z, 1.6)));
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Draws a church into a LandmarkModel in world coordinates. pieces: its walls (piecesOf in js/building-shapes.js), each with
 * `ground` (its lowest point) and `floor` (where its ground floor starts) if it stands on the ground; lift: from the
 * parts' heights to the world's; floor: the church's own.
 */
export function buildChurch(m, look, pieces, { lift, floor }) {
  const { walls, arch, buttress, towers } = look;
  m.style.stone = { color: walls.color, data: walls.data };
  m.style.trim = walls.trim;
  const gable = (p) => { const low = Math.min(p.top[0][1], p.top[p.top.length - 1][1]); return Math.max(...p.top.filter(([t]) => t > 0.2 && t < 0.8).map(([, y]) => y), low) - low; };
  // The main door: in the tower towards a street, else in the widest gable or wall there
  const streets = pieces.filter((p) => p.road && p.length > 4), beside = (p) => Math.min(...towers.map((t) => { const [x, z] = at(t, (t.u[0] + t.u[1]) / 2, (t.v[0] + t.v[1]) / 2); return Math.hypot(p.x - x, p.z - z); }), 99);
  const worth = (p) => (gable(p) > 1.5 ? 25 : 0) + Math.min(p.length, 16) - p.road.distance + (beside(p) < 6 ? 45 : beside(p) < 14 ? 30 : 0);
  const front = streets.sort((p, q) => worth(q) - worth(p))[0], doorTower = front && towers.find((t) => inTower(t, front.x, front.z, 2.5));

  for (const p of pieces) {
    const A = [p.b.x, p.b.z], B = [p.a.x, p.a.z], steps = p.ground === undefined && p.from > 0.3 && p.from < 2.6, onGround = p.ground !== undefined || steps, foot = p.ground !== undefined ? p.floor : lift + p.from, y0 = p.ground !== undefined ? p.ground - 0.4 : foot;
    // (LandmarkModel's walls go from left to right as seen from outside, the pieces the other way)
    const ends = p.top.map(([t, y]) => [1 - t, lift + y]).reverse(), low = Math.min(...ends.map(([, y]) => y)), H = low - foot, L = p.length;
    const on = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], peak = gable(p), n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L];
    const window = (t, y, w, h, style, o) => { const [x, z] = on(t); m.window(x, z, n[0], n[1], y, w, h, style, o); };
    const hidden = (t) => { const [x, z] = on(t); return towers.some((q) => inTower(q, x, z, 0.4)); };
    if (low > y0) m.wall(A, B, y0, low);
    for (let i = 0; i + 1 < ends.length; i++) {
      const [[t0, h0], [t1, h1]] = [ends[i], ends[i + 1]], [P, Q] = [on(t0), on(t1)];
      m.quad('stone', [P[0], low, P[1]], [Q[0], low, Q[1]], [Q[0], h1, Q[1]], [P[0], h0, P[1]]);
    }
    if (p.plain || L < 2.2) continue;
    if (!onGround && p.from > 14 && L < 8.5 && H > 4.4) { // the top of a tower: the belfry
      for (const t of L > 3.4 ? [0.3, 0.7] : [0.5]) window(t, foot + H * 0.14, Math.min(L * 0.27, 1.6), H * 0.72, LOUVRE, { lights: 1 });
      continue;
    }
    if (!onGround) { // the clerestory, above the aisles' roofs
      if (H > 1.7 && L > 4) { const h = Math.min(H * 0.62, 3), k = Math.max(1, Math.round(L / 3.8)); for (let i = 0; i < k; i++) if (!hidden((i + 0.5) / k)) window((i + 0.5) / k, foot + (H - h) * 0.55, clamp(h * 0.5, 0.7, 1.5), h, arch, { lights: 1 }); }
      if (peak > 3 && L > 6) window(0.5, foot + H * 0.4, clamp(L * 0.24, 1.2, 3.2), clamp(L * 0.24, 1.2, 3.2), ROSE, { lights: 1 });
      continue;
    }
    const isFront = steps || (p === front && !doorTower);
    if (H > 13 && L < 9.5 && peak < 1.5) { // a tower, or a tall front between two
      // (steps lead up to doors)
      const door = steps || front && (p === front || (p.nx * front.nx + p.nz * front.nz > 0.95 && Math.hypot(p.x - front.x, p.z - front.z) < 13)), w = Math.min(L * 0.3, 2.6), up = door ? 5.4 : 2.4;
      if (door) window(0.5, foot, clamp(L * 0.36, 1.7, 2.8), clamp(L * 0.55, 3, 4.4), DOOR, { lights: 1 });
      window(0.5, foot + up, w, clamp(H * 0.3, 3, 8), arch, { lights: w > 1.6 ? 2 : 1 });
      if (H - up > H * 0.3 + 7) for (const t of [0.32, 0.68]) window(t, low - 5.2, Math.min(L * 0.2, 1.3), 4, arch, { lights: 1 });
      if (buttress && L > 4) for (const t of [0.4 / L, 1 - 0.4 / L]) { const [x, z] = on(t); m.box(x + n[0] * 0.25, z + n[1] * 0.25, 0.45, 0.35, y0, low - 1.5, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]), top: { color: walls.trim } }); }
      continue;
    }
    if (peak > 1.5 && L > 6 && H > 2) {
      // A gable: one great window up into it, over the doors if this is the front
      const above = isFront ? 4.3 : clamp(H * 0.3, 1.6, 3), w = clamp(L * 0.27, 1.5, 4.6), h = clamp(H + peak * 0.45 - above, 2, w * 2);
      if (arch === ROUND && H + peak > 11) window(0.5, foot + H + peak * 0.1, w, w, ROSE, { lights: 1 });
      else if (arch !== RECT) window(0.5, foot + above, w, h, arch, { lights: w > 2.6 ? 3 : 2 });
      if (L > 11) for (const t of [0.17, 0.83]) if (!hidden(t)) window(t, foot + above, 1.15, clamp(H * 0.55, 1.6, 4.5), arch, { lights: 1 });
      if (isFront) for (const t of L > 15 ? [0.24, 0.5, 0.76] : [0.5]) if (!hidden(t)) window(t, foot, t === 0.5 ? 2.6 : 1.8, t === 0.5 ? 3.9 : 3.1, DOOR, { lights: 1 });
      if (buttress) for (const t of [0.35 / L, 1 - 0.35 / L]) if (!hidden(t)) m.box(...on(t), 0.5, 0.75, y0, foot + H * 0.85, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]) });
      continue;
    }
    if (H < 2.6) continue;
    // A side wall: a tall window in every bay, buttresses between them
    const h = clamp(H * (arch === RECT ? 0.5 : 0.58), 1.4, 7.2), w = clamp(h * 0.36, 0.8, 1.9), k = Math.max(1, Math.round((L - 0.8) / clamp(w * 2.5, 2.6, 4.8))), sill = foot + clamp(H * 0.24, 0.9, 2.6);
    for (let i = 0; i < k; i++) {
      const t = (i + 0.5) / k;
      if (hidden(t)) continue;
      if (isFront && i === k >> 1) window(t, foot, Math.min(2.2, (L / k) * 0.8), Math.min(3.4, H * 0.8), DOOR, { lights: 1 });
      else window(t, sill, Math.min(w, (L / k) * 0.75), h, arch, { lights: w > 1.4 ? 2 : 1 });
    }
    if (buttress && L > 8) for (let i = 0; i <= k; i++) {
      const t = clamp(i / k, 0.4 / L, 1 - 0.4 / L), [x, z] = on(t), rot = Math.atan2(B[1] - A[1], B[0] - A[0]);
      if (hidden(t)) continue;
      m.box(x + n[0] * 0.35, z + n[1] * 0.35, 0.36, 0.38, y0, foot + H * 0.5, { rot, top: { color: walls.trim } });
      m.box(x + n[0] * 0.2, z + n[1] * 0.2, 0.34, 0.24, foot + H * 0.5, foot + H * 0.82, { rot, top: { color: walls.trim } });
    }
  }

  for (const t of towers) drawTower(m, t, look, { ground: Math.min(...pieces.map((p) => p.ground ?? Infinity)), floor, lift, door: t === doorTower ? front : null });
}

function drawTower(m, t, { walls, arch, roof }, { ground, floor, lift, door }) {
  const corners = towerCorners(t), W = Math.min(t.u[1] - t.u[0], t.v[1] - t.v[0]), y0 = ground - 0.5, y1 = lift + t.top, H = y1 - floor, [cx, cz] = at(t, (t.u[0] + t.u[1]) / 2, (t.v[0] + t.v[1]) / 2);
  const cover = t.copper ? { kind: 'copper' } : { kind: 'plain', color: hexColour(roof), data: [0.75, 0.05, 0.03, 0] };
  const belfry = Math.min(W * 0.95, H * 0.28), strings = [y1 - belfry - W * 0.32, y1 - 0.45].concat(H > 16 ? [floor + H * 0.36] : []);
  corners.forEach((A, i) => {
    const B = corners[(i + 1) % 4], face = m.facade(A, B, y0, y1, { n: 1, strings });
    const [{ x, z, nx, nz }] = face, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
    for (const s of [-0.2, 0.2]) m.window(x + ux * L * s, z + uz * L * s, nx, nz, y1 - belfry - W * 0.1, L * 0.27, belfry * 0.9, LOUVRE, { lights: 1 });
    const middle = floor + H * 0.36 + 0.9, space = y1 - belfry - W * 0.32 - middle;
    if (H > 16 && space > 2.4) m.window(x, z, nx, nz, middle + space * 0.12, clamp(L * 0.2, 0.9, 1.5), Math.min(space * 0.72, L * 0.6), arch, { lights: 1 });
    const isDoor = door && nx * door.nx + nz * door.nz > 0.9;
    if (isDoor) m.window(x, z, nx, nz, floor, clamp(L * 0.42, 1.8, 3), clamp(L * 0.62, 2.8, 4.4), DOOR, { lights: 1 });
    else m.window(x, z, nx, nz, floor + 1.8, clamp(L * 0.24, 1, 1.7), clamp(L * 0.5, 2, 3.6), arch, { lights: 1 });
    // clasping buttresses, one on each side of every corner
    const b = clamp(W * 0.085, 0.3, 0.65), rot = Math.atan2(uz, ux);
    for (const s of [b * 1.1, L - b * 1.1]) m.box(A[0] + ux * s + nx * b * 0.6, A[1] + uz * s + nz * b * 0.6, b, b * 0.75, y0, y1 - belfry - W * 0.3, { rot, top: { color: walls.trim } });
    m.solidWall(A[0], A[1], B[0], B[1], ground - 1, y1);
  });
  m.flat(corners, y1, { kind: 'stone', color: walls.trim });
  if (!t.spire) {
    m.battlements(corners, y1, { h: 1.5, low: 0.75, t: 0.45, pitch: 1.9 });
    if (t.pinnacles !== false) corners.forEach(([x, z], i) => { if (t.turret && i === tallest(t, corners)) m.pinnacle(x + (cx - x) * 0.16, z + (cz - z) * 0.16, y1, y1 + (lift + t.turret - y1) * 0.55, lift + t.turret, W * 0.12, { rot: t.turn }); else m.pinnacle(x + (cx - x) * 0.07, z + (cz - z) * 0.07, y1, y1 + 1.7, y1 + 3.2, 0.4, { rot: t.turn }); });
    return;
  }
  const profile = [[1, y1], ...(t.bends || []).map(([y, share]) => [share, lift + y]), [0.012, lift + t.spire]];
  if (t.sides === 4) {
    const grown = corners.map(([x, z]) => [cx + (x - cx) * 1.05, cz + (z - cz) * 1.05]), ring = (k) => grown.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
    for (let i = 0; i + 1 < profile.length; i++) m.slope(ring(profile[i][0]), profile[i][1], ring(profile[i + 1][0]), profile[i + 1][1], cover);
  } else {
    const r = (W / 2 / Math.cos(Math.PI / 8)) * 0.98;
    m.lathe(cx, cz, profile.map(([k, y]) => [r * k, y]), 8, { ...cover, phase: t.turn + Math.PI / 8 });
    for (const [x, z] of corners) m.pinnacle(x + (cx - x) * 0.1, z + (cz - z) * 0.1, y1, y1 + W * 0.18, y1 + W * 0.62, W * 0.075, { rot: t.turn });
  }
  const tip = lift + (t.tip ?? t.spire + 1.1), from = lift + t.spire - 0.3, metal = { kind: 'plain', color: [0.09, 0.085, 0.075], data: [0.5, 0.6, 0, 0], rot: t.turn };
  m.box(cx, cz, 0.06, 0.06, from, tip, metal);
  m.box(cx, cz, (tip - from) * 0.2, 0.055, tip - (tip - from) * 0.36, tip - (tip - from) * 0.29, { ...metal, bottom: true });
}
// (the corner of St. Joseph's tower the survey is highest over: towards +u, +v)
const tallest = (t, corners) => { const [x, z] = at(t, t.u[1], t.v[1]); let best = 0; corners.forEach(([a, b], i) => { if (Math.hypot(a - x, b - z) < Math.hypot(corners[best][0] - x, corners[best][1] - z)) best = i; }); return best; };

/** #rrggbb as linear light, as the models' vertex colours are */
export const hexColour = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
