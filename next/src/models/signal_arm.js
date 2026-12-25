// The arm of a traffic light: one metre long along +x, stretched to its real length (props.js). Its height is the pole's (ARM in traffic_light.js).
export const meta = { id: 'signal_arm', name: 'Traffic light arm', kind: 'street' };
export function build(k, detail) { const { cyl } = k, STEEL = 0x9ca1a3; return { parts: { matte: [cyl(.045, .07, 1, STEEL, detail > 0 ? 5 : 12, .5, 0, 0, 0, 0, -Math.PI / 2), ...(detail > 0 ? [] : [cyl(.085, .085, .03, STEEL, 12, .1, 0, 0, 0, 0, Math.PI / 2)])] } }; }
