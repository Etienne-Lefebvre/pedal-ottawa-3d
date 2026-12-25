// js/seen-houses.js — what the walls of ordinary houses are made of, read off a street photo of each: OpenStreetMap id, code, number of the photo on KartaView (CC BY-SA 4.0, by its contributors; api.kartaview.org/2.0/photo/<number>).
// Only the surface and its colour come from the photo, chosen by eye from the list below. Two codes with a stroke between them: the ground floor, and what is above it. Windows, doors and porches of these houses are the ride's own (next/src/facade/styles/redbrick_house.js).
// Buildings that were looked at more closely have a line of their own in js/seen-walls.js, which comes first.
export const WALLS = {
  r: 'brick:8a4638', R: 'brick:6f3a30', o: 'brick:a5633f', n: 'brick:7a5a48', d: 'brick:55423c', p: 'brick:a8786a', // red, dark red, orange, brown, dark brown, pinkish brick
  y: 'buff:b89a6c', t: 'buff:a08a6e', k: 'buff:4a4847', q: 'buff:d0ccc2', // buff and tan brick, brick painted black or white
  s: 'stone:9a958a', // grey stone
  W: 'siding:e0dfda', C: 'siding:d8cdb0', G: 'siding:9ea2a2', D: 'siding:5c6064', U: 'siding:7f93a3', E: 'siding:7d8f78', B: 'siding:a08c74', // boards: white, cream, grey, dark grey, blue, green, beige
  u: 'stucco:d6cbb2', v: 'stucco:e0ddd5', g: 'stucco:b0aea8', b: 'stucco:b59c7c' }; // plaster: cream, white, grey, tan
/** 'r/W' -> the words of js/look.js */
export const houseLook = (code) => { const [a, b] = code.split('/'); for (const c of b ? [a, b] : [a]) if (!WALLS[c]) throw new Error(`not a wall: ${c} in "${code}"`); return `${WALLS[a]} house${b ? ' up2:' + WALLS[b].replace(':', '-') : ''}`; };
const LINES = `
`;
export const HOUSES = new Map(LINES.trim().split('\n').filter(Boolean).map((l) => { const [id, code, photo] = l.split(' '); return [id, { code, look: houseLook(code), source: 'k ' + photo }]; }));
