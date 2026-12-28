// The ways as the map builder left them (built/lines.json): next/tools/pathways.py puts the lines of bike paths into the middle of their asphalt, and build_map.py moves some more, raises streets onto the level of a bridge and splits
// a street where it comes down to the ground again. The second half of such a street isn't in the data: it is a copy of the first, with a line of its own (`of`).
import fs from 'node:fs'; import path from 'node:path';
/** Changes `ways` and gives them back. built: the folder with lines.json */
export function moveWays(ways, built) {
  const f = path.join(built, 'lines.json'); if (!fs.existsSync(f)) return ways; const went = JSON.parse(fs.readFileSync(f, 'utf8')), by = new Map(ways.map(w => [w.id, w]));
  for (const [id, { of, ...q }] of Object.entries(went)) if (of && by.has(of)) ways.push({ ...by.get(of), id, ...q });
  for (const w of ways) if (went[w.id]) { const { of, ...q } = went[w.id]; Object.assign(w, q); } return ways;
}
