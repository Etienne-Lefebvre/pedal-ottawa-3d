// js/more-churches.js — the churches of the larger map whose photographs were looked at, for js/churches.js. `seen`: the photograph, written as in js/seen-walls.js
// (c: a file on Wikimedia Commons, f: Fotoshi, k: KartaView, r: the City's Heritage Register, otherwise an address). The colours are chosen by eye. Towers and domes stand where the federal survey has them, as wide and
// high as it measured; what only the photographs show, such as the four small domes of a shrine, has its place from the survey and its shape from them.
import { WINDOW } from './landmark-kit.js';
const { POINTED, ROUND, RECT } = WINDOW;
const lin = hex => [0, 2, 4].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const DATA = { brick: [.076, .22, .04, .45], stone: [.3, .62, .05, .1], rubble: [.28, .5, .05, -.3], render: [4, 4, .03, .97] };
/* the ride's sun makes strong colours stronger than a photograph does: a third less of them */ const calm = c => { const l = c[0] * .21 + c[1] * .72 + c[2] * .07; return c.map(v => (v + (l - v) * .36) * .9); };
const wall = (kind, hex, trim = 'b9b1a0') => ({ color: calm(lin(hex)), data: DATA[kind], trim: lin(trim) });
export const GOLD = 'gold', COPPER = 'copper';
const plain = (walls, arch, roof, seen, more = {}) => ({ walls, arch, roof: '#' + roof, seen, towers: [], ...more });

export const MORE_CHURCHES = {
  // ---------- mosques
  // The Ottawa Mosque, Northwestern Avenue: dark brick, a copper dome over arched windows, a slender minaret. The survey blurs the minaret's point: its height is read off the photograph, against the dome
  w79880277: plain(wall('brick', '7d4a40', 'cfc4b0'), ROUND, '7f9f94', 'c Ottawa Mosque.jpg', { cap: 10.3, domes: [{ at: [-3791.9, 2133.6], r: 7, from: 10.2, drum: 12.4, top: 17.7, tip: 19.4, shape: 'round', cover: COPPER, windows: 20, cross: false }],
    minarets: [{ at: [-3796.7, 2143.8], r: 1.45, from: 7.6, gallery: [19, 23], out: 2.5, cone: 26, top: 36, cover: COPPER, stripes: 8 }] }),
  // The Islamic centre on rue Lois, Hull: yellow brick with red, and a square minaret
  w68588551: plain(wall('brick', 'd0a878', 'b4553d'), RECT, '8a8d8c', 'c Gatineau Mosque .IMG 4651.jpg', { cap: 10.9, towers: [{ at: [-3052.6, -909.6], turn: .0566, u: [-2.2, 2.2], v: [-2.2, 2.2], top: 18.6, spire: 21.6, sides: 4, cross: false, pinnacles: false }] }),
  // ---------- domes
  // St. John the Baptist, the Ukrainian shrine on Green Valley Crescent: a gold dome on a drum, four small ones round it
  w248137847: plain(wall('render', 'd0c8b8', 'dcd5c6'), ROUND, '949b9d', 'c St John the Baptist Ukrainian Catholic National Shrine.jpg', { cap: 12.2, domes: [
    { at: [-833.7, 4939.3], r: 4.7, from: 12.2, drum: 17.6, top: 25, tip: 28.5, shape: 'onion', cover: GOLD, windows: 12 },
    ...[[-837, 4931.4], [-826, 4935.5], [-841.4, 4941.8], [-830.2, 4947]].map(at => ({ at, r: 1.7, from: 12.2, drum: 16.4, top: 19.2, tip: 21, shape: 'onion', cover: GOLD, windows: 6 }))] }),
  // The Protection of the Holy Virgin, Stonehurst: white walls, five gold onions
  w156957310: plain(wall('brick', 'dfe0de', 'eceeee'), ROUND, '6f8797', 'c Protection of the Holy Virgin Memorial Church.jpg', { cap: 16.4, domes: [
    { at: [-2744.6, 1528.4], r: 3.4, from: 16.4, drum: 20.8, top: 26.6, tip: 29.6, shape: 'onion', cover: GOLD, windows: 8, share: .8 },
    ...[[-2752.7, 1526.4], [-2742.8, 1520.8], [-2737.2, 1530.4], [-2747.4, 1536.4]].map(at => ({ at, r: 1.35, from: 13.4, drum: 18.9, top: 21.4, tip: 23.2, shape: 'onion', cover: GOLD, windows: 4, share: .76 }))] }),
  // The former St. Elijah's, Lyon Street: a low copper dome and two open cupolas over the front
  w481266757: plain(wall('stone', 'b7b0a0'), RECT, '7d7f7c', 'c St Elijah\'s Housing.JPG', { cap: 9.8, domes: [
    { at: [-547.2, 868.4], r: 6.8, from: 9.8, drum: 10.8, top: 15.5, tip: 17, shape: 'round', cover: COPPER, windows: 0 },
    ...[[-551.9, 879.7], [-558.2, 868.5]].map(at => ({ at, r: 1.35, from: 9.8, drum: 12.9, top: 14.4, tip: 15, shape: 'round', cover: COPPER, open: 8 }))] }),
  // St. Peter and St. Paul, the Melkite church on North River Road
  w68710405: plain(wall('brick', 'b28d5a'), RECT, '6f6a62', 'c St Peter and Paul Melkite church Ottawa.jpg', { front: [2452.6, 13], domes: [
    { at: [2440.4, 12.8], r: 5.3, from: 10.6, drum: 11.4, top: 17.3, tip: 19.4, shape: 'round', cover: COPPER, windows: 0 },
    ...[[2449.2, 6.4], [2449.8, 18.8]].map(at => ({ at, r: 1.5, from: 9.4, drum: 12.2, top: 13.8, tip: 15.2, shape: 'round', cover: COPPER, open: 8 }))] }),
  // The old synagogue on King Edward, a Seventh-day Adventist church: pale onions on both corners of the front
  w301178496: plain(wall('brick', '8c3a33', 'd6cdb8'), ROUND, '55524e', 'c Ottawa French Seventh-day Adventist Church.jpg', { towers: [{ at: [560.7, -947.4], turn: -.5158, u: [0, 3.7], v: [0, 3.7], top: 12.6, crown: false }, { at: [567.7, -935], turn: -.5158, u: [0, 3.7], v: [-3.7, 0], top: 12.6, crown: false }],
    domes: [[563.2, -946.7], [568.4, -937.5]].map(at => ({ at, r: 1.5, from: 12.6, drum: 13.8, top: 17.4, tip: 18.2, shape: 'onion', cover: 'd8d3c2', windows: 0, cross: false })) }),

  // ---------- spires and towers
  // St. Francis of Assisi, Wellington West: two unequal towers with belfries of silver metal
  w68657520: plain(wall('stone', '9d978b', 'b5afa3'), ROUND, '4d4844', 'c Église Saint-François d\'Assise (Ottawa, Ontario) - 1.jpg', { towers: [
    { at: [-2420, 1860], turn: -.5309, u: [-4.2, 3.5], v: [-3.2, 4], top: 28, spire: 47.6, tip: 49.8, cover: 'c3c8cb', bends: [[31, .9], [36, .66], [37.5, .5]] },
    { at: [-2435, 1869], turn: -.5309, u: [-3.3, 3], v: [-1.9, 4], top: 27.5, spire: 36.9, tip: 38.6, cover: 'c3c8cb', bends: [[32.4, .72], [34.6, .55]] }] }),
  // Christ Church Cathedral, Sparks Street
  w264390493: plain(wall('rubble', '827665', 'a79d8b'), POINTED, '848e8b', 'c Christ Church Anglican Cathedral Ottawa.jpg', { buttress: true, towers: [{ at: [-1177, 328], turn: -.5322, u: [-4.2, 2.8], v: [-1.9, 4.2], top: 21, spire: 39.2, tip: 41.6, copper: true, bends: [[26, .68]] }] }),
  // St. Anthony of Padua, Booth Street: the clock tower, its narrower belfry and a copper spire
  w367654386: plain(wall('brick', 'b3a283', 'cdc3ac'), ROUND, '5a5650', 'c St Anthony\'s Roman Catholic church Ottawa.jpg', { towers: [
    { at: [-1190, 1682], turn: -.3861, u: [-1.8, 4], v: [-2, 4.3], top: 20.4, crown: false },
    { at: [-1190, 1682], turn: -.3861, u: [-1.2, 3.2], v: [-1.3, 3.5], from: 20.4, top: 23.8, spire: 28.6, tip: 30.4, copper: true, sides: 4, pinnacles: false }] }),
  // Cathédrale Saint-Joseph, Hull
  w68588346: plain(wall('rubble', '99917f', 'b3ab99'), POINTED, '5b5e60', 'c Church at Boulevard St Joseph.JPG', { towers: [{ at: [-3145, -1653], turn: .0584, u: [-3, 3.9], v: [-3.7, 3], top: 18.2, spire: 29.4, tip: 31, copper: true, sides: 4, bends: [[20.8, .74]] }] }),
  // St. Clement, Old St. Patrick Street: a belfry of grey metal on the gable
  w68665502: plain(wall('rubble', '85877c', 'a3a497'), ROUND, '87908f', 'c Ste-Anne\'s Church Ottawa.jpg', { towers: [{ at: [778, -1509], turn: -.5547, u: [-2.4, 3.3], v: [-2.3, 3.7], top: 18.6, spire: 29.5, tip: 31.2, cover: '9aaaa7', pinnacles: false, bends: [[21.5, .78], [23.6, .6], [25.4, .42]] }] }),
  // Saint-Charles, Vanier: brick, the belfry of silver metal under a small dome
  w319341216: plain(wall('brick', '70493a', 'dcd8cf'), ROUND, '55504c', 'c St-Charles - Borromée, Ottawa.JPG', { towers: [{ at: [1566, -2210], turn: -.6523, u: [-3.2, 4], v: [-2.3, 4.3], top: 21, spire: 32, tip: 34.4, cover: 'cdd2d5', pinnacles: false, bends: [[26.5, .8], [29, .66], [30.6, .42]] }], front: [1564.7, -2207.7] }),
  // Notre-Dame-de-l'Île, Hull: a needle of white concrete
  w68853830: plain(wall('brick', '94604a'), RECT, '7a4f42', 'c Eglise de Notre-Dame-de-l Ile.jpg', { towers: [{ at: [-1647, -1839], turn: -.1092, u: [-2.9, 3.8], v: [-2.9, 3.6], top: 18.6, spire: 32.5, tip: 34.5, cover: 'dfe1e0', pinnacles: false, bends: [[22, .7], [24, .42]] }] }),
  // Glebe St. James: a corner tower, and a metal lantern over the middle
  w584485103: plain(wall('rubble', 'a59f96', 'bdb8ae'), POINTED, '56585b', 'c Ottawa, Ontario - Glebe St. James United Church - 2.jpg', { towers: [
    { at: [46, 1965], turn: -.5057, u: [-3.4, 2.5], v: [-3, 2.9], top: 16.6, spire: 24, tip: 25.2, cover: '4c4f54', sides: 4, bends: [[18.6, .78]] },
    { at: [27, 1968], turn: -.5057, u: [-3.7, 4.2], v: [-2.7, 5.2], from: 11, top: 18.4, spire: 22.4, cover: 'd0d3d4', sides: 4, walls: wall('render', 'aeb3b5', 'd0d3d4') }] }),
  // McPhail Memorial Baptist, Bronson: a steep pyramid on the corner tower
  w237109480: plain(wall('brick', '9f5a43', '3f6f58'), ROUND, '4d5156', 'c McPhail Memorial Baptist Church Ottawa.jpg', { towers: [{ at: [-1049, 894], turn: -.5374, u: [-1.9, 2.7], v: [-1.7, 3], top: 10.8, spire: 16.4, tip: 17.6, cover: '4a4e54', sides: 4 }] }),
  // MacKay United, Dufferin Road
  w58591642: plain(wall('rubble', 'a09d96', 'b9b6ae'), ROUND, '5d5e5f', 'c MacKay United church Ottawa.jpg', { towers: [{ at: [817, -2170], turn: .4219, u: [-2.5, 3.4], v: [-2.5, 2.6], top: 13.6, spire: 19.4, tip: 20.2, cover: '4a4641', sides: 4 }] }),
  // St. Luke's, Somerset West: red brick on a stone foot, green edges
  w68588464: plain(wall('brick', '80503f', 'c2b8a4'), POINTED, '4c504e', 'c St Luke\'s Anglican, Ottawa.JPG', { towers: [{ at: [-1201, 1180], turn: -.3727, u: [-2.4, 4.2], v: [-2.7, 2.8], top: 16.6, spire: 18, sides: 4, cover: '4c7a5e', cross: false }] }),
  // St. Mary's, Young Street: copper on the corners of its tower
  w68661098: plain(wall('rubble', 'a09a92', 'b8b2a8'), POINTED, '5a5f62', 'c St Mary\'s Catholic Church (Ottawa, Ontario).jpg', { buttress: true, towers: [{ at: [-1866, 2255], turn: -.4064, u: [-3.8, 2.4], v: [-2.9, 3.3], top: 19.2, horns: 4.2 }] }),
  // St. Matthew's, the Glebe
  w68661139: plain(wall('stone', 'bcb7ab', 'cbc6ba'), POINTED, '6a6f73', 'c St Matthews Ottawa.jpg', { buttress: true, towers: [{ at: [200, 1829], turn: -.5167, u: [-3.6, 3], v: [-3, 3.4], top: 21.8, pinnacles: false }] }),
  // Blessed Sacrament, Fourth Avenue: the tower narrows towards the top
  w68661184: plain(wall('stone', 'b4a993', 'c7bda8'), POINTED, '625d55', 'c Blessed Sacrament Roman Catholic church Ottawa.jpg', { buttress: true, towers: [{ at: [-38, 2347], turn: -.5193, u: [-1.8, 5.9], v: [-1.9, 6.2], top: 25, crown: false }, { at: [-38, 2347], turn: -.5193, u: [-1.2, 4.9], v: [-1, 5.4], from: 25, top: 29.6, pinnacles: false }] }),
  // Centretown United, Bank at Argyle; the chapel at 254 Argyle
  w68588608: plain(wall('rubble', '8b8178', 'a59b90'), POINTED, '53585b', 'c Centretown United Church - 01.jpg', { buttress: true, towers: [{ at: [45, 1180], turn: -.3768, u: [-2, 4.8], v: [-1.6, 4.2], top: 19, pinnacles: false }] }),
  w374382553: plain(wall('brick', '6b3d34', 'e8e5de'), POINTED, '55504c', 'c 254 Argyle - 01.jpg'),
  // St. Peter's Lutheran, Sparks Street
  w68588692: plain(wall('rubble', 'ab9b77', 'bdb091'), POINTED, '5b5e60', 'c St Peter\'s Lutheran church Ottawa.jpg', { towers: [{ at: [-1121, 287], turn: -.5264, u: [-1.8, 4.1], v: [-2.8, 3.4], top: 15.5, pinnacles: false }] }),
  // Parkdale United and its hall
  w68657597: plain(wall('brick', '80513d', 'a89a86'), ROUND, '55504c', 'k 202567083', { towers: [{ at: [-2768, 2360], turn: -.3821, u: [-2.9, 4], v: [-2.9, 3.8], top: 17.4, pinnacles: false }] }),
  w674586861: plain(wall('brick', '80513d', 'a89a86'), RECT, '55504c', 'k 8016237'),
  // The Annunciation, Spencer Street
  w167842333: plain(wall('render', '9b9589', 'b9b4a9'), RECT, '5a5752', 'c Annunciation of the Blessed Virgin Mary Church (17154477718).jpg', { towers: [{ at: [-3803, 2379], turn: -.3544, u: [-3.6, .9], v: [-4.6, 1.2], top: 10.6, pinnacles: false }] }),
  // Sunnyside Wesleyan, Grosvenor at Sunnyside
  w249271188: plain(wall('rubble', 'c0a976', 'cdbb90'), RECT, '6b6257', 'k 34691877', { towers: [{ at: [513.2, 3091.4], turn: -.525, u: [-2.2, 2.2], v: [-2.4, 2.4], top: 11.8, pinnacles: false }] }),
  // The Assumption, Olmstead Street: yellow brick, 1940
  r9363391: plain(wall('brick', 'b3945f', 'cdbf9d'), ROUND, '5d5851', 'https://teresa-httpsitesgooglecomsitefaithful.blogspot.com/2022/08/church-history-in-vanier.html', { towers: [{ at: [2482, -1427], turn: -.5025, u: [-3, 2.7], v: [-2.8, 3.3], top: 14.8, spire: 24.6, tip: 26, bends: [[18.4, .72], [21, .58]], cover: '8d9693' }] }),

  // Immaculate Heart of Mary, Alta Vista: a needle on a shingled foot, over the front gable
  w336762878: plain(wall('brick', 'c2a26c', '75675a'), POINTED, '5c5250', 'https://www.capitalmodern.ca/modern-places/immaculate-heart-mary-catholic-church', { low: [[2387, 2063.5, 3.4]], towers: [{ at: [2382.6, 2062.5], turn: -.1, u: [-1.2, 1.2], v: [-1.2, 1.2], from: 11, top: 13.6, spire: 20.2, tip: 21.6, cover: '5f6d68', sides: 4, pinnacles: false, bends: [[15.4, .34]], walls: wall('render', '5d5049', '5f6d68') }] }),
  // St. Hyacinth, LeBreton Street: a steep roof down to the lawn, 1957
  w242715505: plain(wall('brick', '6e413a', 'c9c3b6'), RECT, '6f6d6a', 'https://swjacek.ca/en/parish-history', { towers: [{ at: [-1056.8, 1720.7], turn: -.4, u: [-.7, .7], v: [-.7, .7], from: 12.6, top: 14.4, spire: 17, tip: 18.6, cover: '4b4643', sides: 4, pinnacles: false, walls: wall('render', '4b4643', '4b4643') }] }),
  // The Annunciation, the Orthodox cathedral on LeBreton Street: a brick gable for the bell above the front
  w68588661: plain(wall('brick', '5d3a35', 'c9beab'), ROUND, '57504d', 'https://www.doorsopenontario.on.ca/ottawa/annunciation-to-the-theotokos-saint-nicholas-orthodox-cathedral', { towers: [{ at: [-1216.6, 1270.6], turn: -.389, u: [-2, 2], v: [-.7, .7], from: 14.6, top: 19.4, pinnacles: false }] }),
  // The Ascension, Echo Drive: a small bell turret, flared, under copper
  w481677598: plain(wall('brick', '835140', '93513f'), POINTED, '5a5450', 'https://www.doorsopenontario.on.ca/ottawa/church-of-the-ascension', { low: [[908.7, 1130.3, 8.6]], towers: [{ at: [906.6, 1134.4], turn: -.541, u: [-1, 1], v: [-1, 1], from: 8, top: 10.6, spire: 13.4, tip: 15, cover: '6b9181', sides: 4, pinnacles: false, bends: [[12.9, .7]], walls: wall('render', '8d4a3c', '8d4a3c') }] }),
  // Kitchissippi United, Island Park Drive: a square brick tower beside the gable
  w68850612: plain(wall('brick', '7b6350', 'c3cccc'), RECT, '5e5b58', 'https://www.capitalmodern.ca/modern-places/kitchissippi-united-church', { towers: [{ at: [-3190.4, 3454.4], turn: .5, u: [-2.2, 2.2], v: [-2.2, 2.2], top: 12.9, crown: false, cross: false }] }),

  // The former Erskine Presbyterian, Bronson Avenue, now the Peace Tower Church: rusticated limestone (the City's by-law 2025-174), a tall spire of silver metal between corner turrets. How high the wall of the tower and the spire end is read off the photograph: the survey blurs so thin a point
  w68588553: plain(wall('rubble', 'a5a196', 'cbc5b5'), POINTED, '3b3d41', 'c Erskine Presbyterian, Ottawa.JPG', { buttress: true, towers: [{ at: [-950.1, 1138.6], turn: -.509, u: [-3.3, 3.3], v: [-3.3, 3.3], top: 19.5, spire: 45.5, tip: 47, cover: 'c4c9cd', bends: [[22, .72], [29, .46]] }] }),
  // ---------- walls and roofs only
  w307235302: plain(wall('rubble', 'aca18b', 'bab5a8'), POINTED, '6f675f', 'https://www.doorsopenontario.on.ca/ottawa/southminster-united-church', { buttress: true }),
  w259456332: plain(wall('brick', '7c4a3e', 'cfc4ae'), POINTED, '4b4b4e', 'https://doorsopenontario.on.ca/ottawa/trinity-anglican-church'),
  w249272479: plain(wall('brick', '70423a', 'c4b69f'), POINTED, '55504d', 'https://amp.cbc.ca/news/canada/ottawa/old-ottawa-south-church-finds-new-life-as-mosque-1.6703484'),
  w68665144: plain(wall('brick', '946b52', '6d3a34'), RECT, '454344', 'https://www.capitalmodern.ca/modern-places/marie-mediatrice-communaute-chretienne-saint-frere-andre'),
  w68661941: plain(wall('brick', '6b4835', '8f8a80'), RECT, '8d9496', 'https://www.capitalmodern.ca/modern-places/st-pauls-anglican-church'),
  w68657432: plain(wall('brick', '624c39', 'c6c0b3'), POINTED, '4e4c49', 'c St George\'s Church - Ottawa, ON.jpg'),
  w87372403: plain(wall('stone', 'b2b0a7'), RECT, '6a5b4d', 'c Ottawa (Westboro), Ontario - Chapel of the Holy Spirit, All Saints Anglican Church - 1.jpg'),
  w307246798: plain(wall('stone', 'b6a18f'), RECT, '857a70', 'c Parkdale Baptist Church, Ottawa - 2025 - 1.jpg'),
  w333920712: plain(wall('stone', 'b2ac9d'), ROUND, '5e5b56', 'c St Stephen\'s Presbyterian Ottawa.JPG'),
  w68588602: plain(wall('brick', 'b0805b'), RECT, '5a5651', 'c St. Leopold Mandic Croatian Catholic Church, Ottawa - 2025 - 1a.jpg'),
  w180132357: plain(wall('brick', '6d4537'), POINTED, '53504c', 'k 371407921'),
  w68661109: plain(wall('brick', '8f4a38', 'd5ccb9'), POINTED, '7d7d7a', 'c St. Giles Presbyterian Church, Ottawa - 2025 - 1.jpg'),
  // Fourth Avenue Baptist, on Bank Street: its shape stands in js/newer-buildings.js. The tower's steep crossed gables are drawn as a low point
  w68661171: plain(wall('brick', 'a0614c', 'b9a088'), POINTED, '4a4c50', 'c Fourth Avenue Baptist Church – The Glebe.jpg', { buttress: true, towers: [{ at: [364.25, 2075.4], turn: -.5155, u: [-2.45, 2.45], v: [-2.4, 2.4], top: 15.3, spire: 18.2, sides: 4, cross: false, pinnacles: false }] }),
  w68588600: plain(wall('brick', '7a4a3d', 'dcd8cc'), ROUND, '5b5753', 'k 148435653'),
  w167484408: plain(wall('brick', '8d4c3d'), RECT, '5b5753', 'k 24477059'),
  w464641344: plain(wall('brick', '8a4f3d', 'd2cbba'), POINTED, '4f6c61', 'k 74468975'),
  w68657493: plain(wall('rubble', '8c8375', 'a39a8b'), POINTED, '55585a', 'k 2023816', { buttress: true }),
  w68588350: plain(wall('rubble', '9d968a', 'b3ac9f'), POINTED, '8a877e', 'c Église St. James Hull QC 20190421 160604.jpg'),
  w305633247: plain(wall('brick', '85503f', 'b8ac98'), ROUND, '574a42', 'k 20933023'),
  w68586330: plain(wall('brick', 'b28a55', 'cfc6b0'), RECT, '5d5a55', 'https://teresa-httpsitesgooglecomsitefaithful.blogspot.com/2022/08/church-history-in-vanier.html'),
  w68585945: plain(wall('brick', 'bdae97'), RECT, '6d6e70', 'https://teresa-httpsitesgooglecomsitefaithful.blogspot.com/2022/08/church-history-in-vanier.html'),
  w237316012: plain(wall('brick', 'a18763'), ROUND, '5a5550', 'k 8864658'),
  w68853675: plain(wall('rubble', '8f8b83', 'aaa69d'), POINTED, '7c8387', 'c St Bartholomew\'s Anglican Church Ottawa.jpg'),
  w68665401: plain(wall('rubble', 'afa183', 'c2b699'), POINTED, '4d4d4e', 'c St Margaret\'s (Vanier).JPG'),
  // ---------- after the City's Heritage Register (r: tools/heritage-register.mjs prints an entry)
  w68661024: plain(wall('brick', '7a4e43', 'b9b2a5'), ROUND, '92989b', 'r 262_12025', { towers: [{ at: [-937, 1753], turn: -.393, u: [-2.4, 2.8], v: [-1.8, 3.2], top: 16.6, spire: 19.2, sides: 4, cover: 'b9bec2', pinnacles: false, cross: false }] }),
  w165880475: plain(wall('brick', '7f5041', 'b6ab98'), ROUND, '5b5653', 'r 60_12051', { towers: [{ at: [951, -2145], turn: .2955, u: [-2.8, 2.6], v: [-1.5, 3.9], top: 15.2, crown: false, cross: false }] }),
  w237120936: plain(wall('render', 'dfded8', '2c3b46'), RECT, '6c6f70', 'r 60_13029', { cap: 10.6, domes: [{ at: [-1190, 1134.4], r: 1.7, from: 10, drum: 13, top: 14.8, tip: 16.6, shape: 'round', cover: 'b9b6aa', windows: 6 }] }),
  w237123951: plain(wall('brick', '5e3f38', 'aea597'), RECT, '5b5754', 'r 60_13040'),
  w294669471: plain(wall('brick', '8c6c57', 'b5b2aa'), RECT, '4c4d50', 'r 60_12141', { towers: [{ at: [1143.2, 1530.4], turn: -.3754, u: [-1.3, 1.9], v: [-1.2, 2], top: 13.4, spire: 20.4, tip: 21.2, cover: '33424e', sides: 4, pinnacles: false, crown: false, bends: [[14.2, .42]], walls: wall('stone', 'b9b8b2', '39444c') }] }),
  w68585956: plain(wall('render', 'dddcd4', 'c4c2ba'), POINTED, '5a5c5e', 'r 60_12850', { towers: [{ at: [862.6, -2062.6], turn: .3274, u: [-.9, .9], v: [-.9, .9], from: 8, top: 10.8, spire: 13.2, tip: 13.8, cover: '6a6c6c', sides: 4, pinnacles: false, crown: false }] }),
  w309141905: plain(wall('brick', '6a453c', 'aaa395'), RECT, '43484d', 'r 60_19114')
};
