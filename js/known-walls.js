// js/known-walls.js
// What the walls of the buildings you pass most on Elgin, Bank, Lisgar, Laurier, Rideau and Wellington are made of, looked up one by one,
// by OpenStreetMap id. `source` describes the wall in words. The exact shade is picked here ("brown precast"), and with
// `shade: 'assumed'` the source gives no colour at all. `glass`: which of the three glass walls (js/buildings.js).
// `levels`: the storeys seen on the photograph, where the map has none or another number.
// `shops`: the street with shop fronts that a photograph shows and OpenStreetMap doesn't have.
// `lobby`: no shops behind the glass at street level, but an office.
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
  w68588529: { style: 'strips', colour: 0x7c7973, lobby: true, source: `${PHOTO}Ottawa,_Canada_(19469660541).jpg` }, // the Court House: limestone, few windows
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
  w68710184: { style: 'blank', colour: 0xa59b8d, lobby: true, source: `${PHOTO}Ottawa_police_474_Elgin.jpg` }, // the police: ribbed concrete, no windows upstairs
  w264237279: { style: 'brick', colour: 0x8f5a44, source: 'https://en.wikipedia.org/wiki/Scottish_Ontario_Chambers' }, // brick in several colours
  w40836247: { style: 'stone', colour: LIMESTONE, roof: 'copper', source: 'https://manchesterhistory.net/architecture/1930/postalstation.html' }, // Central Post Office: Queenston limestone
  w55411140: { style: 'ribbon', colour: 0xb3b2ad, source: `${MODERN}elgar-building` }, // light grey brick, strips of windows
  w264388273: { style: 'stone', colour: SANDSTONE, source: 'https://pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=454' }, // Connaught Building: sandstone
  w230598616: { style: 'grid', colour: 0xbca596, source: `${MODERN}pearkes-building` }, // National Defence: precast with reddish granite
  // Bank
  w264388285: { style: 'stone', colour: 0xa8a399, source: `${PHOTO}220_Sparks_St,_Ottawa.jpg` }, // the corner of Sparks: limestone
  w264789614: { style: 'wide', colour: 0xc3c3be, source: `${PHOTO}200_Sparks_St,_Ottawa_-_03.jpg` }, // white tiles around wide windows
  w264388283: { style: 'grid', colour: 0xada287, source: `${PHOTO}71-77_Bank_Street.jpg` }, // Sovereign Building: buff
  w264388284: { style: 'brick', colour: 0x5f3d30, source: `${PHOTO}Queen_Street_at_Bank_looking_East.jpg` },
  w37584460: { style: 'piers', colour: 0xa9a59c, source: `${PHOTO}99_Bank_Street_-_04.jpg` }, // Sun Life: concrete piers, dark glass
  w40836253: { style: 'glass', glass: 5, source: `${PHOTO}C.D._Howe_Building_-_08.jpg` }, // C.D. Howe: blue mirror glass
  w167409813: { style: 'ribbon', colour: 0x8d8f91, source: `${PHOTO}Bank_Street_Chambers.jpg` },
  w272850648: { style: 'grid', colour: 0xa39c8f, source: `${PHOTO}250_Albert_-_01.jpg` }, // precast
  w264388282: { style: 'piers', colour: 0xa19a8b, shops: 'Bank Street', source: `${PHOTO}109_Bank_-_Albert_-_04.jpg` }, // the former Hydro building: carved limestone
  w264535157: { style: 'stone', colour: 0x9d9c96, source: `${PHOTO}109-117_Bank_St,_Ottawa.jpg` },
  w264534315: { style: 'ribbon', colour: 0xa9aeb0, source: `${PHOTO}Telus_House,_Ottawa_-_04.jpg` },
  w249206854: { style: 'brick', colour: 0x856a49, levels: 3, source: `${PHOTO}Sunburst_Building_-_01.jpg` }, // Sunburst Building: tan brick
  ...each(['w584817954', 'w249207941', 'w584817955', 'w584817956', 'w584817957', 'w584817958', 'w584817959', 'w265138075'], { style: 'brick', colour: 0x87503e, shops: 'Bank Street', source: `${PHOTO}131-157_Bank_Street.jpg` }), // 133 to 157
  w249207712: { style: 'brick', colour: 0x844a3d, source: `${PHOTO}132_Bank_-_Slater.jpg` },
  w249207943: { style: 'grid', colour: 0x83745b, source: `${PHOTO}Jack_Layton_Building_-_03.jpg` }, // Jack Layton Building: tan brick
  w264198624: { style: 'grid', colour: 0xcfcdc7, source: `${PHOTO}L_esplanade_Laurier_-_podium.jpg` }, // white frames, like the towers behind it
  w258419187: { style: 'blank', colour: 0xb9c0b6, source: `${PHOTO}174_Bank_Street.jpg` }, // parking behind frosted glass
  w167409879: { style: 'stone', colour: LIMESTONE, levels: 2, source: `${PHOTO}186_Bank_Street_-_01.jpg` }, // Bank of Nova Scotia
  w264389421: { style: 'ribbon', colour: 0x7f8a63, source: `${PHOTO}187_Bank_Street_-_02.jpg` }, // green panels
  w264389422: { style: 'ribbon', colour: 0x9c9894, source: `${PHOTO}203-209_Bank_Street.jpg` },
  w167410334: { style: 'glass', glass: 3, source: `${PHOTO}203-209_Bank_Street.jpg` }, // dark blue mirror glass
  w244374662: { style: 'brick', colour: 0x5a4037, shops: 'Bank Street', source: `${PHOTO}211_Bank_Street.jpg` },
  w617651266: { style: 'brick', colour: 0x7b4338, shops: 'Bank Street', source: `${PHOTO}219_Bank_St.jpg` },
  w131908854: { style: 'brick', colour: 0x935a42, levels: 3, shops: 'Bank Street', source: `${PHOTO}219_Bank_St.jpg` },
  ...each(['w765258650', 'w131908846'], { style: 'brick', colour: 0xcfcec8, shops: 'Bank Street', source: `${PHOTO}219_Bank_St.jpg` }), // painted white
  w617647298: { style: 'brick', colour: 0x7f4a38, source: `${PHOTO}Food_truck_Lisgar_Bank_-_01.jpg` },
  w131908191: { style: 'brick', colour: 0x8f4a37, source: `${PHOTO}243-249_Bank_St.jpg` },
  w131908188: { style: 'grid', colour: 0x82848a, source: `${PHOTO}243-249_Bank_St.jpg` }, // Imperial Building: grey panels
  w131639131: { style: 'ribbon', colour: 0x667077, source: `${PHOTO}271-277_Bank_St.jpg` }, // painted grey
  w131639128: { style: 'grid', colour: 0x935a49, source: `${PHOTO}271-277_Bank_St.jpg` }, // pink brick around wide windows
  w131639135: { style: 'brick', colour: 0x7d4b3a, source: `${PHOTO}294_Bank_Street.jpg` }, // the former Bank of Montreal and the grocery behind it
  w584817994: { style: 'brick', colour: 0x844435, levels: 3, source: `${PHOTO}Somerset_House_-_01.jpg` }, // Somerset House
  w584817993: { style: 'blank', colour: 0x303236, source: `${PHOTO}Somerset_House_-_01.jpg` }, // dark slats
  w585000496: { style: 'brick', colour: 0x96714f, levels: 2, source: `${PHOTO}301-305_Bank_Street.jpg` },
  w131639134: { style: 'brick', colour: 0x7c4a3b, source: `${PHOTO}301-305_Bank_Street.jpg` },
  w460109609: { style: 'brick', colour: 0x844b3a, source: `${PHOTO}311-313_Bank_St.jpg` },
  w460109608: { style: 'ribbon', colour: 0x3c4045, source: `${PHOTO}323_Bank_Street_-_02.jpg` },
  w305170192: { style: 'blank', colour: 0x96623f, source: `${PHOTO}323_Bank_Street_-_04.jpg` }, // Barrymore's
  w305170066: { style: 'brick', colour: 0x9f8562, levels: 2, source: `${PHOTO}359-363_Bank_Street.jpg` },
  w458001162: { style: 'brick', colour: 0x9c4a30, source: `${PHOTO}365-375_Bank_Street.jpg` },
  w370464251: { style: 'brick', colour: 0x854a39, shops: 'Bank Street', source: `${PHOTO}375_Bank_Street_-_03.jpg` },
  w258419366: { style: 'ribbon', colour: 0xb1aeaa, source: `${PHOTO}377_Bank_Street.jpg` }, // the postal workers’ union
  w460109610: { style: 'ribbon', colour: 0xa9b0b3, source: `${PHOTO}391_Bank_Street_-_03.jpg` },
  w460109611: { style: 'brick', colour: 0x74392f, source: `${PHOTO}395_Bank_Street.jpg` },
  w370464403: { style: 'brick', colour: 0x83483a, source: `${PHOTO}399_Bank_Street.jpg` },
  w258419363: { style: 'brick', colour: 0x7a4739, levels: 3, source: `${PHOTO}Staples_-_403_Bank_Street.jpg` },
  w460440205: { style: 'brick', colour: 0x8a4e3b, levels: 2, source: `${PHOTO}425_Bank_Street.jpg` },
  w460440206: { style: 'blank', colour: 0x8f8670, source: `${PHOTO}455_Bank_Street_-_01.jpg` }, // corrugated metal
  w460440207: { style: 'wide', colour: 0xc6c7c5, source: `${PHOTO}455_Bank_Street_-_01.jpg` },
  w313342274: { style: 'brick', colour: 0x9a6340, roof: '#3a322f', mansard: [3.4, 2], source: `${PHOTO}430_Bank_St,_Ottawa.jpg` }, // 434
  w375748979: { style: 'brick', colour: 0x563c35, shops: 'Bank Street', source: `${PHOTO}430_Bank_St,_Ottawa.jpg` },
  w621042829: { style: 'brick', colour: 0x9a302a, source: `${PHOTO}430_Bank_St,_Ottawa.jpg` }, // 428: painted red
  w258419610: { style: 'condo', colour: 0xb4b9bb, source: `${PHOTO}455_Bank_Street_-_05.jpg` }, // Central: glass on the corner
  w258419364: { style: 'condo', colour: 0xb4b9bb, source: `${PHOTO}360_McLeod_Street_-_03.jpg` },
  w237170711: { style: 'blank', colour: 0xa39a88, source: `${PHOTO}450_Bank_Street_-_04.jpg` }, // the gas station
  // Lisgar
  w167410331: { style: 'ribbon', colour: 0xc9d2d2, source: `${PHOTO}Food_truck_Lisgar_Bank_-_01.jpg` }, // Century Building: white bands, pale glass
  w466683863: { style: 'brick', colour: 0x6f513a, shops: 'Lisgar Street', source: `${PHOTO}315_Lisgar_St,_Ottawa.jpg` }, // the Bible House, 1922
  w253168631: { style: 'homes', colour: 0x44454a, source: `${PHOTO}300_Lisgar_St.jpg` }, // dark brick
  w765258651: { style: 'homes', colour: 0x57534f, source: `${PHOTO}287_Lisgar_St,_Ottawa.jpg` }, // dark grey brick
  w310452098: { style: 'brick', colour: 0x985339, source: `${PHOTO}287_Lisgar_St,_Ottawa.jpg` }, // 281
  w131639572: { style: 'homes', colour: 0x724e40, source: `${PHOTO}264_Lisgar_Street.jpg` },
  w131639574: { style: 'homes', colour: 0xb1ab9e, railing: 'panels', source: `${PHOTO}250-252_Lisgar_St,_Ottawa.jpg` }, // 258: concrete
  w31813293: { style: 'homes', colour: 0xb9bab8, source: `${PHOTO}264_Lisgar_Street.jpg` }, // Wentworth Plaza
  w585001817: { style: 'brick', colour: 0xcdcdc9, roof: '#55534f', source: `${PHOTO}250-252_Lisgar_St,_Ottawa.jpg` }, // 252: painted white
  w305636453: { style: 'brick', colour: 0x7a5240, roof: '#4c4742', source: `${PHOTO}250_Lisgar_St,_Ottawa.jpg` },
  w305636705: { style: 'brick', colour: 0xa65f3e, roof: '#4c4a48', source: `${PHOTO}231_Lisgar_St,_Ottawa.jpg` },
  w305636280: { style: 'brick', colour: 0x82483a, roof: '#55504a', source: `${PHOTO}230-234_Lisgar_St,_Ottawa.jpg` },
  w305636450: { style: 'brick', colour: 0x74332d, roof: '#55504a', source: `${PHOTO}230-234_Lisgar_St,_Ottawa.jpg` },
  w305636452: { style: 'brick', colour: 0x553f34, roof: '#55504a', source: `${PHOTO}230-234_Lisgar_St,_Ottawa.jpg` },
  w31813297: { style: 'homes', colour: 0xcac7bf, source: `${PHOTO}231_Lisgar_Street,_Ottawa.jpg` }, // white brick
  w264527835: { style: 'wide', colour: 0xd3d5d4, source: `${PHOTO}Metcalfe_-_Lisgar.jpg` }, // white panels
  w167815887: { style: 'condo', colour: 0xc6cccd, source: `${PHOTO}Metcalfe_-_Lisgar.jpg` }, // Tribeca
  ...each(['w131639534', 'w649306160'], { style: 'brick', colour: 0xae926b, roof: '#4a5d62', mansard: [4.2, 1.8], source: `${PHOTO}182-184_Lisgar_Street.JPG` }), // buff brick
  w239931353: { style: 'brick', colour: 0x733f3a, roof: '#494c52', source: `${PHOTO}Magee_House.jpg` }, // red brick, slate
  w68588412: { style: 'stone', colour: 0x6f7776, roof: '#aaa79f', mansard: [5.2, 2], source: `${PHOTO}Lisgar_Collegiate_Institute_east_wing_Ottawa.jpg` }, // Lisgar Collegiate: rough grey stone
  w87372258: { style: 'strips', colour: 0x9a958b, source: `${PHOTO}Lisgar_Collegiate_Institute_South's_Building.jpg` }, // pale stone blocks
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

// The sights of the larger map that are plain buildings, looked up in the same way. Only the new ride has them.
export const KNOWN_FARTHER = new Map(Object.entries({
  w103438401: { style: 'blank', colour: 0x96948c, roof: '#5f7336', source: `${PHOTO}Canadian_War_Museum_01.jpg` }, // the War Museum: raw concrete, hardly a window, under a roof of grass
  w68586146: { style: 'blank', colour: 0xcdb26a, roof: '#a9adb0', source: `${PHOTO}Aberdeen_Pavilion_–_Lansdowne.jpg` }, // the Aberdeen Pavilion: yellow, under a silver roof
  w110560917: { style: 'glass', glass: 4, source: `${PHOTO}Ottawa_Train_Station.JPG` }, // the station: glass between dark steel
  w165790945: { style: 'brick', colour: 0xc2a06c, roof: '#43494d', source: `${PHOTO}Laurier_House.jpg` }, // Laurier House: buff brick under dark slate
  w491014703: { style: 'stone', colour: 0x8f5f49, roof: 'copper', source: `${PHOTO}Dominion_Observatory,_Ottawa,_by_Wilder.jpg` }, // the Observatory: red stone and a copper dome
  w68588404: { style: 'stone', colour: 0x9c9a94, roof: '#595c5e', source: `${PHOTO}Earnscliffe_Ottawa_2007.jpg` }, // Earnscliffe: grey limestone
  w167409976: { style: 'stone', colour: 0xb4b3ad, source: `${PHOTO}Fleet_Street_Pumping_Station_-_05.jpg` }, // the pumping station: pale limestone
  w68588595: { style: 'ribbon', colour: 0xbcae97, roof: '#5d6b62', source: `${PHOTO}CanadianMuseumofHistoryOverview.jpg` } // the Museum of History: long bands of pale stone
}));
