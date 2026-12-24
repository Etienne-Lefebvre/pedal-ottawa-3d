// Where a ride can start: name, French name, metres east and north (UTM 18N), and which way to look (compass). The same places as in the current ride.
import { utmToWorld } from '../ours/js/ottawa-frame.js';
export const STARTS = [
  ['Laurier and Elgin', 'Laurier et Elgin', 445776, 5029957, 330],
  ['Centre Block', 'Édifice du Centre', 445330, 5030215, 330],
  ['Château Laurier', 'Château Laurier', 445545, 5030290, 60],
  ['National Arts Centre', 'Centre national des Arts', 445610, 5030150, 60],
  ['Ottawa City Hall', 'Hôtel de ville d’Ottawa', 445925, 5030045, 150],
  ['Bank and Wellington', 'Bank et Wellington', 445087, 5030049, 150],
  ['Rideau and Sussex', 'Rideau et Sussex', 445758, 5030452, 60],
  ['Laurier and Nicholas', 'Laurier et Nicholas', 446205, 5030198, 60],
  ['Elgin and Somerset', 'Elgin et Somerset', 445985, 5029602, 330],
  ['Elgin and Argyle', 'Elgin et Argyle', 446304, 5029069, 330],
].map(([name, fr, E, N, yaw]) => { const p = utmToWorld(E, N); return { name, fr, x: p.x, z: p.z, yaw }; });
