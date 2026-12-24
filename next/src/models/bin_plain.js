// A street bin: a dark steel drum with slats and an open lid. 1 m tall.
export const meta = { id: 'bin_plain', name: 'Litter bin', kind: 'street' };
export function build(k, detail) {
  const n = detail ? 8 : 18, paint = [k.cyl(.27, .25, .78, 0x2b2f31, n, 0, .43, 0), k.lathe([[.29, .84], [.29, .88], [.2, .99], [.13, 1.01]], 0x232628, n)], matte = [k.cyl(.13, .13, .01, 0x070808, n, 0, .985, 0), k.cyl(.24, .24, .06, 0x1a1c1d, n, 0, .03, 0)];
  if (!detail) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; paint.push(k.put(k.box(.045, .74, .014, 0x33383a, 0, 0, 0), { at: [Math.sin(a) * .268, .44, Math.cos(a) * .268], rot: [0, a, 0] })); }
  return { parts: { paint, matte } };
}
