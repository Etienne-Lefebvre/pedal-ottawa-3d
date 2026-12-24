// A plain steel bollard with a rounded top. .95 m tall.
export const meta = { id: 'post_plain', name: 'Bollard', kind: 'street' };
export function build(k, detail) { return { parts: { paint: [k.lathe([[.066, 0], [.066, .86], [.058, .92], [.03, .95], [0, .955]], 0x2a2d2f, detail ? 6 : 14)], ...(!detail && { metal: [k.cyl(.0675, .0675, .05, 0xb9bdbf, 14, 0, .76, 0)] }) } }; }
