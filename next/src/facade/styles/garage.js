// Garages and sheds behind the houses: a wide door that rolls up, boards or painted brick.
export const meta = { id: 'garage', name: 'Garage' };
export function fits(p) { return p.use === 'house' && (p.what === 6 || p.H < 4.3 && p.area < 75) ? 1.2 : 0; }
export function layout(f, h) {
  const p = f.plot, n = f.main ? Math.max(1, Math.round(f.W / 3.4)) : 0, wood = h.chance(p, 'wood', .5), c = wood ? h.pick(p, 'c', [0xd8d4c8, 0x8f9490, 0x6b5a48, 0xb4a88f, 0x7a8a8c]) : p.color;
  return { wall: wood ? 'timber' : p.mat === 'red' ? 'red' : 'stock', color: c, trim: 0xdad6cb, frame: 0xdad6cb, dirt: .4, floors: [{ h: Math.max(1, f.H - .1), n, doors: f.W < 2.6 ? [] : Array.from({ length: Math.min(12, n) }, (_, i) => i), door: { w: Math.min(2.6, f.W / Math.max(1, n) - .4), h: Math.min(2.15, f.H - .4), fan: 0, sill: .02, color: h.pick(p, 'door', [0xd6d3ca, 0xb7b9b6, 0x5b4a3c, 0x3d4a50]), kind: 'boarded', depth: .1 }, win: { w: .8, h: .7, sill: 1.1 } }] };
}
