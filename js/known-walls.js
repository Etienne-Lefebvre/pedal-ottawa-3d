// js/known-walls.js
// What the walls of the buildings you pass most on Elgin, Laurier, Rideau and Wellington are made of, looked up one by one,
// by OpenStreetMap id. `source` describes the wall in words. The exact shade is picked here ("brown precast"), and with
// `shade: 'assumed'` the source gives no colour at all. `glass`: which of the three glass walls (js/buildings.js).

const MODERN = 'https://capitalmodern.ca/modern-places/';
const LIMESTONE = 0xc9bfa6, SANDSTONE = 0x928775;

export const KNOWN_WALLS = new Map(Object.entries({
  // Elgin
  w649306156: { style: 'piers', colour: 0xc4bcad, shade: 'assumed', source: `${MODERN}bell-canada-place` }, // One60: precast pilasters
  w237613104: { style: 'glass', glass: 5, source: 'https://www.canadianconsultingengineer.com/jim-flaherty-building-takes-up-position-in-nations-capital' }, // 90 Elgin
  w68588529: { style: 'grid', colour: LIMESTONE, source: 'https://en.wikipedia.org/wiki/Ottawa_Courthouse' }, // limestone
  w264237280: { style: 'brick', colour: 0x7e4033, source: 'https://www.pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=449' }, // Central Chambers: red brick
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
