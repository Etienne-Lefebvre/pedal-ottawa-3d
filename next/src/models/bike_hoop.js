// A plain steel hoop for locking bikes, square to the curb. .8 m tall.
export const meta = { id: 'bike_hoop', name: 'Bike rack', kind: 'street' };
export function build(k, detail) {
  const S = 0x8d9295, metal = detail ? [k.rod([0, 0, -.36], [0, .78, -.36], .024, S, .024, 4), k.rod([0, 0, .36], [0, .78, .36], .024, S, .024, 4), k.rod([0, .78, -.36], [0, .78, .36], .024, S, .024, 4)] : [k.tube([[0, 0, -.37], [0, .4, -.37], [0, .66, -.365], [0, .765, -.3], [0, .78, -.2], [0, .78, .2], [0, .765, .3], [0, .66, .365], [0, .4, .37], [0, 0, .37]], .0245, S, 34, 8)];
  return { parts: { metal } };
}
