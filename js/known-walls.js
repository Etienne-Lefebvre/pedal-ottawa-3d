// js/known-walls.js
// What the walls of the buildings you pass most on Elgin, Laurier, Rideau and Wellington are made of, looked up one by one,
// by OpenStreetMap id. `source` describes the wall in words. The exact shade is picked here ("brown precast"), and with
// `shade: 'assumed'` the source gives no colour at all. `glass`: which of the three glass walls (js/buildings.js).
// `roof`: 'copper', or the colour of a sloping roof. `mansard`: [how far below the top it starts, how far it leans in], in metres.
// The photographs on Wikimedia Commons (PHOTO) show the building itself: from those, the kind of wall, colour and roof are read.

const MODERN = 'https://capitalmodern.ca/modern-places/';
const PHOTO = 'https://commons.wikimedia.org/wiki/File:', WALK = `${PHOTO}CFMS_DSC_`; // (WALK: one photographer's walk down Elgin, 2010)
const LIMESTONE = 0xc9bfa6, SANDSTONE = 0x928775;

const each = (ids, look) => Object.fromEntries(ids.map((id) => [id, look]));

export const KNOWN_WALLS = new Map(Object.entries({
  // Elgin
  w649306156: { style: 'piers', colour: 0xc4bcad, shade: 'assumed', source: `${MODERN}bell-canada-place` }, // One60: precast pilasters
  w237613104: { style: 'glass', glass: 5, source: 'https://www.canadianconsultingengineer.com/jim-flaherty-building-takes-up-position-in-nations-capital' }, // 90 Elgin
  w264237278: { style: 'grid', colour: 0xb29b78, source: `${PHOTO}Windows_on_Ottawa_(40461041373).jpg` }, // The Chambers: tan precast
  w264237281: { style: 'stone', colour: 0x8d8575, source: `${PHOTO}Bell_Block,_40_Elgin.jpg` }, // Bell Block
  w1353212025: { style: 'wide', colour: 0xb9bebb, source: `${PHOTO}British_High_Commission_in_Canada,_Ottawa,_Ontario_(29775012240).jpg` }, // 80 Elgin: pale frames, blue-green panels
  w264237280: { style: 'wide', colour: 0x894f3f, source: `${PHOTO}Central_Chambers,_Ottawa.jpg` }, // Central Chambers: brick around wide windows
  w167410239: { style: 'stone', colour: 0xc6bda9, roof: 'copper', source: `${PHOTO}Lord_Elgin_Hotel,_100_Elgin_St.jpg` },
  w264223338: { style: 'brick', colour: 0xb5a88c, roof: '#5c6672', mansard: [3.8, 1.6], source: `${PHOTO}150_Elgin.jpg` }, // Grant House
  w68588529: { style: 'strips', colour: 0x7c7973, source: `${PHOTO}Ottawa,_Canada_(19469660541).jpg` }, // the Court House: limestone, few windows
  w131639532: { style: 'brick', colour: 0x8f4f3c, source: `${PHOTO}Elgin_Street,_Ottawa_20130907_112944.jpg` }, // The Elgin
  w131639531: { style: 'brick', colour: 0x8f4f3c, source: `${PHOTO}Elgin_Street,_Ottawa_20130907_112944.jpg` },
  w257697575: { style: 'brick', colour: 0x4f3e35, source: `${WALK}0082_(4980792953).jpg` }, // the bank at Somerset
  w257697211: { style: 'brick', colour: 0x874b3d, roof: '#35342f', source: `${WALK}0078_(4980799191).jpg` }, // the hall of St. John's
  w257616151: { style: 'brick', colour: 0x744435, source: `${PHOTO}277-283_Elgin_Street.jpg` },
  w31813278: { style: 'homes', colour: 0xc4c2bc, railing: 'panels', source: `${WALK}0059_(4981441014).jpg` }, // the Business Inn: concrete, balconies
  w257710776: { style: 'brick', colour: 0x773832, source: `${WALK}0066_(4981428198).jpg` }, // The Waverley
  w257710775: { style: 'brick', colour: 0x5d4238, source: `${WALK}0059_(4981441014).jpg` },
  w257711172: { style: 'brick', colour: 0x5f4336, source: `${WALK}0071_(4981416858).jpg` }, // 340
  w257711178: { style: 'brick', colour: 0x5c3d33, source: `${WALK}0071_(4981416858).jpg` }, // 342 to 346
  w257711073: { style: 'brick', colour: 0x794437, source: `${WALK}0068_(4981421154).jpg` }, // 351 to 361
  w257711134: { style: 'granite', colour: 0xa9a7a2, source: `${WALK}0070_(4980811763).jpg` }, // 366: once a bank
  w220351830: { style: 'brick', colour: 0x7c4436, source: `${WALK}0043_(4981472132).jpg` }, // 370
  w293485735: { style: 'brick', colour: 0x35504c, source: `${PHOTO}Elgin_Street_Diner,_IMG_4587_(15520139526).jpg` }, // painted
  w293485751: { style: 'brick', colour: 0x9a5a48, source: `${WALK}0043_(4981472132).jpg` }, // 380
  w257845927: { style: 'brick', colour: 0x83433a, source: `${PHOTO}Elgin_Street,_Ottawa_20130907_112749.jpg` }, // Holbrook
  w257835794: { style: 'brick', colour: 0x8f4d3b, source: `${WALK}0051_(4980847147).jpg` }, // Royal Court
  w257835795: { style: 'brick', colour: 0x685740, source: `${WALK}0048_(4981465350).jpg` }, // Annedale Court
  w257835806: { style: 'brick', colour: 0x974636, source: `${WALK}0009_(4981522824).jpg` }, // The Mackenzie: painted
  w257836095: { style: 'brick', colour: 0x8c4a38, source: `${WALK}0006_(4980922995).jpg` }, // Queen Mary
  w257836096: { style: 'brick', colour: 0x773d35, source: `${WALK}0041_(4981474332).jpg` },
  w257710222: { style: 'brick', colour: 0x644c34, source: `${WALK}0005_(4980925251).jpg` }, // The Wallace
  w257845745: { style: 'brick', colour: 0x553a32, source: `${WALK}0014_(4981515498).jpg` }, // Park Square
  ...each(['w543217645', 'w543217644', 'w543217643', 'w257845746'], { style: 'brick', colour: 0x6c4034, roof: '#4a4b4f', mansard: [3.4, 2.6], source: `${PHOTO}Elgin_-_Argyle.jpg` }), // 437 to 443
  ...each(['w257845744', 'w543217638', 'w543217639', 'w543217640', 'w543217641'], { style: 'brick', colour: 0x9d553a, roof: '#2c2c2e', mansard: [2.8, 1.1], source: `${PHOTO}Elgin_-_Argyle.jpg` }), // a row on Argyle
  w98894185: { style: 'homes', colour: 0x959187, railing: 'panels', source: `${PHOTO}Elgin_Square_Apts.jpg` }, // concrete, balcony fronts too
  w68710184: { style: 'blank', colour: 0xa59b8d, source: `${PHOTO}Ottawa_police_474_Elgin.jpg` }, // the police: ribbed concrete, no windows upstairs
  w264237279: { style: 'brick', colour: 0x8f5a44, source: 'https://en.wikipedia.org/wiki/Scottish_Ontario_Chambers' }, // brick in several colours
  w40836247: { style: 'stone', colour: LIMESTONE, roof: 'copper', source: 'https://manchesterhistory.net/architecture/1930/postalstation.html' }, // Central Post Office: Queenston limestone
  w55411140: { style: 'ribbon', colour: 0xb3b2ad, source: `${MODERN}elgar-building` }, // light grey brick, strips of windows
  w264388273: { style: 'stone', colour: SANDSTONE, source: 'https://pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=454' }, // Connaught Building: sandstone
  w230598616: { style: 'grid', colour: 0xbca596, source: `${MODERN}pearkes-building` }, // National Defence: precast with reddish granite
  // Wellington
  w40836246: { style: 'stone', colour: SANDSTONE, roof: 'copper', source: 'https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=14127' }, // olive sandstone
  w40836250: { style: 'glass', glass: 4, source: `${MODERN}bank-of-canada` }, // reflective glass, copper mullions
  w40836251: { style: 'stone', colour: LIMESTONE, source: 'https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=4374' }, // East Memorial: smooth stone
  w40836248: { style: 'stone', colour: LIMESTONE, source: `${MODERN}wellington-building-addition` }, // Indiana limestone
  w167464019: { style: 'stone', colour: LIMESTONE, source: 'https://en.wikipedia.org/wiki/Victoria_Building_(Ottawa)' }, // limestone
  w55448967: { style: 'stone', colour: LIMESTONE, shade: 'assumed', source: 'https://en.wikipedia.org/wiki/Sir_John_A._Macdonald_Building' }, // a bank of 1932
  // Beside the Ottawa Locks (the grey is from the photographs in tools/data/landmark-photos.md)
  w128142335: { style: 'stone', colour: 0xb3aca0, source: 'https://parks.canada.ca/lhn-nhs/on/rideau/histoire-history/histoire-decluse-lock-history/ottawa' }, // Bytown Museum: limestone
  w264165569: { style: 'stone', colour: 0xa8a49a, source: 'https://rideau-info.com/canal/articles/lockstation-offices.html' }, // the lock office of 1884
  // Rideau
  w128148858: { style: 'stone', colour: LIMESTONE, shade: 'assumed', source: 'https://www.ctvnews.ca/ottawa/article/residential-towers-and-165-room-hotel-proposed-for-former-hudsons-bay-building-on-rideau-street/' }, // 73 Rideau: stone, 1920s
  w68588424: { style: 'glass', glass: 5, source: 'https://bharchitects.com/en/project/rideau-centre-expansion-and-renewal/' }, // Rideau Centre
  // Laurier, and the streets that cross it
  w264538297: { style: 'grid', colour: 0xc6bba6, shade: 'assumed', source: 'https://saraschok.com/en/project-university-dottawa' }, // Desmarais: precast
  w66923911: { style: 'grid', colour: 0xbcb09c, shade: 'assumed', source: `${MODERN}ottawa-journal-building` }, // Jean Edmonds: precast, recessed windows
  w66923924: { style: 'grid', colour: 0x6f5646, source: `${MODERN}ottawa-journal-building` }, // clad in brown metal
  w37584164: { style: 'homes', colour: 0xb3aca0, source: `${MODERN}bay-laurier-place` }, // smooth concrete, balconies
  w167409878: { style: 'grid', colour: 0xa88777, source: `${MODERN}sir-wilfrid-laurier-building` }, // pinkish brown precast
  w264198623: { style: 'grid', colour: 0xe4e2db, source: `${MODERN}lesplanade-laurier` }, // white marble
  w264198622: { style: 'grid', colour: 0xe4e2db, source: `${MODERN}lesplanade-laurier` },
  w31813304: { style: 'homes', colour: 0xb1a999, source: `${MODERN}queen-elizabeth-towers` }, // all concrete
  w59377359: { style: 'piers', colour: 0x80634e, source: `${MODERN}manulife-building` }, // brown precast, vertical grooves
  w59377356: { style: 'grid', colour: 0xa59c8c, source: `${MODERN}219-laurier-ave-west` }, // rough concrete panels
  w167409880: { style: 'grid', colour: 0xb7ad9b, source: `${MODERN}narono-building` }, // striped precast
  w264223342: { style: 'ribbon', colour: 0x4d4a48, source: `${MODERN}ibm-building` }, // dark spandrels
  w167468118: { style: 'homes', colour: 0xb5ae9f, source: `${MODERN}centretown-place` }, // smooth concrete, balconies
  w55439780: { style: 'piers', colour: 0xd0c9ba, source: `${MODERN}varette-building` }, // light precast, ribs
  w66923914: { style: 'grid', colour: 0xc8b797, source: `${MODERN}275-slater` }, // beige, like a waffle
  w131639118: { style: 'grid', colour: 0xa9673f, source: `${MODERN}the-national-building` }, // orange brick
  w264234991: { style: 'ribbon', colour: 0x7b5b45, source: `${MODERN}jackson-building` }, // earthy brown brick
  w167409820: { style: 'grid', colour: 0xb8ae9d, shade: 'assumed', source: `${MODERN}copeland-building` },
  w264225733: { style: 'glass', glass: 3, source: `${MODERN}commonwealth-building` }, // granite and blue reflective glass
  w264181600: { style: 'glass', glass: 4, source: `${MODERN}place-de-ville-tower-a-and-b` }, // black steel, dark glass
  w264181602: { style: 'glass', glass: 4, source: `${MODERN}place-de-ville-tower-a-and-b` },
  w264170761: { style: 'glass', glass: 4, source: `${MODERN}place-de-ville-tower-c` },
  w84462704: { style: 'glass', glass: 3, source: `${MODERN}centennial-towers` }, // blue reflective glass
  w167462717: { style: 'homes', colour: 0xc9c1b1, source: `${MODERN}marriott-hotel` }, // light concrete, balconies
  w131639112: { style: 'grid', colour: 0x4f3a30, source: `${MODERN}the-sheraton` }, // dark brown brick
  w55411723: { style: 'piers', colour: 0xd9d6cd, source: `${MODERN}116-lisgar` }, // white concrete columns
  w55439787: { style: 'ribbon', colour: 0xd8d5cc, source: `${MODERN}fuller-building` }, // white brick
  w167409819: { style: 'ribbon', colour: 0xc5b18c, source: `${MODERN}222-queen-street` }, // buff precast at every floor
  w167409816: { style: 'grid', colour: 0xa39b8c, source: `${MODERN}concord-building` }, // rough concrete panels
  w131639111: { style: 'grid', colour: 0xc0a267, source: `${MODERN}savoy-hotel` }, // yellow brick
  w258419395: { style: 'grid', colour: 0xbdb3a1, shade: 'assumed', source: `${MODERN}kent-medical` }, // precast
  w264220226: { style: 'stone', source: `${MODERN}legion-building` }, // stone blocks
  w257836314: { style: 'homes', colour: 0x7d5a45, railing: 'white', source: `${MODERN}the-elphin` }, // brown brick, white railings
  w255223531: { style: 'ribbon', colour: 0xdad7ce, source: `${MODERN}the-summit` }, // white brick, ribbon windows
  w264415451: { style: 'homes', colour: 0xa8a092, source: `${MODERN}friel-towers` }, // raw concrete
  w319810523: { style: 'homes', colour: 0xa8a092, source: `${MODERN}friel-towers` },
  w68710212: { style: 'ribbon', colour: 0xc2b59b, source: `${MODERN}colonel-by-hall` }, // beige concrete
  w68709953: { style: 'grid', colour: 0xc9ab5f, source: `${MODERN}marion-hall` }, // yellow tile
  w167816235: { style: 'ribbon', colour: 0xa39b8d, source: `${MODERN}ottawa-public-library-central-branch` }, // massive concrete
  w167816507: { style: 'grid', colour: 0xbab09e, shade: 'assumed', source: `${MODERN}podium-building` } // precast
}));
