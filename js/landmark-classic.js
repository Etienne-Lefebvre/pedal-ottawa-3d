// Pieces shared by the models of buildings in the classical manner (Tabaret Hall, the Senate of Canada Building).

/** A column on a square foot, from y0 to y1: r its radius at the bottom, `ionic` with scrolls to the left and right of its head */
export function column(m, x, z, y0, y1, r, { color = m.style.trim, ionic = false, data = [4, 20, 0, 0.8] } = {}) {
  const h = y1 - y0, o = { color, data }; m.box(x, z, r * 1.2, r * 1.2, y0, y0 + r * 0.42, o);
  m.lathe(x, z, [[r * 1.15, y0 + r * 0.42], [r * 1.2, y0 + r * 0.7], [r, y0 + r * 0.96], [r, y0 + h * 0.35], [r * 0.95, y0 + h * 0.65], [r * 0.85, y1 - r * 0.96]], 14, { smooth: true, ...o });
  if (ionic) { m.box(x, z, r * 1.15, r * 0.77, y1 - r * 0.8, y1 - r * 0.27, { ...o, bottom: true }); for (const s of [-1, 1]) m.tube([[x + s * r, y1 - r * 0.62, z - r * 0.83], [x + s * r, y1 - r * 0.62, z + r * 0.83]], [r * 0.38, r * 0.38], 8, { kind: 'stone', color }); }
  else m.lathe(x, z, [[r * 0.85, y1 - r * 0.96], [r * 0.92, y1 - r * 0.86], [r * 0.85, y1 - r * 0.76], [r * 0.87, y1 - r * 0.55], [r * 1.12, y1 - r * 0.27]], 14, { smooth: true, ...o });
  m.box(x, z, r * 1.15, r * 1.15, y1 - r * 0.27, y1, { ...o, bottom: true });
}

/** A moulding along the wall from A to B: from y, h high, standing d out */
export function ledge(m, A, B, y, h, d, o = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.2) return; const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
  m.box((A[0] + B[0]) / 2 + nx * d / 2, (A[1] + B[1]) / 2 + nz * d / 2, L / 2 + d, d / 2 + 0.05, y, y + h, { rot: Math.atan2(B[1] - A[1], B[0] - A[0]), bottom: true, color: m.style.trim, top: { color: m.style.trim }, ...o });
}

/** The stones of a round arch on a wall: its middle at x, z on a wall facing (nx, nz), springing from height y, inner radius r */
export function arch(m, x, z, nx, nz, y, r, { w = 0.7, d = 0.35, n = 14, color = m.style.trim } = {}) {
  const tx = nz, tz = -nx, at = (a, q, e) => [x + tx * Math.cos(a) * q + nx * e, y + Math.sin(a) * q, z + tz * Math.cos(a) * q + nz * e], o = { color };
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; m.quad('stone', at(a, r, d), at(a, r + w, d), at(b, r + w, d), at(b, r, d), o); m.quad('stone', at(a, r + w, d), at(a, r + w, 0), at(b, r + w, 0), at(b, r + w, d), o); m.quad('stone', at(a, r, 0), at(a, r, d), at(b, r, d), at(b, r, 0), o); }
}
