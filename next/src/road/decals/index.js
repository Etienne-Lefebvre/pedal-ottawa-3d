// Everything that lies flat on the street, minus what only London has: blistered paving, British words and symbols, hydrant and telephone covers.
import * as covers from './covers.js';
import * as dirt from './dirt.js';
const KEEP = new Set(['manhole', 'cover_twin', 'cover_small', 'valve', 'valve_road', 'gully']);
export const KINDS = [...covers.kinds.filter(k => KEEP.has(k.id)), ...dirt.kinds];
