// The post with a ring that Ottawa puts along its sidewalks for locking bikes. 1 m tall, the ring along the curb.
export const meta = { id: 'bike_ring', name: 'Bike post', kind: 'street' };
export function build(k, detail) {
  const S = 0x4a4e51, ring = k.paint(new k.THREE.TorusGeometry(.2, .019, detail ? 4 : 8, detail ? 12 : 28), S, 0, .74, 0, 0, 0, 0);
  return { parts: { metal: [k.cyl(.03, .03, .96, S, detail ? 6 : 12, 0, .48, 0), k.cyl(.034, .034, .03, S, detail ? 6 : 12, 0, .965, 0), ring] } };
}
