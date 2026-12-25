// The data files a first visit asks for, in the order in which it needs them, so that src/net.js can fetch them ahead. next/check-site.mjs --list writes such a list; what is missing here still arrives, only later.
const people = 'office_man suit_man student_f office_woman trench_woman hoodie_man puffer_woman student_m hijab_woman old_man old_woman builder runner_man runner_woman tourist_man tourist_woman dad mum shopper_woman bomber_man chore_man biker_woman gilet_man boss_woman teen sweeper'.split(' ').map(n => `people/${n}.json`);
/** Whether the shop windows get their pictures at half size: on touch screens, and where someone chose low or medium quality before. */
export const halfShops = () => { try { return matchMedia('(pointer: coarse)').matches || /"quality":"(low|medium)"/.test(Object.values(localStorage).join()); } catch { return false; } };
export default () => ['ground.json', 'buildings.json', 'streets.json',
  ...['asphalt', 'paving', 'ashlar', 'grass', 'gravel', 'bark'].flatMap(n => [`tx-${n}.webp`, `tx-${n}-h.webp`]), 'wall-brick.webp', 'wall-stone.webp', 'wall-wear.webp',
  'green-leaf.webp', 'green-tilt.webp', 'green-bark.webp', 'green-bark-h.webp', ...['car_small', 'car_electric', 'car_grand', 'white_van'].flatMap(n => [`m/${n}.car.json`, `m/${n}_far.car.json`]), ...people,
  ...['grip', 'sleeve'].flatMap(n => [`hero-${n}.json`, `hero-${n}.webp`, `hero-${n}-n.webp`]), 'hero-play.json', 'hero-far.json', 'hero-play.webp', 'hero-play-n.webp', 'hero-hair.webp', halfShops() ? 'shops-s.webp' : 'shops.webp'];
