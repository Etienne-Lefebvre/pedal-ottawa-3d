// A bus stop: a steel post with a plain two-sided sign. No company's mark; the words are Ottawa's two languages.
export const meta = { id: 'stop_pole', name: 'Bus stop', kind: 'street' };
export function build(k, detail) {
  const F = k.FONT || 'Cabin, sans-serif', sign = z => k.decal(k.put(k.card(.45, .66, 0, 0, 0), { rot: [0, z * Math.PI / 2, 0], at: [z * .012, 2.45, -.27] }), 256, 376, (c, w, h) => {
    c.fillStyle = '#b5202b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(68, 42, 120, 122, 14); c.fill(); c.fillStyle = '#b5202b'; c.beginPath(); c.roundRect(80, 58, 96, 48, 6); c.fill(); for (const x of [92, 164]) { c.beginPath(); c.arc(x, 138, 9, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.fillRect(80, 162, 18, 14); c.fillRect(158, 162, 18, 14);
    c.textAlign = 'center'; c.font = `700 52px ${F}`; c.fillText('BUS', w / 2, 246); c.font = `600 34px ${F}`; c.fillText('STOP', w / 2, 296); c.fillText('ARRÊT', w / 2, 340);
  }, { key: 'stop-pole' });
  return { parts: { metal: [k.cyl(.03, .03, 2.9, 0x9a9fa2, detail ? 6 : 10, 0, 1.45, 0)], matte: [k.box(.016, .68, .47, 0x8a8f91, 0, 2.45, -.27)] }, extra: [sign(1), sign(-1)] };
}
