import { LandmarkModel } from './landmark-kit.js';
import { UNDERPASSES } from './underpass.js';

// The O-Train station uOttawa, and below it the tunnel that takes bicycles from Colonel By Drive to the campus, with the stairs and the curbs of the winding ramp.
//
// Outlines: OpenStreetMap. The heights of the roof, of the ramp and of the hollow: the federal 1 m survey. Everything else follows photographs (tools/data/landmark-photos.md): the tunnel's
// pale panels, its lights and the boards over its entrance, the parapet with its pipes on Colonel By Drive, the folded roof with its dark underside, the glass and the ticket machines' wall.
// Assumed: what stands where behind the glass, the windows of the wall on Nicholas Street in detail, the number of steps (the survey's heights need more than the map has).

const PALE = { kind: 'stone', color: [0.86, 0.845, 0.81], data: [1.18, 2.9, 0.5, 0.92] }, CONCRETE = { kind: 'stone', color: [0.72, 0.7, 0.655], data: [1.6, 3, 0.05, 0.86] }, WORN = { kind: 'stone', color: [0.66, 0.62, 0.55], data: [2.2, 4.4, 0.04, 0.8] };
const STEP = { kind: 'plain', color: [0.8, 0.785, 0.74], data: [0.9, 0, 0, 0] }, FLOOR = { kind: 'stone', color: [0.8, 0.79, 0.76], data: [4, 4, 0.5, 0.95] }, SOFFIT = { kind: 'plain', color: [0.6, 0.59, 0.56], data: [0.9, 0, 0.3, 0] }, LIGHT = { kind: 'lamp', color: [1, 0.93, 0.75] }, PIPE = { kind: 'plain', color: [0.74, 0.75, 0.75], data: [0.4, 0.5, 0, 0] };
const BOARD = { kind: 'plain', color: [0.3, 0.31, 0.38], data: [0.5, 0, 0, 0] }, WHITE = { kind: 'plain', color: [0.95, 0.95, 0.95], data: [0.6, 0, 0.5, 0] }, GREEN = { kind: 'plain', color: [0.35, 0.78, 0.4], data: [0.6, 0, 0.5, 0] }, RED = { kind: 'plain', color: [0.86, 0.2, 0.2], data: [0.5, 0, 0.5, 0] }, INK = { kind: 'plain', color: [0.24, 0.25, 0.28], data: [0.6, 0, 0, 0] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Four corners [x, y, z] seen from the side n points to */
const facing = (m) => (o, P, n) => { const c = cross(sub(P[1], P[0]), sub(P[2], P[0])), d = cross(sub(P[2], P[0]), sub(P[3], P[0])), up = [0, 1, 2].reduce((s, i) => s + (c[i] + d[i]) * n[i], 0); m.quad(o.kind, ...(up < 0 ? [...P].reverse() : P), o); };
/** Railings of pipes along [x, y, z] points: rails at these heights above them, posts every `pitch` metres */
const pipes = (m, P, rails, pitch, o = PIPE, thick = 0.05) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], n = Math.max(1, Math.round(Math.hypot(...sub(b, a)) / pitch)); for (const h of rails) m.beam([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], thick, thick, o); for (let k = i ? 1 : 0; k <= n; k++) { const p = mix(a, b, k / n); m.beam(p, [p[0], p[1] + rails.at(-1), p[2]], thick, thick, o); } } };

export function buildUnderpass() {
  const U = UNDERPASSES.find((u) => u.name === 'uOttawa'), m = new LandmarkModel('uOttawa underpass', { ox: 0, oz: 0, ux: 1, uz: 0 }), face = facing(m), H = U.half, TOP = U.high - 0.05, SIDE = 2.35;
  // the axis with the direction across it (to the right on the way in) at every point
  const A = U.axis, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, d = A.slice(1).map((b, i) => dir(A[i], b));
  const across = A.map((_, i) => { const p = d[Math.max(0, i - 1)], q = d[Math.min(d.length - 1, i)], x = -(p[1] + q[1]) / 2, z = (p[0] + q[0]) / 2, l2 = x * x + z * z; return [x / l2, z / l2]; });
  const at = (i, o, y) => [A[i][0] + across[i][0] * o, A[i][2] + y, A[i][1] + across[i][1] * o], along = (i, t, o, y) => mix(at(i, o, y), at(i + 1, o, y), t);
  for (let i = 0; i + 1 < A.length; i++) {
    const last = i + 2 === A.length, e = last ? 1.03 : 1, L = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]), P = (t, o, y) => along(i, t, o, y);
    for (const s of [-1, 1]) {
      const inward = [-s * across[i][0], 0, -s * across[i][1]];
      face(PALE, [P(0, s * H, -0.4), P(e, s * H, -0.4), P(e, s * H, SIDE), P(0, s * H, SIDE)], inward);
      face(CONCRETE, [P(0, s * (H - 0.14), -0.4), P(e, s * (H - 0.14), -0.4), P(e, s * (H - 0.14), 0.3), P(0, s * (H - 0.14), 0.3)], inward); face(CONCRETE, [P(0, s * (H - 0.14), 0.3), P(e, s * (H - 0.14), 0.3), P(e, s * H, 0.34), P(0, s * H, 0.34)], [0, 1, 0]);
      face(SOFFIT, [P(0, s * H, SIDE), P(e, s * H, SIDE), P(e, s * (H - 0.6), TOP), P(0, s * (H - 0.6), TOP)], [inward[0], -1, inward[2]]);
      // the line of lights in the corner, and the row of pictures below it
      m.beam(P(0.01, s * (H - 0.2), SIDE + 0.02), P(e - 0.02, s * (H - 0.2), SIDE + 0.02), 0.1, 0.09, LIGHT);
      const n = Math.floor((L - 4) / 1.35); for (let k = 0; k < n; k++) { const t = (3 + k * 1.35) / L, w = 0.95 / L; face(k % 4 === 3 ? PALE : INK, [P(t, s * (H - 0.02), 1.3), P(t + w, s * (H - 0.02), 1.3), P(t + w, s * (H - 0.02), 2.15), P(t, s * (H - 0.02), 2.15)], inward); }
      const a = P(0, s * (H - 0.05), 0), b = P(1, s * (H - 0.05), 0); m.solidWall(a[0], a[2], b[0], b[2], a[1] - 0.4, a[1] + SIDE);
    }
    face(FLOOR, [P(i ? 0 : 0.03, -H, 0.135), P(e, -H, 0.135), P(e, H, 0.135), P(i ? 0 : 0.03, H, 0.135)], [0, 1, 0]); // poured concrete, lit like the walls; it covers the paving, which lies a curb's height above the ground
    face(SOFFIT, [P(0, -(H - 0.6), TOP), P(e, -(H - 0.6), TOP), P(e, H - 0.6, TOP), P(0, H - 0.6, TOP)], [0, -1, 0]);
  }
  /** A wall with the tunnel's opening in it. Q(o, y): the point `o` metres to the right and y above the floor; from o0 to o1, up to `top` above the floor; seen from the side n points to */
  const frame = (Q, o0, o1, top, n, o) => { face(o, [Q(o0, -0.5), Q(-H, -0.5), Q(-H, top), Q(o0, top)], n); face(o, [Q(H, -0.5), Q(o1, -0.5), Q(o1, top), Q(H, top)], n); face(o, [Q(-H, SIDE), Q(-H + 0.6, TOP), Q(-H + 0.6, top), Q(-H, top)], n); face(o, [Q(-H + 0.6, TOP), Q(H - 0.6, TOP), Q(H - 0.6, top), Q(-H + 0.6, top)], n); face(o, [Q(H - 0.6, TOP), Q(H, SIDE), Q(H, top), Q(H - 0.6, top)], n); };
  const disc = (Q, n, u, v, r, o, lift) => { const c = Q(u, v), e = sub(Q(u + 1, v), Q(u, v)), P = (k) => { const a = k * Math.PI / 8; return [c[0] + e[0] * Math.cos(a) * r + n[0] * lift, c[1] + Math.sin(a) * r, c[2] + e[2] * Math.cos(a) * r + n[2] * lift]; }; for (let k = 0; k < 16; k += 2) face(o, [[c[0] + n[0] * lift, c[1], c[2] + n[2] * lift], P(k), P(k + 1), P(k + 2)], n); };
  const plate = (Q, n, u0, u1, v0, v1, o, lift) => { const P = (u, v) => { const p = Q(u, v); return [p[0] + n[0] * lift, p[1], p[2] + n[2] * lift]; }; face(o, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], n); };
  /** A dark board with a round sign and an arrow, as they hang over the entrance */
  const board = (Q, n, u, v, w, ring, down) => { const h = 0.46; for (const [k, l] of [[0, 0.1]]) plate(Q, n, u - w / 2, u + w / 2, v + k, v + h, BOARD, l); const a = Q(u - w / 2, v), b = Q(u + w / 2, v), out = (p, y) => [p[0] + n[0] * 0.1, p[1] + y, p[2] + n[2] * 0.1]; face(BOARD, [a, b, out(b, 0), out(a, 0)], [0, -1, 0]); face(BOARD, [[a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], out(b, h), out(a, h)], [0, 1, 0]);
    disc(Q, n, u + w * 0.24, v + h / 2, 0.165, ring, 0.105); disc(Q, n, u + w * 0.24, v + h / 2, 0.125, WHITE, 0.11); disc(Q, n, u + w * 0.24, v + h / 2, 0.05, INK, 0.115); const x = u + w * 0.42, y = v + h / 2, s = down ? -1 : 1; plate(Q, n, x - 0.018, x + 0.018, y - 0.13, y + 0.13, WHITE, 0.105); for (const k of [-1, 1]) { const P = (a, b) => { const p = Q(x + a, y + b); return [p[0] + n[0] * 0.105, p[1], p[2] + n[2] * 0.105]; }; face(WHITE, [P(0, s * 0.15), P(k * 0.1, s * 0.05), P(k * 0.1, s * 0.0), P(0, s * 0.09)], n); } };

  // --- The entrance on Colonel By Drive: a parapet along Nicholas Street with pipes on it, the opening below ---
  { const n = [-d[0][0], 0, -d[0][1]], R = [across[0][0], across[0][1]], F = A[0][2], Q = (o, y, back = 0) => [A[0][0] + R[0] * o - n[0] * back, F + y, A[0][1] + R[1] * o - n[2] * back], top = 29.15 - F, o0 = -14, o1 = 12.5;
    const front = (o, y) => Q(o, y, -0.06); frame(front, -4.4, 4.1, top, n, WORN); for (const [a, b] of [[o0, -4.4], [4.1, o1]]) face(WORN, [front(a, 0.6), front(b, 0.6), front(b, top), front(a, top)], n);
    face(WORN, [front(o0, top), front(o1, top), Q(o1, top, 0.3), Q(o0, top, 0.3)], [0, 1, 0]); face(WORN, [Q(o0, 2.9, 0.3), Q(o1, 2.9, 0.3), Q(o1, top, 0.3), Q(o0, top, 0.3)], [-n[0], 0, -n[2]]); for (const o of [o0, o1]) face(WORN, [front(o, 0.6), Q(o, 0.6, 0.3), Q(o, top, 0.3), front(o, top)], [R[0] * Math.sign(o), 0, R[1] * Math.sign(o)]);
    m.box(...[0, 2].map((k) => Q(o1 + 0.3, 0, 0.12)[k]), 0.32, 0.32, F + 2.6, F + top + 0.55, { ...WORN, rot: Math.atan2(R[1], R[0]) }); pipes(m, [Q(o0, top, 0.12), Q(o1, top, 0.12)], [0.3, 0.6, 0.9], 2.4, PIPE, 0.055); { const a = Q(o0, 0, 0.1), b = Q(o1, 0, 0.1); m.solidWall(a[0], a[2], b[0], b[2], 28.1, 30.1); }
    board(front, n, -1.6, 3.02, 2.7, GREEN, true); board(front, n, 1.6, 3.02, 2.7, GREEN, true); const inner = (o, y) => Q(o, y, 2.2); board(inner, n, 0, 2.24, 3.6, RED, false); const p = Q(0, 0, -1.4); m.lathe(p[0], p[2], [[0.1, F - 0.1], [0.1, F + 1.05], [0.06, F + 1.12], [0, F + 1.13]], 10, INK); for (const y of [0.42, 0.86]) m.lathe(p[0], p[2], [[0.104, F + y], [0.104, F + y + 0.09]], 10, WHITE); m.solidWall(p[0] - 0.09, p[2], p[0] + 0.09, p[2], F, F + 1.1, 0.09);
  }
  // --- The mouth in the hollow, under the walk before the station ---
  { const a = [817.97, 21.36], b = [822.83, 25.23], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], 0, -u[0]], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], F = A.at(-1)[2], Q = (o, y) => [c[0] + u[0] * o + n[0] * 0.04, F + y, c[1] + u[1] * o + n[2] * 0.04]; frame(Q, -H - 0.3, H + 0.3, 4.3, n, CONCRETE); board(Q, n, 0, 3.1, 4.4, RED, true); }

  // --- The stairs from the mouth up to the campus ---
  for (const [a, b, y0, y1] of U.stairs) { const u = dir(a, b), r = [-u[1], u[0]], n = Math.round((y1 - y0) / 0.168), W = 1.5, P = (t, o, y) => [a[0] + (b[0] - a[0]) * t + r[0] * o, y, a[1] + (b[1] - a[1]) * t + r[1] * o]; for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * k / n, z = y0 + (y1 - y0) * (k + 1) / n; face(STEP, [P(k / n, -W, y - 0.02), P(k / n, W, y - 0.02), P(k / n, W, z), P(k / n, -W, z)], [-u[0], 0, -u[1]]); face(STEP, [P(k / n, -W, z), P(k / n, W, z), P((k + 1) / n, W, z), P((k + 1) / n, -W, z)], [0, 1, 0]); }
    for (const o of [-W + 0.1, W - 0.1]) pipes(m, [P(0, o, y0 + 0.1), P(1, o, y1 + 0.05)], [0.9], 1.7); }
  { const y = U.landing[2], L = [[824.75, 20.1], [825.4, 19.45], [831.75, 19.45], [832.2, 19.9], [830, 22.1], [830.4, 22.5], [826.9, 22.5], [827.3, 21.8]]; m.flat(L, y, STEP);
    // the wall between the stairs and the ramp, as high as a handrail above them
    const C = [[822.5, 23.5, U.stairs[0][2]], [824.62, 20.1, y], [825.32, 19.36, y], [831.8, 19.36, y]]; for (let i = 0; i + 1 < C.length; i++) { const [a, b] = [C[i], C[i + 1]], u = dir(a, b), out = [u[1] * 0.2, -u[0] * 0.2], P = (p, k, v) => [p[0] + out[0] * k, v, p[1] + out[1] * k]; for (const [k, s] of [[1, 1], [0, -1]]) face(CONCRETE, [P(a, k, 24.5), P(b, k, 24.5), P(b, k, b[2] + 0.35), P(a, k, a[2] + 0.35)], [out[0] * s, 0, out[1] * s]); face(CONCRETE, [P(a, 0, a[2] + 0.35), P(b, 0, b[2] + 0.35), P(b, 1, b[2] + 0.35), P(a, 1, a[2] + 0.35)], [0, 1, 0]); m.solidWall(a[0], a[1], b[0], b[1], 24.6, 27.4); }
    face(CONCRETE, [[822.33, 24.5, 23.39], [822.5, 24.5, 23.5], [822.5, 25.35, 23.5], [822.33, 25.35, 23.39]], [-0.5, 0, 0.8]); pipes(m, C.map((p) => [p[0] + 0.05, p[2] + 0.35, p[1] - 0.05]), [0.4, 0.75], 1.5); m.solidWall(822.5, 23.5, 825.3, 25.3, 24.6, 27); }

  // --- The curb round the lawn that the ramp winds about ---
  { const R = U.ramp, y = (x, z) => { let best = [1e9, 0]; for (let k = 1; k < R.length; k++) { const [a, b] = [R[k - 1], R[k]], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))), l = Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z); if (l < best[0]) best = [l, a[2] + (b[2] - a[2]) * t]; } return best[1]; };
    const P = U.island, n = P.length, mid = P.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), T = 0.32, W = P.map((p, i) => { const u = dir(P[(i + n - 1) % n], P[(i + 1) % n]); let q = [u[1], -u[0]]; if ((mid[0] - p[0]) * q[0] + (mid[1] - p[1]) * q[1] < 0) q = [-q[0], -q[1]]; return { p, i: [p[0] + q[0] * T, p[1] + q[1] * T], y: y(...p), q }; });
    W.forEach((a, i) => { const b = W[(i + 1) % n], h = 0.46, o = [-(a.q[0] + b.q[0]), 0, -(a.q[1] + b.q[1])]; face(CONCRETE, [[a.p[0], a.y - 0.5, a.p[1]], [b.p[0], b.y - 0.5, b.p[1]], [b.p[0], b.y + h, b.p[1]], [a.p[0], a.y + h, a.p[1]]], o); face(CONCRETE, [[a.p[0], a.y + h, a.p[1]], [b.p[0], b.y + h, b.p[1]], [b.i[0], b.y + h, b.i[1]], [a.i[0], a.y + h, a.i[1]]], [0, 1, 0]); face(CONCRETE, [[a.i[0], a.y - 0.3, a.i[1]], [b.i[0], b.y - 0.3, b.i[1]], [b.i[0], b.y + h, b.i[1]], [a.i[0], a.y + h, a.i[1]]], [-o[0], 0, -o[2]]); m.solidWall(a.p[0], a.p[1], b.p[0], b.p[1], Math.min(a.y, b.y) - 0.2, Math.max(a.y, b.y) + 0.6); }); }
  return m;
}
