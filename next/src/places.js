// Where a ride can start: name, French name, metres east and north (UTM 18N), and which way to look (compass). The first ten are the first ride's. On the map names that would lie on each
// other are left out, those further down the list first.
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
  ['Lansdowne', 'Lansdowne', 446319, 5027482, 330],
  ['Dow’s Lake', 'Lac Dow', 444609, 5027369, 150],
  ['Museum of History', 'Musée de l’histoire', 444408, 5030659, 60],
  ['War Museum', 'Musée de la guerre', 444084, 5029455, 330],
  ['Little Italy', 'Petite Italie', 444285, 5028148, 150],
  ['Chinatown', 'Quartier chinois', 444776, 5028903, 240],
  ['Hintonburg', 'Hintonburg', 443349, 5028147, 240],
  ['Carleton University', 'Université Carleton', 445159, 5025321, 30],
  ['Strathcona Park', 'Parc Strathcona', 447319, 5030867, 150],
  ['Rideau Hall', 'Rideau Hall', 445866, 5032517, 60],
  ['Old Hull', 'Vieux-Hull', 443689, 5030417, 330],
  ['Flora Footbridge', 'Passerelle Flora', 446761, 5028132, 270],
  ['Beechwood', 'Beechwood', 446988, 5031867, 60],
  ['Wellington West', 'Wellington Ouest', 442713, 5027619, 60],
].map(([name, fr, E, N, yaw]) => { const p = utmToWorld(E, N); return { name, fr, x: p.x, z: p.z, yaw }; });
