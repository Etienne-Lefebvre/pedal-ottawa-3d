// js/seen-walls.js — what the walls of single buildings look like, read off a public photograph of each, one building on a line:
//   OpenStreetMap id | its look, in the words of js/look.js | the photograph | what it is
// The photographs: k and a number is a street photo on KartaView (CC BY-SA 4.0, by its contributors; api.kartaview.org/2.0/photo/<number>), c and a name a file on Wikimedia Commons,
// anything else an address. What a photo doesn't show, such as the back of a house, follows from the side it shows. Colours are chosen by eye and allow for the light of the day.
// next/tools/split.mjs puts these into the ride: they come before js/known-walls.js and the guesses of js/wall-colours.js.
const LINES = `
w230598618 | concrete:aca08e L16 grid b3.1 w2.3x2.15 s.9 p2x1 top6.2 skip6.5 g8.3 columns blank13 in:98826a | c Pearkes_Building_main_tower_Rideau_Canal.jpg | National Defence, north tower
w264550310 | concrete:aca08e L16 grid b3.1 w2.3x2.15 s.9 p2x1 top6.2 skip6.5 g8.3 columns blank13 in:98826a | c Pearkes_Building.jpg | National Defence, south tower
w230598616 | concrete:aca08e L11 grid b3.1 w2.3x2.15 s.9 p2x1 top1.2 skip2.7 g8.3 columns blank5 in:98826a | c Major-General_George_R._Pearkes_Building.jpg | National Defence, between the towers
w31813293 | stucco:cdc8be L10 punch b3.9 w2.6x1.5 bal:xx. rail:panel rc:7b838a slab:8f8e8a blank17 | k 33004104 | Wentworth Plaza, 257 Lisgar
w255396939 | brick:7c5a4e L5 b3.4 w1.7x1.4 bal:xx. rail:panel rc:8c2c2c blank14 ends:stucco-d6cba8 | k 19135284 | Shepherds of Good Hope, 208 St. Andrew
w231248419 | buff:b59d74 L6 b3.6 w2x1.4 bal:x rail:bars rc:2a2a2a blank12 | k 19134865 | Youville Court, 180 Bruyère
w68588372 | buff:8a7052 L12 b3.5 w1.7x1.7 bal:x rail:panel rc:94826a blank15 in:c9b68e | k 16122339 | 110 Boteler
w68588618 | buff:857355 L13 b3.5 w2.2x1.5 bal:x rail:panel rc:a69c88 slab:b3a994 blank15 | k 40352567 | 100 Boteler
w68588374 | brick:86483a L13 grid b3.5 w2.8x1.9 d.12 p2x1 fr:dcdad3 | k 156151093 | The Sussex, 40 Boteler
w645789784 | stone:8f8d86 L5 b3.6 w1.3x1.8 lintel closed | k 216763943 | the old E. B. Eddy building at Place du Portage
w68588595 | stone:cabfa5 L4 bands b8 w8x2 d.5 columns | k 216763847 | Canadian Museum of History
w68588601 | stone:cfc4a8 L5 bands b8 w8x1.7 d.6 | k 216763879 | Canadian Museum of History, curatorial building
w264164470 | granite:a18f8b L6 bands b7 w7x2 d.1 low2:granite-a18f8b fr:9aa4aa | k 265184773 | National Gallery, wing by the river
w68588666 | granite:a18f8b L5 bands b7 w7x2 d.1 low2:granite-a18f8b fr:9aa4aa | k 265184809 | National Gallery, curatorial wing
w68588512 | stone:a69e8b L3 b4 w1.6x2.3 lintel | k 265184829 | Royal Canadian Mint
w68588710 | stone:a8946c L3 b3.6 w2x2.6 p2x3 trim:c9c2b0 | k 265184813 | 330 Sussex Drive, Global Centre for Pluralism
w230488853 | stone:9a968c L6 b3.2 w1.3x1.5 fr:e4e2dc | k 336238149 | Bruyère hospital, Sussex Drive side
w172677630 | stone:9b958a L4 b3 w1.2x2 fr:e0ddd5 | k 336238139 | La Salle Academy, 373 Sussex Drive
w264388275 | stone:8f8978 L4 b3 w1.1x1.9 | k 77980137 | Gallery Court, 15/35 Murray Street
w305807052 | brick:7d3f35 L3 b3 w1.2x1.9 arch | k 59399745 | ByWard Blue Inn, 157 Clarence Street
w640560917 | brick:6b4536 L10 b3.4 w1.7x1.5 bal:xx.. rail:bars rc:9a9690 blank14 | k 147691485 | York Towers, 145 York Street
w39036376 | concrete:b3ada1 L3 piers b3 w2.2x6 p2x4 d.7 fr:8b9699 | k 27703170 | National Gallery of Canada
w252962909 | stone:b3a791 L5 b5.5 w4x2.3 p3x1 | k 77015065 | 100 Murray Street
w264388278 | buff:c6ab74 L6 b4 w1.8x1.6 bal:x.. rail:bars rc:e6e2d8 low2:stone-cfc9bb | k 216763551 | 145 Clarence Street
w452480950 | brick:8f4a35 L4 b3.2 w1.9x1.6 p2x1 | k 21097461 | The Caulin Block, Dalhousie Street
w252963684 | brick:7a3f35 L4 b3.6 w1.6x2.2 low1:stone-b5a888 | k 165924541 | Résidence Montfort Renaissance, 162 Murray Street
w231246394 | brick:6e4a3c L7 b4.5 w1.4x1.5 up7:siding-9b9fa0 | k 33405365 | 312 Cumberland Street
w252992172 | brick:8a4236 L8 b4.3 w1.1x1.5 arch bal:x.xx.. rail:bars rc:4a4a46 blank:nw | k 59393935 | 309 Cumberland Street
w167816703 | concrete:a9a294 L15 grid b5.8 w4.8x2.3 p3x1 bal:x rail:glass inset rc:cfd3d0 in:6f8a86 | k 165924609 | York Plaza, 134 York Street
w379230663 | siding:d2d3cf L6 b4.5 w2.2x2 bal:x. rail:panel rc:3c4043 low1:brick-6e4a3c up6:siding-8d8f90 | k 165924625 | 360 Lofts, Cumberland Street
w89174263 | brick:8a3f35 L14 b4 w2.6x1.7 p2x1 fr:e4e4e0 bal:xxx... rail:glass rc:cfd6d6 slab:c9c6be | k 165924609 | East Market 1, 180 York Street
w264201876 | brick:8f4434 L11 b4.2 w3x1.8 p2x1 fr:dcdcd8 bal:xxx... rail:glass rc:c5cfcf slab:bdb9b0 | k 10445375 | East Market 2, 383 Cumberland Street
w165789183 | brick:6d3a32 L3 b3.6 w1.4x2.6 p2x3 fr:cfcdc6 | k 147172137 | 350 King Edward Avenue
w229833075 | concrete:9b8a78 L11 piers b1.6 w1.3x1.9 in:3d4a4c fr:2e3436 d.25 blank12 | k 57371921 | Theo Residence, 305 Rideau Street
w458183988 | brick:7c4234 L8 b3.6 w1.1x1.5 bal:..x rail:bars rc:55504a top1.6 cap:b9b5aa | k 56346845 | 110 Nelson Street
w628364482 | brick:8d4a38 L10 b3.3 w1x1.5 bal:..xxx rail:glass rc:5f7488 slab:b0a99c columns blank:se | k 14407127 | The Astro, 154 Nelson Street
w152493249 | buff:c2a77c L8 b3.8 w1.8x1.5 trim:d9cfb5 bal:x... rail:bars rc:3a3f3a | k 147172215 | Friel Residence, 240 Friel Street
w319810523 | buff:8f8069 L13 b3.6 w1.6x1.4 bal:xx. rail:panel rc:a39680 blank14 | k 9434393 | Friel Towers, 200 Friel Street
w167825042 | buff:938b80 L7 b3.6 w1.8x1.5 blank:ne up7:siding-6f7274 | k 4238150 | 325 Besserer Street
w264415451 | buff:8f8069 L13 b3.6 w1.6x1.4 bal:xx. rail:panel rc:a39680 blank14 | k 56346863 | Friel Towers, 201 Friel Street
w152493239 | buff:b79468 L7 b8 w2.6x2.6 p2x2 mask:.x.. fr:23282a | k 14407089 | Bell Canada, 393 Rideau Street
w165789182 | brick:8a4a38 L5 b3.6 w1.3x1.6 p2x1 lintel | k 53197805 | The Belgarde, 385 Besserer Street
w689341905 | brick:6f3a33 L5 b2.7 w1.4x1.5 p2x1 fr:e6e6e2 | k 4236102 | Beverley, 265 Daly Avenue
w255234683 | brick:7a3c34 L5 b3.3 w1.7x1.5 p2x1 fr:3a3a3a | k 4236112 | The Sandhurst, 240 Stewart Street
w264549129 | buff:c3a878 L8 piers b5 w4.4x1.5 p3x1 in:6a322c fr:e8e8e4 d.12 slab:cfc6b4 | k 296248637 | Stewart Towers, 146 Stewart Street
w255242734 | buff:cdbd97 L6 b3.2 w1.5x1.5 bal:x... rail:bars rc:e9e6de fr:d9d7cf | k 36933252 | The Statesman, 145 Stewart Street
w264549127 | brick:96533f L8 b3.2 w1.7x1.4 p2x1 fr:e8e8e4 lintel | k 36933257 | The King Edward, 110 Stewart Street
w167824705 | buff:b5875a L7 b4 w1.8x1.5 bal:x. rail:bars rc:24282a up7:stucco-d8c08c | k 147172189 | The Lanesborough, 260 Besserer Street
w167824601 | brick:8a3c34 L3 b4.5 w3x3 p3x2 fr:3c4a4a low1:buff-c0a276 cap:cdb68e | k 147172187 | corner of Rideau and King Edward
w55411744 | brick:6b5449 L18 b3.8 w2.6x1.7 p3x1 bal:xx. balon:se.nw rail:bars rc:3a3c3e | k 23599128 | Rideau Residence, 290 Rideau Street
w222841208 | brick:6a564c L10 b4.2 w1.6x1.5 bal:.xx. rail:bars rc:2b2d2f lintel trim:c9bfae up9:stucco-b5a99b | k 12100262 | The Galleria, 200 Besserer Street
w264189067 | concrete:c2baa9 L28 b3.3 w2x1.6 p2x1 bal:..x. rail:panel rc:cfc8b8 | k 24468335 | Claridge Plaza 4, twin of number 3
w264189066 | concrete:c2baa9 L28 b3.3 w2x1.6 p2x1 bal:..x. rail:panel rc:cfc8b8 | k 165924655 | Claridge Plaza 3
w264189065 | concrete:c2baa9 L25 b3.3 w2x1.6 p2x1 bal:..x. rail:panel rc:cfc8b8 | k 148392565 | Claridge Plaza
w264201883 | glass:6f8796 L22 curtain b3 bal:x rail:glass rc:b9c8cf slab:d5d5d0 blank8 ends:brick-8f4434 | k 45651196 | East Market 3, 179 George Street
w55411792 | glass:2b332c L13 curtain b2 trim:1d2321 | k 206912883 | 400 Cumberland Street
w264388281 | brick:8a4c3a L5 b4.3 w2.3x2.1 p2x2 fr:cfcfca | k 206912905 | 380 Cumberland Street
w197724614 | concrete:8d7960 L14 piers b2.2 w1x2.6 d.4 low2:concrete-7a746c | k 35328343 | office tower by the Rideau Centre
w167816701 | panel:9fa09c L16 grid b5.2 w4.4x2.6 p3x1 fr:5a6266 d.2 | k 59399703 | Andaz, 325 Dalhousie Street
w167637397 | stone:a9a491 L4 b2.3 w1.1x1.9 arch cornice:a39d8c | k 165924801 | Ottawa School of Art, 35 George Street
w167692078 | brick:8a5a44 L3 b3 w1.2x1.6 | k 165928757 | Clarendon Lanes, corner of George Street
w167637393 | stone:908b82 L4 b3.4 w1.1x1.9 cornice:a09b90 | k 156236643 | former Geological Survey, 541 Sussex Drive
w460779226 | render:b9bcae L4 b3 w1.1x2 arch fr:eceee8 trim:d5d8cc | k 206917811 | commercial building on George Street
w167637553 | brick:7c5348 L3 b2 w1x2 arch cornice:5a4a42 | k 156236649 | 535-539 Sussex Drive
w200076680 | buff:8f6f52 L4 b1.9 w1x2 arch cornice:3f3a38 | k 32995290 | 527-531 Sussex Drive
w167637554 | brick:8a4a36 L4 b2.2 w1x1.7 lintel | k 206917815 | 12 York Street
w1586660865 | brick:7d5a48 L4 b2.8 w1.5x2 arch low1:stone-b5ada0 | k 23599195 | 17 York Street
w46140204 | brick:8f4636 L4 b5 w2.6x2.2 fr:2d3133 p2x1 | k 35326731 | 47 Clarence Street
w167692067 | brick:7a4a40 L5 b3.4 w1.8x2 p2x2 low1:stone-b3aa9b lintel trim:cfc7b8 | k 35137410 | Sussex House, 22 Murray Street
w264388274 | stone:b7ada3 L4 b4 w1.6x2 p2x2 low1:granite-9c8f86 cap:6b6f74 | k 27703152 | Embassy of the United States, 490 Sussex Drive
w68588683 | metal:b3b8b6 L3 plain low1:brick-7a4a3c | k 14874369 | Kruger Products, 20 Rue Laurier
w199923720 | brick:7d4436 L9 b3.6 w1.7x1.7 fr:2e3336 | k 14874292 | Four Points by Sheraton, 35 Rue Laurier
w645789780 | brick:83472f L4 b5 w3x1.8 d.3 | k 61399589 | Hôtel de Ville de Gatineau, 25 Rue Laurier
w128334933 | concrete:8b8a80 L12 bands b6 w6x1.8 | k 68988553 | Édifice Jos-Montferrand, 17 Rue Laurier
w68588427 | concrete:97826c L15 grid b2.4 w1.8x2 d.35 fr:2e2c2a | k 362945185 | Place du Portage tower
w714799364 | concrete:b3a690 L5 bands b6 w6x2 d.4 | k 249767497 | Place du Centre, 200 Promenade du Portage
w645792656 | glass:8fa6ae L15 curtain b1.6 trim:d9dbd8 slab:c9cbc8 | k 371419967 | Place du Portage III, 11 Rue Laurier
w264535170 | stone:b5aa9b L10 b2.1 w1.3x2.4 d.2 up9:metal-8f9ba0 | k 12399492 | 700 Sussex Drive
w68588701 | stone:bdb29c L3 b6 w3x6 arch p3x4 cornice:b5aa95 | k 165924889 | Senate of Canada Building, 2 Rideau Street
w128138699 | buff:a08a6b L8 b2.2 w1.2x1.8 lintel cornice:b09a78 trim:b8a27e | k 25859625 | corner of Rideau Street and Sussex Drive
w128148858 | panel:a07f70 L5 plain | k 147170941 | department store of the Rideau Centre, 73 Rideau Street
w465741867 | concrete:c5bb9f L18 grid b3 w2.1x1.8 d.25 skip5 | k 23580118 | The Westin, 11 Colonel By Drive
w264535169 | glass:7f95a0 L4 curtain b2 trim:8a9298 | k 156151363 | Rogers Centre, 55 Colonel By Drive
w1417648426 | concrete:ddd3bf L22 b3.6 w2x1.6 low6:brick-5f4a42 | k 35328327 | hotel tower at 33 Nicholas Street
w264377763 | concrete:ddd3bf L21 b3.6 w2.2x1.6 p2x1 fr:55514a low5:brick-5f4a42 | k 35328334 | hotel tower at 33 Nicholas Street
r14526702 | brick:7a4a3e L19 b3.6 w1.6x1.4 bal:.xx. rail:bars rc:2c2c2e | k 46869683 | Les Suites Hotel, 130 Besserer Street
w68588388 | stone:a89e84 L3 b3.4 w1.2x2.2 | k 65085899 | Arts Court, 2 Daly Avenue
w264538297 | glass:93a7b0 L13 curtain b1.6 trim:b9c2c4 blank28 ends:panel-83868a | k 147691609 | Desmarais Building, 55 Laurier Avenue East
w55448862 | brick:5f4b45 L8 b4 w1.4x1 slab:d8d5cc bal:x balon:nw.se rail:panel rc:d8d5cc | k 56044067 | Canadiana Apartments, 60 Daly Avenue
w68665449 | stone:8d877a L4 b4 w1.8x2.2 p2x2 cornice:9a9486 | k 57370947 | Tabaret Hall, 550 Cumberland Street
w68665287 | stone:a39c90 L4 b3.4 w1.4x2.1 p2x1 cornice:4a5058 | k 55932981 | 100 Laurier Avenue East
w255225549 | concrete:6a625a L12 b3.8 w2x1.5 bal:x balon:sw.ne rail:panel rc:bfae90 blank:nw.se | k 13182426 | Nelson Place, 333 Chapel Street
w68665491 | concrete:b0a896 L5 bands b6 w6x1.5 fr:3a3b3a | k 35773160 | Fauteux Hall, 57 Louis-Pasteur Private
w638327786 | panel:d9dcd9 L14 bands b5 w5x1.7 fr:9fb8b8 | k 16122766 | Faculty of Social Sciences, University of Ottawa
w365574538 | brick:5f3f3a L5 b4 w2.4x2 p3x1 fr:4a5a60 | k 19135078 | Residential Complex, 90 Université Private
w165790733 | stone:a19a90 L3 b2.6 w1.3x2.2 | k 228335823 | Pérez Hall, 50 Université Private
w264398853 | brick:8a5236 L17 b1.7 w1.1x1.9 fr:e0d8c4 mask:..xxxx.. | k 21099022 | Stanton Residence
w34244683 | buff:a39a80 L19 b3.2 w1.4x1.7 p1x2 | k 19135073 | 90U residence, 90 Université Private
w123936823 | stone:b09a86 L5 b3.4 w2.4x1.8 p2x1 | k 37152212 | Hamelin Hall, 70 Laurier Avenue East
w264538343 | brick:8f5036 L16 b2.3 w1.6x1.6 p2x1 lintel trim:dccfae fr:e6e2d6 | k 21099005 | 50 Laurier Avenue East
w167410239 | stone:b0a597 L11 b3.2 w1.2x1.6 p1x2 | k 165955305 | Lord Elgin Hotel, 100 Elgin Street
w55439788 | concrete:a99c89 L21 bands b5 w5x1.7 top5 d.45 | k 228323411 | 66 Slater Street
w237613104 | glass:8fb0b4 L17 curtain b1.5 trim:d5dad6 | k 228323409 | James Michael Flaherty Building, 90 Elgin Street
w55439787 | panel:2b2f38 L12 grid b1.7 w1.2x2.2 d.3 fr:2a2d33 | k 228323423 | Fuller Building, 75 Albert Street
w66923906 | glass:39505c L12 curtain b1.5 trim:20282c | k 77631549 | 88 Albert Street
w55439779 | concrete:a98f74 L16 b2.4 w1x1.6 blank:ne.sw | k 35769238 | office tower on Slater Street
w264225733 | glass:2f3c48 L12 curtain b1.6 trim:1c2126 | k 256472675 | 77 Metcalfe Street
w131639099 | brick:4f3f36 L8 b2.4 w1.3x1.9 low2:stone-b0a88e lintel cornice:b0a88e | k 25904057 | 56 Sparks Street
w668692405 | glass:4a5f72 L19 curtain b1.6 trim:2a3138 | k 232323701 | 55 Metcalfe Street
w131639100 | concrete:8d7a6c L8 b1.9 w.5x2.6 d.3 | k 59243411 | 67 Sparks Street
w55439781 | concrete:a89e78 L11 grid b1.9 w1.1x2.6 d.5 | k 38371061 | office building at Metcalfe and Queen
w55439780 | granite:b08c82 L19 grid b4 w3x2 p2x1 fr:5c8a80 d.15 | k 137092843 | 130 Albert Street
w264236215 | concrete:d6d5d0 L8 piers b6 w4.8x2.9 p3x1 d.5 fr:2a2d30 top3 | k 336237951 | white office building on Queen Street
w264238499 | glass:5f8f88 L18 curtain b1.6 trim:b9c4bf | k 56044180 | World Exchange Plaza, 45 O'Connor Street
w131639106 | concrete:a5a59c L5 grid b5 w3.6x3.4 d.9 p2x1 | k 25903275 | 118 Sparks Street
w167464018 | stone:b8b3a2 L4 b3.4 w1.6x2.6 p2x3 cornice:b0ab9a | k 25903157 | 100 Wellington Street
w264388289 | buff:b08d62 L5 b2.2 w1.1x2.2 arch cornice:6a4f3e | k 25903179 | 35 O'Connor Street
w264885393 | brick:6f6762 L12 b3.6 w2x1.6 blank:ne | k 216764563 | 151 Sparks Street
w31813357 | glass:3c4a58 L15 curtain b1.6 trim:c9ccce | k 156236485 | Sun Life Financial Centre, 50 O'Connor Street
w68588514 | stone:9c9380 L8 b2.6 w1.4x1.8 p2x2 trim:b5ae9c | k 143913573 | Confederation Building, 229 Wellington Street
w258418974 | stone:a3a49d L5 piers b3.6 w1.5x3.8 d.4 p1x3 | k 38077076 | Bank of Canada, Wellington Street
w68588587 | brick:5f4438 L3 plain | k 261547693 | steam plant of the Ottawa Electric Railway, Middle Street
w84609915 | stone:a9a8a0 L6 b5 w2x2.8 p3x3 trim:b5b4ab | k 37513241 | Library and Archives Canada, 395 Wellington Street
w264390044 | stone:b09c7c L8 b3.2 w1.4x2 p2x2 | k 14684438 | West Memorial Building, Sparks Street side
r10142396 | stone:a09a8c L8 b3.2 w1.4x2 p2x2 | k 50923707 | 344 Wellington Street
w264390045 | brick:6b3f30 L16 b4.5 w3x1.7 p3x1 fr:d9c6a0 | k 155729015 | hotel tower on Queen Street
w264390046 | brick:8a6040 L14 b1.8 w1.2x1.4 mask:......xx.xx | k 232324207 | office tower at Lyon Street
w40836251 | stone:b3b0a4 L7 b2.9 w1.4x2.3 p2x3 | k 53156451 | East Memorial Building, 284 Wellington Street
w264170761 | metal:574f49 L29 piers b1.6 w1.2x2.6 d.2 fr:2b2826 | k 232324217 | Place de Ville, Tower C, 330 Sparks Street
w107621859 | glass:4f7d88 L12 curtain b1.6 trim:7fa3a8 | k 53156425 | 275 Wellington Street
w264181600 | metal:3c3835 L22 piers b1.5 w1.2x2.4 d.15 fr:211f1e | k 83929383 | Place de Ville, Tower A, 320 Queen Street
w167462717 | concrete:b7ada0 L27 grid b2.4 w1.9x1.6 d.3 | k 14684413 | Ottawa Marriott Hotel, 100 Kent Street
w264181602 | metal:34322f L22 piers b1.5 w1.2x2.3 d.15 fr:1f1e1d | k 232323857 | Place de Ville, Tower B, 112 Kent Street
w40836250 | glass:5f8490 L12 curtain b1.6 trim:3c5a5c | k 216764617 | Bank of Canada, 234 Wellington Street
w40836253 | glass:4f7f76 L13 curtain b1.6 trim:dfe5e0 | k 25859312 | C. D. Howe Building, 240 Sparks Street
w629334339 | concrete:a3988a L9 grid b3 w2.5x2 d.3 p2x1 | k 232323857 | 292 Albert Street
w66923914 | concrete:8f8270 L20 grid b2.9 w2x2.1 d.7 | k 225631981 | 275 Slater Street
w167409816 | concrete:9c917f L10 grid b3.2 w2.6x2 p2x1 d.35 | k 232323859 | 280 Albert Street
w66923924 | concrete:9a8a7b L20 grid b1.9 w1.4x2 d.4 | k 202812553 | Jean Edmonds Tower, 300 Slater Street
w167409812 | glass:8a9694 L16 curtain b1.7 trim:d8dcd8 | k 104995139 | 255 Albert Street
w167409819 | panel:d5dad3 L14 bands b5 w5x1.7 p3x1 fr:3a403e | k 32969489 | 222 Queen Street
w272850650 | glass:27303a L13 curtain b1.7 trim:6a5a48 slab:5a4e42 | k 14684410 | 270 Albert Street
w264234991 | panel:8a908c L10 piers b1.6 w1.3x2.2 fr:4a5654 | k 1465940 | Jackson Building, 122 Bank Street
w167409814 | granite:a58a7c L18 grid b3 w2.2x2 d.2 fr:3a4446 | k 41269953 | 333 Laurier Avenue West
w37584460 | metal:9a9c98 L17 bands b5 w5x1.8 p3x1 columns | k 131879091 | 99 Bank Street
w457772446 | glass:8fa9bb L19 curtain b1.6 trim:b4c4cf | k 232323523 | 269 Laurier Avenue West
w229464049 | concrete:a49b88 L13 grid b5 w4.2x1.9 d.6 p3x1 | k 166740693 | 171 Slater Street
w264198622 | panel:dfddd4 L22 grid b1.7 w1.3x1.8 d.15 | k 17801590 | Esplanade Laurier, 300 Laurier Avenue West
w264198623 | panel:dfddd4 L22 grid b1.7 w1.3x1.8 d.15 | k 13631385 | Esplanade Laurier, second tower
w171269925 | concrete:9a9a94 L12 piers b1.5 w.7x1.9 d.3 low2:metal-7f8583 | k 256472649 | 151 Slater Street
w55439782 | glass:3b5a60 L11 curtain b1.6 trim:56605f columns | k 94342035 | 123 Slater Street
w131639118 | granite:8f6a56 L13 piers b3 w2x2.4 d.5 | k 42890509 | 130 Slater Street
w59377359 | glass:3c4a50 L15 curtain b1.6 trim:7a8688 | k 6449885 | 220 Laurier Avenue West
w264388849 | brick:5a3f36 L6 piers b3 w2.4x1.8 d.4 blank:nw.se | k 32746369 | 100 Gloucester Street
w59377348 | concrete:b5a88d L19 bands b5 w5x1.6 p4x1 d.2 | k 69610243 | Sir Richard Scott Building, 191 Laurier Avenue West
w171702672 | concrete:8a7f70 L8 b2.3 w1.3x1.7 d.3 columns | k 202812955 | 200 Laurier Avenue West
w257198022 | stucco:8f9498 L9 b4 w2.6x1.9 p2x1 bal:x rail:bars rc:b8bec0 slab:d8dad8 | k 32744838 | 171 O'Connor Street
w171702676 | brick:9a6248 L22 b3.4 w2.2x1.7 p2x1 fr:4f8076 | k 57371773 | 150 Metcalfe Street
w257198184 | brick:8a4a3a L6 b2.6 w1.2x1.9 cornice:5f6a68 lintel trim:cfc4ae low1:stone-a89c8a | k 52000521 | The Metcalfe Hotel, 123 Metcalfe Street
`;
export const SEEN = new Map(LINES.trim().split('\n').filter(Boolean).map((l) => { const [id, look, source, what = ''] = l.split('|').map((s) => s.trim()); return [id, { look, source, what }]; }));
