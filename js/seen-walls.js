// js/seen-walls.js — what the walls of single buildings look like, read off a public photograph of each, one building on a line:
//   OpenStreetMap id | its look, in the words of js/look.js | the photograph | what it is
// The photographs: k and a number is a street photo on KartaView (CC BY-SA 4.0, by its contributors; api.kartaview.org/2.0/photo/<number>), c and a name a file on Wikimedia Commons,
// f and an id a photograph on Fotoshi (CC BY 4.0, by the photographers named in tools/data/building-photos.md), r and a number an entry of the City of Ottawa's Heritage Register (tools/heritage-register.mjs prints it), anything else an address. What a photo doesn't show, such as the back of a house, follows from the side it shows. Colours are chosen by eye and allow for the light of the day.
// next/tools/split.mjs puts these into the ride: they come before js/known-walls.js and the guesses of js/wall-colours.js.
const LINES = `
w230598618 | concrete:aca08e L16 grid b3.1 w2.3x2.15 s.9 p2x1 top6.2 skip6.5 g8.3 columns blank13 in:98826a | c Pearkes_Building_main_tower_Rideau_Canal.jpg | National Defence, north tower
w264550310 | concrete:aca08e L16 grid b3.1 w2.3x2.15 s.9 p2x1 top6.2 skip6.5 g8.3 columns blank13 in:98826a | c Pearkes_Building.jpg | National Defence, south tower
w230598616 | concrete:aca08e L11 grid b3.1 w2.3x2.15 s.9 p2x1 top1.2 skip2.7 g8.3 columns blank5 in:98826a | c Major-General_George_R._Pearkes_Building.jpg | National Defence, between the towers
w31813293 | stucco:cdc8be L10 punch b3.9 w2.6x1.5 bal:xx. rail:panel rc:7b838a slab:8f8e8a blank:ne.sw | k 33004104 | Wentworth Plaza, 257 Lisgar
w255396939 | brick:7c5a4e L5 b3.4 w1.7x1.4 bal:xx. rail:panel rc:8c2c2c blank14 ends:stucco-d6cba8 | k 19135284 | Shepherds of Good Hope, 208 St. Andrew
w231248419 | buff:b59d74 L6 b3.6 w2x1.4 bal:x rail:bars rc:2a2a2a blank12 | k 19134865 | Youville Court, 180 Bruyère
w68588372 | buff:8a7052 L12 b3.5 w1.7x1.7 bal:x rail:panel rc:94826a blank:nw.se in:c9b68e | k 16122339 | 110 Boteler
w68588618 | buff:857355 L13 b3.5 w2.2x1.5 bal:x rail:panel rc:a69c88 slab:b3a994 blank15 | k 40352567 | 100 Boteler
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
w379230663 | siding:d2d3cf L6 b4.5 w2.2x2 bal:x. rail:panel rc:3c4043 low1:brick-6e4a3c up6:siding-8d8f90 | k 165924625 | 360 Lofts, Cumberland Street
w89174263 | brick:8a3f35 L14 b4 w2.6x1.7 p2x1 fr:e4e4e0 bal:xxx... rail:glass rc:cfd6d6 slab:c9c6be | k 165924609 | East Market 1, 180 York Street
w264201876 | brick:8f4434 L11 b4.2 w3x1.8 p2x1 fr:dcdcd8 bal:xxx... rail:glass rc:c5cfcf slab:bdb9b0 | k 10445375 | East Market 2, 383 Cumberland Street
w165789183 | brick:6d3a32 L3 b3.6 w1.4x2.6 p2x3 fr:cfcdc6 | k 147172137 | 350 King Edward Avenue
w229833075 | concrete:9b8a78 L11 piers b1.6 w1.3x1.9 in:3d4a4c fr:2e3436 d.25 blank12 | k 57371921 | Theo Residence, 305 Rideau Street
w458183988 | brick:7c4234 L8 b3.6 w1.1x1.5 bal:..x rail:bars rc:55504a top1.6 cap:b9b5aa | k 56346845 | 110 Nelson Street
w628364482 | brick:8d4a38 L10 b3.3 w1x1.5 bal:..xxx rail:glass rc:5f7488 slab:b0a99c columns blank:se | k 14407127 | The Astro, 154 Nelson Street
w152493249 | buff:c2a77c L8 b3.8 w1.8x1.5 trim:d9cfb5 bal:x... rail:bars rc:3a3f3a | k 147172215 | Friel Residence, 240 Friel Street
w319810523 | buff:8f8069 L13 b3.6 w1.6x1.4 bal:xx. rail:panel rc:a39680 blank:ne.sw | k 9434393 | Friel Towers, 200 Friel Street
w167825042 | buff:938b80 L7 b3.6 w1.8x1.5 blank:ne up7:siding-6f7274 | k 4238150 | 325 Besserer Street
w264415451 | buff:8f8069 L13 b3.6 w1.6x1.4 bal:xx. rail:panel rc:a39680 blank:ne.sw | k 56346863 | Friel Towers, 201 Friel Street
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
w55439780 | granite:b08c82 L19 grid b4 w3x2 p2x1 fr:5c8a80 d.15 | k 137092843 | 130 Albert Street
w264236215 | concrete:d6d5d0 L8 piers b6 w4.8x2.9 p3x1 d.5 fr:2a2d30 top3 | k 336237951 | white office building on Queen Street
w264238499 | glass:5f8f88 L18 curtain b1.6 trim:b9c4bf | k 56044180 | World Exchange Plaza, 45 O'Connor Street
w131639106 | concrete:a5a59c L5 grid b5 w3.6x3.4 d.9 p2x1 | k 25903275 | 118 Sparks Street
w167464018 | stone:b8b3a2 L4 b3.4 w1.6x2.6 p2x3 cornice:b0ab9a | k 25903157 | 100 Wellington Street
w264388289 | buff:b7955c L3 b2.2 w1.1x2.4 arch cornice:7a3430 g5 glazed roof:8a3f3c | c 152 Sparks St, Ottawa.jpg | 35 O'Connor Street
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
w59377359 | glass:3c4a50 L15 curtain b1.6 trim:7a8688 | k 6449885 | 220 Laurier Avenue West
w264388849 | brick:5a3f36 L6 piers b3 w2.4x1.8 d.4 blank:nw.se | k 32746369 | 100 Gloucester Street
w59377348 | concrete:b5a88d L19 bands b5 w5x1.6 p4x1 d.2 | k 69610243 | Sir Richard Scott Building, 191 Laurier Avenue West
w171702672 | concrete:8a7f70 L8 b2.3 w1.3x1.7 d.3 columns | k 202812955 | 200 Laurier Avenue West
w257198022 | stucco:8f9498 L9 b4 w2.6x1.9 p2x1 bal:x rail:bars rc:b8bec0 slab:d8dad8 | k 32744838 | 171 O'Connor Street
w171702676 | brick:9a6248 L22 b3.4 w2.2x1.7 p2x1 fr:4f8076 | k 57371773 | 150 Metcalfe Street
w257198184 | brick:8a4a3a L6 b2.6 w1.2x1.9 cornice:5f6a68 lintel trim:cfc4ae low1:stone-a89c8a | k 52000521 | The Metcalfe Hotel, 123 Metcalfe Street
w55411730 | concrete:cdbd9b L13 grid b3 w2.3x1.9 d.5 low3:glass-33383a | k 69610231 | 161 Laurier Avenue West
w55411726 | concrete:938a80 L14 piers b1.6 w.9x2.8 d.3 | k 165955317 | 170 Laurier Avenue West
w585000646 | concrete:b9aa90 L10 b4 w2.8x2 bal:x rail:glass balon:nw.se | k 49503788 | 180 Cooper Street
w264397148 | buff:a8937a L11 b3.6 w2x1.5 blank:ne low1:stone-4a525c | k 70027265 | 131 Cooper Street
w55411731 | concrete:cfd0cf L15 b3.6 w2x1.6 bal:.x rail:panel | k 56247979 | 30 Cartier Street
w68588423 | brick:9c4c40 L3 b3.1 w1.3x2.1 arch lintel trim:b9a58a cornice:6a4a3a rc:3c4048 | k 54738884 | Cartier Square Drill Hall, 2 Queen Elizabeth Driveway
w264497539 | concrete:9d958a L15 piers b3.3 w2.6x2 p2x1 d.5 fr:3a3c40 | k 77706947 | 111 Cooper Street
w31813275 | buff:bcae9c L13 b4 w2x1.5 p2x1 bal:x. rail:bars slab:dfe0dd | k 77959603 | The Elizabeth, 86 Somerset Street West
w31813256 | concrete:a09a90 L17 b4 w2.4x2 bal:x rail:bars | k 91026195 | 10 The Driveway
w31813257 | brick:5f4a42 L17 b4 w2x1.5 bal:x. rail:panel | k 55995751 | 20 The Driveway
w31813258 | brick:8a5e4a L17 b3.6 w2x1.5 bal:x. rail:panel slab:e0d8cc | k 20932253 | 40 The Driveway
w55448740 | brick:8a4c3c L8 b4 w2.2x1.5 trim:e4e4e2 low1:stone-c9c0ae | k 10477932 | 67 Cartier Street
w31813274 | brick:80503f L12 b4 w2.6x2 bal:xx. rail:bars slab:cfcac2 | k 70027429 | 60 Cartier Street
w257697590 | concrete:c3c5c9 L12 b4 w2.2x1.6 bal:x. rail:panel blank:sw | k 228328919 | 138 Somerset Street West
w257616153 | concrete:c9cac8 L9 b3.5 w2.6x2 bal:x rail:panel slab:d5d6d4 | k 10477920 | 163 MacLaren Street
w131639207 | brick:5f4842 L8 b4.5 w2.6x1.5 p2x1 trim:cfcbc4 low1:stone-b5ac98 | k 10444815 | 222 MacLaren Street
w131639148 | brick:a0563c L8 b2.7 w1.5x1.4 slab:b08868 trim:e5e5e2 | k 24477436 | 255 Metcalfe Street
w257615985 | concrete:c4c6c0 L7 bands b5 w5x1.6 p3x1 | k 119501929 | 222 Somerset Street West
w131639150 | brick:6a4038 L5 b3.2 w1.5x1.9 p2x3 trim:e8e4d8 cornice:b9b3a4 low1:stone-a89f90 | k 14246769 | 280 Metcalfe Street
w131639559 | buff:b89a70 L6 b5 w1.5x1.7 p2x1 lintel trim:d8cfc0 low1:stone-e0dccf | k 119501931 | 223 Somerset Street West
w131639530 | brick:6e5c50 L6 piers b3.6 w2.2x2.6 fr:5a8a74 in:5f927c low1:stone-b5ae9e | k 95228005 | 245 Cooper Street
w167410258 | brick:8a3a30 L4 b3 w1.7x1.9 p2x1 lintel trim:d8ccb8 cornice:6a3028 | k 52639732 | 250 Cooper Street
w59377352 | brick:584e50 L12 b6 w1.6x1.6 slab:c0bfbd | k 228328881 | 225 Metcalfe Street, the apartments
w59377355 | concrete:bfae8e L7 bands b6 w6x1.9 p4x1 columns low2:stone-b5a294 | k 82513945 | 225 Metcalfe Street, the offices
w131639123 | concrete:9aa2a4 L11 piers b5 w4x2.6 p3x1 d.4 in:3a4850 | k 125722785 | 190 O'Connor Street
w167817027 | buff:b5a582 L5 b3.4 w1.6x2.2 p2x3 | k 25903493 | 158 Gloucester Street
w167410322 | brick:8a5a42 L8 b4 w2x1.6 bal:x. rail:glass slab:d5d8d0 | k 25903494 | 170 Gloucester Street
w264389421 | concrete:b9b5aa L4 piers b1.7 w1.4x1.9 d.25 in:8f9f52 fr:4a4a48 | k 32746388 | Bank Street at Gloucester, the green panels
w167409825 | panel:d5dad6 L12 bands b5 w5x1.5 p4x1 | k 52004449 | 222 Nepean Street
w258418976 | brick:8f7a66 L14 b4 w2.4x1.6 slab:cfc9bc blank:ne.sw bal:x rail:bars | k 25903500 | 210 Gloucester Street
w244374615 | brick:a0523c L11 b3.6 w1.5x1.7 trim:e4e0d6 up10:stucco-dfd8cc | k 52004449 | 375 Lisgar Street
w167410336 | buff:bfb092 L24 b4 w3x1.7 p3x1 bal:.x. rail:panel | k 143913451 | 199 Kent Street
w167409880 | concrete:9c978c L11 b1.7 w1.4x1.6 d.5 columns | k 41268210 | 360 Laurier Avenue West
w84462704 | glass:2f4154 L13 curtain b1.5 trim:3b4a58 | k 47262415 | 200 Kent Street
w264388276 | buff:9a8f7c L4 b4.5 w1.3x1.8 | k 33482246 | 55 Murray Street
w264388279 | brick:7d4a3c L8 b3.2 w2x1.6 trim:b9b0a0 | k 37507570 | 144 Clarence Street
w255241416 | brick:7a5a50 L8 b3.7 w2.4x1.6 bal:xx. rail:bars slab:d9d7d2 | k 9434075 | 363 Besserer Street
w237756912 | buff:cbb893 L14 b3.6 w2.2x1.8 p2x1 bal:x.x rail:glass slab:e4dccb | k 36933850 | The Galleria II, 238 Besserer Street
w226284619 | brick:7a5648 L5 b4.2 w2.9x2 p3x2 low1:stone-cfc2a2 cornice:5a4038 | k 37268763 | The Major Building, 126 York Street
w167637392 | brick:5f4238 L5 b4.4 w3x1.9 p3x2 trim:bdb29c low2:stone-c3b9a4 glazed cornice:5a4038 | k 165924807 | Clarendon Lanes, Sussex Drive
w167637394 | brick:5c3c33 L4 b4 w2.6x1.9 p3x2 trim:bdb29c low1:stone-cfc5b0 glazed cornice:5a4038 | k 37268606 | Clarendon Lanes, George Street
w264388273 | stone:938873 L7 piers b4.2 w2.4x2.6 p3x2 d.4 cornice:8a7f6e | k 23599194 | Connaught Building, 555 Mackenzie Avenue
w264381912 | brick:b47a62 L6 b3.6 w2.2x1.5 low1:concrete-b5b0a8 glazed | k 21098386 | Novotel, 33 Nicholas Street
w46016942 | stone:a3977f L4 b3 w1.2x1.6 lintel roof:5a5650 | k 20933565 | The old Carleton County Gaol, 75 Nicholas Street
w255235227 | buff:b5a68e L9 b3.6 w2.2x1.6 bal:xx. rail:panel rc:8a8fa5 | k 55932943 | 27 Henderson Avenue
w60923582 | buff:b09a74 L4 b7 w5x1.1 p3x1 columns | k 35773087 | 130 Louis-Pasteur Private, University of Ottawa
w68710222 | concrete:a9a496 L4 piers b1.9 w1.5x1.8 d.3 in:4a5566 | k 35773087 | 30 Marie-Curie Private, University of Ottawa
w68665290 | concrete:a9a595 L6 b5.2 w3.6x2 p3x1 mask:xx.x | k 19135079 | Morisset Hall, University of Ottawa
w1353212025 | concrete:b0b0ae L9 grid b1.8 w1.45x2.4 p1x2 d.3 | k 56044168 | 80 Elgin Street
w264223339 | panel:d8cdbd L22 piers b4.5 w3.6x3.4 p3x2 d.15 fr:2f5068 in:35586f roof:7fa58a | https://www.skyscrapercenter.com/building/performance-court/24843 | Performance Court, 150 Elgin Street
w264237281 | stone:a08a6c L3 b2.2 w1.2x2.3 arch trim:b39c78 cornice:8a7458 | k 42163681 | Bell Block, 40 Elgin Street
w264237279 | brick:8a4a42 L4 b2.4 w1.2x2.2 arch trim:c9c0b0 cornice:8a7f70 low1:stone-b8b0a2 | k 63253023 | Scottish Ontario Chambers, 42-50 Sparks Street
w40836246 | stone:b29a6c L4 b3 w1.5x2.6 arch trim:a88f60 cornice:a08a5c roof:4a4a50 | k 326112653 | Office of the Prime Minister, 80 Wellington Street
w167464019 | brick:6f5044 L10 b2.7 w1.4x1.7 low3:stone-a89c84 trim:b5a88f cornice:9a8a74 | k 25904017 | Victoria Building, 140 Wellington Street
w264223331 | concrete:c3c4be L26 grid b3.2 w2.6x1.8 p3x1 d.2 | k 83929367 | Delta Ottawa City Centre
w264401051 | glass:4a6a8c L19 curtain b1.5 trim:5a7894 | k 256472523 | Constitution Square
w264388284 | stone:aca085 L5 b3 w1.2x1.6 cornice:b5a98e | k 283685195 | 203 Queen Street
w167409815 | granite:8f7060 L18 grid b3 w2.2x2.2 fr:2a3a48 d.2 | k 79967617 | Standard Life Centre, 280 Slater Street
w264534315 | glass:6f7c80 L8 curtain b3 trim:c3c6c7 | k 225632051 | Telus Building, 215 Slater Street
w249207942 | brick:7a4038 L5 b5 w3x1.6 p3x1 glazed | k 18739402 | 162 Bank Street
w264534313 | concrete:a39c96 L8 plain slab:c5c3be | k 156236497 | Bell Canada, 78 O'Connor Street
w229791515 | glass:7fa3ad L19 curtain b1.5 trim:a5bcc2 | k 232323543 | Export Development Canada, 150 Slater Street
w131639108 | glass:5f7478 L11 curtain b1.6 trim:9aa6a6 | k 69610257 | 251 Laurier Avenue West
w59377353 | buff:b5854f L7 b4 w1.6x1.5 trim:d8cfb8 | k 36265157 | 170 Metcalfe Street
w264223342 | glass:3c484e L5 curtain b2.5 trim:b5bcbe slab:b5bcbe blank:ne ends:stucco-c9b09a | k 165955313 | 150 Laurier Avenue West
w55439785 | buff:b5955a L11 b3.5 w2.4x1.4 p2x1 low1:concrete-b5a994 | k 17801867 | 26 Nepean Street
w55439784 | concrete:b9aea0 L13 b4 w2.6x2 bal:x rail:bars slab:d5d0c8 low3:concrete-b5a698 | k 335979169 | 18 Nepean Street
w55439783 | brick:8a5f4f L14 piers b3 w1.8x1.9 d.5 | k 43501299 | Barrister House, 180 Elgin Street
w55411724 | concrete:9a9c94 L8 b3.6 w2.6x1.6 p4x1 bal:.x rail:panel rc:b5b9b4 | k 70028073 | 125 Somerset Street West
w307247853 | panel:5a5f5a L5 b6 w4x2.6 p4x2 fr:3a5a54 cap:e4e6e6 glazed | k 59393765 | Advanced Research Complex, 25 Templeton Street
w55448737 | brick:8a463a L6 b4.2 w2.6x1.2 s1.2 p3x1 bal:x. rail:bars slab:d8d5cc fr:e8e8e6 | k 70028015 | 99 Cartier Street
w131639147 | brick:6a4238 L7 b3.5 w1.6x1.6 p2x1 trim:cfc7ba low1:stone-b9b0a0 | k 42416436 | 260 Metcalfe Street
w264396863 | concrete:b5b3aa L11 b4 w3x2 bal:x rail:panel slab:d5d5cf | k 52000487 | 270 Somerset Street West
w131639561 | brick:54403e L6 b4 w2x1.9 bal:x. rail:bars trim:9a9088 | k 82513449 | 300 Cooper Street
w59377357 | brick:8a4a3a L8 b3.6 w1.5x1.6 trim:d8d0c4 | k 56036612 | 196 Metcalfe Street
w31813297 | buff:b59a88 L11 b3 w1.9x1.7 fr:e8e8e8 | k 33004102 | Algonquin Hotel Apartments, 225 Lisgar Street
w131639129 | brick:8f5a48 L7 b3 w1.3x1.7 p2x1 fr:3a3c3e | k 32744644 | 299 Somerset Street West
w264396864 | brick:6a4640 L11 b3.8 w2.2x1.4 p2x1 fr:e5e5e3 low1:stone-8f9090 | k 14246664 | 335 Cooper Street
w131639572 | brick:7d6055 L11 b4 w2x1.5 bal:.x rail:glass slab:d9dbd8 | k 33004108 | 264 Lisgar Street
w131639128 | brick:8a5c54 L4 b4.6 w3.4x2.6 p2x2 fr:5a6a78 | k 76749989 | The Primecorp Building, Bank Street
w167410405 | panel:57504c L6 piers b4.2 w3.2x2.4 p2x1 d.3 in:4a4442 trim:9a6a44 | k 33004122 | 240 Bank Street
w167410331 | glass:3a4a58 L10 curtain b1.7 trim:6b5040 slab:4a4440 columns | k 31221335 | Century Building, 360 Lisgar Street
w167409899 | buff:9f8262 L13 b3.6 w2x1.5 bal:x. rail:panel rc:b09a7a | k 14652528 | Nepean Place, 215 Nepean Street
w258419171 | stone:b5a590 L19 grid b2.8 w1.9x1.9 p2x2 bal:..x. rail:bars | k 14652521 | Hudson Park, Nepean Street
w258419320 | stone:b5a590 L16 grid b2.8 w1.9x1.9 p2x2 bal:..x. rail:bars | k 166740581 | Hudson Park, 235 Kent Street
w167409878 | granite:6f5248 L13 b2.4 w1.5x1.8 fr:5a9a8c slab:b5b8ac | k 25903496 | Sir Wilfrid Laurier Building, 340 Laurier Avenue West
w258418710 | buff:b08a70 L11 b4 w2x1.5 bal:x rail:bars slab:e4e2dc | k 232307053 | The Gloucester Apartments, 230 Gloucester Street
w66923911 | glass:6f8f9a L20 curtain b1.6 trim:cfd6d8 columns | k 47262417 | 365 Laurier Avenue West
w167409900 | granite:9a7662 L11 piers b1.6 w.9x2.6 d.4 fr:2a2c2c | k 1660376 | 410 Laurier Avenue West
w594401585 | glass:6a7f90 L22 curtain b1.6 trim:b9c0c4 | k 18739437 | Minto Place, Laurier Avenue West
w244374425 | buff:b58a60 L11 b3.6 w2x1.7 bal:x.. rail:bars low3:stone-c9b291 fr:4f7a7a | k 400492014 | 450 Laurier Avenue West
w60916797 | concrete:746a66 L24 b3.6 w2.4x1.6 bal:x. rail:panel | k 400492194 | 445 Laurier Avenue West
w244374426 | buff:b5876c L11 b4 w1.8x1.5 bal:.x rail:bars | k 400492146 | 467 Laurier Avenue West
w167826240 | stucco:cbbb9e L8 b4 w2.6x1.8 bal:.xx rail:bars slab:e0dccd | k 4238082 | 235 Bay Street
w37584164 | concrete:8a827c L23 b3 w1.8x1.6 bal:..x rail:panel | k 202812449 | 470 Laurier Avenue West
w167468122 | concrete:b0aba0 L20 b3.6 w2x1.7 bal:x. rail:panel | k 3893804 | 475 Laurier Avenue West
w31813304 | concrete:989690 L24 b4 w3x2 bal:x rail:panel | k 232324109 | Queen Elizabeth Towers
w231262594 | concrete:cbbd9f L15 b4 w2.6x1.7 blank:sw.ne | k 232323387 | 200 Bay Street
w264390922 | brick:8a5c3c L13 b5 w3.4x1.8 bal:xx.. rail:panel rc:b5a283 | k 232324205 | 151 Bay Street
w231262167 | concrete:8f8c90 L12 b4 w3x2 bal:x rail:panel rc:a09d9f | k 4238114 | 435 Albert Street
w229465580 | brick:8a4038 L11 b3.5 w1.8x1.6 blank:sw bal:..x rail:bars | k 50923696 | 402 Queen Street
w231260598 | concrete:c9c7c2 L12 bands b5 w5x1.4 p4x1 low4:brick-95807a | k 50923692 | 434 Queen Street
w264390499 | concrete:a39c90 L13 b4 w2.4x1.7 bal:x. rail:panel | k 38078487 | 100 Bronson Avenue
w953846026 | brick:6f5f58 L6 b4 w2.8x1.9 p3x1 bal:..x rail:glass | k 53156572 | 300 Lett Street, north part
w229467569 | buff:a89468 L13 b3.4 w2.4x1.9 p2x1 fr:6a9a86 bal:x. rail:glass | k 89177399 | 250 Lett Street
w229467570 | buff:c09560 L13 b3.6 w2.8x2.1 p3x1 bal:..x rail:glass up7:glass-35505f | k 326115933 | 200 Lett Street
w167817610 | concrete:b5b2a8 L11 b4.5 w3.4x2 bal:x rail:glass slab:2f3a38 | k 33691830 | 175 Bronson Avenue
w167826092 | brick:9a5a48 L23 b3.6 w2.6x2 p2x1 bal:x. rail:glass fr:4f7a74 low2:stone-cfc8b8 | k 5090388 | 570 Laurier Avenue West
w167826205 | brick:8f6a50 L24 b3.4 w2.2x1.7 bal:x.. rail:panel | k 232324109 | 556 Laurier Avenue West
w31813312 | concrete:7f776e L20 b4 w2.8x2 bal:x rail:panel | k 232307233 | 420 Gloucester Street
w167410413 | brick:b0694a L9 b3.4 w1.9x1.6 p2x1 bal:..x rail:glass | k 166740575 | 453 Cooper Street
w162804680 | concrete:a8a698 L11 b4 w2.4x1.8 blank:sw.ne bal:x rail:panel | k 296251721 | 450 Cooper Street
w31813340 | buff:b5876a L14 b3.4 w1.9x1.7 bal:x.x rail:bars slab:e5dcc8 | k 147170679 | 429 Somerset Street West
w167468371 | brick:8a5a48 L4 piers b2 w.8x2.4 d.3 | k 143913395 | 441 MacLaren Street
w31813288 | brick:6f655c L18 b3 w1.6x1.5 bal:x..x rail:panel rc:b5ada0 | k 53156824 | 395 Somerset Street West
w264220226 | stone:b8aa91 L6 bands b8 w7x1.6 p7x1 / sw brick:8f5e4a bands b8 w7x1.6 p7x1 | https://taggart.ca/offices-for-lease/ | 359 Kent Street
w31813292 | brick:a86f50 L9 b2.7 w1x1.5 p2x1 | k 56044235 | 400 Cooper Street
w167410343 | brick:8f4f42 L6 b3.6 w1.6x1.8 bal:.xx rail:bars glazed | k 15203657 | 415 Gilmour Street
w258419107 | concrete:b5aea2 L8 b5 w3.6x1.7 p3x1 | k 52004410 | 21 James Street
w308499587 | concrete:c5c8b8 L9 b5 w3.6x1.7 p3x1 fr:4f6a5a | k 6389546 | 371 Gilmour Street
w258419103 | concrete:c4c0b5 L7 grid b5 w4.5x1.5 p3x1 in:6a5548 d.1 | k 10795642 | 345 Waverley Street West
w458003267 | brick:8a3f34 L5 b3 w1.7x1.7 p2x2 | k 15203951 | 310 O'Connor Street
w266681006 | brick:8a7c70 L5 b3.2 w1.7x1.6 p2x1 trim:d5d0c5 | k 16828494 | 420 Lewis Street
w258419102 | buff:bda583 L9 b4 w2.2x1.5 blank:sw.ne bal:x rail:bars | k 48541653 | 321 Waverley Street West
w172333666 | buff:c09c70 L12 b4 w1.5x1.4 bal:.x rail:bars | k 33004071 | 330 Metcalfe Street
w231385289 | brick:6f5f5a L8 b3.6 w2.2x1.2 bal:x.x rail:panel rc:d8d8d4 | k 48541665 | 305 Metcalfe Street
w481782813 | brick:8a4f3c L5 b3 w1.5x1.8 trim:d9cdb5 low1:stone-d0c5ac | k 35010601 | 205 Gladstone Avenue
w458005753 | panel:cfd6d6 L4 piers b1.2 w.8x2.6 blank:ne | k 148435519 | 210 Gladstone Avenue
w222908229 | buff:b8a58c L13 b4 w2.4x1.6 bal:.xxxxx. rail:bars slab:d5d2c8 | k 33004052 | 201 McLeod Street
w257836170 | concrete:c9c5c0 L15 grid b2.7 w1.9x1.4 in:4f4643 fr:4f4643 d.1 | k 70027981 | 125 McLeod Street
w98894183 | buff:a89472 L8 b3 w1.7x1.4 p2x1 slab:b5a68a | k 95208349 | 150 Queen Elizabeth Driveway
w481367189 | brick:5f5a5a L5 b3.6 w2.6x2.2 p3x2 bal:..x rail:glass | k 326114181 | 29 Main Street
w362343727 | concrete:a9a294 L11 b5 w4.4x2.1 bal:x inset rail:panel | k 56043948 | 89 Main Street
w313341165 | brick:9a5a45 L8 b2.6 w1.5x1.7 fr:d5d5d2 up7:siding-5a5a60 | k 27919090 | 464 Metcalfe Street
w257836421 | brick:5f5550 L8 b3.2 w2x1.6 low2:stone-8f8a82 | k 11263550 | 377 O'Connor Street
w258419357 | concrete:d0d6d2 L11 b4 w2.4x1.7 blank:sw.ne bal:x rail:panel | k 48557061 | 229 Argyle Avenue
w257836494 | brick:a86a55 L9 b3.4 w2x1.7 p2x1 bal:.x rail:panel low4:stone-c5c5be | k 35950575 | 320 McLeod Street
w308499673 | brick:8a4c38 L4 b3 w1.8x2 p2x2 trim:e0ddd5 slab:e0ddd5 cornice:5a5a5c | k 35958695 | 255 Argyle Avenue
w258419610 | panel:d5d9d8 L8 b3.6 w2.8x2.1 p3x1 bal:x.x rail:glass low3:brick-8a4038 | k 76750035 | 354 Gladstone Avenue
w264391965 | brick:9a4f40 L4 b2.4 w1.4x2 p2x2 arch glazed | k 33485574 | 414 Bank Street
w264220230 | buff:b09a80 L5 b4 w2x1.7 bal:x. inset rail:bars low1:stone-c5baa5 | k 59400983 | 429 Kent Street
w326903642 | brick:b08a74 L9 b3.4 w1.8x1.6 bal:..x rail:glass | k 25859182 | 80 Florence Street
w477371947 | stone:a89a7c L8 plain | c E.B Eddy Digester Tower.JPG | E. B. Eddy digester tower
w638327782 | concrete:9a9896 L5 piers b1.6 w1.3x2.6 d.3 in:565e70 | c Vanier Hall.jpg | Vanier Hall, University of Ottawa
w264398861 | panel:d5dedb L6 b2.4 w2.1x2.6 fr:3f6f8c in:6fa5b0 mask:xx.xx.x | c CAREG.jpg | CAREG, University of Ottawa
w264225731 | glass:5a6a70 L11 curtain b1.5 trim:8a9599 columns | c Ninety-Nine Metcalfe.jpg | 99 Metcalfe Street
w131639097 | stone:a59f92 L7 b2.6 w1.9x2.2 p2x1 trim:b5ae9e cornice:a8a294 | c 73 North.jpg | Hope Building, Sparks Street
w40836247 | stone:c3b599 L7 b3 w1.5x2 p2x2 cornice:b5a888 roof:8ab09e | c Central Post Office (2934884365).jpg | Central Post Office, 59 Sparks Street
w265138078 | brick:9a5c42 L5 b2.9 w2.2x1.9 p2x2 fr:4f8a90 low1:stucco-d9b878 cornice:8a5038 | c GoodLife Fitness - Sparks - 01.jpg | Sparks Street, the gymnasium
w167410387 | glass:5f86a8 L11 curtain b1.8 trim:b5bcc0 low5:stone-aaa69c fr:9a4a3a | c CBC Ottawa Broadcast Centre - 01.jpg | CBC Ottawa Broadcast Centre, 181 Queen Street
w55448967 | stone:b5ae9c L2 b5 w2.6x6.5 s1.5 p3x5 cornice:a8a294 | c Sir John A. Macdonald Building, Ottawa, Ontario (30069220635).jpg | Sir John A. Macdonald Building, 144 Wellington Street
w68588484 | stone:a39c8c L8 b3 w1.6x1.9 p2x1 lintel trim:b5ae9c roof:83a595 cornice:9a9384 | c Justice Building, 294 Wellington Street, Ottawa.jpg | Justice Building, 294 Wellington Street
w272850648 | stone:bdb2a0 L14 b3.4 w2.4x1.8 p2x1 fr:4a6a8a | c 250 Albert - 01.jpg | 250 Albert Street
w264527297 | metal:9aa3ad L25 piers b1.5 w1.1x2.6 d.35 fr:2c3846 low3:panel-d0d2d2 | c 151 OConnor Street.jpg | 234 Laurier Avenue West
w649306156 | granite:8f867a L26 piers b1.5 w.9x2.4 d.4 fr:2a2a2a | c Gloucester - Metcalfe.jpg | Place Bell, 160 Elgin Street
w60923578 | brick:c09a80 L5 bands b6 w5x2 p4x1 fr:5f8a8c | c D Iorio Hall.jpg | D'Iorio Hall, University of Ottawa
w765258651 | brick:6a6c70 L16 b3 w1.5x1.7 p1x1 bal:..x rail:glass trim:e5e6e6 | c 287 Lisgar St, Ottawa.jpg | Claridge Onyx, 287 Lisgar Street
w255230685 | brick:a5452f L3 b3 w1.3x1.8 trim:d5cdb8 up3:siding-8a8f7c porch | c 5 Blackburn.JPG | 5 Blackburn Avenue
w131639560 | brick:7a3a30 L5 b3 w1.5x1.7 p3x2 trim:c9bda5 cornice:b5a892 | c The Duncannon.JPG | The Duncannon, Metcalfe Street
w131639534 | buff:c9a878 L3 b3 w1.3x1.8 trim:e5e0cf roof:4a5f58 porch | c 182-184 Lisgar Street.JPG | 182-184 Lisgar Street
w649306160 | buff:c9a878 L3 b3 w1.3x1.8 trim:e5e0cf roof:4a5f58 porch | c 182-184 Lisgar Street.JPG | 182-184 Lisgar Street
w491014703 | stone:a98a6c L2 b2.8 w1.1x2.4 arch trim:8a6252 low1:stone-a58468 cornice:86604f roof:8a6a58 | c Dominion Observatory Ottawa 2022.jpg | Dominion Observatory
w264237278 | concrete:b5a890 L14 grid b3 w2.2x1.9 d.3 | c Central Chambers (2935737240).jpg | The Chambers, Queen Street
w481446483 | brick:8a5238 L4 b3 w2x1.6 slab:e5e5e0 fr:e5e5e0 | c Trade Representation of the Russian Federation in Canada - 95 Wurtemburg Street, Ottawa, Canada.jpg | 95 Wurtemburg Street
w222841209 | stone:a5a39c L4 b2.6 w1.2x1.7 lintel roof:5a5c60 low1:siding-e5e5e2 | c Union Mission Ottawa.JPG | The Ottawa Mission, Waller Street
w139581491 | render:d5cfc2 L1 b3 w1x1.3 fr:3f8a70 roof:6a655c | c Maison Charron - Arrière.JPG | Maison Charron
w491014702 | stone:8a5a48 L1 b2.5 w.8x1.2 | c Photo Equatorial Building.JPG | Photo Equatorial Building
w491014701 | stone:8a5a48 L1 b2.5 w.8x1.2 | c South Azimuth Building.JPG | South Azimuth Building
w68586153 | stone:a9a7a0 L2 b2.7 w1.2x3.9 s1.7 g6.6 same arch cornice:4a3a30 trim:b6b3ab | c Rideau Hall (2935004923).jpg | Rideau Hall
w485437733 | brick:a06a5c L2 b3 w1.1x1.7 lintel trim:a89c90 | c 350-352 Cumberland.jpg | 350-352 Cumberland Street
w619344286 | brick:a06a5c L2 b3 w1.1x1.7 lintel trim:a89c90 | c 350-352 Cumberland.jpg | 350-352 Cumberland Street
w230493477 | stone:8f8a7e L1 b3 w1x1.4 fr:f0f0ee roof:6a5a4c | c Fraser School House.JPG | Fraser School House
r13825631 | stone:b3a78c L4 piers b3.2 w1.9x2.2 p2x2 d.4 cornice:b5a98e | c 100 Sussex Drive.jpg | National Research Council, 100 Sussex Drive
w305806831 | stone:a09c90 L4 b3 w1.2x1.8 roof:4a3a38 cornice:8a8478 | c 463-465 Sussex Drive.jpg | 459-465 Sussex Drive
w165790945 | buff:cdb888 L3 b3 w1.2x1.8 arch fr:3f8a78 roof:3f7a68 porch | c Laurier House, Ottawa.JPG | Laurier House
w264237280 | brick:8f3f33 L6 b2.6 w1.8x2.1 p2x2 trim:b5a58a fr:4f5a5c cornice:7a8a80 low1:stone-b5a58a | c 40 rue Elgin.jpg | Central Chambers, Elgin Street
w167692073 | brick:a8684a L3 b2.2 w1.2x1.8 arch low1:stone-b5b0a2 trim:d5cbb5 cornice:c5a88a glazed | c 419-423 - 431 Sussex Drive.jpg | 419-423 Sussex Drive
w475935830 | concrete:6f665e L7 bands b6 w6x1.4 p4x1 d.4 | c 125 Sussex Drive - 01.jpg | Lester B. Pearson Building, 125 Sussex Drive
w768382129 | concrete:c5bba8 L4 grid b3 w2x1.7 | c 111 Sussex Drive - 01.jpg | The old city hall, 111 Sussex Drive
w689341904 | render:d9d6cc L2 bands b4 w3x1.6 | c 15 Sussex Drive - 01.jpg | South African High Commission, 15 Sussex Drive
w636162566 | render:cfc8ba L2 b4 w2x3.4 arch | c Centrale de Hull - 01.jpg | Hull power station
w477886750 | render:ecebe6 L2 b3 w1x1.5 roof:2f6a4c trim:2f6a4c porch | c 245, rue Papineau - 01.jpg | 245, rue Papineau
w477886699 | brick:6a3f3a L3 b3 w1.2x1.6 up2:stucco-d5d0c5 roof:4a4a50 | c 175, rue Champlain.jpg | 175, rue Champlain
w116045987 | brick:b5786a L3 b3 w1.3x1.7 fr:e8e8e8 trim:e8e5e0 porch | c 180-196, rue Champlain.jpg | 180-196, rue Champlain
w477886743 | brick:b56a48 L2 b3.5 w1.2x1.8 cornice:3a3c3e | c 239, rue Champlain - 02.jpg | 239, rue Champlain
w264408158 | brick:a05440 L9 b3 w1.6x1.6 bal:..x rail:bars | c 251 - 259, rue Champlain.jpg | rue Champlain, the tall apartments
w382915322 | stucco:b5a890 L2 b3 w1.1x1.5 | c 287, rue Champlain.jpg | 287, rue Champlain
w39635394 | siding:e8ebec L2 b3 w1.2x1.4 roof:a5483a | c Rowing oars on Ottawa rowing club. Andy Binda Boathouse (3431090325).jpg | Ottawa Rowing Club
w167692068 | stone:9a8c72 L4 b2.8 w1.3x2 lintel roof:8a8478 glazed | c 471-499 Sussex Drive.jpg | 471-499 Sussex Drive
w152488094 | buff:a89068 L3 b3 w1.8x2 p3x2 trim:b5a98e cornice:6a9a80 | c Hagen Hall - 04.jpg | Hagen Hall, University of Ottawa
w485206977 | glass:3a4248 L3 curtain b1.4 trim:22262a | c 503-505 Cumberland St.jpg | 503-505 Cumberland Street
w638313813 | glass:3a4248 L3 curtain b1.4 trim:22262a | c 503-505 Cumberland St.jpg | 503-505 Cumberland Street
w460374517 | render:e5e2da L2 b2.6 w1x1.6 arch roof:3f6a50 porch | c 40 Stewart St.jpg | 40 Stewart Street
w460374518 | brick:b5603f L2 b2.6 w1x1.7 trim:e5e5e0 porch | c 38 Stewart St.jpg | 38 Stewart Street
w460374519 | brick:a5604f L2 b2.8 w1.2x1.7 roof:6a6c70 trim:8a90a0 porch | c 30 - 36 Stewart St.jpg | 34-36 Stewart Street
w620515964 | brick:a5604f L2 b2.8 w1.2x1.7 roof:6a6c70 trim:8a90a0 porch | c 34-36 Stewart St.jpg | 34-36 Stewart Street
w259633283 | render:e4e5e6 L3 b2.4 w1.1x1.6 cornice:6a5a5c porch | c 30 - 36 Stewart St.jpg | 30 Stewart Street
w264398863 | concrete:a8a59a L20 b3.4 w1.8x1.5 d.4 | c Thompson Residence.jpg | Thompson Residence, University of Ottawa
w34244686 | panel:e0e0dc L3 bands b6 w6x2 p4x1 columns | c Jock Turcot University Centre.jpg | Jock Turcot University Centre
w162799164 | concrete:d5d3cb L3 bands b8 w8x3 p6x2 glazed | c Montpetit Hall.jpg | Montpetit Hall, University of Ottawa
w98894185 | concrete:c0bfb5 L17 b4 w3x1.8 bal:xx. rail:panel | c Elgin Square Apartments.jpg | Elgin Square Apartments
w68710184 | concrete:c0b5a8 L4 bands b6 w5x1.5 | c 474 Elgin.jpg | Ottawa Police Headquarters, 474 Elgin Street
w258419364 | brick:b5583f L8 b3.6 w2.6x2 bal:xx. rail:glass slab:dcdcd8 | c 360 McLeod Street - 01.jpg | Central 2, Bank Street
w237170711 | panel:e6e4de L1 b3 w2.4x2.4 cap:c8352e glazed | c 450 Bank Street - 03.jpg | 450 Bank Street
w674353387 | panel:e6e4de L1 b3 w2.4x2.4 cap:c8352e glazed | c 450 Bank Street - 03.jpg | 450 Bank Street
w167409879 | stone:c0b090 L2 piers b3.4 w2x3 p2x3 d.4 cornice:b5a585 | c 186 Bank Street.jpg | 186 Bank Street, the old Bank of Nova Scotia
w252962922 | brick:8f4a38 L3 b2.6 w1.2x1.8 arch cornice:5a4038 glazed | c 121 Clarence Street.jpg | 121 Clarence Street
w333479069 | brick:8a5a44 L3 b2.6 w1.2x1.7 lintel cornice:5a5a58 glazed | c 110 Clarence Street.jpg | 110 Clarence Street
w167816235 | concrete:c8c0b4 L3 b9 w3x1.8 p2x1 | c 120 Metcalfe Street.jpg | Ottawa Public Library, 120 Metcalfe Street
w481816915 | brick:a05a3a L2 b2.8 w1.2x2 trim:e0d5c0 cornice:e5e0d0 roof:4a4a4e porch | c 149 Somerset Street West - 01.jpg | Army Officers' Mess, 149 Somerset Street West
w257616151 | brick:9a5a48 L3 b2.6 w1.4x1.8 trim:d8c8a8 cornice:7a5a48 glazed | c 277-283 Elgin Street.jpg | 277-283 Elgin Street
w131639203 | brick:8a3f38 L3 b3 w1.3x1.9 lintel trim:b5a88f roof:5a6a5c low1:stone-b5ac98 | c 252 Metcalfe Street (2935730338).jpg | John R. Booth Residence, 252 Metcalfe Street
w258419366 | brick:a04a38 L3 b2.8 w1.6x1.9 arch trim:c9a080 cornice:3f5a4c glazed | c 375 Bank Street - 05.jpg | 375 Bank Street
w300577236 | brick:7a443c L3 b3 w1.3x2 p2x2 trim:b5ac9c cornice:c0b8a8 | c 562 Booth Street, Ottawa (20140919-IMG 9872-HDR).jpg | 562 Booth Street
w222839600 | stone:8f8070 L4 b3.6 w1.8x2.4 p2x2 lintel trim:a0937f cornice:8a7c6c | c Victoria Memorial Museum Building (Canadian Museum of Nature).jpg | Canadian Museum of Nature, Victoria Memorial Museum Building
w68586146 | siding:e0cf9a L2 b4 w2x3 arch trim:5f8a70 roof:b5bdc2 | c Aberdeen Pavilion - image 2.jpg | Aberdeen Pavilion
w264388283 | stone:d5cbb8 L7 b2.4 w1.4x1.9 p1x2 trim:cfc5b0 cornice:9aa898 | c 71-77 Bank Street.jpg | Sovereign Building, 71-77 Bank Street
w370464403 | brick:a04a34 L3 b2.6 w1.1x1.7 cornice:d5d0c5 glazed | c 377-399 Bank Street.jpg | 395-399 Bank Street
w364833589 | glass:4a5660 L45 b3.4 w3x2.3 bal:x.. rail:glass trim:6a747c | c Claridge Icon construction pit.jpg | Claridge Icon
w307095147 | brick:a8694a L3 b4.5 w3x2 p3x2 trim:d5cdbd low1:stone-9a9890 | c Causeway (34404250311).jpg | Causeway
w167410334 | glass:2f4a55 L5 curtain b2.2 trim:50666e low1:panel-dcdcd8 | c 203-209 Bank - 177 Nepean.jpg | 211 Bank Street
w116643583 | brick:8a4f44 L3 b3 w1.1x1.9 trim:e5e0d8 porch | c Maison Gravelle-Leduc (autre nom Maison Arrimage) 116 promenade du Portage (1).jpg | Maison Gravelle-Leduc
w253168631 | brick:55565a L17 b3 w1.6x1.7 bal:..x rail:glass | c 300 Lisgar St.jpg | SoHo Lisgar, 300 Lisgar Street
w584817993 | brick:9a5a48 L2 b2.4 w1.5x2 trim:b5a585 cornice:5a7a4a glazed | c 301-305 Bank St.jpg | 301-305 Bank Street
w460109609 | brick:9a4a3c L3 b2.6 w1.1x1.7 trim:c9a58a cornice:b59a80 glazed | c 311-313 Bank St.jpg | 311-313 Bank Street
w308499977 | brick:b0503a L3 b2.8 w1.6x1.9 arch glazed cornice:5a4a40 | c 365-375 Bank Street.jpg | 365-375 Bank Street
w370464251 | brick:b0503a L3 b2.8 w1.6x1.9 arch glazed cornice:5a4a40 | c 365-375 Bank Street.jpg | 365-375 Bank Street
w258419362 | brick:6a4f42 L1 b2 w1.3x2.2 arch cornice:c5b590 | c 417 Bank Street.jpg | 417 Bank Street
w200076676 | buff:b08a58 L3 b2.4 w1.2x1.7 cornice:7aa090 low1:stone-e5e2da glazed | c 513-517 Sussex Drive.jpg | 513-517 Sussex Drive
w482251198 | brick:b56048 L3 b3.2 w1.2x1.8 roof:4a4c55 porch up3:siding-4a4c50 | c 407 Queen Street.jpg | 407 Queen Street
w231259955 | brick:b5654a L3 b3 w1.2x1.8 up3:siding-d9cfae roof:5a5a60 porch trim:e8e2d0 | c 409-411 Queen Street.jpg | 409-411 Queen Street
w482251206 | brick:b5654a L3 b3 w1.2x1.8 up3:siding-d9cfae roof:5a5a60 porch trim:e8e2d0 | c 409-411 Queen Street.jpg | 409-411 Queen Street
w482251207 | brick:b5654a L3 b3 w1.2x1.8 up3:siding-d9cfae roof:5a5a60 porch trim:e8e2d0 | c 409-411 Queen Street.jpg | 409-411 Queen Street
w231259956 | brick:b5603f L3 b3.2 w1.3x1.8 arch porch | c 407-409 Queen Street.jpg | Embassy of Nepal, 408 Queen Street
w482251210 | stone:b59a6a L3 b3 w1.2x1.8 roof:4a4a50 | c Cathedral Hill - 71 Bronson - 01.jpg | 71 Bronson Avenue
w264390496 | brick:8a7868 L17 b3 w2x1.7 bal:x.x rail:bars trim:b5a890 | c 85-95 Bronson Avenue.jpg | The Gardens, 95 Bronson Avenue
w264390497 | brick:8a7868 L17 b3 w2x1.7 bal:x.x rail:bars trim:b5a890 | c 85-95 Bronson Avenue.jpg | The Gardens, 85 Bronson Avenue
w264223338 | stone:8f8878 L3 b3 w1.4x2 lintel roof:4a4a52 | c 150 Elgin.jpg | Grant House, 150 Elgin Street
w312879513 | brick:a87a58 L4 b3.4 w1.3x1.7 bal:x. rail:bars | c 198 OConnor Street.jpg | 198 O'Connor Street
w264953489 | panel:b5b3ac L8 grid b3 w2.2x2 p2x1 fr:3a3c3e | c 300 Lett Street.jpg | 300 Lett Street
w482251200 | panel:b5b3ac L6 grid b3 w2.2x2 p2x1 fr:3a3c3e columns | c 300 Lett Street.jpg | 300 Lett Street
w953846025 | panel:b5b3ac L5 grid b3 w2.2x2 p2x1 fr:3a3c3e | c 300 Lett Street.jpg | 300 Lett Street
w167409813 | panel:5a5c60 L4 bands b4 w3.6x1.5 p2x1 slab:c9cacc | c Bank Street Chambers.jpg | Bank Street Chambers
w310452405 | brick:b5573c L3 b3.2 w1.2x1.9 fr:f0f0ee up3:siding-e5e5e0 roof:6a6a6e | c 295 Cooper Street.jpg | 295 Cooper Street
w131639562 | brick:6a4a42 L4 b3.6 w2.6x1.6 bal:x. rail:panel rc:c5d0c0 slab:5a7a6a | c 297 Cooper Street.jpg | 297 Cooper Street
w131640990 | brick:b5733f L2 b3 w1.2x1.8 arch roof:6a5a50 | c 310-312 Cooper Street.jpg | 310-312 Cooper Street
w585000645 | brick:b5733f L2 b3 w1.2x1.8 arch roof:6a5a50 | c 310-312 Cooper Street.jpg | 310-312 Cooper Street
w481786815 | brick:b06a4c L3 b2.6 w1.1x1.7 arch fr:f0f0ee roof:5a5c62 porch | c 315-317 Cooper Street.jpg | 315-317 Cooper Street
w585000644 | brick:b06a4c L3 b2.6 w1.1x1.7 arch fr:f0f0ee roof:5a5c62 porch | c 315-317 Cooper Street.jpg | 315-317 Cooper Street
w131639557 | buff:9a7a58 L4 b2.8 w1.6x1.5 p2x2 trim:d5c9b0 | c 325 Cooper Street.jpg | The Benmore, 325 Cooper Street
w131641001 | brick:b5583a L3 b3.4 w1.2x1.8 roof:5a4a48 | c 323 Somerset St W, Ottawa.jpg | 323 Somerset Street West
w481786827 | brick:a85a45 L2 b2.8 w1.5x1.8 arch | c 324 Somerset St W, Ottawa.jpg | 324 Somerset Street West
w131640998 | brick:a3523f L2 b3 w1.2x1.8 arch roof:5a4a48 | c 326-332 Somerset St W, Ottawa.jpg | 326-332 Somerset Street West
w131640999 | brick:9a4f3c L3 b3 w1.2x1.8 roof:5a4a48 | c 315-327 Somerset St W, Ottawa.jpg | 315-327 Somerset Street West
w131641000 | brick:b0563f L2 b3 w1.2x1.8 roof:5a4a48 porch | c 331 Somerset St W, Ottawa.jpg | 331 Somerset Street West
w131641002 | brick:a5604c L3 b3 w1.2x1.8 roof:6a5048 porch | c 337 Somerset St W, Ottawa.jpg | 337 Somerset Street West
w481786828 | brick:a3523f L2 b3 w1.2x1.8 arch roof:5a4a48 | c 326-332 Somerset St W, Ottawa.jpg | 326-332 Somerset Street West
w131640997 | brick:b5633f house porch1 wide paint:2c2c2e gable:3f4c4a roof:6a5a50 heads:arch | c 343 Somerset St W, Ottawa.jpg | 343 Somerset Street West
w481786795 | brick:a85a40 L2 b3 w1.3x1.9 arch roof:5a4a48 | c 337-343 Somerset St W, Ottawa.jpg | 340 Somerset Street West
w481786835 | brick:a5503f L3 b2.8 w1.2x1.8 roof:4f4a4a | c 337-343 Somerset St W, Ottawa.jpg | 338-346 Somerset Street West
w481786794 | brick:a5503f L3 b2.8 w1.2x1.8 roof:4f4a4a | c 340-346 Somerset St W, Ottawa.jpg | 338-346 Somerset Street West
w460109070 | brick:b0603f L3 b3 w1.1x1.9 roof:6a5a50 porch trim:d9cdb0 | c 421 Gilmour St, Ottawa.jpg | 421 Gilmour Street
w460109066 | brick:9a4a3c L3 b3 w1.1x1.9 arch roof:5a4a4c | c 420-428 Gilmour St, Ottawa.jpg | 428-436 Gilmour Street
w460109067 | brick:9a4a3c L3 b3 w1.1x1.9 arch roof:5a4a4c | c 428-436 Gilmour St, Ottawa.jpg | 428-436 Gilmour Street
w460109068 | brick:9a4a3c L3 b3 w1.1x1.9 arch roof:5a4a4c | c 428-436 Gilmour St.jpg | 428-436 Gilmour Street
w460109072 | brick:9a4a3c L3 b3 w1.1x1.9 arch roof:5a4a4c | c 428-436 Gilmour St, Ottawa.jpg | 428-436 Gilmour Street
w460109071 | brick:8f4a40 L3 b3 w1.1x1.9 arch roof:4a4248 | c 427 Gilmour St, Ottawa.jpg | 427 Gilmour Street
w258419109 | brick:8f7668 L10 b3.6 w2.6x1.7 bal:x rail:panel slab:d5d2cc blank:ne.sw | c 420-428 Gilmour St, Ottawa.jpg | The Gilmour, 420 Gilmour Street
w466683863 | brick:9a7048 L2 b2.6 w1x1.7 trim:e5dcc5 cornice:8a6040 glazed | c 315 Lisgar St, Ottawa.jpg | 315 Lisgar Street
w305636705 | brick:b85a35 L2 b3 w1.3x1.7 fr:f0f0ee roof:5a5a5e | c 231 Lisgar St, Ottawa.jpg | 231 Lisgar Street
w305636280 | brick:8f453c L2 b3 w1.2x1.7 roof:5a5450 porch | c 230-234 Lisgar St, Ottawa.jpg | 230-234 Lisgar Street
w305636450 | brick:8f453c L2 b3 w1.2x1.7 roof:5a5450 porch | c 230-234 Lisgar St, Ottawa.jpg | 230-234 Lisgar Street
w305636452 | brick:8f453c L2 b3 w1.2x1.7 roof:5a5450 porch | c 230-234 Lisgar St, Ottawa.jpg | 230-234 Lisgar Street
w305636453 | brick:a55a44 L2 b3 w1.1x1.7 fr:f0f0ee roof:3f8a70 porch | c 250-252 Lisgar St, Ottawa.jpg | 250 Lisgar Street
w585001817 | render:dcdde0 L3 b3 w1.1x1.7 roof:4a6a5a trim:3f7a68 | c 250-252 Lisgar St, Ottawa.jpg | 252 Lisgar Street
w264389420 | brick:a5583a L4 b2.8 w1.5x1.7 trim:d9cba8 cornice:b5a080 | c 172 OConnor St, Ottawa - 03.jpg | 172 O'Connor Street
w381410358 | render:6f716b L1 b4 w2.4x1.8 fr:2a2a2a | c Soprema (23078534923).jpg | Soprema
w68661015 | buff:a88560 L2 b4 w1.4x2.6 trim:d5cdb8 | c Entrance to the Glebe Community Centre (15798279433).jpg | Glebe Community Centre
w237109083 | stucco:c9a06a L2 b3 w1.2x1.5 | c Prescott Hotel est. 1934 (39798957915).jpg | The Prescott
w242713825 | brick:b5654a L2 b3 w1.2x1.6 trim:3f8a70 porch | c Dried Shrimp Noodle Roll - Jadeland Restaurant, Ottawa (6453179717).jpg | 625 Somerset Street West
w242714036 | brick:8a3f38 L2 b3 w1.2x1.6 glazed | c Ju Xiang Yuan Restaurant - 641 Somerset st. W, Ottawa (6453820737).jpg | 641 Somerset Street West
w40836249 | buff:b59a6e L10 b2.8 w1.3x1.7 low3:stone-c9b893 cornice:a88f62 | c National Press Building, Ottawa, Ontario (29441535834).jpg | National Press Building, 150 Wellington Street
w68710011 | panel:6a6c6e L1 plain | c Loblaws, Ottawa, Ontario (29440346423).jpg | Loblaws
w320337251 | brick:b5603f L3 b3.6 w2x1.6 p2x1 | c Grace Manor, on the former location of the Grace Hospital (51980363760).jpg | Grace Manor
w459467713 | siding:5f8088 L2 b3 w1x1.5 roof:6a6c70 porch trim:e5e5e0 | c 163-165 Bolton Street (2934929165).jpg | 163-165 Bolton Street
w459467714 | siding:5f8088 L2 b3 w1x1.5 roof:6a6c70 porch trim:e5e5e0 | c 163-165 Bolton Street (2934929165).jpg | 163-165 Bolton Street
w333369209 | stucco:8f98a0 L2 b2.4 w1x1.6 fr:e5e5e0 roof:6a6f75 | c 288-90 St Patrick Street (2934925863).jpg | 288-290 St. Patrick Street
w39675229 | stone:9a9a94 L3 b3 w1.2x1.7 roof:5a6a5c | c 24 Sussex Drive (2935020771).jpg | 24 Sussex Drive
w264385769 | stone:9a9488 L4 b2.6 w1.2x1.7 roof:4a5060 | c Ottawa, Ontario - 47-49 Daly avenue.jpg | 47-49 Daly Avenue
w131639137 | concrete:cfc0a5 L3 bands b7 w6x1.5 p4x1 d.5 closed | c "Be brave like ukraine" campaign banner, Embassy of Ukraine, Ottawa.jpg | Embassy of Ukraine
w315054343 | stone:b59f78 L3 b4 w3x2.2 p2x2 fr:4a7a7a | c Wabano Centre - Ottawa.jpg | Wabano Centre
w264237827 | stucco:c9cdd2 L2 b6 w4x2 p3x2 trim:d9b04a glazed | c Giant Tiger, 1961 original store.jpg | Giant Tiger, George Street
w478859556 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w478859578 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w478859581 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419233 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419234 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419235 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419236 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419237 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419238 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419239 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419240 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419241 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419242 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419243 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419244 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
w615419245 | brick:a5673f L3 b3.2 w2x1.6 bal:.x. rail:glass low1:stone-7f7c74 roof:5a5250 trim:e5ddd0 | c 520 Queen Elizabeth Driveway.jpg | 520 Queen Elizabeth Driveway
r1077048 | stone:c5bcae L4 b2.6 w1.1x1.6 | k 55946306 | 96 Empress Avenue
w258419044 | stone:a8a299 L4 b2.8 w1.2x1.7 roof:4a4e58 trim:e5e5e5 | k 55946312 | 85 Primrose Avenue East
w68588566 | concrete:c5bb9d L14 b1.9 w1x2 d.4 | k 12938647 | 460 O'Connor Street
w264548621 | brick:6a605c L14 b3 w2x1.6 bal:..x rail:panel | k 47262275 | 300 Queen Elizabeth Driveway
w247898533 | buff:a88a62 L4 b4 w2.4x2 p2x2 glazed trim:b5b0a5 | k 33003645 | 617 Bank Street
w171420579 | stone:b5ac9c L3 b4 w1.6x2 roof:4a5a54 | k 269289763 | Embassy of France, 42 Sussex Drive
w264414970 | brick:a89a8c L21 b3.4 w2x1.6 bal:..x rail:panel rc:d5d2cc | k 228336323 | 90 Landry Street
w264414971 | buff:9a8a70 L21 b3.4 w2x1.6 bal:..x fr:5f8a88 rail:glass | k 59365447 | 70 Landry Street
w682571098 | buff:b5ada0 L15 b3.4 w2x1.3 bal:x.. rail:panel | k 53156153 | 40 Landry Street
w255404004 | brick:8a7060 L7 b3.6 w1.8x1.5 up6:stucco-d5c9ae | k 53156164 | 30 Charlevoix Street
w626052539 | buff:a8805c L7 b3.4 w2.2x1.5 slab:c5b08f | k 48357900 | New Edinburgh Square
w375847547 | stone:b0a598 L7 b3.6 w2.4x2.2 p2x2 bal:.x.. rail:glass glazed | k 48357907 | 409 MacKay Street
w319340248 | brick:b0684a L7 b3 w1.3x1.5 trim:e5dccb | k 228322873 | The Edinburgh, 10 Vaughan Street
w462107497 | buff:a8967c L5 b4 w1.8x1.7 p2x2 | k 34036527 | 260, rue Saint-Rédempteur
w55428883 | brick:9a4f3e L8 b3.4 w2.2x1.7 bal:x. rail:bars up8:metal-8a9a90 fr:b5b8b0 | k 362944587 | 240, boulevard Maisonneuve
w382915241 | brick:55585e L10 b3.4 w1.8x2 bal:..x rail:glass low2:panel-dcdcd8 fr:b5bcc5 | k 63337793 | 250, boulevard Maisonneuve
w303710542 | brick:4f4742 L10 b3.2 w1.7x2 bal:.x. rail:panel rc:d9d5cb low3:panel-ded9cc | k 362944573 | 260, boulevard Maisonneuve
w264473186 | concrete:d5d5d0 L16 b3.4 w2.2x1.6 p2x1 bal:..x rail:panel | k 63337797 | 175, rue Laurier
w55411091 | stucco:d8d3c4 L6 b3.2 w1.1x1.7 roof:5a4a42 low2:brick-7a5a4c | k 9435839 | 205, rue Laurier
w54992803 | panel:6e6258 L15 b1.8 w1.3x1.9 d.3 | k 34630084 | 200, boulevard Sacré-Coeur
w68665352 | stone:8f8a84 L5 b3 w1.1x2.2 arch lintel trim:cfc8ba | k 228336179 | 511 St. Patrick Street
w264851421 | glass:4c566a L10 bands trim:8a92a0 | k 228336377 | 1625 Vanier Parkway
w152674549 | brick:80584a L15 b3.8 w2.6x1.7 fr:4a6878 | k 23599069 | 215 Wurtemburg Street
w68665171 | concrete:d9d1b8 L21 b3.4 w2x1.6 bal:.x. rail:panel rc:9cc4b0 | k 147172269 | 211 Wurtemburg Street
w152674553 | brick:b86f3e L7 b3.6 w1.3x1.8 bal:..x rail:bars rc:e8e6e0 low2:stone-a89c90 | k 14406883 | 595 Rideau Street
w152678863 | buff:8f7662 L5 b3.4 w2.4x1.6 trim:d8d2c6 | k 56346899 | Azzi Medical & Professional Centre
w165789225 | concrete:b9b9b6 L7 b3.6 w1.8x2 fr:e0e0e0 | k 56346880 | 110 Cobourg Street
w581627640 | concrete:c6c6c2 L7 b3.4 w1.6x1.9 fr:e0e0e0 | k 35772349 | 123 Augusta Street
w319809959 | buff:aca392 L6 b4 w1.6x1.2 | k 35771915 | 345 Barber Street
w264408161 | brick:7d6c69 L7 b3.6 w1.6x1.8 bal:x.. rail:panel rc:a09894 | k 131878819 | 110, rue Dollard-Des Ormeaux
w688995210 | glass:5c8a8a L7 curtain | k 53243158 | 200, rue Montcalm
w104504758 | panel:8d7d6c L4 b5 w4x1.6 p4x1 fr:6aa59a cornice:e0dcd4 | k 220756439 | 188, rue Montcalm
w104504738 | brick:6f3d30 L8 b3.4 w1.3x1.5 fr:c5c0b8 | k 220761737 | 140, rue Montcalm
w264408165 | brick:5e4238 L8 b4 w2x1.8 bal:xx rail:panel rc:6e5248 | k 14874263 | 25, rue Victoria
w264408164 | panel:dde1e4 L6 b2.4 w1.4x1.9 low2:stone-7a7068 | k 362945179 | 41, rue Victoria
w68588493 | stone:8f8f8b L5 b3.2 w1.1x1.7 fr:ecece8 trim:b8b7b0 cornice:4a4b4c | c Gatineau,Québec - Collège Saint-Joseph de Hull.jpg | Collège Saint-Joseph de Hull, 174 rue Notre-Dame-de-l’Île
w264415453 | brick:5c3b31 L22 b2.8 w1.6x1.9 trim:dcdcd8 fr:e0e0dc | k 14409334 | 160 Chapel Street
w165789188 | concrete:a3a3a2 L4 b5 w2x2.4 | k 49503370 | 450 Rideau Street
w264414973 | concrete:cbc4b6 L19 b1.6 w1.1x1.8 d.35 | k 29618143 | 333 North River Road
w321904294 | buff:b5ab9c L5 b3.8 w2x2 bal:.x. rail:bars fr:3c3c3e | k 275170823 | 369 North River Road
w264414974 | concrete:cbc4b6 L17 b1.6 w1.1x1.8 d.35 | k 29618143 | 355 North River Road
w255230686 | buff:7c6651 L5 b3.4 w1.1x1.7 trim:c5bba8 | k 4236687 | 404 Laurier Avenue East
w264549124 | brick:635854 L10 b3.6 w1.8x1.7 bal:.x rail:panel rc:c8c4bc | k 4236683 | 400 Laurier Avenue East
w264544832 | metal:5c4538 L4 b3 w2.2x2.4 glazed / se metal:5c4538 L6 b3 w1.6x2.2 fr:e6e2d6 low3:brick-9c4632 | c Hôtel Chez-Henri Gatineau (1).jpg | former Hôtel Chez-Henri, 179 promenade du Portage: its old front, and the newer building behind it
w264407660 | panel:c0c8cc L6 b4 w3x2.4 p2x2 glass:4a78a0 | k 38076383 | office building, rue Eddy
w669034364 | panel:8c9294 L12 b3.4 w1.6x2 bal:x.x rail:glass trim:9a3f34 | k 38076547 | 45, rue Saint-Jacques
w104504751 | buff:7f6c52 L6 b3.6 w1.1x2 bal:..x rail:panel rc:e0e2e4 fr:3a5fae | k 14682274 | 114, rue Montcalm
w688066042 | brick:6a4a38 L26 b2.4 w1.6x1.6 d.3 | k 248741117 | Terrasses de la Chaudière, 10, rue Wellington
w116412826 | brick:6e4a3c L7 b3 w1.8x1.8 | k 34034402 | 1, promenade du Portage
w688066041 | brick:5e3d33 L18 b2.4 w1.6x1.6 d.3 | k 27709034 | Édifice Jules-Léger
w116643581 | concrete:a9a8a1 L5 b1.8 w1.2x1.8 d.4 | k 94369297 | 120, promenade du Portage
w68665379 | buff:847b74 L10 b4 w3.2x1.5 p3x2 fr:e8e8e8 | k 275167171 | 85 Range Road
w68588682 | buff:b09a6c L3 b4 w2x2.4 p2x2 | k 326117003 | 4 Booth Street
w984725238 | buff:cfc6b2 L4 b3.6 w1.3x2 arch | k 326116979 | old mill building, Chaudière
w68710104 | buff:8f8070 L19 b3.2 w2x1.7 fr:d5cfc0 | k 224494047 | 171 Lees Avenue
w68710402 | brick:9a7c68 L13 b3.2 w2.2x1.7 p2x1 trim:ded5c2 fr:ded5c2 | k 54493146 | 169 Lees Avenue
w68710368 | buff:8a7a64 L20 b3.2 w2.2x1.7 p2x1 trim:cfc6b0 fr:cfc6b0 | k 16122882 | 170 Lees Avenue
w68710339 | brick:6e625c L21 b3 w1.8x1.5 fr:d8d8d4 | k 12104374 | 180 Lees Avenue
w68710150 | brick:64605e L21 b3 w2x1.5 fr:c9ccd0 | k 5111159 | 190 Lees Avenue
w264848272 | concrete:cfd1c8 L27 b3.4 w2.6x1.7 p2x2 bal:..x rail:panel | k 33691927 | 1510 Riverside Drive
w171649004 | brick:b88048 L6 b3.6 w2x1.7 p2x1 fr:e8e8e4 bal:..x rail:bars low1:panel-8a8478 | k 200684787 | 18 Burnside Avenue
w385058852 | panel:6e6a64 L5 b4 w2.2x1.9 inset trim:c0904e | k 229786281 | 55 Carruthers Avenue
w237731692 | buff:a89c8e L9 bands fr:3c3c40 | k 27982138 | 250 City Centre Avenue
w68710343 | stone:b0a998 L5 b4 w2.4x2.4 p2x2 cornice:b8b2a2 | k 326117247 | Deschâtelets Building, 60 Oblats Avenue
w264548623 | brick:5e3c36 L11 b3.4 w2.4x1.9 bal:x rail:bars rc:6e6a62 | k 37894804 | 330 Queen Elizabeth Driveway
w68661091 | brick:8a4238 L21 b3.2 w1.8x1.6 bal:.x. rail:bars fr:d8d4cc | k 89991461 | 280 Rochester Street
w465222771 | panel:dcdee0 L5 b3.8 w2x1.9 bal:x. rail:glass rc:8c2a30 | k 26995462 | 1000 Wellington Street West
w696925338 | brick:c8c7c2 L3 b3 w1x1.9 low1:brick-5a5350 | k 166738683 | 951 Gladstone Avenue
w262866932 | glass:6f9a98 L11 bands trim:d5d8d8 | k 362936927 | 343 Preston Street
r13572864_1 | brick:5c4540 L5 b4 w1.4x2 low1:concrete-a0a090 | k 9434591 | Booth Street complex
w262867822 | brick:a8644a L12 b3.4 w2x1.7 bal:x rail:bars blank:se | k 228328565 | 311 Bell Street South
w358282103 | panel:7d8388 L4 b8 w6x1.6 p4x1 | k 24999815 | Cineplex, 325 Marché Way
w584306511 | brick:b08868 L4 b5 w3x2.4 p3x1 low1:stone-d5d0c4 | k 148436007 | 225 Marché Way
w262867474 | brick:94705a L8 b4.4 w2.8x1.7 d.5 | k 265221895 | 265 Carling Avenue
w264547977 | buff:a09a88 L6 b3.6 w2x2.2 p2x2 | k 131379003 | 290 Powell Avenue
w453444621 | concrete:6e5848 L21 b1.8 w1x2.2 d.3 | k 14787029 | 580 Booth Street
w258272081 | stucco:d8c48c L3 b3.4 w1.6x1.6 fr:4a3c34 roof:4a4440 | k 9446257 | 95 Beech Street
w632754024 | panel:cbb488 L28 b3 w1.4x1.8 | k 63172893 | 101 Champagne Avenue South
w364833626 | panel:9aa0a6 L21 b3.2 w2.4x2.2 bal:.x. rail:glass glazed trim:d8dadc | k 220896307 | 111 Champagne Avenue South
w237733116 | brick:6c5248 L6 b3.4 w.9x2.2 | k 229690909 | 560 Rochester Street
w250696089 | brick:8a5f4c L7 b3.6 w1.6x2 bal:.x. rail:panel | k 56055089 | 77 Monk Street
w250696133 | panel:b9b9ba L5 b3.4 w1.8x1.8 | k 56043751 | 1014 Bank Street
w478859592 | panel:b5babd L6 b3 w1.2x2.4 low3:brick-9a6248 | k 94191789 | Lansdowne, Bank Street
w163034507 | concrete:bcbdb6 L5 plain | k 148435979 | TD Place stands, 945 Bank Street
w242714987 | panel:5a6a80 L11 b3.6 w2.6x1.5 p3x1 fr:d5d8da trim:b5b5b0 | k 95226637 | 315 Holmwood Avenue
w264241528 | brick:5a433c L12 b3.6 w2x1.6 | k 220896355 | 875 Carling Avenue
w68586700 | brick:8a4238 L4 b5 w3.4x1.4 p3x1 | k 34850128 | 17 Hopewell Avenue
w460432543 | brick:8a6a54 L22 b3.4 w2x1.6 bal:.x rail:panel | k 328664503 | 515 St-Laurent Boulevard
w68586634 | brick:b08468 L8 b3.6 w1.8x1.8 bal:.x rail:panel rc:d8d0c4 | k 70882215 | 520 St-Laurent Boulevard
w68586323 | brick:b5906c L7 b3.8 w1.8x1.7 bal:.x rail:bars rc:5c7a6c | k 70882211 | 500 St-Laurent Boulevard
w460432540 | panel:b0a692 L13 b3.4 w1.4x2 bal:..x rail:glass trim:4a4a50 | k 48040024 | 460 St-Laurent Boulevard
w319341342 | buff:b5955c L10 b4 w2x1.8 bal:..x rail:glass glazed | k 16933873 | 222 Beechwood Avenue
w58592635 | buff:b09474 L10 b3.6 w1.8x1.4 fr:dcd8cc | k 46178734 | 124 Springfield Road
w58592620 | buff:b5ac9a L12 b3.6 w2x1.6 bal:x.. rail:bars | k 56247188 | 80 Rideau Terrace
w68586469 | brick:5c4038 L5 b4 w2x1.7 up5:metal-3e5a54 fr:c8ccd0 | k 91429743 | 275 Perrier Avenue
w68586612 | buff:a8957c L30 b3 w1.8x1.7 | k 328664527 | 545 St-Laurent Boulevard
w37673833 | brick:5f4a44 L15 b3.4 w2x1.6 bal:..x rail:panel slab:cfc8bc | k 43029851 | 400 Montfort Street
w292838444 | brick:9a5a48 L15 b3.4 w1.8x1.7 bal:.x. rail:bars slab:d8cfc0 | k 14408362 | 390 Montréal Road
w312872799 | brick:8a7466 L17 b3.2 w1.6x1.5 bal:.x. rail:panel rc:d0cbc4 | k 199672617 | 200 Lafontaine Avenue
w104335567 | panel:b5b7b2 L4 bands fr:3a4248 | k 14722054 | 4, rue Taschereau
w292836416 | brick:a8523a L5 b4 w2.6x2 p2x1 roof:7aa898 | k 14406011 | 214 Montréal Road
w674535682 | brick:7a3228 L6 b3.4 w1.5x1.8 trim:d5c8a4 cornice:d5c8a4 | k 14407658 | 282 Dupuis Street
w359895140 | brick:6e5046 L12 b3.6 w1.6x1.7 bal:x.. rail:bars | k 14406171 | 300 Lacasse Avenue
w264408619 | brick:743a2e L8 b3.2 w1x2 bal:x... rail:bars low2:glass-4a6a6a | k 14722071 | 195, boulevard Saint-Joseph
w39451292 | glass:50666a L3 curtain trim:5c4038 | k 124827805 | 211, rue Montcalm
w301789973 | buff:b09c80 L9 b3.4 w1.2x1.8 bal:..x rail:glass | k 27708688 | 224, boulevard Alexandre-Taché
w56065296 | glass:6f8488 L5 bands | k 208269633 | 285-295 Coventry Road
w56065304 | brick:b0603f L5 b4 w2.6x2 p2x1 roof:3f6a5a | k 204899977 | 100 Coventry Road
w242708876 | brick:b5714e L14 b3 w1.2x1.8 trim:d0b8a0 fr:7fa596 | k 208269661 | 200 Coventry Road
w162037974 | buff:bfae90 L5 b3.6 w1.4x1.6 trim:ddd2ba | k 202809527 | 156, boulevard de Lucerne
w162037975 | buff:b59c70 L5 b3.6 w1.4x1.6 trim:ddd2ba | k 9419630 | 154, boulevard de Lucerne
w583839781 | glass:5c646e L9 bands trim:dfe3e6 low2:glass-9ab0b5 | k 15457211 | 405 Terminal Avenue
w68709938 | brick:6e6058 L6 plain | k 37994678 | 1435 Sanford Fleming Avenue
w264231282 | concrete:6e6e70 L15 b2.6 w2x2 d.4 trim:b0b0b0 | k 27709299 | Brooke Claxton Building, 70 Colombine Driveway
w230493889 | concrete:bfb5a5 L5 b3 w1.2x2.6 d.4 up5:panel-9aa09a | k 27709364 | 50 Colombine Driveway
w264547190 | brick:5e3c38 L10 b3.6 w1.8x1.6 bal:.x. rail:bars trim:b5aaa0 | k 27709326 | 50 Emmerson Avenue
w262313966 | brick:a0603f L13 b3.2 w1.2x1.6 | k 269288421 | 44 Emmerson Avenue
w264547189 | brick:8a5c48 L6 b3.8 w2.2x1.4 bal:.x rail:bars rc:e0e0dc | k 13166183 | 131 Parkdale Avenue
w237731515 | buff:d0a565 L8 b3.4 w1.8x1.7 bal:.x rail:bars trim:b5633f rc:5c8a7c | k 220762411 | 151 Parkdale Avenue
w631438368 | brick:a07a68 L13 b3.4 w1.8x1.6 bal:.x rail:panel rc:b5b0a8 | k 107760069 | 89 Forward Avenue
w206518383 | brick:6a5548 L14 b3 w1.6x1.5 fr:d5cfc0 | k 225631441 | 215 Parkdale Avenue
w237731513 | brick:6e5040 L16 b3 w1.8x1.5 ends:stone-a8a095 fr:dcd8d0 | k 283928987 | 201 Parkdale Avenue
w68657427 | brick:6c5f5a L26 b2 w1.3x1.8 d.3 | k 298871489 | R.H. Coats Building, 100 Tunney's Pasture Driveway
w300112926 | concrete:cdb593 L13 b5 w3.6x1.7 p4x1 fr:4a4440 | k 283928963 | 170 Tunney's Pasture Driveway
w79879851 | buff:a08f78 L4 b3 w1.2x2 | k 98823115 | 150 Tunney's Pasture Driveway
w68657446 | brick:8a6450 L4 b5 w3.6x1.8 p4x1 | k 326113663 | 251 Sir Frederick Banting Driveway
w68657591 | buff:b08a62 L4 bands | k 298871187 | 101 Goldenrod Driveway
w68657718 | buff:b5906c L9 b3.6 w1.8x1.8 bal:.x rail:bars low2:brick-9a5c4c rc:6a7a74 | k 9458945 | 35 Holland Avenue
w237731517 | brick:8a6458 L8 b3 w1.8x1.8 glass:3a4450 | k 298871559 | Holland Cross, 1600 Scott Street
w84072608 | brick:7a5048 L9 b3.6 w1.8x1.7 bal:x.. rail:bars | k 9458934 | 45 Holland Avenue
r18001097 | brick:8a6a4c L15 b3.4 w1.8x1.7 bal:x. rail:panel rc:d8ceb0 trim:d8ceb0 | k 68557635 | 1735 Frobisher Lane
w68586170 | brick:5a4a44 L12 b3.6 w2.6x1.9 bal:x rail:panel rc:3c5048 slab:e5e8e2 | k 68557633 | 1725 Frobisher Lane
w68587106 | concrete:857d6c L26 b3.6 w2.4x1.8 bal:.x. rail:panel rc:9a9484 | k 200103927 | 1755 Frobisher Lane
w68586622 | concrete:857d6c L26 b3.6 w2.4x1.8 bal:.x. rail:panel rc:9a9484 | k 180778181 | 1785 Frobisher Lane
w154350104 | brick:6a4a42 L6 b4.4 w3.4x2.6 p3x2 fr:2c3034 low1:stone-b0aca4 up6:glass-5a6874 | k 14875115 | 1140 Wellington Street West
w598657015 | brick:7a6054 L12 b3.6 w2x1.7 bal:x rail:panel rc:9a8c82 | k 199498743 | 1171 Wellington Street West
w167825619 | brick:9a6a4c L7 b4 w1.6x1.5 bal:x rail:bars | k 18739502 | 266 Bronson Avenue
w153107545 | concrete:b5a99a L13 b3.2 w1.8x1.8 bal:.x. rail:panel | k 262032277 | 1227 Wellington Street West
w156986190 | concrete:9a9a98 L8 b3.6 w2.2x1.7 bal:x rail:panel blank:n | k 56580956 | 99 Holland Avenue
w359677649 | brick:7a5c46 L10 b3.6 w1.6x1.7 bal:x rail:bars rc:c8b898 slab:c8b898 | k 262032317 | 1265 Wellington Street West
w153012308 | brick:7a6250 L7 b3.4 w1.3x1.8 bal:..x rail:bars trim:c0a880 | k 201567127 | 1277 Wellington Street West
w264547480 | panel:b5bfbc L33 b3 w2.4x2.2 glazed glass:6f8a8a | k 14413104 | Minto Metropole, 38 Metropole Private
w153026588 | brick:57565e L6 b3.6 w1.8x1.9 bal:..x rail:glass trim:c8b088 | k 201938403 | 101 Richmond Road
w153025598 | brick:55585e L6 b3.6 w2.2x2 bal:.x rail:glass trim:b5b8bc | k 5341837 | 1433 Wellington Street West
w324382161 | buff:b09878 L6 b3.6 w2x1.7 bal:..x rail:bars trim:cfc0a4 | k 5341838 | 1422 Wellington Street West
w155028065 | stucco:cbbda5 L7 b4 w3x1.4 bal:.x ends:brick-a05c40 rail:panel | k 363710385 | 1278 Wellington Street West
w68586761 | brick:5a4a44 L12 b3.6 w2.6x1.9 bal:x rail:panel rc:3c5048 slab:e5e8e2 | k 200103893 | 1833 Frobisher Lane
w318665946 | glass:5a7590 L7 bands trim:d8dce0 | k 228336797 | 1870 Alta Vista Drive
w305408830 | stone:a59e94 L9 b3.6 w2.4x2 bal:..x rail:glass glazed | k 220925965 | 98 Richmond Road
w153197097 | buff:a8937a L6 b3.6 w2.6x2.2 p2x1 low1:stone-c5c0b5 | k 199668015 | 111 Richmond Road
w205623087 | buff:b5aa9a L8 b3.6 w2.2x2.2 bal:x.. rail:glass glazed | k 228325691 | 236 Richmond Road
w155425180 | brick:7a6c62 L4 bands trim:d8c89a | k 279180175 | 300 Richmond Road
w68657497 | brick:6a5a50 L4 b3.4 w1.6x1.6 | k 64825029 | laboratory, 960 Carling Avenue
w68661197 | buff:7f7058 L5 b3.6 w1.6x1.6 p2x1 | k 65452875 | laboratory, 960 Carling Avenue
w68586691 | concrete:d0d0cc L7 b3 w1.4x1.7 d.5 | k 168066663 | 2197 Riverside Drive
w232458638 | concrete:c9c9c4 L9 b2.4 w1.2x2 d.6 | k 220894959 | 1081 Carling Avenue
w232458641 | brick:b05a34 L8 b3.4 w1.6x1.6 p2x1 trim:d8ccae roof:c8803f low1:stone-d8ccae arch | k 220894959 | 1095 Carling Avenue
w259151703 | concrete:bfbcae L4 b6 w3x2.6 p2x1 | k 296553119 | 1105 Carling Avenue
w244436923 | brick:6e3a34 L6 b3 w1.4x1.4 | k 243355257 | Carleton University residence
w242714238 | brick:6a4f48 L10 b3.2 w1.3x1.5 fr:b5b8bc | k 243072017 | Carleton University residence
w130299327 | panel:ccd0d4 L2 b6 w5x2 p3x1 | k 243325369 | Carleton University athletics
w154350914 | panel:d0d0cc L8 b3.6 w1.8x1.8 bal:.x rail:glass trim:b09a7c | k 199668247 | 131 Holland Avenue
w68586531 | brick:a08878 L7 bands trim:dcdad4 | k 34447711 | 1355 Bank Street
w68586165 | buff:9a8c7e L21 b3.2 w2x1.6 bal:.x rail:panel rc:cfc8bc | k 43280018 | 2201 Riverside Drive
w68586891 | buff:a89c8c L17 b3.2 w1.6x1.6 bal:x. rail:bars fr:d0d0cc | k 9105912 | 1365 Bank Street
w130330991 | glass:7fa5a5 L4 bands low1:brick-4a4a4c | k 21672288 | Carleton University, Colonel By Drive
w220485351 | brick:7c6a66 L7 b5 w4x1.8 p4x1 | k 243377921 | Carleton University, Colonel By Drive
w671842709 | panel:8f9a94 L5 bands | k 44959005 | Carleton University, Colonel By Drive
w89181642 | brick:6e5f58 L4 b5 w4x1.2 p3x1 fr:d0d4d4 | k 44970424 | Carleton University, Colonel By Drive
w242713818 | brick:7c6a68 L6 b5 w3.6x1.8 p4x1 | k 243408143 | Carleton University, Colonel By Drive
w68586854 | concrete:b5b2a2 L11 b4.4 w3.4x2 p3x1 d.5 | k 33699509 | office building, Confederation Heights
w671607069 | concrete:cdcfbe L5 b3 w1.8x2.6 d.4 | k 143912877 | office building, Confederation Heights
w68999458 | panel:a5a09a L6 grid | k 174630315 | 719 Heron Road
w68999440 | concrete:c0bdb8 L4 b6 w5x1.4 p5x1 trim:8a7468 | k 174630397 | 1111 Prince of Wales Drive
w68999425 | glass:4a7a78 L12 bands low2:concrete-c0bcae | k 180778507 | Canada Post Place, 2701 Riverside Drive
w68999476 | brick:7a4a3c L5 b2.4 w2x1.8 p2x1 ends:brick-7a4a3c glass:5a7a8a trim:9aa5a8 | k 109416727 | 2720 Riverside Drive
w458599325 | siding:a5a396 L3 b3 w1x1.4 low1:stucco-a8ac78 | k 20933171 | yes
w231246030 | brick:b0583c L4 b3.2 w1.4x1.6 up4:metal-3c4044 | k 59394201 | yes
w458181868 | stucco:c9ac62 L2 b2.8 w1x1.5 trim:8a4038 roof:9a5a48 | k 59393955 | apartments
w458600832 | panel:dcdcd8 L1 b4 w3x2.4 | k 82522363 | 227 Cumberland Street
w231159195 | stucco:b5a888 L1 b4 w3.2x2.4 glazed | k 21097257 | yes
w231218290 | stucco:9a9578 L2 b2.6 w1x1.6 | k 42412231 | 200 Dalhousie Street
w458600993 | brick:7a3a30 L4 b2.4 w1x1.6 trim:cfc8b8 | k 21097236 | 167 Dalhousie Street
w584077710 | stucco:a5977f L3 b3.4 w1x1.3 up3:siding-d0ccc8 | k 42409072 | 143 Dalhousie Street
w294775706 | buff:a08a72 L1 b5 w3x2 | k 20894520 | apartments
w584069879 | brick:7d4238 L4 b3 w1.2x1.6 trim:c5b8a8 | k 32995342 | 80 Bolton Street
w303677864 | stone:c0b49c L1 b3.6 w3x2.6 | k 119505559 | 61 Rue Laurier
w188855552 | stone:c2beb4 L2 b3 w.9x.9 | k 72479637 | 333 Sussex Drive
w456965014 | stone:b0aaa2 L2 b3 w1x1.8 | k 49506611 | 150 St. Patrick Street
w456963231 | brick:6e2c30 L2 b3.4 w1.3x1.2 trim:d8d4cc | k 33482244 | 110 Parent Avenue
w295422465 | buff:9a8f74 L3 b3 w1.8x1.5 trim:b5a890 | k 33271454 | apartments
w230395652 | brick:9a6c50 L2 b3 w1.3x1.8 trim:3c4040 | k 37098215 | 117 Parent Avenue
w231218283 | brick:8f2e22 L2 b2.4 w1x1.8 trim:d0b890 arch | k 20894674 | 122 Guigues Avenue
w294778072 | stucco:b5b2ac L3 b3.6 w2.2x1.6 bal:.x | k 82512125 | residential
w231159194 | brick:8a4038 L2 b2.4 w1x1.9 trim:5a7a70 roof:b5b5b0 | k 37503371 | apartments
w230395654 | stone:b09c82 L3 b3.2 w1x1.8 cornice:4a5c58 | k 61115505 | 73 Clarence Street
w295422470 | brick:6e4a42 L2 b2.8 w1.2x1.7 | k 83666775 | commercial
w231217652 | siding:e2e2da L3 b3.4 w1x1.3 | k 74317065 | commercial
w294778073 | stucco:a89c8c L2 b2.6 w1x1.9 | k 20894684 | 246 Dalhousie Street
w295422518 | brick:7d5a48 L4 b4.4 w3x1.6 p2x1 | k 228323177 | 260 Dalhousie Street
w252962912 | brick:a0523c L2 b3 w1x1.8 trim:d0c8b8 | k 35133946 | 110 Murray Street
w262902147 | siding:b09a5c L2 b2.4 w1x1.8 trim:5a2a28 | k 35137373 | yes
w295422517 | brick:7a4038 L3 b2.4 w1x1.7 ends:siding-5c5c62 | k 83666781 | 260 ½ Dalhousie Street
w262902148 | brick:6a4a42 L3 b3 w1.6x1.8 | k 35131017 | commercial
w252962914 | buff:9a7f5c L2 b3.6 w1.6x1.6 | k 165924503 | commercial
w252962913 | brick:7a3c34 L3 b2.6 w1x1.7 trim:5a7064 | k 165924507 | commercial
w230395659 | brick:5f3a34 L3 b2.4 w1x1.8 | k 35137400 | residential
w295422520 | metal:9a4238 L2 b2.6 w2.4x1.2 | k 21097427 | commercial
w252962916 | brick:7a5a48 L2 bands fr:d8d4c8 | k 165924499 | commercial
w262901800 | stucco:9a7a4c L1 b4 w2x2.4 trim:3a3c40 | k 35327144 | commercial
w252962919 | brick:8a6a54 L2 bands fr:e0dcd4 | k 20894831 | commercial
w295422519 | brick:8a4432 L2 b2.6 w1.2x1.8 arch cornice:c5beb0 | k 21100014 | commercial
w252963499 | brick:7a3e34 L3 b2.4 w1x1.8 | k 32996813 | commercial
w252963498 | stone:b5b0a4 L3 b3.6 w2.4x1.8 | k 37503348 | commercial
w252963497 | stone:b8ac94 L2 b6 w5x2 p4x1 | k 16122410 | commercial
w252963496 | stone:a59a86 L2 b5 w3x2 p2x1 | k 37507574 | commercial
w452480944 | buff:a8784e L3 b6 w5x1.6 p4x1 | k 216763555 | commercial
w406524399 | brick:a05a38 L3 b2.2 w1x1.6 trim:d0a840 arch | k 21100056 | 313 Dalhousie Street
w406524393 | brick:8a2e26 L3 b2.4 w1x1.7 trim:2e3a36 | k 165928805 | 101 York Street
w333369211 | brick:5c2c2a L2 b2.6 w1x1.7 trim:dcdcd8 | k 228323167 | house
w459469005 | brick:a0503c L2 b3 w1x1.8 trim:4a4a48 | k 19134815 | 111 York Street
w459469007 | brick:8a4a3c L3 b2.4 w1x1.7 trim:3a3a3a | k 19134815 | 119 York Street
w252992171 | brick:7d5c4c L3 b2.6 w1x1.6 | k 33405368 | apartments
w449889749 | buff:9a948a L2 b4 w3.4x1.8 p4x1 trim:6a3432 | k 77014795 | 212 Murray Street
w379128616 | stucco:cfc6a0 L2 b3 w1x1.2 low1:stucco-7a3438 | k 165924609 | 167 York Street
w452475025 | buff:a89a68 L2 b4 w3.4x2 p4x1 | k 59393929 | commercial
w252992441 | brick:5f463e L3 b3.4 w2.6x1.7 p3x1 ends:concrete-9a958c | k 49666775 | 256 King Edward Avenue
w458187678 | buff:a0917c L4 b4.4 w1.8x1 fr:e0e0e0 | k 20933372 | 303 King Edward Avenue
w165789186 | panel:a09c94 L3 plain low1:glass-3a4448 | k 12100293 | La Nouvelle Scène, 333 King Edward Avenue
w458183792 | brick:7a5a50 L3 plain | k 59243639 | yes
w152493245 | stucco:c9a878 L3 b3.4 w2.8x1.8 p2x1 low1:stucco-b08458 | k 14409422 | 319 Rideau Street
w152493238 | buff:b58552 L2 b4 w1.6x1.6 low1:stucco-e5d5b8 | k 14407058 | ByTowne Cinema, 325 Rideau Street
w152493242 | stucco:cdb88e L2 plain | k 147172205 | 363 Rideau Street
w152495729 | stucco:c79484 L3 b3 w1.2x1.2 | k 147172209 | 221 Nelson Street
w594314485 | brick:5f2c34 L3 b2.4 w1x1.8 trim:b5b0a8 | k 14407077 | commercial
w482253475 | stucco:c9bc9c L2 b3 w1x1.4 trim:4a3c34 | k 14407081 | 364 Rideau Street
w482253471 | stucco:cfc8a8 L3 b3 w1x1.4 trim:4a3c34 | k 101974527 | yes
w152497808 | panel:8a8880 L1 b5 w4x2.4 | k 40710216 | yes
w152497811 | brick:6a4a40 L1 b5 w3.6x2.4 | k 14407092 | 384 Rideau Street
w152497809 | brick:5e3e34 L2 b3 w2.4x2 up2:stucco-cfc4ac | k 14407094 | Rideau Bakery, 390 Rideau Street
w152493236 | brick:7a5a4a L1 b5 w2x2.2 cornice:4f6a50 | k 9434075 | 400 Rideau Street
w482253445 | brick:7c6450 L2 b2.6 w1.2x1.8 low1:panel-9a9a94 | k 61399129 | retail
w255241419 | brick:6e4c40 L3 b3 w1.2x1.3 | k 4238141 | 210 Chapel Street
w474667992 | brick:b0684c L3 b3.4 w1.2x2 arch | k 4236930 | 323 Chapel Street
w152498416 | stucco:c9924c L1 plain | k 14405609 | 336 Rideau Street
w264249210 | brick:6b4f46 L4 b5 w1.2x1.4 | k 268551601 | 485 King Edward Avenue
w449959703 | buff:8a7a58 L2 b2 w.7x2 | k 61399193 | 308 Rideau Street
w302726303 | buff:6e665a L2 b6 w2x2 | k 81614671 | 306 Rideau Street
w167824162 | brick:7a5444 L2 b6 w4x2.6 up2:metal-8a8c90 trim:a82c30 | k 20933826 | Ottawa Little Theatre, 400 King Edward Avenue
w55411791 | stucco:b5a07a L1 b6 w4x2 cornice:7d8a6a | k 228335641 | 275 Rideau Street
w485206994 | brick:8a5238 L2 b3.4 w1.2x1.3 | k 59401295 | yes
w638304242 | panel:cbc5ba L2 b5 w3x3 glazed | k 45651194 | commercial
w594328974 | brick:6a342c L3 b2.6 w1.2x1.9 arch | k 56044083 | 221 Rideau Street
w594328973 | panel:6c7078 L2 b5 w2.4x1.6 p2x2 | k 59400187 | 219 Rideau Street
w459470578 | brick:7a5a48 L2 b4 w2x2.2 trim:cfc8a4 | k 148392587 | 147 Besserer Street
w374560978 | stone:b5a47e L2 b3 w1x1.8 roof:7a4038 | k 147691577 | 14 Waller Street
w459470576 | brick:8a4e3c L3 b4 w2.4x2.2 arch | k 41976589 | retail
w459470575 | brick:6a4a48 L3 b4.4 w3.6x2.6 trim:c5c0b8 | k 49503422 | 184 Rideau Street
w459470571 | brick:7a5a4c L2 b2.4 w.9x1.9 | k 68552639 | yes
w459470566 | buff:8a7658 L2 b4 w3.4x1.6 p4x1 | k 135534727 | retail
w226285725 | brick:9a3c40 L3 plain | k 59243595 | commercial
w197724618 | brick:7a5a4c L3 b2.4 w.9x1.9 | k 148392597 | yes
w231227838 | brick:9a4a38 L4 b5.6 w4.4x2.6 p3x1 low1:stone-c5bba5 glass:8fb0b5 | k 21097925 | yes
w327111491 | brick:8a6450 L2 b2.4 w.9x2 | k 135534741 | commercial
w452723587 | siding:c9c09c L3 b2.4 w1x1.4 | k 23599158 | commercial
w452937084 | stucco:d0cdc8 L1 b4 w3x2.4 | k 23599159 | 384 Dalhousie Street
w452937085 | stucco:a8613c L1 b5 w3.4x2.4 | k 23599159 | yes
w640582759 | brick:a87c72 L4 b2.4 w1x1.7 | k 23599158 | yes
w231230263 | brick:6a4238 L3 b5 w3x2.4 arch up3:glass-8a9ca4 | k 23599165 | commercial
w452937086 | brick:9a5a48 L3 b4 w1.8x1.8 | k 16104736 | commercial
w231230262 | brick:a5625a L3 b1.8 w1.1x2.2 arch trim:d0a090 | k 5090127 | 147 Rideau Street
w327112167 | brick:7d4a38 L4 b4 w2.4x2.4 arch | k 38087166 | 117 Rideau Street
r5987363 | stucco:dcc890 L4 b3.4 w2x1.6 p2x1 trim:ebe0ba | k 148392613 | hotel
w452937089 | brick:7a4a3c L4 b3.4 w1.2x1.8 arch | k 216763617 | The Grand, 74 George Street
w172677203 | stucco:6a3058 L2 plain | k 216763445 | 87 George Street
w452480948 | brick:5e4238 L2 b4 w2x1.8 p2x1 | k 35328164 | 316 Dalhousie Street
w368196631 | stucco:d0b040 L2 b5 w4x2.2 p4x1 trim:2e2c2a low1:panel-3a2c24 | k 46176482 | Aulde Dubliner, 62 William Street
w275798923 | brick:6e3c32 L2 b4 w1.4x1.4 | k 180777323 | 61 William Street
w368196630 | brick:a05a3e L3 b3 w1.6x1.9 p2x1 trim:b5a490 | k 35137248 | 70 George Street
w275798924 | brick:b07a64 L2 b3 w1x1.2 | k 216763613 | commercial
w368196629 | brick:8a5a50 L2 b2.4 w1x2 arch trim:d0c8bc | k 147171093 | 64 George Street
w275798925 | brick:8a4a3c L2 b2.6 w1x1.8 trim:d8d4c8 | k 216763609 | commercial
w368196627 | brick:8a6a54 L3 b4 w3x2.4 p4x3 trim:b5a48c | k 165924785 | commercial
w275798926 | brick:a8624a L2 b2.6 w1x1.9 | k 216763607 | yes
w275798929 | stone:6e6c58 L3 b2.6 w1.2x1.7 blank:ne | k 206917773 | commercial
w275798927 | brick:7a2c34 L3 b2 w1x2 trim:cfc9b0 arch | k 165928779 | commercial
w128147952 | brick:9a5040 L2 b3 w1.2x1.6 low1:panel-4a4a48 | k 147170991 | ByWard Market building
w452702787 | brick:8e3c30 L3 b2.6 w1.2x1.9 cornice:6a2c26 | k 216763473 | 60 ByWard Market Square
w452702786 | brick:7a342e L3 b3 w1.8x2.6 arch | k 216763475 | 56 ByWard Market Square
w452702785 | brick:8a3a32 L3 b2 w1.2x2 arch | k 216763481 | 54 ByWard Market Square
w262901797 | brick:7a4a40 L1 plain | k 27703127 | 92 Clarence Street
w452702784 | buff:a8947a L2 b1.8 w.9x2 cornice:4a6a68 | k 216763485 | commercial
w452702783 | buff:9a7c66 L2 b1.6 w.9x2 cornice:4a5a66 | k 147170977 | 44 ByWard Market Square
w128191525 | concrete:b8b8b4 L5 bands glass:3a3c3c | k 59399671 | 41 George Street
w167816800 | concrete:c5bb9c L2 b5 w3.6x2.2 arch | k 147171001 | 70 Clarence Street
w452702782 | brick:5e4a48 L2 b1.6 w.9x2 cornice:7a5a50 | k 147170985 | 24-48 ByWard Market Square
w452702781 | brick:3e4a36 L4 b3 w1.6x2 arch trim:a5543a | k 206917795 | 42 York Street
w1586714950 | stone:b89c80 L3 b2.4 w1.2x1.8 cornice:5a7a6c | k 61115505 | 67 Clarence Street
w167692066 | stucco:cda95c L3 b2.4 w.9x1.6 roof:7a5a48 | k 147170995 | yes
w167692076 | panel:a5a298 L1 b5 w4x2.6 | k 104342053 | retail
w682336605 | stucco:7c7f6c L2 b4 w1.2x1.3 trim:8f9280 | k 61115499 | retail
w167692072 | brick:6e4438 L3 b2.8 w1x1.4 | k 6388927 | 24 Clarence Street
w167692070 | stone:b5b0a4 L3 b2.6 w1x1.7 cornice:6a7c74 | k 77631957 | 445-447 Sussex Drive
w128138694 | buff:b5a888 L3 b5 w3.6x1.6 p4x1 | k 165928713 | 47 Rideau Street
w453801875 | concrete:8f9296 L2 b6 w1.6x1.6 | k 56338569 | 5 Daly Avenue
w211354756 | buff:b58f64 L3 b4 w2.4x1.6 p2x1 low2:brick-7a5048 | k 47501647 | 1 Stewart Street
w485206990 | stone:a8987c L2 b3 w1x1.6 | k 82520891 | yes
w460673433 | brick:6a3c38 L2 b4 w2x1.6 up2:panel-b5b8bc | k 228335813 | 601 Cumberland Private
w255235448 | brick:8a6044 L4 b3.4 w1.4x1.4 | k 74316761 | 585 King Edward Avenue
w255234689 | stucco:c5ac80 L2 b4 w3.2x2 p3x1 trim:3a3c3a | k 105247837 | yes
w485160777 | brick:5e3836 L2 b3 w1x1.7 trim:b5b0a8 | k 228335765 | yes
w479521682 | brick:7c4238 L3 b3 w1x1.7 trim:dcdcd4 | k 4236883 | 167 Russell Avenue
w460208901 | stucco:a08c78 L3 b3.4 w1x1.8 | k 4236875 | 287 Somerset Street East
w888030165 | stucco:a08c78 L3 b3.4 w1x1.8 | k 4236450 | 287 Somerset Street East
w1304145075 | panel:50565e L3 bands | k 19135174 | 65 Templeton Street
w620505980 | brick:8a5444 L5 b3.4 w1.8x1.8 p2x1 | k 35134658 | 202 Henderson Avenue
w460436585 | brick:8a5c44 L1 b5 w2.4x1.8 | k 59371155 | 196 Somerset Street East
w485160818 | brick:7a4c40 L3 b3 w1.2x1.6 | k 38073696 | 675 King Edward Avenue
w60923581 | metal:4a4d52 L2 b4 w1.2x1.6 | k 52000614 | 141 Louis Pasteur
w638327765 | brick:8a5a42 L4 b3 w1.4x1.8 | k 52000594 | 100 Marie-Curie Private
w485160856 | brick:9a4c38 L2 b3.4 w1.4x2 | k 19135132 | 112 Osgoode Street
w682193274 | glass:2e3338 L2 curtain trim:cfccc4 | k 35773098 | yes
w255243603 | concrete:9c978e L2 b5 w4x2.4 | k 19135063 | 85 Université Private
w68588589 | brick:7a4a40 L2 b4 w1.4x1.8 roof:6a7a70 | k 131863393 | 2 Queen Elizabeth Driveway
w310453077 | concrete:b0a08c L2 b5 w2.4x2.4 d.6 | k 165955315 | 135 Laurier Avenue West
w264399747 | stone:6e6258 L3 b2.4 w.8x2.2 | k 59243417 | 62 Sparks Street
w87362895 | stone:b09c80 L2 b5 w1.2x1.4 | k 258081095 | Fleet Street Pumping Station
w68588667 | stone:b8b09c L3 b2.6 w1x1.6 trim:6a3a40 roof:7a3038 | k 7957139 | Mill Street Brew Pub, 555 Wellington Street
w171702995 | brick:7a342a L2 b3 w1x1.6 trim:4a5a50 roof:5a5e66 | k 10444843 | 160 Metcalfe Street
w131639558 | brick:7d4a3e L4 b3 w1.1x1.6 trim:c5b8a4 | k 95228013 | 235 Cooper Street
w585000643 | brick:8a6a48 L3 b2.6 w1x1.7 | k 59399953 | 228 Elgin Street
w239932164 | brick:6a4a40 L4 b3.4 w1.2x1.6 cornice:c5b8a0 | k 55946805 | 61 Cartier Street
w460673436 | concrete:cbb894 L3 b5 w1x1.4 | k 40908937 | yes
w481782835 | brick:4e3e3a L4 b3.4 w1.4x1.7 trim:9a8a70 | k 70027791 | 130 MacLaren Street
w257710774 | stone:8a7c70 L1 b3 w2x2.4 | k 275162805 | commercial
w204071758 | brick:8a7258 L2 plain | k 48039228 | Jack Purcell Community Centre
w257615980 | buff:b0b0ac L2 bands fr:4a4a4a | k 43501343 | 294 Elgin Street
w257615981 | brick:7a6248 L1 b4 w3x2.6 p3x3 trim:3a3c38 | k 24477422 | 292 Elgin Street
w257615983 | brick:7a5444 L2 b4 w2.6x2 p3x1 | k 10444806 | commercial
w257615988 | buff:a0703e L2 b5 w3x1.8 p4x1 | k 228323615 | commercial
w131639206 | brick:7d3c30 L4 b3.6 w1.6x1.5 p3x1 trim:c0b09a | k 59399993 | 225 MacLaren Street
w59377346 | brick:8a5848 L4 b3 w1.2x1.7 | k 33004098 | 214 Metcalfe Street
w250273704 | brick:8a5c3c L2 b2.6 w1.4x1.6 trim:b5a488 | k 56044233 | commercial
w257710750 | stucco:b0a48c L2 b4 w2.4x1.8 | k 31221286 | commercial
w257710749 | panel:9a948c L1 b4 w3x2.4 | k 17802559 | commercial
w264198627 | brick:8a4638 L3 b2.6 w1x1.7 cornice:a89c84 low1:stone-b0aca4 | k 31221294 | yes
w617647296 | brick:6e3e34 L3 b2.6 w1x1.7 trim:b5a890 cornice:8a7c6c | k 225632135 | yes
w584817960 | panel:4f7f82 L1 b3 w2.2x2.4 | k 33004132 | commercial
w584817995 | stucco:a07c6c L2 b3 w1.2x1.4 roof:5a5654 | k 166740597 | 248 Kent Street
w167468123 | stucco:cfcbc4 L2 bands | k 232323957 | 368 Slater Street
w680383848 | brick:8a6a50 L4 plain | k 202812465 | 422 Slater Street
w250270682 | brick:7a5648 L3 b3 w2x1.4 | k 283689855 | terrace
w307095284 | stucco:a5a59c L2 plain | k 166734335 | 670 Albert Street
r5568182 | buff:a89478 L4 b3.4 w1.4x1.5 bal:.x trim:cfc5b0 | k 400492706 | terrace
r11015425 | brick:5f4a42 L2 b3 w2x1.8 slab:a8a090 trim:a8a090 | k 232307201 | 376 Gloucester Street
w266680155 | brick:9a4234 L2 b3 w1x1.6 | k 4238082 | 245 Bay Street
w482003442 | brick:9a4a4c L2 b3 w1x1.5 trim:7ab5a0 low1:siding-dcdcd4 | k 4238080 | 267 Bay Street
w485006313 | brick:9a3e34 L2 plain | k 12399666 | 525 Somerset Street West
w132682135 | stucco:dcd8c8 L1 b4 w1.6x2 | k 147170653 | 515 Somerset Street West
w617630201 | brick:b5584c L2 b2.6 w1x1.5 | k 147170667 | 491 Somerset Street West
w482238169 | brick:8a4a30 L2 b3 w1.2x1.5 | k 83929225 | 258 Kent Street
w584818029 | brick:9a6450 L2 b3 w1x1.5 roof:3c4450 low1:stucco-8a6a68 | k 83929213 | 292 Kent Street
w162804679 | concrete:8a8678 L3 bands glass:3a3c38 | k 296251739 | 395 Somerset Street West
w245008254 | panel:8a8068 L1 b5 w4x2.4 | k 35945235 | yes
w167410345 | brick:6a3a38 L4 b2.6 w1.2x1.7 trim:b5a898 low1:panel-2e3034 cornice:9a9088 | k 15203660 | yes
w458001113 | stone:8a8274 L1 b4 w3x2.4 | k 56044258 | 366 Bank Street
w258419110 | brick:6a4238 L2 b3 w2x1.4 | k 225632343 | 20 James Street
w458001157 | stone:8a7e6a L1 b3.6 w2.8x2.4 | k 24477233 | yes
w258419365 | brick:7a4a3a L3 b5 w2.6x3 arch | k 24475557 | retail
w300684939 | brick:6a4c42 L3 b5 w1.2x2.4 cornice:b5a898 | k 33485403 | 330 Gilmour Street
w131639152 | brick:5a4440 L5 b3.4 w1.4x1.6 | k 2792575 | 295 Gilmour Street
w231385291 | brick:6a4640 L4 b3 w1.2x1.7 trim:c8bfa8 | k 33485191 | 317 Metcalfe Street
w257711177 | stucco:d5d5d5 L2 b3 w1x1.2 trim:3a5a80 low1:panel-a8262e | k 228323587 | 348 Elgin Street
w98894182 | brick:8a4a4a L3 b3.4 w1x1.5 roof:5a4a48 | k 148437423 | 388 Elgin Street
w295428643 | buff:8a8078 L4 b4 w2.4x1.8 p3x1 trim:5a5c60 | k 102851709 | 10 Main Street
w481677648 | brick:2e3034 L1 b3 w2x1.2 trim:e0e0dc | k 8667602 | 50 Main Street
w481677578 | stucco:a09a8c L1 b4 w2x2 | k 326114647 | 99 Main Street
w481677748 | siding:bfc5be L2 b3 w1x1.4 up2:brick-9a5a44 | k 77960095 | 97 Main Street
w362343323 | siding:9a4c34 L1 b1.6 w.7x2 | k 24477060 | 65 Main Street
w585752212 | brick:5e3a36 L2 b2.8 w1x1.5 trim:d0ccc4 | k 102851737 | 62 Main Street
w481677706 | brick:8a4c3c L2 b3 w1.6x1.5 up2:siding-2f3440 | k 48360228 | 221 Echo Drive
w313340791 | concrete:a9a79c L2 b6 w3x1 | k 53047736 | 110 Argyle Avenue
w222906205 | buff:8a8882 L4 b5 w3x2.4 p2x2 bal:x. rail:glass | k 111805815 | 160 Argyle Avenue
w207624799 | brick:6f6a66 L3 b8 w3x2.4 p3x3 | k 41270707 | 180 Argyle Avenue
w374316301 | brick:7a4a40 L2 b6 w1.4x1.8 trim:d0c8b4 cornice:d0c8b4 | k 33984152 | 440 O'Connor Street
w308499669 | brick:6a5048 L2 b4 w2x1.8 p2x2 | k 48557058 | yes
w460440200 | brick:5e4038 L2 b4 w2x1.8 | k 9438257 | commercial
w264391964 | brick:8a5238 L4 b3.6 w1.8x1.3 bal:xx. rail:panel rc:3a3634 trim:d8cbb0 | k 35010686 | 380 Frank Street
w305196670 | brick:9a4e38 L2 b2.8 w1x1.8 arch cornice:4a6a60 | k 56044264 | yes
w460440204 | brick:a85a44 L2 b3 w1.6x1.8 arch | k 35010779 | 389 Gladstone Avenue
w313342275 | metal:8a7c5e L4 b4 w1.6x1.6 bal:x. rail:bars | k 225632387 | 19 Florence Street
w368332552 | siding:d0cabc L2 b2.6 w1x1.4 low1:panel-2a2c2e roof:4a4c50 | k 35010700 | 395 Gladstone Avenue
w481266883 | brick:8a6a4c L2 b2.4 w1x1.7 cornice:d0c8b4 | k 256433035 | 465 Gladstone Avenue
w132680050 | brick:a8563e L2 b3.4 w1x1.5 roof:8a9490 | k 147170637 | 585 Somerset Street West
w242714107 | brick:8a4c3c L2 b2.8 w1x1.4 low1:panel-4a4e54 trim:d8d0c0 | k 400492938 | 610 Somerset Street West
w242713576 | brick:9a5a40 L2 b4 w2.4x1.5 p2x1 cornice:4a6a4c | k 147170629 | 609 Somerset Street West
w495716693 | stucco:d8d5cc L2 b2.4 w1x1.6 low1:siding-4a4448 | k 147170627 | apartments
w549656182 | brick:8a2e2e L3 b2.4 w1x1.5 | k 94341781 | 637 Somerset Street West
w479752067 | siding:cfcbc0 L2 b3 w1.6x1.5 | k 400492978 | 645 Somerset Street West
w549656137 | brick:7a3234 L2 b2.4 w1x1.7 low1:stucco-b5aca0 | k 400492990 | 653 Somerset Street West
w679524057 | brick:6e3c34 L2 b2.4 w1x1.8 arch low1:stone-bab5a8 | k 155729121 | 662 Somerset Street West
w237120935 | stucco:c5bda8 L1 b5 w3.4x3 p3x2 | k 147170613 | 661 Somerset Street West
w479751927 | brick:7a3c34 L2 b3 w1x1.6 | k 131879299 | 310 Bronson Avenue
w132815156 | brick:8a4a3c L2 b3 w1x1.7 low1:stucco-a87c50 | k 155729155 | apartments
w132815157 | stucco:b5bfb2 L3 b3.2 w1x1.5 | k 71365309 | apartments
w479751904 | brick:7a3c38 L2 b3 w1x1.7 trim:b5a890 | k 155729173 | 242 Bronson Avenue
w107452030 | brick:8a5c48 L2 b5 w4x1.5 p4x1 | k 89929185 | apartments
w107452027 | brick:6a4a42 L2 b5 w2x1.4 | k 166738847 | Humphrey Plaza
w132815155 | brick:7a3f38 L3 b3 w1.4x1.7 | k 147170577 | 96 Arthur Street
w132815154 | brick:a04638 L2 b2.4 w1x1.6 trim:d8d0b8 low1:panel-5a5c58 | k 147170579 | apartments
w617450627 | stucco:cbbf94 L1 b5 w3.4x2.2 | k 147170577 | yes
w481793718 | brick:8a4a38 L2 b3.5 w1x1.5 trim:d8d5cc | k 147170553 | 765 Somerset Street West
w237120939 | buff:b5b0a4 L1 b6 w2x2 | k 30536273 | 775 Somerset Street West
w481805266 | brick:6e3a32 L2 b2.4 w1x1.6 cornice:4a4644 | k 14783278 | 42 Elm Street
w307343720 | brick:6a4a40 L2 b3 w1x1.7 | k 30536256 | 829 Somerset Street West
w237120374 | brick:8a4040 L2 b3 w1x1.4 trim:cfc8b8 | k 166738803 | commercial
w237120697 | brick:8a4236 L3 b3 w1x1.6 trim:d8c8ae | k 147170541 | yes
w237120696 | brick:8a4a38 L2 b2.4 w1x1.6 trim:dcd6ca | k 147170545 | yes
w237120695 | brick:8a4a38 L2 b2.4 w1x1.6 trim:dcd6ca | k 147170545 | 781 Somerset Street West
w264546085 | brick:7a4a38 L3 b4 w2x1.6 | k 258081609 | 55 Eccles Street
w481263842 | stucco:d5d3c8 L2 b3 w1x1.5 roof:3a5a48 | k 6389428 | 376 Bronson Avenue
w481263668 | stucco:b5b3ac L2 b5 w1.2x1.8 trim:e0dfda | k 94343303 | 285 Cambridge Street North
w481263823 | buff:dcd8cc L2 b2.4 w1x1.8 | k 94343303 | 707 Gladstone Avenue
w481263706 | buff:a8a49c L1 b5 w3x2.4 cornice:a82a30 | k 18739451 | 448 Bronson Avenue
w68588596 | brick:7a5048 plain cornice:d8d5cc | k 5093780 | 180 Percy Street
w250273768 | metal:5f8a98 L1 b8 w2.4x1.2 cornice:c5bfae | k 5093775 | commercial
w342866115 | stucco:bab5ac L1 b4 w3x2.4 | k 35010794 | commercial
w549656093 | siding:dfdfdb L2 b3 w1.6x1.5 | k 59400949 | 561 Gladstone Avenue
w479044050 | brick:6e4438 L2 b3.2 w1.3x1.5 trim:c5b8a0 cornice:2a2c30 | k 63995791 | 551 Gladstone Avenue
w479044034 | brick:5e3a34 L2 b3 w1.2x1.6 up2:siding-dedcd4 | k 5093762 | 546 Gladstone Avenue
w479044036 | buff:dcdcd6 L2 b4 w1x1.6 | k 5093761 | 547 Gladstone Avenue
w479044031 | buff:c5b088 L2 b3 w1.2x1.5 up2:siding-dcdcd6 | k 35010792 | 543 Gladstone Avenue
w481266944 | brick:8a4a38 L2 b3 w1.2x1.6 up2:siding-9a4a48 | k 35010792 | 541 Gladstone Avenue
w479043939 | brick:8a4a38 L2 b3 w.9x1.8 arch roof:4a6a58 trim:3f6a5a | k 5093455 | 319 Catherine Street
w264545483 | panel:a5a8b0 L2 b5 w3x2.4 | k 49506841 | 320 Catherine Street
w482250113 | buff:b59a70 L1 b4 w2.6x2.2 cornice:2c2c2c | k 49661902 | 504 Kent Street
w68588457 | brick:7a4242 L2 b4 w1x1.4 trim:d8d5cc | k 124827331 | 28 Arlington Avenue
w460440193 | stucco:b0b0ac L1 b5 w2.4x2.2 | k 59399119 | 512A Bank Street
w482248230 | stone:8f8a80 L2 b2.6 w1.2x1.8 | k 48557053 | 511 Bank Street
w264545478 | brick:a0463a L3 b4 w1.4x1.5 trim:d8d5cc | k 56044289 | 519 Bank Street
w247898568 | glass:7f918e L3 b2.4 curtain trim:c5cac6 | k 34016114 | 14 Chamberlain Avenue
w300674357 | siding:dcdcd8 L2 b3 w1.6x1.4 low1:brick-9a3a2c | k 5091608 | 580 Bank Street
w238119932 | brick:9a4c3c L2 b6 w4.4x3 trim:2c2e30 cornice:b5b0a4 | k 76750131 | 575 Bank Street
w392830873 | brick:8a6a54 L3 b3 w1.6x1.7 trim:d0ccc0 | k 33003641 | commercial
w392830874 | buff:c5c5c2 L2 b4 w3x1.8 | k 107758219 | 593 Bank Street
w392830871 | brick:8a3f38 L2 b5 w3.4x2.2 | k 33003643 | commercial
w300675806 | buff:b5aea2 L2 b4.6 w3x2.2 | k 33003669 | Glebe Chambers
w300675632 | brick:6a3c38 L3 b3.4 w1.3x1.6 trim:cfcabb cornice:3a2c2c | k 33003663 | commercial
w172232251 | panel:aeaaa2 plain cornice:8a8880 | k 102205263 | 700 Bank Street
w238120313 | brick:5e3c34 L1 b5 w3.4x2.4 cornice:2c2c2c | k 56044304 | 640 Bank Street
w247898539 | buff:9a7a54 L3 b3 w1.3x1.6 trim:dcd8cc cornice:d0ccc0 | k 5091600 | 612 Bank Street
w264545486 | brick:6a4a40 L2 plain up2:metal-9aa096 | k 75926101 | 380 Catherine Street
w460440191 | siding:4a4644 L2 b3.6 w1.2x1.6 trim:d0a040 | k 127731197 | 411 Catherine Street
w264545487 | stucco:a39c98 L2 b3 w1.2x1.6 cornice:34343a | k 232307545 | 424 Catherine Street
w1046507983 | stucco:c9b862 L2 b2.6 w1x1.6 | k 35932803 | 445 Catherine Street
w479507200 | brick:7e2a38 L2 b2.4 w1.1x1.4 trim:d8d5c0 cornice:b5b8a8 | k 34954501 | 447 Catherine Street
w479507245 | stucco:a5b0a5 L1 b5 w3x2.4 cornice:a82a30 | k 37501598 | 571 Bronson Avenue
w679524061 | stucco:b5b5a8 L1 b5 w2.4x2.2 | k 38694566 | 567;565 Bronson Avenue
w302727455 | buff:a89a8c plain | k 59400889 | 572 Bronson Avenue
w302727456 | panel:34343a L1 b4 w3.4x2.8 | k 18739475 | 564 Bronson Avenue
w598637386 | siding:c5c8bc L2 b4 w3.2x1.8 low1:stone-a89a80 | k 50923627 | 479 Bronson Avenue
w264546075 | brick:9a4632 L3 b3.4 w1.6x1.6 trim:b5aa9c roof:55504c | k 45639017 | 1 Raymond Street
w481263814 | brick:8a4438 L2 b5 w1.6x.8 | k 124827431 | 710 Gladstone Avenue
w481263881 | stucco:b0a594 L2 b4 w1.6x1.4 | k 5093807 | 780 Gladstone Avenue
w481046294 | brick:a8563e L2 b3.6 w1.2x1.8 roof:4a7a64 trim:d8d5c8 | k 74318549 | 42 Crichton Street
w250938462 | brick:7a3a34 L3 b3 w1.4x2.2 trim:c5b8a8 cornice:c5c0b0 | k 52638936 | École St-Charles
w319340212 | stucco:c9c3a4 L2 b4 w1x1.6 trim:6f8a9a | k 22152370 | retail
w478830364 | stucco:9a8c84 L2 b5 w1.6x1.2 | k 228322993 | 47 Beechwood Avenue
w478830365 | stucco:dcd0c0 L2 b4.6 w2x1.5 trim:8a3034 cornice:8a3034 | k 16931524 | 47 Beechwood Avenue
w355754605 | stucco:dcdad4 L2 b4 w1.2x1.6 trim:2a2a2c | k 127733901 | commercial
w340934497 | brick:6a4638 L2 b3.6 w1.8x1.6 trim:d8ccb0 | k 127733899 | 75 Beechwood Avenue
w68586181 | panel:7d8286 L1 b5 w4.4x3.4 cornice:b5b8ba | k 48357689 | Metro, 50 Beechwood Avenue
w300976572 | brick:7a3a34 L2 bands b5 w5x1.7 d.1 | k 16935517 | commercial
w319340907 | brick:7a3c30 L3 b3.2 w1.4x1.8 roof:5a9a88 | k 16935407 | 2 Beechwood Avenue
w458608125 | brick:8a4c30 L3 b4 w1.2x1.3 | k 16109893 | 297 Crichton Street
w68588399 | buff:8f8060 L3 bands b5 w5x1.6 d.1 | k 12103881 | 255 Rue Saint-Rédempteur
w477886702 | stucco:8f9468 L2 b3.6 w1.1x1.8 trim:e0dccb roof:8a7464 | k 294238547 | 185 Rue Laval
w116045978 | siding:d0d8d2 L2 b5 w1.2x1.1 | k 12103932 | 172 Rue Dollard-Des Ormeaux
w68588373 | brick:93402f L3 b3.4 w1.1x2.1 fr:e8e8e4 trim:c4c0b6 low1:stone-b5b4b0 | c Monastere des Servantes de Jesus-Marie - 01.jpg | Monastère des Servantes de Jésus-Marie, 210 rue Laurier
w68588351 | brick:9a5c48 L4 b4 w2.2x1.8 bal:x. rail:glass low1:stone-b59a70 trim:d8d0c0 | k 74316987 | 205 Bolton Street
w459071035 | siding:5c5448 L3 b3 w1.6x1.6 low1:brick-8a5a44 | k 19134908 | 251 Bruyère Street
w481375480 | stucco:6a6268 L2 b3.4 w1.2x1.4 trim:3a363a roof:5a5654 | k 14406706 | 159 Montréal Road
w481375222 | siding:3a3c3c L2 b3 w.9x1.5 trim:4a6a4a | k 13242198 | yes
w199552744 | buff:7a6650 L3 b4 w1.8x1.4 | k 46541730 | 316 Savard Avenue
w68665328 | brick:7a4030 L3 b5 w1.6x1.4 | k 263418143 | 150 Montréal Road
w292836122 | panel:b5aca0 L1 b6 w3x2 cornice:a83438 | k 263418183 | 120 Montréal Road
w153383765 | brick:8a5a44 L1 b4 w2.8x1.6 cornice:4a322a | k 14406743 | Tim Hortons, 115 Montréal Road
w460669834 | brick:9a6a4c L1 b5 w3x2 cornice:5a463c trim:d0c8b8 | k 9434196 | 94 Montréal Road
w460669832 | metal:4c5052 L1 b8 w3x2.4 | k 14406759 | 99 Montréal Road
w460669835 | siding:3f464a L2 b4 w1.2x1.6 trim:d8d5cc roof:45403c | k 46176889 | 90 Montréal Road
w460669831 | panel:d0cdc2 L1 b4 w3.4x2.8 | k 14406763 | 89 Montréal Road
w152844077 | brick:8a4c3e L3 b6 w4.6x2 p4x2 trim:c5bfb0 | k 15421850 | 307 Montgomery Street
w460669830 | stucco:a89480 L2 b4 w2x1.4 | k 14406769 | 85 Montréal Road
w152844073 | buff:cfcac0 plain | k 16618329 | 299 Montgomery Street
w301179187 | brick:a8522e L1 b6 w4.4x2.6 cornice:9a4a2a | k 13242173 | 55 Montréal Road
w616187605 | stucco:a08468 L2 b5 w1.4x1.3 trim:d0c5b5 | k 9433735 | retail
w152674548 | buff:c5a05c L4 b3.6 w1.8x1.4 | k 14406864 | 655 Rideau Street
w165789201 | buff:8a7c66 L4 b3.2 w1.2x1.6 trim:a89c88 cornice:b5ad9c | k 9435545 | 207 Charlotte Street
w68665277 | brick:6a5044 L3 b4.6 w3.4x2 p3x2 trim:a89e8a | k 56346860 | 310 York Street
w55428880 | panel:4a504c L1 b4 w3x2.2 trim:b5b0a4 | k 12103940 | 225 Boulevard Maisonneuve
w308154096 | stucco:b5b5ae L2 b4.4 w1.6x1.4 cornice:5a5a58 | k 37145066 | yes
w477886881 | buff:9a7a5c L1 b5 w2.6x2 cornice:6a4c3c | k 294238583 | yes
w462132032 | siding:dedad2 L2 b4 w1.3x1.5 trim:4a2c30 | k 69014471 | yes
w104448627 | stone:9a998c L4 b3 w1.4x1.8 up4:siding-b5c0b8 roof:6a8a7c | k 131879707 | 223 Rue Saint-Rédempteur
w116643585 | brick:a8663c L2 b4 w1.8x1.4 trim:7a4a34 | k 37544128 | 85 Rue Morin
w104504742 | stone:b5b0a6 L1 b5 w4x2.6 cornice:4a5450 | k 96457963 | 186 Rue Montcalm
w68588641 | brick:9a5a40 L1 b5 w2.4x2.2 | k 220761705 | yes
w104504749 | stucco:bfae7c L2 b6 w1.4x2.2 trim:8a8478 cornice:8a8478 | k 220761741 | retail
w453786448 | siding:a5aeb8 L2 b5 w1.8x1.3 | k 34035753 | 12 Rue Garneau
w459089267 | brick:7a4034 L3 b3.4 w1x1.6 up3:siding-cdbb7c cornice:3a4a4c | k 69014445 | apartments
w462132017 | siding:dcdfe0 L2 b3.4 w1.4x1.5 low1:stucco-9a8c7c | k 14874488 | 185 Rue Eddy
w462132036 | stucco:d0b498 L2 b3.6 w1.3x1.5 trim:7a4044 cornice:7a4044 | k 69014457 | Emmaüs, 175 rue Eddy
w462132046 | brick:a83a38 L3 b3.4 w1.5x1.8 trim:4a3a34 | k 69014455 | yes
w459089266 | brick:8a4a30 L3 b4 w1.8x1.4 up3:siding-d0b878 | k 294238713 | apartments
w459089268 | siding:8a5c30 L1 b4 w2.4x1.8 roof:b5682c trim:5a3a24 | k 69014445 | 157 Rue Eddy
w462124163 | siding:dcdfe2 L2 b4 w2x.9 | k 14874489 | yes
w459089732 | siding:4a6480 L2 b3 w.9x1.8 roof:a5aeb5 trim:c5a878 | k 7957212 | 144 Rue Eddy
w462124791 | siding:8a2e34 L3 b4 w1.2x1.7 trim:e0ddd5 cornice:5a2a2c | k 294238703 | yes
w459089734 | siding:7aa89c L2 b3 w1x1.6 trim:dfe2e0 | k 14874479 | 148 Rue Eddy
w459089464 | buff:8f7c6e L2 b3.4 w.9x1.7 arch cornice:3a3c3c | k 14874471 | 124 Rue Eddy
w116045990 | brick:7a4232 L3 b3 w1x1.7 trim:d8c8b0 cornice:b5822c | k 363711669 | 174 Boulevard Maisonneuve
w116046007 | buff:a5aab0 plain | k 12103981 | 180 Boulevard Maisonneuve
w645789787 | buff:a08a64 L2 b3 w1x1.6 roof:4a5a54 | k 119505569 | yes
w482253424 | stone:8a8078 L2 b4 w1.6x1.5 | k 40710296 | yes
w463148880 | stone:8a8580 L2 b4.6 w1.6x1.4 cornice:d0cdc5 | k 14409332 | 464 Rideau Street
w589715408 | brick:8a3c30 L2 b4 w1.8x1.4 | k 14405751 | 470 Rideau Street
w482253429 | brick:6a3a30 L2 b3 w1.4x1.7 trim:c5b898 | k 14405754 | retail
w594314484 | brick:9a5a44 L2 b4 w2.4x2.4 trim:c9b898 | k 14407032 | retail
w481439837 | brick:6e3430 L3 b3.4 w1.1x1.7 roof:4a4648 | k 14405767 | 506 Rideau Street
w481439993 | siding:4a524c L1 b4 w2.4x1.8 roof:6a7270 | k 4236143 | 530 Rideau Street
w255324529 | brick:8a4c38 L3 b3.4 w1.2x1.6 roof:4a4648 trim:c5b484 | k 17063827 | 234 Charlotte Street
w231384536 | brick:a55c34 L4 b3.4 w1.2x1.7 bal:x.. rail:bars rc:2c5a50 trim:2c5a50 | k 55713514 | yes
w481440047 | brick:6a3c34 L4 b4 w1.8x1.5 trim:c5c0b0 cornice:3a6a64 | k 77960587 | 235 Charlotte Street
w152689425 | brick:9a4c38 L3 b5 w3x1.8 | k 4236207 | 275 Charlotte Street
w152684448 | stone:d5d3ca L3 piers b4.4 w2.4x2.6 | k 4236203 | 285 Charlotte Street
w152845575 | brick:7a4e42 L2 bands b5 w5x1.6 d.1 | k 13627544 | 39 McArthur Avenue
w480205077 | brick:8a4c34 L2 b3 w1x1.5 roof:6a5238 | k 16936030 | 178 McArthur Avenue
w320910183 | brick:6e3430 L5 b4 w1.8x1.5 up5:panel-5a7a74 roof:6a9a8a | k 94188495 | 969 North River Road
w332617018 | brick:a06a44 L2 b8 w3x1.8 | k 38076392 | commercial
w477371967 | brick:8a4c38 L3 b3 w1x1.8 trim:d8d0c0 | k 107751511 | yes
w477371935 | buff:b88f48 L2 b2.4 w1x2 arch trim:6a2c34 cornice:5a5a58 | k 107751513 | yes
w332617028 | buff:b5b5a8 L2 b4 w1.4x2.4 trim:2e3230 | k 248748421 | commercial
w385159736 | brick:a85a4c L2 b3.4 w1x1.7 roof:6a7a7a trim:5a6a6a | k 248741035 | 133 Rue Wellington
w385159864 | brick:7e3c32 L3 b3.2 w1x2 arch trim:d0c8b8 | k 248741161 | yes
w385159819 | brick:7a3a34 L2 b2 w1.6x1.5 trim:d0cdb0 cornice:b5b5a0 | k 38076556 | 58 Rue Eddy
w116643580 | siding:c5cec9 L2 b3.4 w1.2x1.3 | k 38076560 | yes
w385159866 | brick:9a3a40 L2 b3.4 w1x1.7 | k 38076556 | yes
w450678603 | stucco:a89c8a L2 b3.6 w1.4x1.7 trim:c5bba5 cornice:c5bba5 | k 14874461 | yes
w478081424 | brick:8a5a4a L2 b3.4 w1.1x1.8 roof:2f5a4c trim:dcd8cc | k 14874465 | yes
w478081395 | brick:7a4a40 L2 b4 w1.4x1.3 cornice:3a5a54 | k 14874469 | yes
w385159865 | brick:9a6248 L3 b3 w1x1.8 trim:6a6a64 cornice:5a7078 | k 69014407 | yes
w68588367 | panel:8a6a4a L3 bands b4.5 w4.5x1.6 d.1 trim:d0d5d0 | k 248741119 | 85 Rue Saint-Rédempteur
w68588356 | brick:8a4a38 L2 b5 w2x1.4 | k 14874674 | 2 Rue Millar
w116624787 | stone:8f8a84 L3 b3.2 w1.4x1.6 roof:5a3e34 | k 107751579 | yes
w116467420 | stone:9a968c L2 b4 w1.4x2.4 arch roof:7a807c | k 14874585 | 61 Promenade du Portage
w116467390 | brick:7a3234 L2 b3 w1x1.8 roof:6a8a78 | k 248741031 | 138 Rue Wellington
w295546825 | stone:a08a74 L2 b4 w1.4x1.6 | k 107751543 | 70 Promenade du Portage
w116467398 | buff:b5803c L3 b3.6 w1.3x1.8 low1:panel-34363a | k 107751543 | yes
w681974186 | brick:b56a3c L2 b4.4 w2x2 cornice:8a4a34 | k 107751531 | yes
w116624789 | buff:c9a058 L2 b3.6 w2x2.4 p2x1 trim:3a3e3a cornice:34383a | k 107751525 | yes
w585009461 | brick:7a4a40 L2 b4 w1.8x1.6 up2:siding-8f97a5 roof:7a6450 | k 107751053 | 322 Somerset Street East
w479521654 | brick:6e3a30 L3 b3.4 w1.1x1.7 roof:3c3a3a | k 107751031 | 321 Somerset Street East
w68665390 | brick:a5604c L3 b4 w3.4x1.6 p3x1 trim:d8d0c0 | k 56346968 | 150 Mann Avenue
w172678133 | brick:4a4448 L3 b4 w1.2x1.5 up3:stucco-c5b8a0 | k 77960331 | 140 Mann Avenue
w255269586 | metal:b5babc L1 b4 w3.4x2.4 trim:9a3a30 cornice:b0b5b8 | k 55995894 | commercial
w68588363 | buff:c5c09c L2 b5 w2.4x2.4 | k 248748339 | commercial
w165790590 | panel:5c5a58 L4 b4 w2.4x1.4 trim:8a2e34 | k 56346985 | 87 Mann Avenue
w211290375 | brick:8a4a3c L2 b6 w2.4x4 trim:d8c8ae low1:stone-d5c5ac | k 26995187 | water works
w460215285 | stucco:b5aea2 L1 b5 w3x2 | k 10477331 | yes
w627926474 | brick:6a4a3e L3 b3.4 w2x1.4 roof:5c4a42 | k 5091824 | terrace
w211286951 | panel:4c5052 L2 b6 w3x2 | k 166739143 | 7 Bayview Station Road
w68588539 | stucco:b0a68c L2 b5.4 w1.4x2 cornice:3a3c34 | k 45915690 | 100 Bayview Station Road
w68588382 | stucco:b8ae9e L3 b6 w1.6x1.2 trim:2c3038 | k 27982074 | 250 City Centre Avenue
w68588555 | panel:5a6c84 L2 plain up2:panel-c5ccd4 | k 27982059 | 265 City Centre Avenue
w68588671 | stucco:a89c86 L1 b6 w3.4x2.4 cornice:6a5c4c | k 55924908 | 255 City Centre Avenue
w68588365 | brick:8a3a3c plain cornice:c5b5a8 | k 27982120 | commercial
w237102249 | stucco:b5b0a5 L2 b4 w2x1.4 | k 30536556 | 955 Somerset Street West
w237102247 | stucco:c09a78 L2 b4 w1x1.5 cornice:4a8a80 | k 147170491 | 114 Preston Street
w679839079 | brick:7a3c34 L2 b4 w1.6x1.4 trim:d5c8a8 cornice:d5c8a8 | k 147170491 | yes
w58123015 | brick:6a3c34 L2 b5 w2x3 up2:panel-dcdfe0 | k 147170479 | 930 Somerset Street West
w237102245 | brick:7a4a40 L3 b4 w2x1.8 trim:d0cbc0 | k 400493430 | apartments
w237102244 | brick:8a4a48 L4 b3.4 w1.8x1.5 bal:x.. rail:bars up4:siding-7fa58c roof:9ab5a5 trim:d8d0c8 | k 89912169 | apartments
w620209989 | brick:9a4a3c L2 b5 w1x1.8 cornice:2c4a5a trim:c5bfae | k 89912169 | 151 Rochester Street
w481260109 | buff:9a9272 L2 b3 w1.1x1.6 trim:d0d0c0 | k 166738771 | 350 Booth Street
w68710005 | buff:a07a58 L4 b4 w1.2x1.6 trim:c9bfae | k 74468891 | 249 Main Street
w479797593 | brick:7a5048 L4 b4 w1.6x1.3 bal:x. rail:bars | k 123894231 | 441 Echo Drive
w481260304 | brick:6a3a30 L2 b3 w1x1.6 roof:5a3a30 | k 256432813 | 785 Gladstone Avenue
w68660929 | brick:6a3a38 L3 b5 w4x1.8 p3x2 | k 166738747 | St. Anthony School, 391 Booth Street
w481260331 | stucco:8a9a88 L2 b4 w1.4x1.4 | k 38375932 | 71 Willow Street
w262863053 | stucco:c5a578 L1 b5 w3x2.4 cornice:d8c09a | k 166734113 | Sala San Marco, 215 Preston Street
w237108136 | stucco:d0c5a0 L1 b5 w3x2 | k 166734109 | 228 Preston Street
w174771738 | stucco:bfbdb2 L2 b5 w3.4x2 trim:6a3434 | k 166734107 | Preston Hardware, 248 Preston Street
w237108063 | brick:8a4a44 L2 b3 w1.2x1.5 cornice:b5aea5 | k 2781753 | 200 Preston Street
w68588549 | stucco:c9cec5 L1 b5 w1.6x1.4 cornice:7a7068 | k 166739015 | 55 Breezehill Avenue North
w174770956 | brick:7a3a38 L4 b3.4 w1.8x1.8 | k 228334983 | 1066 Somerset Street West
w384131239 | brick:6e4a3e L2 b3 w1.4x1.5 trim:d0c8b8 | k 199498995 | 1089 Somerset Street West
w236482695 | stucco:c58f88 L1 b4 w3x2.4 | k 400493842 | 1096 Somerset Street West
w598657018 | buff:dfdfdc L1 b5 w1.6x1.6 | k 4148884 | 1096 Somerset Street West
w384131242 | stucco:dcdfdc L1 b4 w3x3 | k 4148885 | 1 Spadina Avenue
w236799451 | siding:b5b5b0 L3 b3.4 w1.2x1.8 trim:3a3c3e cornice:4a4c4c | k 199498985 | 1098 Somerset Street West
w174770117 | buff:8a7058 L4 b4 w1.8x1.5 | k 199498947 | 981 Wellington Street West
w236482688 | stucco:b5a585 L2 bands b4 w4x1.7 d.1 cornice:8a3a40 trim:c9bfa5 | k 55926556 | 987 Wellington Street West
w174769989 | siding:b5bcc5 L2 b4 w1.6x1.8 up2:brick-9a4434 cornice:dfe0e0 | k 4149038 | commercial
w236799226 | brick:5a3c30 L1 b4 w3.2x2.4 cornice:2f4f8a trim:b53a38 | k 9447140 | 1023 Wellington Street West
w238117689 | stucco:a59a8c L2 b5 w1.2x1.2 | k 236497741 | 1404 Scott Street
w154349932 | brick:b0583a L2 b3.2 w1.6x1.7 trim:8a7a5c cornice:5a4a42 | k 400494366 | 1105 Wellington Street West
w161971136 | stucco:a04a34 L1 b4 w2.6x2.4 | k 400494322 | retail
w161971131 | stucco:8a8480 L2 b4 w1.2x2 low1:siding-4a4442 cornice:4a4442 | k 220881287 | 1087 Wellington Street West
w154349876 | buff:d0c5a5 L3 b4 w1.4x1.4 | k 35934274 | 1085 Wellington Street West
w236481870 | buff:c0a060 L2 b3.6 w1.2x1.8 cornice:6a2e34 trim:7a3a3a | k 33176236 | 1084 Wellington Street West
w107602608 | panel:4a4a50 L2 b5 w4x2.4 cornice:3a3a40 | k 26995477 | 1065 Wellington Street West
w236481868 | stucco:d5d0bf L2 b4.4 w2x1.7 trim:2f343c cornice:2f343c | k 33176235 | 1082 Wellington Street West
w107602610 | siding:c9a548 L1 b5 w3.6x2.2 | k 228335033 | 1063 Wellington Street West
w314215935 | stucco:c9b480 L2 b4 w2x1.4 trim:5a7a50 low1:stone-b09a70 | k 4149034 | 7 Fairmont Avenue
w390158760 | brick:8a4a34 L3 b3.4 w1.6x1.3 bal:x. rail:bars rc:4a9aa0 | k 29269541 | 112 Spadina Avenue
w262862664 | brick:5a5a48 L2 b4 w1.4x1.3 trim:7a3038 | k 95251681 | Trattoria Caffè Italia, 254 Preston Street
w262861750 | stucco:b0a5a0 L2 b4 w1.4x1.2 | k 12938512 | 256 Preston Street
w262861749 | siding:cfc5a0 L2 b2.4 w1x1.5 | k 5093831 | 262 Preston Street
w237108425 | metal:c5c5a5 plain | k 5093837 | 523 St. Anthony Street
w262861357 | brick:8a4438 L2 plain trim:8a857c | k 5093839 | 300 Preston Street
w262859158 | brick:5e3c34 L2 b4 w2x1.4 cornice:2a2828 | k 9446112 | 348 Preston Street
w68661118 | concrete:d8d5ca L3 piers b3 w1.5x2.4 | k 89912125 | adult high school, 300 Rochester Street
r13572864 | brick:6a4238 L4 b4 w1.8x1.8 p3x1 trim:b5a078 | k 258081807 | 552 Booth Street
w616176690 | stucco:dcdcd5 L1 b5 w3.6x3 cornice:a84a40 | k 42890182 | 609 Bronson Avenue
w300577496 | stucco:8a8f90 L1 b4 w2.4x2 cornice:d0d3d0 | k 146018683 | 670 Bronson Avenue
w479507325 | brick:7a3e38 L2 b3 w1.3x1.3 trim:cfccc2 | k 34015214 | 686 Bronson Avenue
w589533363 | brick:9a5038 L1 b4 w2.6x2 roof:8a6450 | k 130953865 | 665 Bronson Avenue
w479507271 | stucco:a5917c L1 b6 w2.4x2.4 | k 256488225 | 683 Bronson Avenue
w289201001 | stucco:8a7058 L2 b2.4 w2x1.6 trim:b09a7a cornice:b5a488 | k 228321107 | commercial
w289201003 | metal:5a625e L1 b5 w4x2.4 | k 41268561 | commercial
w584484127 | stucco:d5cdb8 L2 b3 w1.2x1.4 trim:3a3a38 cornice:c5b58c | k 102191205 | 750 Bank Street
w584484126 | stucco:d0cdbc L1 b5 w3.4x2.6 trim:5a5a78 | k 102191203 | 754 Bank Street
w584484675 | stucco:b5b3ae L2 b3 w2x1.3 | k 33003679 | 753 Bank Street
w292444389 | stucco:c5c0b0 L1 b4 w3x2.4 cornice:b5b0a0 | k 56043714 | 784 Bank Street
w584484676 | buff:b8b5a8 L2 b3 w1x1.7 cornice:6a7a58 trim:6a7a58 | k 33003680 | commercial
w300676035 | brick:9a5044 L2 b3.4 w1.2x1.6 cornice:3a5a5a | k 148435727 | retail
w584484678 | stucco:cdb87c L2 b4 w2x1.4 | k 228321121 | 769 Bank Street
w197584251 | brick:7a3e34 L2 b3 w1x1.7 low1:panel-4a5a5a | k 148435733 | commercial
w393050408 | brick:6a3a34 L3 b3.4 w1.4x1.6 trim:b5a898 cornice:b57a78 | k 9429802 | commercial
w199282373 | siding:c9ccca L1 b4 w2.6x2.2 | k 5091571 | commercial
w479797570 | brick:a8452e L2 b3.4 w1x1.8 arch cornice:cfc8b8 trim:d8d0c0 | k 265237317 | 41 Third Avenue
w70330962 | siding:8a9096 L1 b4 w2x2 roof:5a5a60 trim:d0cfc8 | k 65709193 | Canal Ritz, 375 Queen Elizabeth Driveway
w358283169 | glass:9aa8a5 L2 b3 curtain trim:c5c8c2 | k 148436037 | 425 Marché Way
w358282099 | brick:7a4c34 L2 piers b8 w6.6x4.4 p4x2 | k 148435999 | 200 Marché Way
w289487260 | brick:9a4a3c L2 b3.6 w1x2 arch cornice:3a3a3c trim:3a3a3c | k 32994119 | commercial
w584484215 | buff:6a5240 L2 b4 w3x1.4 cornice:d0cdc0 | k 102191187 | Scotiabank, 834 Bank Street
w261796783 | brick:8a3a34 L2 b5 w2x2.2 p3x4 trim:c5bdb0 | k 107060619 | 247 Glebe Avenue
w242714992 | stone:b5b3b2 L3 piers b1.9 w.8x2.8 | k 56044355 | 786 Bronson Avenue
w242714995 | brick:8a4a40 L2 b4.4 w3x1.8 trim:c0b5a0 | k 34014858 | 270 Carling Avenue
w242714994 | brick:7a3c30 L4 b3.4 w1.8x1.6 p2x1 trim:d5cfc0 cornice:b5a896 | k 229690813 | 280 Carling Avenue
r13572863 | brick:6e4434 L3 b3 w1.2x1.5 | k 14787008 | 560 Booth Street
w460395084 | brick:7a4e3a L2 b5 w2x1.4 | k 9446195 | 412 Preston Street
w262866731 | siding:8fa58a L2 b5 w1x1.5 | k 8864405 | 362 Preston Street
w252507131 | stucco:d8d8d5 L2 b2.6 w1x.9 | k 202566977 | 1086 Gladstone Avenue
w258271963 | brick:6a403a L1 b4.4 w1.8x1.8 trim:d8d5cc | k 166734031 | 442 Preston Street
w258479288 | brick:7a3e34 L2 b3 w1x1.6 roof:4a5a54 trim:dfe2e0 | k 166734033 | 439 Preston Street
w460452387 | siding:c5b894 L2 b3 w1x1.5 | k 63172939 | 455 Preston Street
w258269293 | panel:cdd0d3 L1 b6 w3x2 | k 220887479 | 829 Carling Avenue
w480317411 | stone:8f8c86 L2 b4 w1.1x1.8 roof:5a5e66 trim:d8d5cc | k 148436161 | Abbotsford House, 950 Bank Street
w256111021 | stucco:b57a58 L2 b4 w1.8x1.4 roof:5a5654 trim:d8d0c0 | k 5109527 | 77 Monk Street
w358282098 | brick:9a6a48 L3 piers b7 w5.4x3.2 p4x2 | k 148435985 | 100 Marché Way
w501791025 | glass:4a5456 L2 b4 curtain trim:3a3e42 cornice:34383a | k 24999808 | retail
w264161430 | brick:5e3a38 L2 b3 w1x1.5 trim:c5bdb0 | k 34849981 | 1091 Bank Street
w305186012 | brick:5e3a34 plain | k 34849987 | retail
w305186076 | stucco:9a9ca0 plain | k 56043766 | 1065 Bank Street
w230610467 | brick:9a4a34 L2 b5 w3.6x2.8 up2:panel-6a747c trim:c5bca8 | k 56043770 | 1080 Bank Street
w189115093 | stone:b5a890 L1 b5 w2.4x2.6 | k 56055049 | 1049 Bank Street
w230610937 | brick:8a4a34 L3 b5 w1.2x1.4 cornice:3a3634 | k 56043768 | Mayfair Theatre, 1074 Bank Street
w589355296 | metal:4f6e68 L2 b4 w1.2x1.2 | k 131863869 | 79 Prince Of Wales Drive
w70331065 | stone:98948e L1 b5 w1.4x2.2 roof:8a8884 | k 328731493 | Visitation centre
w39560779 | stucco:d8d0c2 L2 b4 w1.3x2 low1:brick-9a3e34 cornice:d8d0c2 | k 336278287 | 15 Boulevard Montclair
w68853646 | stucco:8f918e L1 b8 w2x1 | k 12103716 | 5 Boulevard Montclair
w478630122 | brick:9a4a2c L2 b3.6 w1x1.6 roof:5a5e62 | k 107750627 | 113 Beechwood Avenue
w618836680 | stucco:d0d0d2 L2 b3 w1.1x1.8 | k 97105109 | 117 Beechwood Avenue
w250936445 | buff:8f8068 L1 b5 w3.4x2.4 | k 328727013 | 170 Beechwood Avenue
w478630932 | brick:5a4a48 L3 b4.4 w1.3x1.7 trim:d0ccc8 | k 36247299 | 184 Laval Street
w478630747 | buff:b59a4c L2 b3 w1.2x1.5 low1:stone-b0a074 | k 16933011 | commercial
w68586007 | buff:bda888 L4 b3.4 w2x1.8 bal:xx. rail:bars up4:panel-4a3c34 | k 16928123 | 345 St-Denis Street
w305804944 | panel:3a3436 L1 b5 w4x2.6 cornice:5a3a3a | k 55713720 | 541 Montréal Road
w481361421 | brick:9a5038 L1 b5 w3x2.4 cornice:d8cfba | k 14406285 | 617 St-Laurent Boulevard
w620501499 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 49501752 | 560 Montréal Road
w620501500 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 46543214 | 562 Montréal Road
w620501501 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 63998153 | 570 Montréal Road
w620501502 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 49501750 | 572 Montréal Road
w620501503 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 49500036 | Pho Hoan
w620501504 | brick:4a302e L1 b4 w3.4x2.4 cornice:9a3a44 | k 49500035 | 576 Montréal Road
w68585966 | panel:3a5a4a L1 b5 w4x2.6 cornice:2f5a48 | k 46177014 | 594 Montréal Road
w300545545 | brick:5a4a3c L1 b6 w2x1 cornice:5a2a28 | k 14406209 | 350 Montréal Road
w312872833 | stucco:d5d0c8 L1 b3.6 w2x1.8 cornice:c5b588 | k 14406452 | commercial
w312872834 | brick:8a3a30 L2 b4 w1.2x1.5 | k 14406456 | commercial
w315013624 | siding:5a5e66 L2 b3.4 w1x1.8 trim:d0d0d0 | k 36247514 | 347 Montréal Road
w292838205 | brick:7a4438 L2 b2 w1.2x1.6 | k 14408215 | commercial
w312872835 | panel:b5aea0 L1 b5 w3x2.2 cornice:c5363c | k 14406467 | 339 Montréal Road
w466690720 | siding:2f5a80 L2 b4 w1x1.3 low1:stucco-b5a58c | k 14406545 | 323 Montréal Road
w466690718 | stucco:a5a28c L2 b4 w1.2x1.5 low1:panel-b03a38 | k 13627981 | 313 Montréal Road
w479739832 | siding:c5c0b5 L2 b4 w1.6x1.4 low1:brick-8a6a4c | k 16932566 | 308 Shakespeare Street
w479739827 | metal:3f68a0 L1 b3.6 w2.8x2.8 | k 48170476 | 306 Montfort Street
w104397460 | stone:9a9a92 L2 b6 w4.4x3 | k 12103870 | 315 Rue Saint-Rédempteur
w116884963 | panel:8a9498 plain | k 14725378 | 300 Boulevard Saint-Joseph
w116884950 | brick:9a6a3c L2 b5 w3x1.5 trim:5a3a34 | k 14724402 | 290 Boulevard Saint-Joseph
w428973332 | stucco:b5b0a8 L2 b3 w1x1.4 roof:5f8a74 | k 65714847 | commercial
w428976366 | brick:8a5a38 L2 b3.4 w1.8x1.8 | k 14684643 | 275 Boulevard Saint-Joseph
w313343344 | stucco:a5a89c L3 b3 w1.2x1.5 roof:5f8a74 | k 14722025 | yes
w428972074 | siding:d0cfc4 L2 b4.6 w1.2x1.8 low1:stucco-dcdcdc trim:3a5a7a | k 14724278 | residential
w313344444 | brick:8a3428 L3 b4 w2.4x2.2 p3x2 low1:stone-8a7a68 trim:b5a58a | k 14726659 | 8 Rue Rochon
w313344448 | concrete:a5a49c L2 b2 w1.2x2.4 | k 14726602 | 34 Rue Binet
w68588364 | brick:5a3a38 L4 b4.4 w1.8x1.6 | k 14726550 | 125 Rue Berri
w428824548 | brick:6a4434 L2 b3.6 w1.2x1.6 roof:3f5a54 | k 14722035 | 253 Boulevard Saint-Joseph
w428193258 | brick:7a3c34 L2 b5 w1.2x1.8 | k 53243301 | 210 Boulevard Saint-Joseph
w428193256 | stone:b59a80 L2 b4.4 w2.8x1.8 cornice:8a3a30 | k 14724108 | 212 Boulevard Saint-Joseph
w104335552 | brick:5e3a34 L2 b8 w3x3 | k 53243317 | Desjardins, 250 boulevard Saint-Joseph
w689188916 | buff:b5a888 L3 b3.6 w2.6x1.7 p3x1 in:7a3438 | k 53243309 | 228 Boulevard Saint-Joseph
w428193254 | buff:b5a58a L2 b3.6 w1.6x1.5 cornice:3f5a6a trim:5a7a8a | k 53243305 | 216 Boulevard Saint-Joseph
w313344600 | buff:8a6e48 L2 b3.6 w1.8x1.4 | k 53243327 | yes
w68588663 | brick:5e3834 L2 b3 w1x1.7 low1:stone-8f8878 trim:b5ada0 | k 53243296 | commercial
w428195963 | siding:b03a44 L1 b4 w3x1.8 | k 53243299 | 204 Boulevard Saint-Joseph
w428195988 | stucco:c5bc98 L2 b4.4 w1.8x1.3 low1:brick-9a7a50 | k 53243285 | 174 Boulevard Saint-Joseph
w428195979 | brick:5e3a38 L2 b3 w1x1.8 trim:d0d0c0 cornice:d0d0c0 | k 53243288 | 182 Boulevard Saint-Joseph
w428199326 | brick:7a322c L2 b3.6 w1x1.7 cornice:c5c0b8 | k 14722081 | commercial
w428199328 | brick:6a4434 L1 b4 w3x2.4 | k 14722083 | commercial
w428199327 | brick:8a6a50 L1 b4 w3x2.4 | k 14722083 | commercial
w427845528 | brick:8a6a50 L2 b3.4 w1.2x1.5 | k 53243271 | commercial
w428199324 | brick:3f3436 L1 b6 w2x2 cornice:8a98a0 | k 14722077 | 179 Boulevard Saint-Joseph
r9577565 | buff:a08a78 L3 b5 w1.8x1.8 | k 14724100 | 39 Rue Amherst
w427927578 | stucco:b5523a L1 b5 w2.2x1.8 | k 38076181 | commercial
w427998725 | brick:4a3a34 L2 b4 w1.6x1.5 low1:stone-9a9078 | k 14722163 | house
w427998716 | siding:b5a88a L2 b3 w1x1.7 | k 14722156 | 119 Boulevard Saint-Joseph
w427998723 | siding:b5b0a0 L2 b3 w1.1x1.7 | k 124827859 | 113 Boulevard Saint-Joseph
w427998715 | brick:9a4a30 L2 b3 w1x1.7 | k 14684594 | 121 Boulevard Saint-Joseph
w427845537 | brick:5a2a2c L2 b4 w1x1.7 | k 14722102 | 131 Boulevard Saint-Joseph
w215631346 | stucco:a5927a L2 b3.6 w2.6x1.8 p2x2 | k 124827829 | 227 Rue Montcalm
w428000203 | siding:b5ad8f L2 b4 w1.3x1.6 low1:brick-8a4a40 cornice:7a3a34 | k 53243215 | commercial
w428000205 | buff:b59a58 L2 b2.6 w1.2x1.5 | k 53243207 | commercial
w68588707 | stucco:b5b5a5 plain | k 38076218 | 217 Rue Montcalm
w428000206 | siding:8fae98 L2 b6 w1x1.2 roof:6a3034 | k 53243190 | 216 Rue Montcalm
w705793174 | brick:8a342e L2 b4 w1.6x1.5 | k 16931796 | yes
w321902673 | brick:8a4c34 L4 b3.6 w1.6x1.5 cornice:d0ccc0 | k 49506191 | 311 McArthur Avenue
w16386413 | brick:8a4c34 L3 b3.4 w1.8x1.3 cornice:d8d5cc | k 16936271 | 320 McArthur Avenue
w16386340 | panel:d0cbbd L1 b6 w4x2.6 cornice:2a4a50 | k 14318752 | 320 McArthur Avenue
w479756394 | brick:6a5a5a L1 b5 w2.6x3.4 cornice:3a8ab5 | k 16937540 | Boys and Girls Club, 430 McArthur Avenue
w394709215 | stucco:c5a888 L1 b4 w2.6x2 cornice:b03038 | k 14639442 | commercial
w479757088 | brick:7a3a30 L2 b4 w1.4x1.6 | k 14639444 | 938 St-Laurent Boulevard
w394709225 | buff:c5bfae L1 b5 w3.4x2.6 cornice:2f4fa0 | k 156246159 | 963 St-Laurent Boulevard
w484644589 | buff:b0aeaa plain cornice:c5c5c8 | k 56935049 | 1233 Donald Street
w484644588 | buff:cfc9b8 L1 b6 w4x2.6 cornice:34343a | k 156246135 | 1235 Donald Street
w484644587 | panel:c5c5b8 L1 b5 w4x2.6 cornice:2f4a3c | k 156246131 | 1235 Donald Street
w484644586 | siding:b5c0b5 L1 b5 w4x2.4 | k 122957845 | 1235 Donald Street
w484644583 | buff:a59f85 L1 b8 w1.2x2.4 cornice:b5b8ac | k 122957833 | 1265 Donald Street
w484644582 | siding:d5d5cf L1 b6 w3x2 | k 35926890 | 1263 Donald Street
w484644581 | stucco:c5bca8 L1 b6 w4x2.6 cornice:2f3440 | k 35926890 | 1261 Donald Street
w68661910 | brick:5e4440 plain | k 37500970 | 1055 St-Laurent Boulevard
w755758516 | brick:6a443c L1 b6 w3x2 | k 37500958 | 1021 St-Laurent Boulevard
w484644585 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 55626506 | 1237 Donald Street
w484644574 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 1529741 | 1241 Donald Street
w484644584 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 156246163 | 1243 Donald Street
w484644575 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 1529741 | 1245 Donald Street
w484644576 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 156246163 | 1247 Donald Street
w484644577 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 56935005 | 1249 Donald Street
w484644578 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 56935005 | 1251 Donald Street
w484644579 | panel:b0b0a8 L1 b4.6 w4x2.4 cornice:c5c8c2 | k 122957843 | 1255 Donald Street
w585199474 | brick:4a2628 plain | k 14406675 | 997 St-Laurent Boulevard
w320898320 | stucco:b5a070 L1 b4 w2.8x2.2 cornice:c5b58a | k 16936751 | 1052 St-Laurent Boulevard
w244243414 | brick:4a2628 plain | k 14406673 | 997 St-Laurent Boulevard
w607739739 | stucco:dcdce0 L1 b4.4 w3.4x2.2 trim:2f8a8a | k 55925766 | 1020 St-Laurent Boulevard
w484079351 | brick:6a5650 L1 b5 w3.4x2.4 cornice:7a665c | k 49506052 | Intercontinental Music
w428000211 | siding:a83034 L2 b4 w1.4x1.4 roof:4a4a4e | k 14722477 | commercial
w428090685 | siding:d5d5d2 L2 b3.6 w1x1.4 roof:5a5a5c | k 14722476 | 81 Boulevard Saint-Joseph
w68665219 | brick:8a4a44 L2 b7 w5.6x1.8 cornice:cfc8bc | k 94188319 | school, 149 King George Street
w386571288 | siding:d5d5d0 L1 b4 w2.8x1.6 low1:brick-7a3a34 roof:6a5a52 | k 50163526 | 295 Queen Mary Street
w320898321 | stucco:c5b58a L1 b5 w3.4x2.4 cornice:d5c8a0 | k 16936732 | 1064 St-Laurent Boulevard
w320897385 | metal:7a8a9c plain | k 35907763 | 1076 St-Laurent Boulevard
w484822048 | stucco:b5a070 L1 b5 w3.4x2.4 cornice:d0c094 | k 49506102 | 1091 St-Laurent Boulevard
w484822052 | stucco:b5a070 L1 b5 w3.4x2.4 cornice:d0c094 | k 49506108 | 1091 St-Laurent Boulevard
w484822050 | stucco:b5a070 L1 b5 w3.4x2.4 cornice:d0c094 | k 49506094 | 1091 St-Laurent Boulevard
w484822051 | stucco:b5a070 L1 b5 w3.4x2.4 cornice:d0c094 | k 49506094 | 1091 St Laurent Boulevard
w484822049 | stucco:b5a070 L1 b5 w3.4x2.4 cornice:d0c094 | k 49506094 | 1091 St-Laurent Boulevard
w307250193 | stucco:c5beb4 L2 b4.6 w3.2x2.6 low1:stone-b5a890 | k 39454986 | 323 Coventry Road
w162117391 | siding:34383e L2 b3 w1x1.3 low1:panel-7a7d80 | k 1637335 | yes
w461140637 | siding:34383e L1 b3.4 w1x1.6 | k 1637334 | yes
w162117799 | stucco:c0c5b5 L2 b4.6 w1.4x1.3 roof:5a7a68 | k 31222273 | yes
w162117784 | buff:b5ad94 L1 b5 w1x1.8 cornice:3a4440 | k 202809771 | motel
w461140597 | buff:8a8072 L1 b4 w3x2.4 cornice:b52f34 | k 27708906 | yes
w68588369 | buff:7a6e60 L2 b3 w.8x1.8 low1:glass-6a7078 | k 202809733 | commercial
w461140643 | siding:a5a29a L2 b4 w1.2x1.4 roof:4a4e54 | k 27708914 | 404 Boulevard Alexandre-Taché
w461140627 | stucco:cfb878 L2 b4.6 w2.4x1.5 trim:d5d0c0 | k 202809723 | 413 Boulevard Alexandre-Taché
w389994280 | buff:a5803c L1 b4 w1.4x1.2 roof:5a6470 | k 27708755 | 731 Boulevard Alexandre-Taché
w389994267 | brick:5e3438 L5 b4.6 w1.6x1.4 mask:xx. in:cfcac0 bal:..x rail:glass | k 27708741 | 611 Boulevard Alexandre-Taché
w60194151 | buff:7a6a58 plain | k 202809619 | 487 Boulevard Alexandre-Taché
w161998606 | brick:7a4034 L1 b4 w3x2 cornice:7a4034 | k 202809623 | 481 Boulevard Alexandre-Taché
w161998604 | siding:c5c5c0 L1 b4.6 w3x1.8 cornice:a83a40 | k 202809629 | 479 Boulevard Alexandre-Taché
w60194155 | siding:c8ccd0 L2 b4 w1.3x1.2 low1:buff-a5a088 roof:4a5058 | k 27708726 | 469 Boulevard Alexandre-Taché
w600817038 | brick:8a5044 L3 b4.4 w2x2.2 bd1 trim:a5a098 glass:5f8a8a | k 204899967 | Ottawa Conference and Event Centre
w70597128 | metal:a59470 plain cornice:8a7a5c | k 10477825 | 330 Coventry Road
w231274825 | concrete:a59c8c plain cornice:c0b8aa | k 68553387 | 380 Coventry Road
w70597130 | concrete:a59c8c plain cornice:c0b8aa | k 68553389 | 380 Coventry Road
w68899639 | concrete:cfcdc5 L1 b8 w1x2.4 | k 8016707 | 400 Coventry Road
w430602009 | concrete:a59a8a L4 bands s1.4 | k 12889602 | St. Laurent parking garage
w68662001 | panel:98a0ac plain | k 70882457 | Toys R Us, St. Laurent
w319400494 | siding:a59c80 L2 b4 w2x1.4 roof:7a6e5c trim:d5d0c0 | k 34447166 | 1500 Alta Vista Drive
w68588615 | concrete:cfc0a5 L3 b7 w1x1 | k 27709323 | Embassy of Indonesia
w385064069 | stucco:b0aca5 L1 b5 w2.4x2 cornice:3a3a44 | k 269288429 | 86 Forward Avenue
w260665966 | buff:9a7c54 L5 b4 w1.4x1.6 | k 166739241 | 50 Burnside Avenue
w264547196 | buff:b58f50 L4 b4.4 w1.8x1.6 trim:8a6e4a | k 52000316 | 202 Hinchey Avenue
w385064079 | stucco:9a9a9c L2 b4 w1.1x1.6 roof:6a6a70 trim:c5c5c8 | k 52000306 | 173 Hinchey Avenue
r1077469 | concrete:8f7654 L2 b14 w1.8x5 | k 201362005 | ribbed brown concrete
w68657413 | brick:8f5a50 L2 b5 w3.6x2.6 trim:c5b594 | k 9458948 | Holland Cross, podium
w237604480 | stucco:8f9a7c L1 b4 w2.4x1.4 cornice:a5ad92 | k 218545586 | commercial
w237604481 | stucco:d5d3cd L2 b4 w1.3x1.3 roof:9a9a9a | k 10382455 | commercial
w196504530 | stucco:c5cdd5 L2 b4 w1x1.7 | k 166734509 | 223 Armstrong Street
w307099817 | metal:6a3a38 plain | k 56055303 | commercial
w236799190 | brick:9a5a40 L3 b4 w1.6x2 low1:stucco-8a9a80 trim:8a9a7c | k 229786571 | commercial
w381169775 | brick:8a4238 L2 b3 w1x1.8 trim:c0b0a0 | k 400494590 | 1121 Wellington Street West
w236481864 | brick:8a5040 L2 b3.6 w2x1.6 trim:d5d0c5 cornice:4a3a34 | k 9447254 | commercial
w154349697 | brick:7a5444 L1 b5 w1.8x3 arch trim:c5baa8 roof:4a4444 | k 34698471 | Parkdale fire station
w598657016 | buff:a5977c L2 b4 w1.8x1.4 roof:8a6a50 low1:siding-d0d0cc | k 276649717 | retail
w154349848 | brick:8f5a3e L3 b4.6 w2x1.8 low1:stone-b5a588 trim:d5ccb8 | k 223024221 | retail
w612783410 | buff:c5b98f L4 b3.6 w1.8x1.8 cornice:7a746a trim:8a8678 | k 68557705 | terrace
w236799188 | brick:4e4242 plain | k 256432421 | 1145 Wellington Street West
w155174906 | panel:8a8c90 plain | k 77931713 | 1191 Wellington Street West
w161448542 | brick:7a4a3c L2 b4 w1.2x1.5 low1:panel-c58a3a cornice:7a6a58 | k 218545536 | 1195 Wellington Street West
w161447787 | metal:3f64a5 L1 b5 w3.4x3 cornice:d0d0d2 | k 5100791 | 24 Hamilton Avenue North
w188855556 | brick:dcdccb L2 b3.2 w1.6x2 roof:7aa595 trim:b5b5a5 | k 218545576 | 7 Armstrong Street, white painted brick
w155028932 | brick:9a4e40 plain low1:concrete-b5ada0 | k 94663715 | 1244 Wellington Street West
w236475470 | stucco:d5d3cc L2 b3 w1.2x1.4 trim:4a3a34 roof:5a5a58 low1:brick-6a4a40 | k 201567165 | retail
w236475468 | brick:6a3438 L1 b5 w3x2 cornice:2a2a2e | k 32647163 | 1262 ½ Wellington Street West
w153012307 | brick:8a4838 plain low1:stone-6a6a6c | k 267560223 | 1291 Wellington Street West
w152129952 | panel:d5d3cf L1 b5 w3.6x3 cornice:8a2a2e | k 34698268 | Esso, Island Park Drive
w155286803 | siding:8a9098 L2 b3.6 w1.2x1.5 roof:4a4a52 trim:c8ccd0 | k 10521966 | 1395 Wellington Street West
w153185724 | brick:5e4a4c L2 b4 w1.6x1.5 | k 220926547 | 1379 Wellington Street West
w155286215 | brick:a5603c L2 b5 w2.6x2 cornice:b5b0a5 | k 201572631 | 1369 Wellington Street West
w155285988 | brick:5a5250 L2 b5 w2.4x1.8 | k 291694693 | 1355 Wellington Street West
w153007015 | buff:b5a585 L2 b3 w2.4x1.4 p3x1 low1:glass-4a4a50 | k 201567075 | commercial
w155286770 | siding:3a3c42 L4 b4 w1.4x1.4 trim:dcdce0 | k 442208129 | 1338 Wellington Street West
w153006877 | brick:8a5a4a L2 b4 w3x1.4 low1:panel-d0d0cc | k 211452999 | commercial
w153007112 | stucco:c5b594 L1 b4 w2.4x2.2 cornice:b53a30 roof:5a4a44 | k 400495646 | commercial
w153008892 | brick:8a5638 L2 b5 w2.4x1.5 roof:5a4c40 trim:c5beb0 low1:panel-d0cdc4 | k 211470777 | 1308 Wellington Street West
w155027936 | brick:8a5a44 L1 b4 w3x2.2 cornice:2f6a48 | k 9450132 | 1300 Wellington Street West
w161449662 | brick:a55c34 L2 b6 w1x1.2 roof:a0602f | k 267571177 | 1292 Wellington Street West
w37584393 | concrete:c0bcac L4 bands s1.7 b4 glass:2f7a78 | k 59391183 | 1919 Riverside Drive
w672794094 | buff:b59a64 L4 b5 w1.2x1.1 low2:stone-6a5a50 | k 59391185 | yes
w631413277 | brick:6a4a42 L3 b4 w2x1.8 trim:9a8f88 | k 202566693 | 253 Botanica Private
w319953504 | brick:a5583e L3 b6 w5x2 trim:c5b8a5 in:c5b8a5 | k 268548941 | school, 49 Iona Street
w68657386 | buff:8f6c44 L2 b7 w4x1.6 bd1.2 in:6a4a30 | k 256503843 | Hilson Avenue school
w746807490 | siding:c5c8ca L2 b4 w1.1x1.6 low1:stone-7a7468 roof:4a4e54 | k 19159341 | 160 Richmond Road
w84160579 | brick:8f4438 L2 b9 w5x2 trim:6f9a88 | k 20663027 | Superstore, 190 Richmond Road
w155519105 | brick:7a4438 L2 b5 w3.4x2 trim:3a3a3c | k 303324743 | 199 Richmond Road
w155986815 | stucco:cfb98f L1 b5 w2.2x2 cornice:d8c8a5 | k 220924147 | 203 Richmond Road
w154400481 | concrete:b0a898 L1 b4.4 w3x3 up2:panel-c5a04c trim:3a3a3c | k 199667837 | commercial
w156356440 | brick:9a5a44 L3 b3.4 w1x2 low1:stucco-c5bba5 | k 199667861 | commercial
w156356439 | buff:b5ab92 L2 b5 w4.4x1.6 low1:glass-3f4448 | k 35763711 | commercial
w309855624 | siding:c5c5c0 L1 b4 w1.4x1.5 roof:5a5a5c | k 290299487 | 396 Athlone Avenue
w260363557 | brick:5a3c3e L3 b4 w1.6x1.8 cornice:5a5a60 | k 44927463 | Civic Hospital campus
w68657381 | brick:5a3c3e L3 b4 w1.6x1.8 cornice:5a5a60 | k 44927463 | Civic Hospital campus
w230610936 | brick:8f5c44 L2 b2.4 w1.2x2 low1:panel-b04044 cornice:cfc5b5 | k 55937013 | retail
w374152663 | panel:b04048 L1 b5 w3.6x2.2 cornice:9a9aa0 | k 56043777 | retail
w374154322 | brick:6a5040 L2 b3.6 w2x1.8 trim:d8d5cc cornice:3a3438 low1:glass-6a7078 | k 55937010 | retail
w307235262 | panel:a83a48 L1 b5 w3.4x2.2 trim:6a6060 | k 56043778 | retail
w300679221 | buff:8f8468 L1 b3 w1.7x3 in:5a5a54 trim:b0a890 | k 41267264 | 1158 Bank Street
w307235244 | panel:4a80b5 L1 b4 w3x2.4 trim:5a5a60 | k 55937005 | 1160 Bank Street
w307235243 | brick:7a5a50 L1 b4 w2.8x2 cornice:b03438 roof:5a5654 | k 55937001 | Quickie, 1166 Bank Street
w307235263 | buff:8a7858 L1 b4 w1.8x2.6 cornice:8a8a86 | k 18240012 | 1145 Bank Street
w479743025 | stucco:cfd2d5 L2 b4 w.9x1.6 roof:4a4a50 trim:8a5a5a | k 56055032 | 1147 Bank Street
w300679287 | brick:6a4a44 L4 b4 w1.6x2.2 trim:b5ada0 cornice:5f7a70 | k 41267268 | apartments by Bank at Ossington
w368192020 | siding:3a3e42 L1 b4 w1.4x1.8 trim:7a5a4a | k 41267271 | Patty's Pub
w307235129 | brick:9a5a48 L2 b6 w5x1.5 low1:glass-4a4a4c cornice:7a4a3c | k 33005555 | Bank Street
w307235610 | buff:a08468 L2 b5 w4x1.5 low1:glass-6a807a | k 55936994 | commercial
w307235064 | brick:7a3f30 L3 b4 w1.1x1.7 trim:b5a898 | k 94191623 | 1227 Bank Street
w259456821 | stone:8a8272 L1 b4 w3x3 cornice:8a2a44 trim:3a3a3e | k 37450918 | Mr. Lube
w307234997 | stucco:b5a084 plain | k 56043805 | 1312 Bank Street
w259456822 | stucco:c5b5a4 plain cornice:8a4038 | k 25000022 | 1265 Bank Street
w259456820 | brick:9a4450 L1 b1.8 w1.6x2.4 cornice:b5505f trim:3a3a3c | k 41267282 | Dairy Queen, 1272 Bank Street
w307235093 | stucco:c5c0a4 plain cornice:4a7a64 | k 5091473 | 1255 Bank Street
w259456330 | panel:4a4a50 L1 b2.4 w2.2x2.4 cornice:b5b5b8 | k 25000019 | 1242 Bank Street
w479743056 | brick:8a5638 L2 b2.4 w1x1.8 cornice:c5a050 low1:panel-4a4a50 | k 55936986 | Yardley's Antiques
w416631401 | concrete:b0aca5 L3 bands s1.1 | k 243071929 | parking garage, Carleton University
w227851484 | brick:7a4434 L2 b4.6 w2x1.6 roof:4a4a4e low1:stone-a59a8a | k 232281375 | commercial
w68999461 | siding:d0ccc4 L3 b6 w1.4x1.4 low1:siding-8a3836 roof:8f8674 trim:7a3034 | k 1338408377 | Dairy Barn, Canada Agriculture and Food Museum
w68999447 | stucco:c5ad80 L2 b3.4 w2.2x1.5 roof:6a6258 trim:4a3a30 low1:brick-8a6848 | k 256503927 | Building 55, Central Experimental Farm
w259151799 | panel:b5b0a4 L2 b3 w2.8x1.6 p3x1 low1:glass-4a4644 cornice:a08568 | k 220845123 | 474 Holland Avenue
w68999452 | buff:9a7f60 L2 b3.6 w1.1x1.7 trim:d0c8b8 roof:6a6a6e low1:buff-8a7058 | k 1338408401 | Canada Agriculture and Food Museum
w68999477 | brick:8a4a38 L1 b7 w5x3 in:e0dbc8 cornice:a03a34 | k 9432278 | yes
w130299329 | concrete:b0aca0 plain | k 37450572 | Carleton University, athletics
w68999459 | metal:9aa8b0 plain | k 21672216 | Carleton University
w130338054 | concrete:c5c0ae L2 b6 w5x3 in:5a4238 | k 21672297 | Carleton University
w68999462 | concrete:a59f94 L3 b5.4 w4.4x1.7 | k 1338406977 | 1101 Prince of Wales Drive
w1098012913 | glass:4a5450 L13 curtain b1.6 w1.4x2.4 trim:dfe2e2 up11:panel-c6cacc columns g8 | c 90 Sparks Street - 01.jpg | Thomas D'Arcy McGee Building, 90 Sparks Street
w68657562 | brick:6e2c26 L6 b3.2 w1.5x2 lintel trim:cfc4a8 cornice:cfc4a8 low1:stone-c4baa2 | c Civic Hospital, Ottawa.JPG | The Ottawa Hospital, Civic Campus
w68657697 | brick:7a3228 L7 bands b4 w3x1.8 p2x1 in:6e7076 trim:c8c4ba low1:panel-c8c6be | c Ottawa Heart Institute.JPG | University of Ottawa Heart Institute
w1228470399 | panel:d8d6d0 L29 grid b3.2 w2.5x2.3 d.4 glazed up17:glass-5a7284 | https://condos.ca/ottawa/relev-400-albert-st-391-slater-st | Relevé Ottawa, 400 albert st 391 slater st
w1455598142 | panel:d9d8d4 L26 b3.1 w2x2 in:3a3234 cap:3a3234 glazed | https://condos.ca/ottawa/claridge-royale-180-george-st | Claridge Royale, 180 george st
w632754023 | panel:c4beb6 L25 b3.4 w1.5x1.8 low5:brick-3a3436 cornice:4a4444 glazed | https://condos.ca/ottawa/capital-hall-105-champagne-ave-s | Envie Student, 105 champagne ave s
w264388272 | glass:6f7f92 L24 curtain b1.5 trim:8e979f bal:...x rail:glass low1:concrete-9a948c | https://condos.ca/ottawa/the-st-george-160-george-st | The St. George, 160 george st
w258419186 | glass:6a7f88 L23 curtain b1.5 trim:c8ccca bal:x rail:glass slab:c9cdcb low3:glass-5f8f88 glazed | https://condos.ca/ottawa/the-mondrian-324-laurier-ave-w | Mondrian, 324 laurier ave w
w264399319 | panel:b4b4b2 L20 piers b3.4 w2.4x2.3 d.4 bal:..x rail:glass trim:c9c9c6 low3:stone-b0a898 | https://condos.ca/ottawa/90-george-90-george-st | 90 George Street, 90 george st
w264390491 | panel:d6d8da L20 b3 w2x1.6 bal:..x. rail:glass low1:brick-6a4a40 | https://condos.ca/ottawa/cathedral-hill-416-438-sparks-st | Cathedral Hill, 416 438 sparks st
w264164462 | stone:c8bba4 L22 piers b3 w1.7x2.4 d.5 in:8a8d8c low3:panel-3a3a3c bal:....x rail:glass | https://condos.ca/ottawa/the-merit-108-lisgar-st | The Merit, 108 lisgar st
w727341209 | panel:3e4044 L23 b3.4 w2.4x2 bal:..x rail:panel rc:d8d8d8 glazed | https://condos.ca/ottawa/soba-condos-203-catherine-st | Soba, 203 catherine st
w68709962 | concrete:cdbfa2 L24 piers b3.4 w1.9x1.5 d.4 bal:...x rail:panel rc:c3b497 | https://condos.ca/ottawa/riviera-1500-riverside-dr | Club Riviera, 1500 riverside dr
w264170760 | glass:6c7478 L22 curtain b2.6 w2.3x2.5 trim:2c2e30 fr:2c2e30 glazed | https://condos.ca/ottawa/the-slater-199-slater-st | The Slater, 199 slater st
w671842707 | panel:c8c6c0 L20 grid b3 w2.4x2.3 glazed trim:3a3c3e bal:....x rail:glass | https://condos.ca/ottawa/the-rideau-1035-bank-st | The Rideau, 1035 bank st
w264223322 | glass:7c8688 L18 curtain b1.6 trim:55595c bal:xx. rail:glass slab:b8b8b4 glazed | https://condos.ca/ottawa/the-bowery-condos-lofts-255-bay-st | Bowery, 255 bay st
w68665176 | concrete:a59a8c L18 b3.6 w2.6x1.5 bal:x rail:panel rc:8a5f50 blank:e.w | https://condos.ca/ottawa/chateau-vanier-condos-158-158b-mcarthur-ave | Chateau Vanier Condos, 158 158b mcarthur ave
w68665431 | concrete:a59a8c L18 b3.6 w2.6x1.5 bal:x rail:panel rc:8a5f50 blank:e.w | https://condos.ca/ottawa/chateau-vanier-condos-158-158b-mcarthur-ave | Chateau Vanier Condos, 158 158b mcarthur ave
w68665473 | concrete:a59a8c L18 b3.6 w2.6x1.5 bal:x rail:panel rc:8a5f50 blank:e.w | https://condos.ca/ottawa/chateau-vanier-condos-158-158b-mcarthur-ave | Chateau Vanier Condos, 158 158b mcarthur ave
w264181604 | panel:3c3a3e L17 b3.4 w2.4x2 bal:.x rail:panel rc:d4d4d2 glazed | https://condos.ca/ottawa/gotham-224-lyon-st-n-324-338-gloucester-st | Gotham, 224 lyon st n 324 338 gloucester st
w167816703 | panel:b9bec2 L15 b3.2 w1.6x1.8 glazed | https://condos.ca/ottawa/york-plaza-134-york-st-150-york-st | York Plaza, 134 york st 150 york st
w258070395 | buff:b08a64 L12 b3.4 w1.8x2.1 bal:.x. rail:glass cornice:8b847c low1:stone-c3b59c | https://condos.ca/ottawa/hom-urban-condos-100-116-champagne-ave-s-143-hickory-st | Hom Urban Condos, 100 116 champagne ave s 143 hickory st
w319808885 | brick:8a4636 L9 grid b3.6 w2.9x2.4 d.5 glazed bal:.x. rail:glass up5:brick-3c3c40 fr:2c2c2e | https://condos.ca/ottawa/james-house-390-bank-st | James House, 390 bank st
w258069673 | brick:b0503a L9 b3.4 w1.6x2 bal:..x. rail:bars trim:d6cdbb low1:stone-d2ccc0 up8:panel-c9c8c4 cornice:cfcac0 | https://condos.ca/ottawa/the-norfolk-330-loretta-ave-s | The Norfolk, 330 loretta ave s
w255301156 | buff:c48f4c L11 b3.6 w2x1.5 bal:...x rail:glass low1:stone-9a8a76 | https://condos.ca/ottawa/373-laurier-avenue-condos-373-laurier-ave-e | 373 Laurier Avenue Condos, 373 laurier ave e
w305408732 | concrete:c8bca8 L9 b3.4 w2.3x2.2 bal:.xx. rail:glass low1:stone-c6bba6 glass:8aa3a0 | https://condos.ca/ottawa/q-west-88-108-richmond-rd | 98, 88 108 richmond rd
w305408831 | concrete:c8bca8 L9 b3.4 w2.3x2.2 bal:.xx. rail:glass low1:stone-c6bba6 glass:8aa3a0 | https://condos.ca/ottawa/q-west-88-108-richmond-rd | Q West, 88 108 richmond rd
w595866021 | concrete:a89e92 L11 bands b4 w3x1.4 bal:..x rail:panel rc:b0a89c blank:ne.sw | https://condos.ca/ottawa/chateau-cartier-60-mcleod-st | Chateau Cartier, 60 mcleod st
w264198637 | brick:7a4334 L8 grid b3.6 w2.9x2.4 d.5 glazed bal:.x.x rail:bars up6:brick-3a3a3e fr:2c2c2e | https://condos.ca/ottawa/hideaway-340-mcleod-st | Central 3 - Hideaway, 340 mcleod st
w257697470 | concrete:c6b9a8 L10 bands b4 w3.2x1.4 bal:xxx. rail:panel rc:c9beb0 blank:ne.sw low1:buff-a88f70 | https://condos.ca/ottawa/somerset-place-141-somerset-st-w | Somerset Place, 141 somerset st w
w258069674 | brick:b8553a L9 b3.4 w1.6x2 bal:..x. rail:bars trim:d6cdbb low1:stone-d2ccc0 up8:panel-c9c8c4 cornice:cfcac0 | https://condos.ca/ottawa/the-radcliffe-327-breezehill-ave-s | Radcliffe, 327 breezehill ave s
w237604484 | stucco:c9b48c L8 b3.8 w1.6x1.8 fr:2c3444 low1:stone-cfc6b4 cornice:4a443c | https://condos.ca/ottawa/parkdale-lofts-45-spencer-st-320-parkdale-ave | Parkdale Lofts, 45 spencer st 320 parkdale ave
w237604485 | stucco:c9b48c L3 b4 w2.2x2 fr:2c3444 low1:stone-cfc6b4 cornice:4a443c | https://condos.ca/ottawa/parkdale-lofts-45-spencer-st-320-parkdale-ave | Parkdale Lofts, 45 spencer st 320 parkdale ave
w255234692 | brick:b9b8b6 L9 b3.6 w1.7x1.5 bal:.xx. rail:glass cap:e4e4e2 low1:stone-8c867e | https://condos.ca/ottawa/nelson-place-apartments-305-nelson-st | Nelson Place Apartments, 305 nelson st
w264198639 | brick:8f4038 L7 b3.6 w2.8x2.2 p3x1 lintel trim:c9bfa9 up5:glass-6c7c80 low1:brick-8f4038 glazed | https://condos.ca/ottawa/100-isabella-condos-100-isabella-st | 100 Isabella Condos, 100 isabella st
w264547188 | brick:9a5f4e L7 b4 w1.4x1.4 bal:.x.. rail:bars columns blank3 | https://condos.ca/ottawa/191-parkdale-avenue-191-parkdale-ave | 191 Parkdale Avenue, 191 parkdale ave
w58592632 | brick:9a5a42 L5 b3.6 w1.3x1.9 arch trim:7a5a4c up5:metal-6a5a54 roof:6a5a54 | https://condos.ca/ottawa/springfield-mews-125-135-springfield-rd-100-rideau-terrace-39-putman-ave | Springfield Mews, 125 135 springfield rd 100 rideau terrace 39 putman ave
w618131473 | brick:9a5a42 L5 b3.6 w1.3x1.9 arch trim:7a5a4c up5:metal-6a5a54 roof:6a5a54 | https://condos.ca/ottawa/springfield-mews-125-135-springfield-rd-100-rideau-terrace-39-putman-ave | Springfield Mews, 125 135 springfield rd 100 rideau terrace 39 putman ave
w1519671044 | stone:a79a84 L6 b3.6 w2x2 up4:glass-5a5e60 slab:b0aba2 rail:glass roof:4c4a48 | https://condos.ca/ottawa/stone-abbey-11-galt-st | Stone Abbey, 11 galt st
w458182092 | brick:ad5236 L6 b3.4 w1.6x1.4 bal:..x. rail:bars | https://condos.ca/ottawa/bytown-place-222-guigues-ave | Bytown Place, 222 guigues ave
w460432542 | brick:8a6e54 L4 bands b4 w3x1.4 trim:a08c70 low1:concrete-a89a80 | https://condos.ca/ottawa/the-highlands-505-525-st-laurent-blvd | The Highlands, 505 525 st laurent blvd
w460434713 | brick:8a6e54 L4 bands b4 w3x1.4 trim:a08c70 low1:concrete-a89a80 | https://condos.ca/ottawa/the-highlands-505-525-st-laurent-blvd | The Highlands, 505 525 st laurent blvd
w264220227 | brick:a04a3a L5 b3.8 w2x1.5 bal:..x rail:bars cap:d8d4cc low1:brick-8a3c30 | https://condos.ca/ottawa/446-gilmour-street-442-gilmour-st-446-gilmour-st | 446 Gilmour Street, 442 gilmour st 446 gilmour st
w167484748 | brick:7a4c3e L6 b3.8 w1.6x1.4 slab:c9c0b0 blank:n.s cap:c9c0b0 | https://condos.ca/ottawa/canal-one-eleven-111-echo-dr | Canal One Eleven, 111 echo dr
w167484753 | brick:7a4c3e L6 b3.8 w1.6x1.4 slab:c9c0b0 blank:n.s cap:c9c0b0 | https://condos.ca/ottawa/canal-one-eleven-111-echo-dr | Canal One Eleven, 111 echo dr
w1526483902 | brick:7a4c3e L6 b3.8 w1.6x1.4 slab:c9c0b0 blank:n.s cap:c9c0b0 | https://condos.ca/ottawa/canal-one-eleven-111-echo-dr | Canal One Eleven, 111 echo dr
w319341216 | brick:7c5444 L6 b3.2 w1.6x2.4 fr:2c2a28 glazed | https://condos.ca/ottawa/st-charles-market-135-barrette-st | Église Saint-Charles, 135 barrette st
w68657405 | brick:4c3630 L4 b4.6 w3.4x2 p3x2 trim:b9b3a8 cornice:c2bcb0 bal:...x rail:bars | https://condos.ca/ottawa/yard-station-12-stirling-ave | Yard Station, 12 stirling ave
w262941553 | brick:a04c36 L5 b3.8 w1.9x1.8 bal:..x rail:bars low2:stone-d4cfc4 up5:metal-3c3a3a trim:d4cfc4 roof:3c3a3a fr:2a2a2a | https://condos.ca/ottawa/stonework-lofts-323-winona-ave | Stonework Lofts, 323 winona ave
w264546081 | brick:b0603c L4 b3.8 w1.6x1.8 up3:metal-5a5c62 bal:...x rail:bars glazed | https://condos.ca/ottawa/z6-urban-lofts-390-booth-st | Z6 Urban Lofts, 390 booth st
w478830225 | brick:a8523a L5 b3.8 w2.6x2.2 bal:..x rail:glass rc:6fae98 up5:glass-6c7c84 trim:cfc4b0 low1:stone-c9bda6 | https://condos.ca/ottawa/mackay-house-295-mackay-st | MacKay House, 295 mackay st
w257710230 | brick:ad4a34 L5 b3.6 w1.4x1.5 fr:ecebe6 bal:...x rail:bars roof:454a50 | https://condos.ca/ottawa/one-thirty-queen-elizabeth-130-queen-elizabeth-driveway | One Thirty Queen Elizabeth, 130 queen elizabeth driveway
w604017206 | stone:d2ccbe L4 b4.4 w2.8x2.4 bal:..x rail:glass up4:panel-6e6862 fr:3a3634 | https://condos.ca/ottawa/queen-elizabeth-custom-residences-364-queen-elizabeth-driveway-372-queen-elizabeth-driveway | The Queen Elizabeth, 364 queen elizabeth driveway 372 queen elizabeth driveway
w264548319 | buff:b59c7e L4 b4 w2.2x1.8 fr:2c3444 bal:.x. rail:bars cornice:3a3632 low1:stone-cbbfa8 | https://condos.ca/ottawa/second-avenue-west-808-bronson-ave | Second Avenue West, 808 bronson ave
w68661009 | stucco:c6ab84 L4 b3.6 w1.5x2 fr:2c3444 cornice:3a3632 | https://condos.ca/ottawa/the-powell-lofts-300-powell-ave | The Powell Lofts, 300 powell ave
w264545488 | brick:a04a38 L4 b4.4 w2x1.9 bal:.x. rail:bars slab:2e2c2c fr:26262a cornice:2a2a2c lintel trim:b8b0a4 | https://condos.ca/ottawa/dwell-457-mcleod-st | Dwell, 457 mcleod st
w452722335 | brick:a5593c L3 b3.2 w1.1x1.7 lintel trim:b9a98f cornice:8a4a34 low1:brick-7c5a52 | https://condos.ca/ottawa/117-murray-street-117-murray-st | 117 Murray Street, 117 murray st
w481793709 | panel:dfe4e6 L4 b4.2 w2.1x1.7 fr:d8dcdc low1:stone-6e6c6a d.35 | https://condos.ca/ottawa/edge-lebreton-flats-22-perkins-st | Edge Lebreton Flats, 22 perkins st
w237315362 | siding:c9bfae L4 b3.4 w2x1.9 bal:.x rail:bars fr:2c2a2a low1:panel-9a7f60 up4:panel-e2e2e0 | https://condos.ca/ottawa/92-holland-avenue-92-holland-ave | 92 Holland Avenue, 92 holland ave
w584069881 | brick:a4513b L2 b4.2 w1x2 arch trim:eceae4 cornice:e9e7e0 fr:f0f0ec | https://condos.ca/ottawa/bolton-carriage-homes-52-bolton-st | Bolton Carriage Homes, 52 bolton st
w458790314 | buff:c39a68 L3 b3.8 w1.8x1.8 fr:2f5a78 cornice:35505a lintel trim:c9b28c | https://condos.ca/ottawa/84-st-andrew-84-st-andrew-st | 84 St Andrew, 84 st andrew st
w359677486 | brick:a24e38 L2 b4 w2.6x2.6 fr:c8ccca lintel trim:b86a50 cornice:7a3c2c | https://condos.ca/ottawa/school-house-lofts-17-melrose-ave-19-melrose-ave | School House Lofts, 17 melrose ave 19 melrose ave
w255230687 | brick:a4523f L4 b4 w1.8x1.8 bal:..x rail:bars fr:4a6a66 slab:9a8f82 | https://condos.ca/ottawa/the-marlborough-405-laurier-ave-e | The Marlborough, 405 laurier ave e
w321748373 | brick:a3463a L3 b4.6 w2.4x1.7 lintel trim:e3d3a2 cornice:d9c999 fr:e8e2cc | https://condos.ca/ottawa/177-179-wilbrod-street-177-rue-wilbrod-st-179-rue-wilbrod-st | 177, 179 wilbrod street 177 rue wilbrod st 179 rue wilbrod st
w460374520 | brick:a3463a L3 b4.6 w2.4x1.7 lintel trim:e3d3a2 cornice:d9c999 fr:e8e2cc | https://condos.ca/ottawa/177-179-wilbrod-street-177-rue-wilbrod-st-179-rue-wilbrod-st | 177, 179 wilbrod street 177 rue wilbrod st 179 rue wilbrod st
w481367161 | brick:9b4a3c L2 b3.4 w1.7x2.1 fr:f0f0ee trim:ece8e0 roof:3c3a3c lintel | https://condos.ca/ottawa/montcalm-havelock-townhomes-2-montcalm-st-69-havelock-st | Montcalm Havelock Townhomes, 2 montcalm st 69 havelock st
w481367039 | brick:9b4a3c L2 b3.4 w1.7x2.1 fr:f0f0ee trim:ece8e0 roof:3c3a3c lintel | https://condos.ca/ottawa/montcalm-havelock-townhomes-2-montcalm-st-69-havelock-st | Montcalm Havelock Townhomes, 2 montcalm st 69 havelock st
w242714989 | brick:a85f45 L4 b4 w1.5x1.6 bal:..x. rail:panel slab:cfc8bc fr:4a4038 | https://condos.ca/ottawa/kippewa-house-7-kippewa-dr | Kippewa House, 7 kippewa dr
w478830336 | stucco:a59078 L3 b4.4 w3x1.8 fr:2a2a2e cap:d6d2ca slab:d6d2ca | https://condos.ca/ottawa/39-vaughan-street-39-vaughan-st | 39 Vaughan Street, 39 vaughan st
w479751938 | stucco:e4e2de L3 b3.8 w1.3x1.8 trim:9a8c78 low1:stone-9c8d78 roof:3a3838 | https://condos.ca/ottawa/345-bronson-345-bronson-ave | 345 Bronson, 345 bronson ave
w257845742 | brick:b0463a L4 b4.2 w2.4x1.8 bal:.x. rail:panel slab:b9998a trim:c99a86 fr:e6e4e0 cornice:d3ccb9 | https://condos.ca/ottawa/45-argyle-avenue-45-argyle-ave | 45 Argyle Avenue, 45 argyle ave
w584306506 | stone:c3bcb0 L4 b4.8 w2x2 bal:.x rail:glass fr:2e2c2c up4:panel-6b6660 | https://condos.ca/ottawa/lansdowne-8-116-holmwood-ave | Lansdowne, 8 116 holmwood ave
w481440063 | brick:8f4c3a L4 b4.6 w3.4x1.9 bal:x.x rail:bars slab:cfcac0 fr:eceae6 cornice:3a3230 low1:brick-8f4c3a | https://condos.ca/ottawa/10-tormey-street-10-tormey-st | 10 Tormey Street, 10 tormey st
w292444897 | stone:c6ad84 L3 b4.4 w2.8x1.9 fr:22242a up3:glass-4a5a66 low1:stone-c9c2b6 cap:2c2c30 | https://condos.ca/ottawa/81-fourth-81-fourth-ave | 81 Fourth, 81 fourth ave
w481677776 | brick:b4543c L2 b4.6 w2.4x2.3 fr:3a4654 low1:stone-c0b6a4 cap:4a525c cornice:565e68 | https://condos.ca/ottawa/27-33-first-avenue-27-33-first-ave | 27, 33 first avenue 27 33 first ave
w604017202 | brick:b4543c L2 b4.6 w2.4x2.3 fr:3a4654 low1:stone-c0b6a4 cap:4a525c cornice:565e68 | https://condos.ca/ottawa/27-33-first-avenue-27-33-first-ave | 27, 33 first avenue 27 33 first ave
w450026850 | buff:a08a68 L3 b4 w1.4x1.8 fr:e8e6e0 lintel trim:b8a888 | https://condos.ca/ottawa/274-daly-avenue-condos-274-daly-ave | 274 Daly Avenue Condos, 274 daly ave
w481435562 | brick:bc5a38 L3 b3.6 w1.3x1.8 lintel trim:c97a56 cornice:6a4630 fr:3c4a44 roof:3e3c40 | https://condos.ca/ottawa/16-sweetland-avenue-16-sweetland-ave | 16 Sweetland Avenue, 16 sweetland ave
w633050362 | brick:6c6a6e L3 b3.8 w1.9x1.9 bal:.x rail:bars fr:efefef slab:8a4a34 in:9a9a9c cornice:c9c7c2 roof:6a6866 | https://condos.ca/ottawa/192-forward-190-forward-ave-192-forward-ave | 192 Forward, 190 forward ave 192 forward ave
w633050361 | brick:6c6a6e L3 b3.8 w1.9x1.9 bal:.x rail:bars fr:efefef slab:8a4a34 in:9a9a9c cornice:c9c7c2 roof:6a6866 | https://condos.ca/ottawa/192-forward-190-forward-ave-192-forward-ave | 192 Forward, 190 forward ave 192 forward ave
w478830207 | brick:a3483e L4 b3.6 w1.3x2.1 fr:22242a low1:stone-c8b698 lintel trim:d2c4a6 cornice:2c2a2c | https://condos.ca/ottawa/29-31-springfield-road-29-springfield-rd-31-springfield-rd | 29, 31 springfield road 29 springfield rd 31 springfield rd
w633747287 | brick:a3483e L4 b3.6 w1.3x2.1 fr:22242a low1:stone-c8b698 lintel trim:d2c4a6 cornice:2c2a2c | https://condos.ca/ottawa/29-31-springfield-road-29-springfield-rd-31-springfield-rd | 29, 31 springfield road 29 springfield rd 31 springfield rd
w459071412 | siding:9c9c90 L3 b4 w2x1.4 bal:.x rail:panel slab:a7a698 fr:6a4030 low1:brick-7a4a3a | https://condos.ca/ottawa/cathcart-mews-290-cathcart-st | Cathcart Mews, 290 cathcart st
w478858531 | siding:9a6236 L3 b3.8 w2.2x2 fr:22242a low1:brick-a8433a cornice:3e4046 | https://condos.ca/ottawa/104-hopewell-avenue-104-hopewell-ave | 104 Hopewell Avenue, 104 hopewell ave
w478631527 | brick:a9422f L2 b4.6 w2x1.8 fr:efefed trim:d8d0c4 roof:5a5452 | https://condos.ca/ottawa/edinburgh-common-240-300-meilleur-private | Edinburgh Common, 240 300 meilleur private
w478631206 | brick:a9422f L2 b4.6 w2x1.8 fr:efefed trim:d8d0c4 roof:5a5452 | https://condos.ca/ottawa/edinburgh-common-240-300-meilleur-private | Edinburgh Common, 240 300 meilleur private
w630270700 | brick:9c4232 L4 b5 w2.6x2.2 bal:.x rail:bars fr:22242a up3:panel-dedcd6 cornice:3a3c42 slab:6a4a30 | https://condos.ca/ottawa/rupert-place-62-fifth-ave-2-6-rupert-st | Rupert Place, 62 fifth ave 2 6 rupert st
w630270699 | brick:9c4232 L4 b5 w2.6x2.2 bal:.x rail:bars fr:22242a up3:panel-dedcd6 cornice:3a3c42 slab:6a4a30 | https://condos.ca/ottawa/rupert-place-62-fifth-ave-2-6-rupert-st | Rupert Place, 62 fifth ave 2 6 rupert st
w630270698 | brick:9c4232 L4 b5 w2.6x2.2 bal:.x rail:bars fr:22242a up3:panel-dedcd6 cornice:3a3c42 slab:6a4a30 | https://condos.ca/ottawa/rupert-place-62-fifth-ave-2-6-rupert-st | Rupert Place, 62 fifth ave 2 6 rupert st
w231159193 | brick:a94a36 L3 b3.2 w1.2x2 arch trim:c8a070 ends:siding-b9bfc2 fr:2c2c2e cornice:3c3a3c | https://condos.ca/ottawa/139-guigues-avenue-139-guigues-ave | 139 Guigues Avenue, 139 guigues ave
w150682841 | brick:bba088 L3 b4 w1.6x2 fr:ecebe6 low1:stone-c9bda4 roof:6a625a trim:d8ccb4 cornice:d8d2c4 | https://condos.ca/ottawa/metro-towns-120-198-lanark-ave-2-65-metropole-private | Metro Towns, 120 198 lanark ave 2 65 metropole private
w58120251 | brick:bba088 L3 b4 w1.6x2 fr:ecebe6 low1:stone-c9bda4 roof:6a625a trim:d8ccb4 cornice:d8d2c4 | https://condos.ca/ottawa/metro-towns-120-198-lanark-ave-2-65-metropole-private | Metro Towns, 120 198 lanark ave 2 65 metropole private
w565474482 | brick:bba088 L3 b4 w1.6x2 fr:ecebe6 low1:stone-c9bda4 roof:6a625a trim:d8ccb4 cornice:d8d2c4 | https://condos.ca/ottawa/metro-towns-120-198-lanark-ave-2-65-metropole-private | Metro Towns, 120 198 lanark ave 2 65 metropole private
w565474504 | brick:bba088 L3 b4 w1.6x2 fr:ecebe6 low1:stone-c9bda4 roof:6a625a trim:d8ccb4 cornice:d8d2c4 | https://condos.ca/ottawa/metro-towns-120-198-lanark-ave-2-65-metropole-private | Metro Towns, 120 198 lanark ave 2 65 metropole private
w633753037 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w633753025 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w633753012 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w474425464 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w474425468 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w633753060 | siding:c0b4a4 L2 b4.2 w2.4x1.6 fr:e6e2da ends:brick-9c5a44 slab:9a7a62 | https://condos.ca/ottawa/belvedere-crescent-townhomes-21-60-belvedere-crescent-1092-1100-lisgar-rd-2-20-maple-ln | Belvedere Crescent Townhomes, 21 60 belvedere crescent 1092 1100 lisgar rd 2 20 maple ln
w481367093 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367204 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367253 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542642 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542643 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542644 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542645 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542646 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542647 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542648 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542649 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542650 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542651 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542652 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542653 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542654 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367097 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367364 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542656 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542657 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542658 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542659 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542660 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542661 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367020 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367385 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542662 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542663 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542664 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542665 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542666 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542667 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542668 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542669 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542670 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542671 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542672 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542673 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542674 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367299 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w481367397 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542675 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542676 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542677 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542678 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542679 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542680 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542681 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542682 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542683 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w585542684 | brick:b0613f L3 b4.6 w1.8x1.5 bal:.x rail:panel slab:b4ac9c up3:siding-b9b2a4 fr:e0dcd0 | https://condos.ca/ottawa/110-havelock-110-havelock-st-26-30-montcalm-st-60-greenfield-ave | 110 Havelock, 110 havelock st 26 30 montcalm st 60 greenfield ave
w581043635 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w581043637 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w581043639 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w581043641 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w581043644 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w581043651 | brick:a84232 L3 b3.4 w1.6x2 fr:eeeeea trim:d8cfc0 roof:6a6664 low1:brick-a84232 | https://condos.ca/ottawa/beechwood-village-20-charlevoix-st | Beechwood Village, 20 charlevoix st
w255269203 | brick:a94a34 L3 b4.4 w2x1.7 fr:2a2422 roof:4a4442 cornice:5a4a40 | https://condos.ca/ottawa/222-russell-avenue-condos-222-russell-ave | 222 Russell Avenue Condos, 222 russell ave
w255234688 | brick:a4593f L4 b4 w1.8x1.6 bal:..x. rail:panel slab:c09a78 fr:3a3a3c low1:stone-c2a67e trim:c89a78 cornice:6a6664 | https://condos.ca/ottawa/201-laurier-avenue-east-201-laurier-ave-e | 201 Laurier Avenue East, 201 laurier ave e
w255403895 | brick:9e4330 L4 b4.2 w1.6x1.6 bal:...x rail:panel slab:cfc9c0 trim:b86a4e fr:e4e2dc bd1.6 | https://condos.ca/ottawa/village-square-310-crichton-st-320-crichton-st | Village Square, 310 crichton st 320 crichton st
w640360596 | brick:9e4330 L4 b4.2 w1.6x1.6 bal:...x rail:panel slab:cfc9c0 trim:b86a4e fr:e4e2dc bd1.6 | https://condos.ca/ottawa/village-square-310-crichton-st-320-crichton-st | Village Square, 310 crichton st 320 crichton st
w480207649 | brick:9c3a34 L3 b3.8 w2x2 bal:..x rail:bars fr:e8e6e2 trim:d9d1c4 cornice:cfc8bc lintel | https://condos.ca/ottawa/river-court-lofts-950-marguerite-ave | River Court, 950 marguerite ave
w307099562 | brick:9c4838 L3 b3.4 w2.4x2.3 fr:26282c trim:d8d0c4 lintel low1:brick-8a4236 cornice:cfc6b8 | https://condos.ca/ottawa/the-district-lebreton-flats-152-154-spruce-st-16-17-tuscan-private | The District Lebreton Flats, 152 154 spruce st 16 17 tuscan private
w631413276 | brick:7c5444 L3 b4.4 w2.6x1.9 bands s.9 fr:d8d6d0 slab:6e4a3c | https://condos.ca/ottawa/botanica-253-265-botanica-private-2-summershade-private | Botanica, 253 265 botanica private 2 summershade private
w631413266 | brick:7c5444 L3 b4.4 w2.6x1.9 bands s.9 fr:d8d6d0 slab:6e4a3c | https://condos.ca/ottawa/botanica-253-265-botanica-private-2-summershade-private | Botanica, 253 265 botanica private 2 summershade private
w387271662 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w387271665 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w387271669 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w387271670 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w387271671 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w387271682 | brick:9c6244 L3 b4.2 w1.8x1.5 bal:.x rail:bars slab:5a4030 fr:4a3228 roof:5a4038 up3:siding-7a5a44 | https://condos.ca/ottawa/island-park-mews-535-hilson-ave-537-hilson-ave | Island Park Mews, 535 hilson ave 537 hilson ave
w479743665 | brick:6e4a48 L3 b3.8 w1.5x1.4 bal:x..x rail:bars slab:c8a272 fr:eeeeea low1:stucco-cfc8ba roof:4a4246 | https://condos.ca/ottawa/522-riverdale-522-riverdale-ave | 522 Riverdale, 522 riverdale ave
w474667981 | brick:a45a40 L3 b3.8 w1.2x1.9 fr:eceae4 trim:c0a184 roof:4a4a54 lintel | https://condos.ca/ottawa/the-portals-292-laurier-ave-e | The Portals, 292 laurier ave e
w258993483 | brick:4c4644 L3 b4 w3x2.4 bal:.x rail:glass slab:a8713e fr:22242a cornice:3a3838 | https://condos.ca/ottawa/50-craig-50-craig-st | 50 Craig, 50 craig st
w481677901 | brick:a4473a L3 b3.6 w1.2x1.9 fr:dcd6c8 low1:stone-8a8880 trim:9a5a4c roof:4e4a50 lintel cornice:4a3c38 | https://condos.ca/ottawa/57-first-avenue-57-first-ave | 57 First Avenue, 57 first ave
w481678260 | brick:a4473a L3 b3.6 w1.2x1.9 fr:dcd6c8 low1:stone-8a8880 trim:9a5a4c roof:4e4a50 lintel cornice:4a3c38 | https://condos.ca/ottawa/57-first-avenue-57-first-ave | 57 First Avenue, 57 first ave
w612787804 | brick:a4473a L3 b3.6 w1.2x1.9 fr:dcd6c8 low1:stone-8a8880 trim:9a5a4c roof:4e4a50 lintel cornice:4a3c38 | https://condos.ca/ottawa/57-first-avenue-57-first-ave | 57 First Avenue, 57 first ave
w481367064 | brick:b45234 L3 b4 w1.8x1.8 bal:..x rail:panel fr:eceae4 low1:brick-b45234 up3:siding-d8d6cc | https://condos.ca/ottawa/greenfield-place-ii-51-61-havelock-st-130-greenfield-ave | Greenfield Place Ii, 51 61 havelock st 130 greenfield ave
w481367261 | brick:b45234 L3 b4 w1.8x1.8 bal:..x rail:panel fr:eceae4 low1:brick-b45234 up3:siding-d8d6cc | https://condos.ca/ottawa/greenfield-place-ii-51-61-havelock-st-130-greenfield-ave | Greenfield Place Ii, 51 61 havelock st 130 greenfield ave
w481786792 | brick:a65444 L3 b3.6 w1.5x1.7 arch trim:6a3a30 up3:siding-5c4a4c fr:e4e2de roof:5c4a4c | https://condos.ca/ottawa/320-waverley-street-320-waverley-st-w | 320 Waverley Street, 320 waverley st w
w480204956 | brick:b0482e L3 b3.8 w1.6x1.7 bal:.x rail:panel slab:e4e2da fr:f0f0ec up3:siding-dcdad2 roof:6a6460 | https://condos.ca/ottawa/320-cyr-avenue-320-cyr-ave | 320 Cyr Avenue, 320 cyr ave
w481367155 | brick:a4543c L3 b3.4 w1.7x1.9 fr:e6e2da trim:d0c4b2 roof:4e4c52 lintel | https://condos.ca/ottawa/parkview-court-62-76-greenfield-ave | Parkview Court, 62 76 greenfield ave
w585551475 | brick:a4543c L3 b3.4 w1.7x1.9 fr:e6e2da trim:d0c4b2 roof:4e4c52 lintel | https://condos.ca/ottawa/parkview-court-62-76-greenfield-ave | Parkview Court, 62 76 greenfield ave
w481367282 | brick:b2583a L3 b4 w2.2x1.9 fr:1e2022 up3:siding-55565e roof:55565e low1:brick-b2583a cornice:5a5a62 | https://condos.ca/ottawa/96-frank-street-96-frank-st | 96 Frank Street, 96 frank st
w634349840 | buff:c09a72 L3 b3.6 w1.7x1.9 fr:4a3a38 up3:siding-7d8a90 roof:4a4e5a trim:d8c6a8 | https://condos.ca/ottawa/montmarte-on-the-market-124-guigues-ave | Montmarte On The Market, 124 guigues ave
w481367194 | buff:c0a072 L3 b4 w1.6x1.5 fr:ecebe6 trim:d8cdb4 ends:buff-c0a072 | https://condos.ca/ottawa/80-greenfield-avenue-80-greenfield-ave | 80 Greenfield Avenue, 80 greenfield ave
w585551470 | buff:c0a072 L3 b4 w1.6x1.5 fr:ecebe6 trim:d8cdb4 ends:buff-c0a072 | https://condos.ca/ottawa/80-greenfield-avenue-80-greenfield-ave | 80 Greenfield Avenue, 80 greenfield ave
w585551471 | buff:c0a072 L3 b4 w1.6x1.5 fr:ecebe6 trim:d8cdb4 ends:buff-c0a072 | https://condos.ca/ottawa/80-greenfield-avenue-80-greenfield-ave | 80 Greenfield Avenue, 80 greenfield ave
w585551472 | buff:c0a072 L3 b4 w1.6x1.5 fr:ecebe6 trim:d8cdb4 ends:buff-c0a072 | https://condos.ca/ottawa/80-greenfield-avenue-80-greenfield-ave | 80 Greenfield Avenue, 80 greenfield ave
w585551473 | buff:c0a072 L3 b4 w1.6x1.5 fr:ecebe6 trim:d8cdb4 ends:buff-c0a072 | https://condos.ca/ottawa/80-greenfield-avenue-80-greenfield-ave | 80 Greenfield Avenue, 80 greenfield ave
w481367109 | brick:9c4a3e L3 b3.4 w1.9x2.1 fr:e8e6e0 trim:d2ccc0 roof:5a4e4c | https://condos.ca/ottawa/19-montcalm-19-montcalm-st | 19 Montcalm, 19 montcalm st
w543217653 | brick:9a5140 L2 b3 w1.1x2 arch trim:e0ddd4 fr:2a2a2c roof:3e3c40 lintel | https://condos.ca/ottawa/mcleod-on-the-park-271-mcleod-st-275-mcleod-st | Mcleod On The Park, 271 mcleod st 275 mcleod st
w165789246 | siding:5c4c46 L3 b3.8 w1.6x1.8 bal:xxx rail:bars slab:3a3230 fr:e0ded8 roof:5c5250 low1:brick-8a4a3a | https://condos.ca/ottawa/71-sweetland-avenue-71-sweetland-ave | 71 Sweetland Avenue, 71 sweetland ave
w230586516 | brick:9c4030 L3 b4 w1.4x1.5 bal:..x rail:bars slab:cfcac2 fr:e4e2dc cornice:c9c6c0 | https://condos.ca/ottawa/222-bruyere-street-222-bruy-re-st | 222 Bruyere Street, 222 bruy re st
w478962827 | brick:a86a4a L2 b4.4 w1.8x1.4 up2:siding-5a4230 fr:4a3426 roof:5e4c40 | https://condos.ca/ottawa/carling-court-1029-carling-ave-1031-carling-ave | Carling Court, 1029 carling ave 1031 carling ave
w478963168 | brick:a86a4a L2 b4.4 w1.8x1.4 up2:siding-5a4230 fr:4a3426 roof:5e4c40 | https://condos.ca/ottawa/carling-court-1029-carling-ave-1031-carling-ave | Carling Court, 1029 carling ave 1031 carling ave
w608130284 | brick:a86a4a L2 b4.4 w1.8x1.4 up2:siding-5a4230 fr:4a3426 roof:5e4c40 | https://condos.ca/ottawa/carling-court-1029-carling-ave-1031-carling-ave | Carling Court, 1029 carling ave 1031 carling ave
w608130285 | brick:a86a4a L2 b4.4 w1.8x1.4 up2:siding-5a4230 fr:4a3426 roof:5e4c40 | https://condos.ca/ottawa/carling-court-1029-carling-ave-1031-carling-ave | Carling Court, 1029 carling ave 1031 carling ave
w478963179 | brick:a86a4a L2 b4.4 w1.8x1.4 up2:siding-5a4230 fr:4a3426 roof:5e4c40 | https://condos.ca/ottawa/carling-court-1029-carling-ave-1031-carling-ave | Carling Court, 1029 carling ave 1031 carling ave
w630284242 | brick:9a5442 L3 b4 w2x1.6 fr:26282a mask:x.x ends:siding-5e6660 cornice:4a4a4a | https://condos.ca/ottawa/142-154-waverley-street-142-waverley-st-154-waverley-st | 142, 154 waverley street 142 waverley st 154 waverley st
w257710375 | brick:9a5442 L3 b4 w2x1.6 fr:26282a mask:x.x ends:siding-5e6660 cornice:4a4a4a | https://condos.ca/ottawa/142-154-waverley-street-142-waverley-st-154-waverley-st | 142, 154 waverley street 142 waverley st 154 waverley st
w482003456 | render:e2e2e0 L4 b3.6 w1.2x2.4 fr:3a4048 d.35 low1:stucco-8c8c8c | https://condos.ca/ottawa/59percy-59-percy-st | 59percy, 59 percy st
w485588258 | buff:c4aa80 L4 b3.8 w2.2x2 bal:.x rail:bars fr:2a3038 up2:siding-b87a34 cornice:32363e | https://condos.ca/ottawa/nine-chapleau-9-chapleau-ave | Nine Chapleau, 9 chapleau ave
w478830250 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w478830626 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360609 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360610 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360611 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360613 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360615 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360616 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360617 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360618 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360619 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360620 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360621 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360622 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360623 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w640360624 | brick:9a5a46 L2 b3.4 w1.2x1.7 fr:dcd6ca roof:5a5250 | https://condos.ca/ottawa/319-mackay-street-319-mackay-st | 319 Mackay Street, 319 mackay st
w630270706 | brick:964c40 L2 b4.6 w2x1.6 fr:5a3a30 roof:7a5044 | https://condos.ca/ottawa/74-94-ralph-street-94-ralph-st | 74, 94 ralph street 94 ralph st
w566860033 | brick:964c40 L2 b4.6 w2x1.6 fr:5a3a30 roof:7a5044 | https://condos.ca/ottawa/74-94-ralph-street-94-ralph-st | 74, 94 ralph street 94 ralph st
w37673829 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989770 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989771 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989774 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989775 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989777 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989779 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989781 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989783 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989785 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989788 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989790 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w37673824 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989700 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989701 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989702 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989703 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989704 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989705 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989706 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989707 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989708 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989709 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w580989710 | brick:9c6048 L2 b4 w1.9x1.8 fr:e6e4e0 up2:siding-6e4038 bal:.x rail:bars | https://condos.ca/ottawa/les-jardins-de-montfort-402-montfort-st-407-montfort-st | Les Jardins De Montfort, 402 montfort st 407 montfort st
w478830113 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131424 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131425 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131426 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131427 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131429 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131431 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131432 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131433 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131434 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131435 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131436 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131438 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131439 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131440 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131441 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131442 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131443 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131444 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131445 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131446 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131447 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w618131448 | buff:b0906a L2 b4.4 w1.8x1.9 fr:3a322e bands s.9 roof:4a4440 slab:4a3c34 | https://condos.ca/ottawa/dufferin-house-174-dufferin-rd | Dufferin House, 174 dufferin rd
w1248960850 | stucco:dcdad4 L3 b4 w2.6x1.9 bal:.x rail:glass slab:2c2c30 fr:1e2022 low1:stucco-dcdad4 cornice:2a2c30 | https://condos.ca/ottawa/10-chapleau-avenue-10-chapleau-ave | 10 Chapleau Avenue, 10 chapleau ave
w585000491 | brick:b05a40 L3 b4.4 w2.1x2.1 fr:4a2e24 low1:brick-a04e38 cornice:5a4034 | https://condos.ca/ottawa/74-somerset-street-west-condos-74-somerset-st-w | 74 Somerset Street West Condos, 74 somerset st w
w561404495 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w167845337 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w167845340 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w167845343 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w167845345 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w167845347 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024916 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024919 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024921 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024922 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024923 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024924 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024926 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024930 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024933 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024936 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024939 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024942 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024945 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024948 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w570024951 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w307821116 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620995986 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620995987 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620995988 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620995989 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620995990 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620996001 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w620996002 | brick:7c5a4e L2 b4.4 w1.8x1.5 fr:e2ded6 roof:6a5a50 up2:brick-7c5a4e | https://condos.ca/ottawa/island-park-estates-511-525-hilson-ave-121-buell-st | Island Park Estates, 511 525 hilson ave 121 buell st
w479757117 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w479757123 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w479757124 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w479757127 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194300 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194301 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194302 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194303 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194304 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194305 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194306 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194307 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194308 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194309 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194312 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194314 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194317 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194320 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194323 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194324 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194325 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194326 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194327 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194328 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194329 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194330 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194331 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194332 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194333 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w585194334 | siding:cfc6b6 L2 b4 w1.8x1.4 fr:f0f0ee roof:6e6660 low1:siding-cfc6b6 | https://condos.ca/ottawa/straby-estate-550-straby-ave | Straby Estate, 550 straby ave
w300128804 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w300128806 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377496 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377497 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377498 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377499 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377500 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377501 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377502 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w573377503 | siding:7e868a L2 b3.6 w1.6x1.3 fr:f0f0ee roof:5c5a5c trim:4a5a5e | https://condos.ca/ottawa/740-morin-street-740-morin-st | 740 Morin Street, 740 morin st
w481677642 | siding:c8bca4 L2 b3 w1.1x1.7 fr:3f6a58 cornice:a89a84 trim:4a7462 roof:6a6460 | https://condos.ca/ottawa/162-172-drummond-street-162-172-drummond-st | 162, 172 drummond street 162 172 drummond st
w264399889 | glass:8aa0ab L19 grid b3.2 w2.6x2.5 d.12 bal:x...x rail:glass slab:cfd2d2 fr:3c4246 g6 glazed in:7f95a0 | c 101 Queen Street.jpg | reResidences, 101 Queen
w39509807 | brick:9a6a48 L11 piers b3.7 w2.4x1.7 s.8 in:a0714e fr:4a3a30 top3 g5 columns | c Hotel Crowne Plaza Gatineau-Ottawa.jpg | the former Crowne Plaza, 2 Montcalm, Gatineau
w68588677 | brick:6a5146 L4 b3.6 w2.2x2.2 lintel trim:bfa98c fr:d8d8d4 cornice:b9a68a low1:stone-a8957c | c Ottawa Tech.JPG | the former Ottawa Technical High School, 440 Albert
w130297183 | brick:9a6642 L4 b3.6 w2.6x2 lintel p3x2 trim:c9b795 cornice:c9b795 fr:d9d7cf | c Glebe Collegiate Institute.jpg | Glebe Collegiate Institute, 212 Glebe
w1228470395 | panel:cdccc8 L27 grid b2.9 w1.9x2.1 d.2 glazed bal:x..x.. rail:glass in:55565a fr:2c2e32 low2:panel-d8d7d2 | https://allthingshome.ca/new-homes/developments/claridge-moon-downtown/ | Claridge Moon, 340 Queen (builder's drawing)
w1334848837 | panel:4c5254 L23 b3.2 w2.4x2.2 bal:.xx. rail:glass slab:b9bcbc fr:2a2c30 glazed low4:panel-9a9890 | https://allthingshome.ca/new-homes/rental-developments/soho-champagne-ii-little-italy/ | SoHo Champagne II (builder's drawing)
w1055115991 | glass:4a5866 L30 grid b3 w2.7x2.4 bal:xxxx rail:glass slab:d5d2ce fr:26282c glazed low4:brick-5a322a | https://allthingshome.ca/new-homes/articles/article/claridge-hintonburg-condo-launches/ | Claridge Hintonburg, 45 Breezehill (builder's drawing)
w1248949426 | panel:e4e6e8 L22 b3 w2.4x2.2 bal:x.xx.x rail:glass slab:eceeee glass:6f8fc0 fr:4a5a78 glazed low2:panel-8a9098 | https://renx.ca/index.php/equiton-acquires-75-stake-in-3-tower-ottawa-development | Maison Riverain, 2 Montreal Road (builder's drawing)
w1298616535 | glass:3c4c58 L31 grid b3 w2.7x2.5 bal:x.x. rail:glass slab:7a848a fr:1e2226 glazed cap:22262a | https://allthingshome.ca/new-homes/rental-developments/parkdale-collective-hintonburg/ | Parkdale Collective, 159 Parkdale (builder's drawing)
w585989674 | panel:b4b2ab L25 grid b3 w1.9x1.9 d.15 bal:..x. rail:glass fr:2e3034 glazed low3:panel-5c5a58 | https://renx.ca/index.php/cbp-betting-big-on-rental-market-in-ottawa-with-new-development | Westboro Connection, 1960 Scott (in the drawing of the tower beside it)
w264538297 | panel:b3aea6 L13 bands b1.6 w1.6x2 s.9 fr:8fa3a6 in:b3aea6 trim:c2beb6 cap:62666c g6 glazed | c Tabaret Hall - 02.jpg | Desmarais Building, 55 Laurier Avenue East
w485160762 | stucco:d9cfb4 L4 b4.6 w3x1.4 p3x1 fr:6b7478 low1:brick-9a4a34 trim:9a4a34 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 100 Thomas More Private
w55448742 | stone:a5988a L4 b3.4 w1.2x2.2 p2x2 arch trim:b5a898 cornice:4f4a48 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/academic-hall-smn | Academic Hall, University of Ottawa
w460374513 | brick:a5482e L2 b3 w1.1x2 arch trim:c9a878 roof:5a5654 porch | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/seraphin-marion-buildings | Alex Trebek Alumni Hall, 157 Séraphin-Marion Private
w460374514 | brick:a5482e L2 b3 w1.1x2 arch trim:c9a878 roof:5a5654 porch | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/seraphin-marion-buildings | 147 Séraphin-Marion Private
w460374515 | brick:a5482e L2 b3 w1.1x2 arch trim:c9a878 roof:5a5654 porch | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/seraphin-marion-buildings | 145 Séraphin-Marion Private
w460374516 | brick:a5482e L2 b3 w1.1x2 arch trim:c9a878 roof:5a5654 porch | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/seraphin-marion-buildings | 143 Séraphin-Marion Private
w164257817 | concrete:d2cbbb L4 b2.4 w1.3x1.1 d.4 columns | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/lamoureux-hall-lmx | Lamoureux Hall, University of Ottawa
w172333296 | metal:5a6078 L2 bands b3.4 w3x1.6 p3x2 fr:d8dada low1:stone-c0a878 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/minto-sports-complex | Minto Sports Complex, 801 King Edward Avenue
w68665368 | buff:b8ac98 L4 b2.8 w1.6x1.7 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/simard-hall-smd | Simard Hall, University of Ottawa
w638327766 | panel:dde2e6 L8 b3 w.8x.8 blank:sw.w ends:glass-4a7ab0 low1:brick-4a4c50 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/stem-complex | STEM Complex, 150 Louis-Pasteur Private
w638327780 | panel:b9b3b0 L6 b1.7 w1x3 p1x1 mask:xx.xxx. g5.5 glazed up5:glass-5a6a72 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/learning-crossroads-crx | Learning Crossroads, 100 Louis-Pasteur Private
w34244676 | concrete:d0ccc0 L5 piers b7 w5.6x3.2 p4x3 d.6 in:1f4a3c fr:2a5a4a | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/site | SITE, 800 King Edward Avenue
w1095291061 | panel:dfe2e2 L5 b2 w.95x2.3 p1x1 mask:xx.xxx.x g5 glazed cap:c8cccc | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/200-lees-fhs | Faculty of Health Sciences, 200 Lees Avenue
w1080122815 | panel:8f969a L20 bands b3 w2.8x1.7 p3x1 fr:c5cacd bal:...x inset rail:bars | https://bpa.ca/projects/192-bronson-avenue-the-beckett-apartments/ | The Beckett, 192 Bronson Avenue
r9255601 | concrete:cdb98f L9 bands b4 w3.4x1.6 p3x1 fr:5a6462 up4:panel-707c7a | https://plenary.com/project/royal-ottawa-hospital-facility | Royal Ottawa Mental Health Centre, 1145 Carling Avenue
w485160759 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 636 King Edward Avenue
w485160760 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 81 Louis-Pasteur Private
w485160763 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 622 King Edward Avenue
w485160764 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 632 King Edward Avenue
w638327770 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 101 Louis-Pasteur Private
w638327772 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 630 King Edward Avenue
w638327773 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 99 Louis-Pasteur Private
w638327774 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 628 King Edward Avenue
w638327775 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 626 King Edward Avenue
w638327776 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 620 King Edward Avenue
w638327777 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 79 Louis-Pasteur Private
w638327778 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 624 King Edward Avenue
w638327779 | brick:9a4a38 L4 b3.2 w1.4x1.5 p2x2 trim:d3c6a8 | https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps/brooks-residence | Brooks Complex, 75 Louis-Pasteur Private
w244434905 | brick:6a4a46 L2 b5 w4.4x1.2 g6 glazed roof:55524e cornice:3a3734 | https://carleton.ca/campus/buildings/azrieli-theatre/ | Azrieli Theatre, Carleton University
w220485353 | brick:5e4640 L3 bands s1.6 b4 glass:3d464c slab:b5b0a6 rc:b5b0a6 g4.5 columns | https://carleton.ca/campus/buildings/architecture-building/ | Architecture Building, Carleton University
w24763071 | panel:cfccc2 L3 bands s1.5 b2 glass:5c7a74 | https://carleton.ca/campus/buildings/carleton-technology-and-training-centre/ | Carleton Technology and Training Centre
w242712137 | metal:5a4a3c L4 b2.4 w.9x2.8 glass:3c4a52 g4.5 glazed | https://carleton.ca/campus/buildings/arise-building/ | ARISE Building, Carleton University
w89181645 | brick:6e5046 L22 curtain b1.6 glass:39424a mask:.xxxx. | https://carleton.ca/campus/buildings/dunton-tower/ | Dunton Tower, Carleton University
w130299326 | panel:c9c9c4 L3 bands s1.4 b3 glass:5a6c74 g5 glazed | https://carleton.ca/campus/buildings/athletics-physical-recreation-centre/ | Athletics Building, Carleton University
w68999457 | brick:8a4a3c L4 b3.2 w1.4x1.4 lintel trim:d2ccc0 | https://carleton.ca/campus/buildings/grenville-russell-house/ | Grenville House, Carleton University
w204254786 | brick:8a4a3c L4 b3.2 w1.4x1.4 lintel trim:d2ccc0 | https://carleton.ca/campus/buildings/grenville-russell-house/ | Russell House, Carleton University
w130330773 | brick:7c625c L2 b5 w2x1.6 glass:51606a | https://carleton.ca/campus/buildings/h-h-j-nesbitt-biology-building/ | Nesbitt Biology Building, Carleton University
w68999478 | brick:a8764a L4 b3 w1.2x1.3 trim:b5a894 | https://carleton.ca/campus/buildings/lanark-house/ | Lanark House, Carleton University
w244435744 | brick:6a4c4a L4 b2.4 w.9x2.4 fr:c8c2b6 slab:c8c2b6 | https://carleton.ca/campus/buildings/herzberg-laboratories/ | Herzberg Laboratories, Carleton University
w242712134 | glass:8fa6b2 L5 bands s1.6 b1.8 glass:5f7884 rc:c5ccd0 blank:n | https://carleton.ca/campus/buildings/human-computer-interaction/ | Human Computer Interaction Building, Carleton University
w587766145 | panel:d5d4ce L8 b2 w.9x3.2 glass:46545e g5 glazed | https://carleton.ca/campus/buildings/health-sciences-building/ | Health Sciences Building, Carleton University
w68999439 | glass:2c3c50 L6 curtain b1.8 low1:brick-7c625c | https://carleton.ca/campus/buildings/minto-case/ | Minto Centre for Advanced Studies in Engineering, Carleton University
w220485352 | brick:7a4644 L5 b2.6 w1x1.8 slab:cfcac0 | https://carleton.ca/campus/buildings/mackenzie-engineering-building/ | Mackenzie Building, Carleton University
w242712135 | brick:7a4a3e L8 bands s1.7 b2.4 glass:3a4046 | https://carleton.ca/campus/buildings/loeb-building/ | Loeb Building, Carleton University
w89181640 | panel:dedbd2 L4 b1.8 w.7x2.4 in:a08a6c low1:brick-54423c cornice:4a4642 | https://carleton.ca/campus/buildings/paterson-hall/ | Paterson Hall, Carleton University
w89181638 | concrete:9a9892 L3 b4 w1.8x1.8 glass:56707a | https://carleton.ca/campus/buildings/nideyinan/ | Nideyinàn, Carleton University
w68999470 | brick:6e4a3e L5 piers b3 w2x2 glass:33393e up5:concrete-c4beb2 g5 columns | https://carleton.ca/campus/buildings/pigiarvik/ | Pigiarvik, Carleton University
w24762927 | brick:9a5e42 L6 b3.4 w1.9x1.5 fr:e0dfda | https://carleton.ca/campus/buildings/prescott-house/ | Prescott House, Carleton University
w68999435 | brick:7a5a44 L4 b3.2 w1.5x1.5 glass:4a5058 | https://carleton.ca/campus/buildings/stormont-dundas-house/ | Stormont House, Carleton University
w204254785 | brick:7a5a44 L4 b3.2 w1.5x1.5 glass:4a5058 | https://carleton.ca/campus/buildings/stormont-dundas-house/ | Dundas House, Carleton University
w68999436 | brick:84503f L3 b2.4 w.8x2.8 glass:333a40 up3:panel-cfcac0 | https://carleton.ca/campus/buildings/social-sciences-research-building/ | Social Sciences Research Building, Carleton University
w242713817 | brick:6e504c L5 bands s.5 b3 slab:c8c2b6 mask:x... | https://carleton.ca/campus/buildings/steacie-building/ | Steacie Building, Carleton University
w244435010 | glass:6a8ca4 L5 curtain b1.6 fr:8e9498 g4.5 glazed | https://carleton.ca/campus/buildings/tory-building/ | Tory Building, Carleton University
w671623111 | glass:7690a0 L3 curtain b2 fr:8c9094 | https://carleton.ca/campus/buildings/teraanga-commons/ | Teraanga Commons, Carleton University
w68999465 | brick:6e4c4a L4 b2.6 w1x2.4 fr:c4beb2 slab:c4beb2 | https://carleton.ca/campus/buildings/southam-hall/ | Southam Hall, Carleton University
w242712133 | brick:8a8884 L4 b3.4 w1.8x1.8 glass:6e8894 | https://carleton.ca/campus/buildings/visualization-and-simulation-building/ | Visualization and Simulation Building, Carleton University
w130330555 | panel:cfccc4 L2 b5 w4x1.2 skip1 | https://carleton.ca/campus/buildings/ice-house/ | Carleton Ice House
w1223914681 | panel:e6e6e4 L9 b2.4 w1x2.6 fr:b03a34 glass:353c42 | https://carleton.ca/campus/buildings/rideau-house/ | Rideau House, Carleton University
w24762885 | brick:9a6244 L6 b3.2 w1.6x1.6 up6:stucco-aeaaa0 low2:brick-54423c | https://carleton.ca/campus/buildings/leeds-house/ | Leeds House, Carleton University
w1000386026 | metal:94827a L5 piers b1.5 w1.1x3.6 d.4 glass:4f6470 in:4f6470 g5 glazed | https://carleton.ca/campus/buildings/nicol-building/ | Nicol Building, Carleton University
w480207692 | brick:7c5648 L4 b3.4 w1.7x1.5 fr:d8d8d4 up3:brick-a5876c bal:..x. rail:bars | https://ccochousing.org/building/10-stevens-avenue/ | 10 Stevens Avenue
w460206592 | brick:b07a48 L4 b3.2 w1.6x1.6 fr:e0ddd6 bal:.x.. rail:panel slab:4a3a30 | https://ccochousing.org/building/20-robinson-avenue/ | 20 Robinson Avenue
w264545489 | concrete:8a8c8e L6 b3.4 w1.2x1.4 trim:b8683f bal:x... rail:panel | https://ccochousing.org/building/511-bronson-avenue/ | 511 Bronson Avenue
w613826663 | stone:8f8b86 L6 b4 w2.6x1.9 trim:5f7f78 bal:xx. rail:panel d.4 | https://ccochousing.org/building/258-argyle-avenue/ | 258 Argyle Avenue
w481805237 | stucco:c0b29a L2 b3 w1.2x1.7 trim:d8d2c4 | https://ccochousing.org/building/29-rochester-street/ | 29 Rochester Street
w167822581 | stucco:c2ac84 L3 b3 w1.1x1.7 trim:7c8480 | https://ccochousing.org/building/33-rochester-street/ | 33 Rochester Street
w31813313 | concrete:8c8578 L21 piers b4 w3x2 in:6a6258 bal:x.xx rail:panel bd1.4 | https://www.districtrealty.com/commercial-for-sale/420-440-gloucester-st-bronson-place/ | 440 Gloucester Street
w585752200 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 530 McLeod Street
w585752196 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 540 McLeod Street
w585752199 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 532 McLeod Street
w585752198 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 534 McLeod Street
w585752197 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 536 McLeod Street
w479044019 | brick:9c4030 L2 b2.8 w1x1.7 lintel trim:c5bba6 cornice:6f7a68 | https://ccochousing.org/building/530-540-mcleod-street/ | 538 McLeod Street
w264396860 | brick:7c5246 L10 b3.6 w1.6x1.7 trim:9a7462 bal:x.. rail:bars | https://www.districtrealty.com/commercial-for-sale/341-maclaren-street/ | 341 MacLaren Street
w479044030 | brick:9a3f34 L2 b3.4 w1.1x1.9 trim:d5cfc0 cornice:6c7d68 | https://ccochousing.org/building/542-544-mcleod-street/ | 542 McLeod Street
w585752201 | brick:9a3f34 L2 b3.4 w1.1x1.9 trim:d5cfc0 cornice:6c7d68 | https://ccochousing.org/building/542-544-mcleod-street/ | 544 McLeod Street
w481263740 | brick:d5d0c8 L2 b3 w1x1.8 trim:e2ded6 | https://ccochousing.org/building/539-mcleod-street/ | 539 McLeod Street
w481793688 | brick:8a5640 L2 b3 w1x1.8 trim:8f6a58 cornice:4e4a48 | https://ccochousing.org/building/133-primrose-avenue/ | 133 Primrose Avenue
w258419048 | brick:8f7860 L4 b4.6 w2.4x1 fr:dcdcd8 trim:7c6a58 | https://ccochousing.org/building/54-primrose-avenue/ | 54 Primrose Avenue East
w481367007 | brick:924a3a L2 b3.4 w1.8x1.5 fr:e4e2dc trim:e0dcd2 | https://ccochousing.org/building/50-waverley-street/ | 50 Waverley Street
w481439903 | brick:9a4c38 L3 b3 w1.1x1.8 trim:cfc6b0 up3:siding-b59a5c roof:5a4c44 | https://ccochousing.org/building/369-stewart-avenue/ | 369 Stewart Street
w314216749 | brick:b39360 L2 b4.5 w1.8x1.6 fr:e2e2de low1:render-d0a488 | https://ccochousing.org/building/123-stirling-avenue/ | 123 Stirling Avenue
w264545490 | brick:b06a44 L7 b3.6 w1.6x1.5 cornice:d2ccc0 slab:cfc9be bal:xx.. rail:bars | https://ccochousing.org/building/520-bronson-avenue/ | 520 Bronson Avenue
w482248226 | brick:a2583c L2 b3 w1x1.8 lintel trim:6f7480 roof:4c4c50 | https://ccochousing.org/building/41-florence-street/ | 41 Florence Street
w244374394 | brick:a0523c L8 b3 w1.6x1.7 slab:c5bcb0 fr:dcd9d2 bal:...x rail:glass | https://ccochousing.org/building/455-lisgar-street/ | 455 Lisgar Street
w1101218888 | panel:d8d8d6 L3 b3.2 w1.6x1.7 in:c26038 glass:33383c low1:brick-4c4c4e | https://ccochousing.org/building/159-forward-avenue/ | 159 Forward Avenue
w60974191 | brick:a5785a L7 b3.4 w1.8x1.6 slab:cfc8bc bal:.x.x rail:panel | https://ccochousing.org/building/2100-scott-street/ | 2100 Scott Street
w481805227 | brick:8c5040 L2 b3 w1x1.7 trim:c5bfb2 | https://ccochousing.org/building/135-primrose-avenue/ | 135 Primrose Avenue
w589548160 | brick:a45a3a L2 b3 w1x1.8 arch trim:5e6a58 | https://ccochousing.org/building/474-482-gilmour-street/ | 474 Gilmour Street
w589548163 | brick:a45a3a L2 b3 w1x1.8 arch trim:5e6a58 | https://ccochousing.org/building/474-482-gilmour-street/ | 482 Gilmour Street
w460106033 | brick:a45a3a L2 b3 w1x1.8 arch trim:5e6a58 | https://ccochousing.org/building/474-482-gilmour-street/ | 476 Gilmour Street
w589548161 | brick:a45a3a L2 b3 w1x1.8 arch trim:5e6a58 | https://ccochousing.org/building/474-482-gilmour-street/ | 478 Gilmour Street
w589548162 | brick:a45a3a L2 b3 w1x1.8 arch trim:5e6a58 | https://ccochousing.org/building/474-482-gilmour-street/ | 480 Gilmour Street
w460106028 | brick:a5583a L2 b3 w1x1.9 arch trim:7a7470 roof:4a4c50 | https://ccochousing.org/building/500-504-gilmour-street/ | 500 Gilmour Street
w589548164 | brick:a5583a L2 b3 w1x1.9 arch trim:7a7470 roof:4a4c50 | https://ccochousing.org/building/500-504-gilmour-street/ | 504 Gilmour Street
w589549990 | brick:a35638 L2 b2.4 w.9x1.8 fr:e6e4de cornice:4e4038 | https://ccochousing.org/building/706-712-gilmour-street/ | 706 Gilmour Street
w589549988 | brick:a35638 L2 b2.4 w.9x1.8 fr:e6e4de cornice:4e4038 | https://ccochousing.org/building/706-712-gilmour-street/ | 712 Gilmour Street
w589549989 | brick:a35638 L2 b2.4 w.9x1.8 fr:e6e4de cornice:4e4038 | https://ccochousing.org/building/706-712-gilmour-street/ | 708 Gilmour Street
w479752162 | brick:a35638 L2 b2.4 w.9x1.8 fr:e6e4de cornice:4e4038 | https://ccochousing.org/building/706-712-gilmour-street/ | 710 Gilmour Street
w596261223 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 594 Gladstone Avenue
w549656057 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 604 Gladstone Avenue
w596261222 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 596 Gladstone Avenue
w596261221 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 598 Gladstone Avenue
w596261220 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 600 Gladstone Avenue
w596261219 | brick:a45c3c L2 b3 w1.2x1.6 fr:e2dfd8 roof:5a4c44 | https://ccochousing.org/building/594-604-gladstone-avenue/ | 602 Gladstone Avenue
w260665860 | stucco:77797c L3 b3 w1.3x1.4 fr:e4e4e2 up3:panel-dfe2e4 trim:b0502f | https://ccochousing.org/building/147-hinchey-avenue/ | 147 Hinchey Avenue
w305171607 | brick:8e4a38 L6 b4 w2.2x1.5 bal:xxx. rail:panel slab:c9c3b8 bd1.4 | https://ccochousing.org/building/50-james-street/ | 50 James Street
w481263767 | siding:d5cba6 L2 b3 w1x1.7 fr:e8e6de roof:6a5a4c | https://ccochousing.org/building/283-arlington-street/ | 283 Arlington Avenue
w237315149 | brick:a58a68 L2 b5 w2.2x2 g3.4 glazed up2:stucco-c8b48e | https://www.districtrealty.com/commercial-for-sale/89-holland-avenue/ | 89 Holland Avenue
w481266930 | brick:9a4c36 L2 b3 w1.1x1.8 trim:5c6f64 roof:55544f | https://ccochousing.org/building/90-james-street/ | 90 James Street
w481266762 | brick:a04c38 L3 b4.5 w1.2x1.5 trim:7c4a3a | https://ccochousing.org/building/92-james-street/ | 92 James Street
w258283007 | brick:844438 L2 b3.4 w1.7x1.4 fr:e4e2de trim:dcd8ce | https://www.districtrealty.com/commercial-for-sale/97-irving-avenue/ | 97 Irving Avenue
w244441764 | brick:905040 L2 b3.2 w1.2x1.9 trim:d8d6d0 cornice:d8d6d0 roof:34343a | https://www.districtrealty.com/commercial-for-sale/478-albert-street/ | 478 Albert Street
w479507404 | brick:7a4236 L3 b3 w1.7x1.4 fr:dedcd6 trim:c9c2b4 cap:c9c2b4 | https://ccochousing.org/building/298-arlington-avenue/ | 298 Arlington Avenue
w684646555 | panel:dadcde L10 b3.2 w2x2.2 fr:3c4248 in:6c7278 low4:brick-7a4438 | https://www.districtrealty.com/commercial-for-sale/265-laurier-ave-east-the-annex/ | 265 Laurier Avenue East
w481266767 | brick:a2583c L2 b3 w1.2x1.8 lintel trim:cfc6b2 roof:56605a | https://ccochousing.org/building/163-james-street/ | 163 James Street
w244441495 | brick:5f6470 L2 b3 w1.1x1.8 trim:d5d5d2 roof:6c5c4e | https://www.districtrealty.com/commercial-for-sale/467-slater-street/ | 467 Slater Street
w250270681 | brick:a05840 L5 b3.6 w1.4x1.4 trim:4a3c36 bal:x... rail:bars | https://ccochousing.org/building/170-booth-street/ | 170 Booth Street
w320910144 | brick:7c4a40 L2 b3.6 w1.8x1.5 up2:siding-dcdcda | https://www.districtrealty.com/commercial-for-sale/949-north-river-road/ | 949 North River Road
w460106035 | brick:a5583c L2 b3 w1.1x1.8 trim:c9b08a roof:4c6054 | https://ccochousing.org/building/388-390-kent-street/ | 388 Kent Street
w616176676 | brick:a5583c L2 b3 w1.1x1.8 trim:c9b08a roof:4c6054 | https://ccochousing.org/building/388-390-kent-street/ | 390 Kent Street
w459066598 | stucco:8c8474 L2 b2.6 w1x1.8 fr:e6e6e2 trim:e2e2de | https://www.districtrealty.com/commercial-for-sale/52-st-andrew-street/ | 52 St. Andrew Street
w482251191 | brick:7c4436 L2 b3.4 w1.6x1.5 fr:e2e0da cap:5c7a6e | https://ccochousing.org/building/140-bronson-avenue/ | 140 Bronson Avenue
w155028527 | panel:4c4644 L1 b5 w4x2.4 g3.6 glazed | https://www.districtrealty.com/commercial-for-sale/1242-wellington-street-west/ | 1242 Wellington Street West
w459662278 | brick:8c5246 L2 b3 w1.3x1.9 trim:cbb79a roof:5c6266 | https://www.districtrealty.com/commercial-for-sale/488-maclaren-street/ | 488 MacLaren Street
w478971887 | brick:8a4c3a L3 b3.4 w2x1.8 trim:d8d6d0 bal:x. rail:bars | https://ccochousing.org/building/287-loretta-avenue-south/ | 287 Loretta Avenue South
w55411728 | panel:cdbb9c L11 b3.2 w2.4x2.2 grid glass:6f94b0 g4.5 glazed | https://www.districtrealty.com/commercial-for-sale/141-laurier-avenue-west/ | 141 Laurier Avenue West
w571867924 | stucco:d2c49e L3 b3 w1.2x1.4 fr:e8e6de low1:stone-908c88 | https://www.districtrealty.com/commercial-for-sale/5-wolff-street-ottawa/ | 5 Wolff Street
w482248198 | brick:aa6640 L2 b3 w1.1x1.9 trim:d5c8ae roof:5c6c62 | https://ccochousing.org/building/100-102-flora-street/ | 100 Flora Street
w180132293 | brick:3e3a3c L13 b3 w1.8x1.5 fr:c9cacc ends:concrete-b9b5ac bal:x.. rail:panel slab:c9c6be | https://www.districtrealty.com/commercial-for-sale/420-parkdale-avenue/ | 420 Parkdale Avenue
w255223529 | brick:c2a878 L6 b3.2 w1.7x1.5 fr:8a8478 bal:...x rail:glass low1:panel-6a7070 | https://www.districtrealty.com/commercial-for-sale/280-laurier-avenue/ | 280 Laurier Avenue East
w479043848 | brick:a34c34 L2 b3 w1.1x1.8 trim:cfc0a4 roof:5a5450 | https://ccochousing.org/building/202-flora-street/ | 202 Flora Street
w479739617 | brick:a58c74 L1 b6 w3x2.6 | https://www.districtrealty.com/commercial-for-sale/255-ste-anne-avenue-ottawa/ | 255 Ste-Anne Avenue
w255234691 | brick:8a4c40 L3 b3 w1.2x1.7 up3:siding-55585c low1:panel-3a3c40 | https://www.districtrealty.com/commercial-for-sale/238-laurier-avenue-east/ | 238 Laurier Avenue East
w589548159 | brick:aa5a36 L2 b3 w1.1x1.8 trim:7c8c78 roof:5c6660 | https://ccochousing.org/building/472-gilmour-street/ | 472 Gilmour Street
w478859119 | brick:8c5040 L3 b3.4 w1.4x2 up3:siding-b8727a bal:x.x rail:bars | https://www.districtrealty.com/commercial-for-sale/46-carlyle-avenue-ottawa/ | 46 Carlyle Avenue
w481435528 | brick:b5a68e L2 b3 w1x1.8 trim:cfc8b8 roof:9aa0a4 | https://www.districtrealty.com/commercial-for-sale/245-laurier-ave-east-ottawa/ | 245 Laurier Avenue East
w482248232 | brick:9c5238 L2 b3 w1.3x1.8 trim:d8d0c0 up2:render-c9bda4 roof:5c4c44 | https://www.districtrealty.com/commercial-for-sale/226-argyle-avenue/ | 226 Argyle Avenue
w478631021 | brick:84503f L3 b3 w1.4x1.8 fr:dedcd4 roof:6c5844 | https://www.districtrealty.com/residential-leasing/216-rideau-terrace/ | 216 Rideau Terrace
w31813298 | render:8c8880 L13 b3.2 w2x1.6 fr:3c4044 low2:brick-d8d6d0 bal:..x rail:bars | https://www.districtrealty.com/residential-leasing/335-maclaren-st/ | 335 MacLaren Street
w264391963 | render:d5c4a2 L9 b3.6 w2.4x1.4 fr:dadad6 rc:3e3c3c bal:x. rail:bars | https://www.districtrealty.com/residential-leasing/360-frank-st/ | 360 Frank Street
w480207703 | concrete:a89c90 L8 piers b3 w2x1.7 in:8c7c70 glass:6f8a98 slab:c0b8ac | https://www.districtrealty.com/residential-leasing/411-north-river-rd-terrasses-gabrielle/ | 411 North River Road
w68661180 | concrete:85888c L14 b3.4 w2.2x1.6 fr:dedede | https://www.districtrealty.com/residential-leasing/285-loretta-the-dowsview/ | 285 Loretta Avenue South
w601090809 | brick:6c4440 L14 b3 w2.2x2.2 glass:6c8494 fr:3c4046 bal:..x rail:glass low2:stone-c0b8aa | https://www.condodork.com/en/ottawa/1140-wellington | 1140 Wellington Street West
w236799189 | brick:8a4438 L3 b3 w1.3x1.8 trim:d8d4ca cornice:d8d4ca | https://www.condodork.com/en/ottawa/1140-wellington | 1140 Wellington Street West
w463921215 | stone:cdc8ba L1 b4 w2.6x2 up2:siding-7f8c94 | https://www.condodork.com/en/ottawa/117-murray-st | 117 Murray Street
w474458984 | brick:8e3f3a L4 b4 w2.6x2.2 fr:3a3c40 bal:x. rail:bars up4:panel-c5c8c4 slab:d2d2ce | https://www.condodork.com/en/ottawa/174-glebe | 174 Glebe Avenue
w237733831 | brick:7a5444 L11 piers b3.6 w2.6x2 glass:3f6058 in:3f5a52 bal:.x. rail:glass | https://www.condodork.com/en/ottawa/40-arthur-st | 40 Arthur Street
w480204458 | stone:b8a584 L3 b4 w2.2x1.7 fr:e2e0da | https://www.condodork.com/en/ottawa/blake-boulevard-404-blake-blvd | 404 Blake Boulevard
w264547193 | brick:93785e L10 b3.4 w1.8x1.5 trim:7c6450 bal:..xx rail:panel slab:d5d0c4 | https://www.condodork.com/en/ottawa/burnside-terrace-110-forward-ave | 110 Forward Avenue
w481367371 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095888 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095889 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095891 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095894 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095897 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w600095899 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w1526483898 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w1526483899 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w1526483900 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w1526483901 | brick:4c3f38 L3 b3 w2x2.2 glass:3a4246 fr:2f2c2a bal:.x. rail:glass | https://www.condodork.com/en/ottawa/canal-111-111-echo-dr | 111 Echo Drive
w481366971 | brick:7c4034 L4 b3 w1.5x1.6 fr:d5d0c6 roof:4a4644 | https://www.condodork.com/en/ottawa/canal-view-place-5-frank-st | 5 Frank Street
w1526470394 | stone:c4baa6 L6 b4 w3x2.3 glass:7c9a98 slab:e0ddd4 bal:xx. rail:glass bd1.8 | https://www.condodork.com/en/ottawa/echo-condos-115-echo-dr | 115 Echo Drive
w172677258 | brick:8a4c3c L4 b2.6 w1.1x2.1 trim:cfc6b2 cornice:c9bfa8 low1:stone-a39c8e | https://www.condodork.com/en/ottawa/ecole-guigues-159-murray-st | 159 Murray Street
w264415450 | brick:9a5040 L15 b3.2 w1.6x1.6 fr:d8d6d0 low4:brick-b89668 bal:...x rail:bars slab:d8d4ca | https://www.condodork.com/en/ottawa/falling-waters-131-wurtemburg-st | 131 Wurtemburg Street
w1058395854 | stone:c5bcae L6 b3.8 w2.8x2.4 fr:44484c up5:panel-8c9094 bal:.x. rail:glass g4.2 | https://www.condodork.com/en/ottawa/fifth-and-bank-99-fifth-ave | 99 Fifth Avenue
w292444375 | brick:8c6248 L3 b4.4 w2.4x1.8 trim:cfc6b2 g4 glazed arch | https://www.condodork.com/en/ottawa/glebe-court-108-third-ave | 108 Third Avenue
w618131467 | brick:924c38 L4 b3 w1.4x1.7 fr:e4e2dc trim:cfc8ba up4:panel-9aa09c | https://www.condodork.com/en/ottawa/governors-gate-11-durham-private | 11 Durham Private
w307250529 | siding:b8a898 L3 b4 w1.8x1.6 trim:5f6c58 bal:.x rail:panel | https://www.condodork.com/en/ottawa/hart-av-20-hart-ave | 20 Hart Avenue
w266483015 | brick:8a4236 L17 b3.2 w2x1.9 glass:5a6c78 fr:3a3c40 bal:..x rail:glass ends:brick-94463a g5 glazed | https://www.condodork.com/en/ottawa/hintonburg-connection-rental-apartment-ottawa-175-carruthers-ave | 175 Carruthers Avenue
w315019152 | brick:cdbd9c L3 b2.8 w1.4x1.9 trim:b8ac94 low1:stone-b8b2a4 | https://www.condodork.com/en/ottawa/les-lofts-du-montfort-297-dupuis-st | 297 Dupuis Street
w131639130 | brick:84493a L12 b3 w1.5x1.6 bal:.x.x rail:bars slab:6e4034 low2:brick-7a4438 | https://www.condodork.com/en/ottawa/metropolitan-phase-2-374-cooper-st | 374 Cooper Street
w131639126 | brick:844a3c L8 b3.2 w1.8x1.8 bal:.x.x rail:bars low2:stone-b8aa94 up8:panel-8c9498 | https://www.condodork.com/en/ottawa/the-metropolitan-phase-1-364-cooper-st | 364 Cooper Street
w691505347 | panel:d2d3d0 L22 b3 w1.7x1.9 fr:33363a rc:33363a mask:x.xx | https://www.condodork.com/en/ottawa/nuovo-518-rochester-st | 518 Rochester Street
w620209991 | brick:8b827a L3 b3.6 w2x2.2 fr:2f3234 g4 glazed bal:x.. rail:bars | https://www.condodork.com/en/ottawa/one-seventy-preston-170-preston-st | 170 Preston Street
w480207641 | brick:9a4838 L4 b3.6 w2x1.6 cap:e0e0dc bal:.xx rail:glass | https://www.condodork.com/en/ottawa/rideau-gate-939-river-rd-n | 939 North River Road
w481678269 | stone:dcdad2 L4 b3.4 w2x2 fr:3a3634 up3:siding-9a5c38 bal:.x rail:glass | https://www.condodork.com/en/ottawa/rideau-walk-140-springhurst-ave | 140 Springhurst Avenue
w474372382 | brick:7c5a44 L3 b3.6 w1.8x1.3 in:dcdad4 bal:..x rail:bars | https://www.condodork.com/en/ottawa/rockcliffe-terrace-272-beechwood-ave | 272 Beechwood Avenue
w474372383 | brick:7c5a44 L3 b3.6 w1.8x1.3 in:dcdad4 bal:..x rail:bars | https://www.condodork.com/en/ottawa/270-beechwood-ave | 270 Beechwood Avenue
w161971138 | brick:7c4a3a L3 b3.6 w2.6x2 fr:55604f trim:9c8c78 | https://www.condodork.com/en/ottawa/school-house-lofts-19-melrose-ave | 19 Melrose Avenue
w307235302 | stone:b0a592 L3 b3.4 w1.8x2.2 fr:4a4640 roof:6c4c40 | https://www.condodork.com/en/ottawa/stone-abbey-15-aylmer-ave | 15 Aylmer Avenue
w68665125 | brick:8c4434 L6 b4 w1.4x1.5 bal:x... rail:bars slab:6e382c | https://www.condodork.com/en/ottawa/strathcona-place-555-wilbrod-st | 555 Wilbrod Street
w731204871 | glass:4f5c66 L4 b3.4 w2.8x2.6 grid fr:34383c low2:brick-a04838 bal:..x rail:glass | https://www.condodork.com/en/ottawa/the-queen-elizabeth-1-fifth-ave | 1 Fifth Avenue
w68665253 | brick:d8d0bc L4 b2.8 w1.2x1.9 trim:c5bba2 roof:3a3a3c cornice:5c6058 | https://www.condodork.com/en/ottawa/wallis-house-589-rideau-st | 589 Rideau Street
w742299496 | panel:55595e L6 b4 w2.8x2.2 fr:2f3336 slab:e2e2e0 low1:brick-8a4236 bal:x. rail:glass | https://www.condodork.com/en/ottawa/zibi-kanaal-320-miwate-private | 320 Mìwàte Private
w231384535 | brick:a04c36 L4 b2.8 w1x1.7 lintel fr:d8d4ca cornice:4c3a34 trim:cfc6b4 | https://www.condodork.com/en/ottawa/244-charlotte-st | 244 Charlotte Street
w460432544 | brick:7a5842 L6 bands s1.3 b3 slab:8c6a50 | https://www.condodork.com/en/ottawa/515-st-laurent-blvd | 515 St-Laurent Boulevard
w262867618 | brick:a25a40 L7 b3.6 w1.8x1.7 trim:5f9488 glass:5f8c88 bal:.x. rail:glass | https://www.condodork.com/en/ottawa/540-cambridge-st-s | 540 Cambridge Street South
w478971962 | brick:a07858 L3 b4 w1.2x1.6 fr:2f2c2a | https://www.condodork.com/en/ottawa/259-botanica-private | 259 Botanica Private
w258419343 | brick:8a4638 L4 b4 w1.8x1.8 fr:e2e0d8 up3:stucco-c5b896 bal:.x rail:bars roof:5c5c60 | https://www.condodork.com/en/ottawa/400-mcleod-st | 400 McLeod Street
w1426131178 | glass:8fa4b0 L22 b3 w2.6x2.4 fr:55606a slab:e2e4e4 bal:xxx. rail:glass bd1.6 low2:panel-dcdcd8 g6 glazed | https://www.condodork.com/en/ottawa/70-nicholas-st | 70 Nicholas Street
w1426131179 | glass:8fa4b0 L22 b3 w2.6x2.4 fr:55606a slab:e2e4e4 bal:xxx. rail:glass bd1.6 low2:panel-dcdcd8 g6 glazed | https://www.condodork.com/en/ottawa/70-nicholas-st | 74 Nicholas Street
w1144573700 | glass:6c7c88 L21 piers b1.8 w1.2x2.6 in:5a6a76 | https://www.condodork.com/en/ottawa/180-metcalfe-st | 180-metcalfe
w1076182512 | panel:d2d4d6 L4 b3.6 w1.8x1.8 fr:3a3c44 in:4a4a5c low1:brick-6c6a6c | https://www.condodork.com/en/ottawa/center-park-638-center-st | 638 Center Street
w615315341 | brick:55524f L6 b3 w1.9x2.1 fr:2a2a2a d.35 g4 | https://www.condodork.com/en/ottawa/foundry-12-hamilton-ave-n | 12 Hamilton Avenue North
w172232245 | stone:a59c8c L3 b3.6 w1.7x1.7 trim:c5bdac roof:5a5c5c bal:.x. rail:bars | https://www.condodork.com/en/ottawa/jefferson-hall-130-glebe-ave | 130 Glebe Avenue
w1144573698 | panel:3c3a3a L27 b2.6 w1.7x2.2 fr:2c2c2e glass:7c8c98 bal:x.... rail:glass g6 glazed | https://www.condodork.com/en/ottawa/loop-condo-70-gloucester-st | 70 Gloucester Street
w1144573699 | panel:3c3a3a L27 b2.6 w1.7x2.2 fr:2c2c2e glass:7c8c98 bal:x.... rail:glass g6 glazed | https://www.condodork.com/en/ottawa/loop-condo-70-gloucester-st | 89 Nepean Street
w690791012 | brick:5c4c44 L9 b3.2 w2.4x2.3 glass:6f8a94 fr:34363a low2:stone-c5bba8 slab:d2cdc2 bal:..x rail:glass | https://www.condodork.com/en/ottawa/the-river-terraces-ii-at-greystone-village-530-de-mazenod-ave | 530 Mazenod Avenue
w481816888 | brick:9a4c38 L3 b3 w1.2x1.8 trim:c9c0ae roof:5c5450 | https://www.clvgroup.com/fr/appartements/50-52-maclaren/ | 50 MacLaren Street
w481816916 | brick:9a4c38 L3 b3 w1.2x1.8 trim:c9c0ae roof:5c5450 | https://www.clvgroup.com/fr/appartements/50-52-maclaren/ | 52 MacLaren Street
w481816949 | brick:a5603f L3 b3.8 w2x1.5 fr:6c625a trim:cfc6b4 cap:c9c4b8 low1:render-cfc4ac | https://www.clvgroup.com/fr/appartements/135-rue-maclaren/ | 135 MacLaren Street
w255234682 | brick:b8955f L6 b3.6 w2.6x1.5 fr:c5c5c0 | https://www.clvgroup.com/apartments/255-stewart-street/ | 255 Stewart Street
w55411727 | render:dcd6c8 L12 b3.6 w2.8x1.4 fr:8c8c88 bal:xx. rail:glass slab:cfc8ba ends:render-dedad0 | https://www.clvgroup.com/fr/appartements/173-cooper/ | 173 Cooper Street
w628344309 | brick:d8d2c6 L2 b3 w1.2x1.8 trim:9c8c7c roof:6c5444 | https://www.clvgroup.com/fr/appartements/120-wurtemburg/ | 120 Wurtemburg Street
w257711745 | brick:8c4c3c L4 b3.2 w1.5x1.6 fr:dedcd6 trim:b8a890 | https://www.clvgroup.com/fr/appartements/45-somerset-st-w/ | 45 Somerset Street West
w481816889 | brick:9c4c3a L3 b3 w1.3x1.8 lintel trim:e0dcd2 cornice:e0dcd2 | https://www.clvgroup.com/fr/appartements/46-maclaren/ | 46 MacLaren Street
w482238204 | brick:8c4032 L2 b3 w1.6x1.6 fr:e2dccc trim:ddd5c2 | https://www.clvgroup.com/apartments/233-nepean-street/ | 233 Nepean Street
w482238178 | brick:d8d6d2 L2 b2.6 w1x1.8 arch trim:e4e2de | https://www.clvgroup.com/apartments/227-nepean-street/ | 227 Nepean Street
w237101293 | brick:8a4c3c L2 b3.4 w1.8x1.5 trim:cfc8ba | https://www.clvgroup.com/fr/appartements/288-byron-avenue/ | 288 Byron Avenue
w481375187 | stucco:cfcdc8 L2 b4 w1x1.7 trim:e2e0dc cap:55504c | https://www.clvgroup.com/listings/289-cyr-avenue-ottawa-ontario-k1l-7n6-30439350/ | 289 Cyr Avenue
w478830055 | render:cfc8b8 L2 b4 w3x1.9 fr:2f3840 cornice:3a3c40 low1:panel-2c3c5c | https://www.clvgroup.com/listings/141-rideau-street-ottawa-ontario-k1n-5x4-29305650/ | 141 Rideau Terrace
w578250752 | stone:d0ccc2 L6 b3.8 w2.6x2.2 in:4a4a4e fr:3a3c40 rc:4a4a4e d.5 g4.5 glazed bal:.x. rail:glass | https://www.condodork.com/en/ottawa/129-main-street | The Corners On Main
w167707907 | brick:8f4c38 L5 b3.4 w1.7x1.6 fr:3a3634 trim:7c4434 bal:..x rail:bars | https://www.condodork.com/en/ottawa/somerset-court-215-somerset-st-w | Somerset Court
w368333091 | stucco:c5b98f L3 b4.6 w2.8x2.2 trim:d8d0b4 fr:4a5058 p3x1 | https://www.condodork.com/en/ottawa/the-pullman-coach-flats-509-gladstone-ave | The Pullman
w358282100 | glass:7c8c92 L12 b3 w2.2x2.3 fr:5c6266 rc:9a4438 in:6c7074 bal:..x. rail:glass low3:panel-9a4438 | https://www.condodork.com/en/ottawa/the-vibe-118-holmwood-ave | 125 Marché Way
w460112163 | brick:9a5c44 L5 b3.6 w2x1.8 fr:44403c in:6c5c50 trim:cbb48a bal:.x. rail:glass low1:stone-c5ac80 | https://www.condodork.com/en/ottawa/waterstreet-316-bruyere-st | 316 St. Andrew Street
w937099095 | panel:d2ccc4 L8 b4.2 w3.4x2.4 grid glass:6c7478 fr:4a4844 d.6 g4.5 glazed | https://www.condodork.com/en/ottawa/wellington-west-lofts-16-hamilton-ave-n | 18 Hamilton Avenue North
w255230688 | brick:a2553c L3 b3 w1.2x2 arch trim:7c4434 roof:4c4c50 | https://www.condodork.com/en/ottawa/419-laurier-ave-e | 419-laurier
w571867921 | brick:8a644e L4 b3.8 w1.8x1.6 fr:e0e0dc trim:5f8c80 bal:.x. rail:bars up4:stucco-c5baa4 | https://www.condodork.com/en/ottawa/1-columbus-ave | The Waterbrooke
w789735625 | metal:5c4a3c L21 b1.5 w1.05x2.6 d.15 glass:6f7e88 g8 glazed low2:brick-a8a294 | https://www.condodork.com/en/ottawa/arthaus-20-daly-ave | arthaus
w761353275 | panel:c8ccd0 L28 b1.9 w1.1x1.9 fr:4a5058 glass:6f7f8a rc:33373c mask:xx.xxxx g5 glazed | https://storeys.com/forum-reiif-alma-byward-ottawa/ | Alma, 256 Rideau Street
w1011572423 | panel:dadbd8 L22 grid b2.6 w1.8x2 d.3 fr:4a4e52 ends:panel-4c5052 bal:....x rail:glass g5 glazed | https://renx.ca/trinity-begins-building-its-huge-ottawa-development-pipeline | Rideau and Chapel
w227852624 | siding:8a4c42 L2 b3 w1x1.7 trim:4c5c52 roof:8c867a | c Heritage House, No. 60.JPG | Heritage House, Experimental Farm
w227866904 | glass:a9c2be L1 curtain b1 fr:d8dedc roof:b5c9c8 | c Main Greenhouse Range.JPG | Main greenhouses, Experimental Farm
w768585982 | glass:a9c2be L1 curtain b1 fr:d8dedc roof:b5c9c8 | c Main Greenhouse Range.JPG | Main greenhouses, Experimental Farm
w768585981 | glass:a9c2be L1 curtain b1 fr:d8dedc roof:b5c9c8 | c Main Greenhouse Range.JPG | Main greenhouses, Experimental Farm
w227875833 | siding:7f949a L2 b2.4 w1x1.6 fr:e0e2de roof:50524f | c Building 54 CEF Ottawa.jpg | Building 54, Experimental Farm
w227872947 | brick:9a5038 L2 b2.8 w1.4x1.5 trim:c9c0ac roof:7a7a66 | c Building 75 CEF Ottawa.jpg | Building 75, Experimental Farm
w242709932 | siding:6c3230 L1 b3.6 w1.3x1.7 fr:e4e2da roof:6c6660 | c Carpenters Shop CEF Ottawa.jpg | Carpenters' shop, Experimental Farm
w242708620 | brick:6a3c38 L2 b3 w1.6x1.5 fr:dcdcd8 roof:555c64 | c Arc Biotech Building (No. 34) - 1.jpg | Building 34, Experimental Farm
w68661188 | brick:96765a L3 b3 w1.7x2 fr:d5d0c0 trim:cfc8b6 cornice:cfc8b6 | c William Saunders building, Central Experimental Farm, Ottawa (20140919-IMG 9847).jpg | William Saunders Building
w68999444 | brick:8a5a44 L5 b4.6 w3.4x1.6 p3x1 fr:d0cdc5 | c Ottawa Canada Post Administration B Building damage.jpg | Canada Post building, 720 Heron Road
w171578830 | stone:8c7a66 L2 b4 w2x1.5 trim:d0c8b8 fr:dcd8cc roof:8c5a48 | c Residence Peruvian Ambassador Ottawa, Island Park Drive.jpg | Embassy of Peru
w238904302 | siding:e4e4e0 L2 b2.6 w1x1.6 trim:2c2e30 roof:55565a | c Billings Estate (20170819 100846).jpg | Billings Estate
w238904301 | siding:e4e4e0 L2 b2.8 w1x1.4 trim:2c2e30 roof:55565a | c Billings Estate (20170819 101050).jpg | Billings Estate
w164389398 | siding:e6e6e4 L2 b4.6 w1.1x1.6 trim:4a5c54 roof:4a4c4e | c Defensible Lockmaster’s House.jpg | Defensible lockmaster's house
w153008507 | stucco:c5b69c L1 b4 w3x2.2 g4 glazed | c Parma Ravioli (26268200960).jpg | Parma Ravioli
w174767777 | stucco:d6d4cc L1 b3.4 w1.6x1.6 roof:8a5a52 | c This “heritage” property deteriorates as the new owner awaits the outcome of a development proposal. Among other things, it included a drive-thru beside a busy neighbourhood intersection. (27091090137).jpg | 70 Richmond Road, the old service station
w155034927 | stone:7c756c L2 b3 w1.2x1.5 fr:e4e4e0 roof:4e4e52 | c Beautiful beach stone house on Patricia Ave. (40153275110).jpg | Stone house on Patricia Avenue
w153107005 | brick:7a4038 L2 b2.8 w1.3x1.5 trim:cfc9bc cornice:cfc9bc low1:panel-d0c8b4 g3.6 glazed | c Along Wellington St. West (26143133115).jpg | Wellington Street West
w1232068661 | panel:b9bdc0 L32 bands b3.2 w2.8x1.9 bal:x..x rail:glass slab:d5d7d8 low6:panel-5a5048 glass:8fa2ac | f zYbJuY9DigjQ6ElBddxEvaao | 314 Lett Street
w1254363872 | panel:c9cbcc L25 bands b3.2 w2.6x1.9 bal:xx rail:glass slab:d9dadb low6:brick-a5563a | f 4kHOUU3v7VbyVGEFRaFOdQgq | Azure Westboro, 2070 Scott
w1161110547 | glass:7d9093 L25 bands b3 w2.8x2 bal:xxx rail:glass rc:9fb5b5 slab:c9cccd fr:8f9699 g4.5 | f zyBRTkEx3cxcD9uMGL1OCsMg | Viù II, 199 Laurier (Gatineau)
w251106475 | glass:7d9093 L20 bands b3 w2.8x2 bal:xxx rail:glass rc:9fb5b5 slab:c9cccd fr:8f9699 g4.5 | f 0j6vNXQnhWLFtzhAGR7a5BZA | Viù, 185 Laurier (Gatineau)
w237613098 | brick:a98f72 L17 b3.3 w2x1.5 bal:xx. rail:glass rc:86a39c blank14 ends:concrete-b59a84 | f GSDT46cxOE0s31n3LlMV2QgG | Suites of Somerset, 52 Bayswater
w68657378 | concrete:d8cdb8 L15 bands b3 w2.6x1.6 fr:8a8a86 blank:n.s ends:brick-a5572f | f GT7K1s6DVHSaoMJdHPLHMzdx | Interns' Residence, 751 Parkdale
w738031030 | stone:e2d5c0 L12 punch b3.6 w2.2x2 fr:4a4a4c | f oTL3UdMomvHr7NSWB6lvqWBB | 1451 Wellington Street West
w154350198 | stone:cfc4ae L10 b3.6 w2.6x2 p2x2 fr:2a2a2c | f Un8D5WAVHY5zjFkuTcFrd1EO | 1166 Wellington Street West (its street floors)
w229874195 | concrete:a39c90 L12 b3.3 w1.6x1.4 bal:x.. rail:bars rc:4f5a5c fr:e6e6e6 | f cTH9vcSn5Hw1yKwkzKa9GHW2 | 1041 Wellington Street West
w319953784 | panel:d5d3ce L9 b3.6 w2.2x2 fr:2c3038 up8:panel-4a4e57 low1:stone-b5ada0 bal:..x. rail:glass | f 1EB6wpUGgF4BQVM0P2cTl5jI | The Parkstone, 70 Richmond Road (being built)
w237731519 | stucco:d8c9a4 L7 b3.6 w1.8x1.5 bal:xx rail:bars rc:1c1c1e ends:brick-7a4a38 | f 2yYTNAUFAJavihu8TrbIZBTv | Bayswater Apartments, 57 Bayswater
w55411090 | metal:d9dbdb L6 bands b2 w1.8x1.5 p2x1 fr:4a4a48 ends:buff-a8926c blank13 | f Iwy36czdBHkdNaoF7phpl6Se | Centre d'hébergement, 273 Laurier (Gatineau)
w264407662 | metal:2e2c2b L5 bands b1.5 w1.4x2 in:b39d78 g4.5 glazed | f fIa25DEd7jHmAjAiygnRu297 | 191 Promenade du Portage
w1583709640 | brick:9b5a44 L6 b3.8 w2.4x2.1 p3x1 fr:1f2023 up6:panel-4c5249 bal:..x.. rail:glass | f BUwtlN4xUg2BHwqkHH6nep4V | 56 Bayswater
w897311668 | stone:cdb98f L6 b3.4 w2x1.8 p2x2 fr:3a3c3f up5:panel-d9dbdb bal:...x rail:glass | f nmIRq1ALGTozpp8vUo8IYzhz | Element, 400 Kirkwood
w238121076 | stucco:d4d7d9 L6 b3.4 w1.2x1.4 bal:..x rail:panel rc:5f6467 | f rTeXlvIAwgwAqPw5fluHh26N | 1 Hamilton Avenue North
w694003097 | brick:ded9d0 L4 b4 w2.6x2 p3x2 fr:2a2b2e up4:panel-3a3c40 bal:...x rail:bars | f UzHqaoiJct8hqKrIyWlpFuee | Kensington Lofts, 99 Pinhey
w272849967 | buff:9a7f58 L4 b2.8 w1.6x1.9 cornice:6b5a42 low1:panel-3b2c28 glazed | f 2rb6OdDm7UopUm0lhRHKO2H4 | 244 Queen
w68657455 | buff:9c876a L2 plain low1:panel-d9d6cd g3.6 | f B31TUDbnv5c0LybeytRrU8wJ | Personnel Records Centre, 161 Goldenrod
w128443376 | metal:93b39f L3 plain low1:brick-8a3f33 ends:brick-8a3f33 g5 columns | f nGEGF3ADd9S9oF4SpP4A3H09 | École secondaire Saint-Joseph, Hull
w227865969 | brick:8a3a33 L3 b3.8 w1.6x2.3 p2x1 fr:c9c6bc trim:b5a58e cornice:2c3a36 | f z16CN89o7RqXRAou6h899nVQ | red-brick block of three floors
w68657607 | buff:a07b4e L3 bands b3.2 w2.9x2.1 p3x2 fr:d9d7d0 | f 18v8Uoz7SuTral8Hz1jhbdan | school, 250 Holland
w380698602 | stone:cbb893 L2 plain up2:brick-94755a | f N4IlMWpGJr8kEwEDUjenNVCr | Hinchey transformer station, 172 Carruthers
w1267506027 | brick:cfcabf L4 b3.4 w1.8x1.8 fr:26282b bal:..x rail:bars rc:b5672f in:3c4047 | f vBnTpuitPhFk18MtfuiHMtyB | 177 Armstrong
w167816797 | stone:a9a69d L3 b3.2 w1.2x1.9 fr:e8e6e0 trim:bdb9ae roof:b9bfc4 | f a7mrVCdDmsPTZqU4Ojn4XHXZ | the convent, 143 St. Patrick
w454309045 | brick:a9553c L3 b2.6 w1.2x1.9 fr:e0ddd4 roof:3a3b3e low1:panel-7fb5a4 glazed g4 | f QcFVQeDtXIIkoF3B947QtAmL | York Street front of 39 Clarence
w454071477 | brick:a04a3a L3 b3 w1.2x2 arch fr:e0ddd4 roof:6d7174 low1:panel-2f3a44 glazed g4 | f LERaZqEX6cSHfWEz7B6UwWCC | 27 York
w454071478 | brick:a9553c L3 b2.6 w1.2x1.9 fr:e0ddd4 roof:3a3b3e low1:panel-7fb5a4 glazed g4 | f EtYUtWpYVWrPgaHUrtKirzbO | 25 York
r3108458 | stone:8a8273 L3 b3.4 w1.1x2 fr:6a2f2c trim:6a2f2c roof:5e666e | f U7eQapo4P9o1eCORAPU7O0Qp | the Sisters of the Visitation's convent, 114 Richmond Road
w161268610 | brick:6d3d30 L3 b4 w2.6x2.2 p3x2 fr:e4e2da trim:c2b69f cornice:c2b69f | f ye6NJkP7FQe36MRjx25JDnr7 | Devonshire school, 100 Breezehill North
w739626290 | brick:7d362a L4 b3.4 w2x1.9 fr:6f93b5 bal:xx. rail:glass ends:panel-4a4543 | f VWSMmnGmrLkeZmp2okpqr1bm | 177 Carruthers
w167692075 | stone:8d8a83 L3 b4.5 w2.6x1.6 fr:1c1c1e up3:panel-cbb59a | f gZ250eOorf3183yrwQktX0OG | York Street Spa, 11 York
w316137329 | brick:8d352e L3 b2.2 w1.2x2.1 arch trim:b9584c cornice:9a3a32 low1:panel-2a3c48 g4.4 glazed | f ZOAcCXgMKgx6eWMSmwKopj4E | red brick with arched windows, William Street
w477371940 | brick:a04a2f L3 b3 w1.3x2 fr:3a4a3c trim:8c8475 roof:4e5258 porch | f HodWZKJesnPBBvZHsQOZC92X | brick house with a round tower
w234911879 | glass:5f8f96 L3 curtain b1.6 w1.5x3.4 fr:e6e8ea | f oHMqVE3DupRtmQBzLZcwrP9O | 50 Sussex
w107602613 | brick:7f4234 L2 b3 w1.6x1.4 fr:3f6a5c | f emqee3npkxsqnJL4fb7HEpUT | Hintonburg Community Centre, 1064 Wellington West
w441861890 | brick:9a4529 L3 b3.8 w1.4x1.8 lintel fr:e6dfcc trim:d8ccae cornice:d8ccae porch | f OMfZ6RJQcYMbZdIJ6WxYhQg2 | 31 Fairmont
w128443373 | brick:7d3630 L3 b3 w1.3x2 fr:e8e8e4 trim:d9d6cc cornice:dedcd4 low1:brick-7d3630 glazed g4 | f u5FRyBQ0Q0VaUu4gHEHzMUvO | Maison du tourisme, 103 Laurier (Gatineau)
w128240574 | stone:b7b4ac L3 b4.2 w1.3x1.5 fr:d9d9d6 | f KgdYflOFAU9PpZAx28pKKTpH | Embassy of Saudi Arabia, 201 Sussex
w167692069 | brick:9b4c33 L3 b3.6 w1.5x2 in:1d1d1f fr:1d1d1f low1:stone-cfc9bd cap:1d1d1f | f FEvDDd8k82hELZbXJBii81Ic | Embassy of the Philippines, 30 Murray
w231226746 | panel:e8ebef L2 b8 w5x2.2 fr:cfd5da | f aG9ZI3GG5CtFBuS9GDuXlA4Q | Delegation of the Ismaili Imamat, 199 Sussex
w452937094 | brick:84503c L3 b3 w2x1.8 p2x1 fr:3c5240 low1:panel-4a2c24 glazed g4 | f HNXhpnsW6iigeimrA6urIo3D | 71 William
w456963430 | brick:a8492f L3 b3 w1.3x2.1 fr:7a8074 cornice:6b5a48 roof:4a423c porch | f bFfTcd9RY5AHXTGiCJWt81UH | 174 St. Patrick
w68657487 | buff:b8a27c L2 bands b3 w2.6x1.6 fr:d6d2c6 | f fYgBq5YEEGsaKFCLmvSCI6wa | Canadian Bank Note, 145 Richmond Road
w161449632 | brick:7c4030 L3 b3 w1.1x1.6 fr:d8d2c4 roof:55585a | f MfRQOn7BXaZ7w2gB8w0LfGKy | 1284 Wellington Street West
w313041865 | brick:9a4d33 L3 b3.2 w1.7x1.6 fr:2a2220 trim:b58a5e | f O6XBiBdrrIoegkKAdNbjH0XL | 903 Carling
w307095141 | brick:94402f L1 plain cornice:2f5f95 | f ddBqKH5eBAi4KA0dasznYNpj | Orpheus Musical Theatre, 17 Fairmont
w380490936 | brick:8f4238 L3 b3.2 w2x1.4 fr:e8e8e6 bal:x.. rail:bars rc:3a3a3a | f Kru3hiP3CLd8Z9vZkueolpjF | 76 Hinton North
w385064076 | stucco:e2e0db L3 b4 w2.4x.9 fr:2b2b2b ends:brick-9a6a42 | f 9yhVFZjY7OAVRURAsjJVjCN8 | Riverton Park Apartments, 65 Burnside
w575155503 | panel:d6cbbb L3 b3 w1.8x1.5 fr:2a2b2e low1:brick-4a4d50 ends:brick-6b6e70 | f Luk9u0M1XgHlzPocOgBaaCDV | 173 Armstrong
w575155504 | panel:d6cbbb L3 b3 w1.8x1.5 fr:2a2b2e low1:brick-4a4d50 ends:brick-6b6e70 | f rp1cteAgCPejhmhs2cIgAQmI | 175 Armstrong
w382915239 | stucco:b3aa9d L3 b3.6 w1.3x2.2 fr:efefec trim:7e766c roof:3a3533 | f 1s2OihxcX00FLo7X4JNluATt | 241 Laurier (Gatineau)
w459082231 | brick:9c3c34 L3 b3 w1.2x2.2 arch fr:e6e6e2 cornice:d3cfc4 porch | f o2qj0eAf9An9OEBx8lNHJ1Vv | red-brick corner house of three floors
w252962905 | brick:9b5a42 L2 plain trim:2a2724 cornice:2a2724 low1:panel-2b2826 glazed roof:6a625c | f FJeW4B3EINAf0EvlnmTLePz0 | brick shop building with dark trim
w452937091 | brick:8f3f2c L3 b3 w1.3x1.9 fr:33463a low1:brick-8f3f2c glazed g4 | f fL0vX5hMorQS8KxL6GpZr0tx | 78 George
w458600994 | stone:a89f90 L3 b3 w1.2x1.8 fr:6a655c trim:c3bbab roof:c0283c | f vx4RZ4sCMDIcECSv1ufWR0Uz | 125 Bruyère
w155286389 | stucco:d6d2b0 L2 b4.5 w2.2x1.3 fr:e9e9e6 low1:brick-6a3c34 glazed g4.4 | f gFsAQzHGehxPBjImAJPHQy5k | 1350 Wellington Street West
w155286523 | stucco:8f887c L2 b2.6 w1.5x1.5 fr:e4e4e0 porch | f WHwkLRqySK2iKopLERdsYixe | 1354 Wellington Street West
w155519107 | brick:9c4a2c L2 b3 w1.3x2 fr:2f2a2a trim:b9793f cap:4a3a34 | f 8yiQA5hUC2qcPZCYOmASofPy | 193 Richmond Road
w229927586 | stone:a9a193 L2 b3.4 w1.5x1.4 fr:e4e2dc roof:7a5a48 | f qBjTprUsw1dfEm4ZE2Tmg9ao | 480 Island Park Drive
w386426599 | brick:7b5a40 L2 b3 w1.3x1.5 fr:e6e2da roof:5e3a30 porch | f rdDKdFs602B6yMMn8KDgs8b0 | 372 Piccadilly North
w478970311 | stucco:cfcbbf L3 b3 w2.4x1.8 fr:26272a bal:x. rail:glass ends:metal-34363b | f I0e9V1iZvqAU0IHHAcDyimre | 366 Winona
w232490084 | brick:93443a L1 b4 w1.6x4 p2x4 trim:cfccc2 | f eILO9JXRcqsevnkB1WMErqbS | the old substation, 340 Holland
w674586863 | metal:c2512f L2 b5 w1x.8 | f k7hQufVWhhOFVRgCUMKlgRIV | orange metal building behind Wellington Street West
w68661104 | brick:b3a58c L1 b6 w3x1.6 cap:8a8c8a | f HvlsVhCnpO7xKNuJ2KONL7Vw | low beige workshops
w171648950 | brick:c0714a L2 b3 w1.1x2 arch fr:ece8dc trim:ded6c2 roof:8a7a6a porch | f Pc5bOg9HXxcDgJleSSlKWv42 | Abbeyfield House, 425 Parkdale
w236476397 | brick:6e4636 L2 b3.6 w2.4x2 fr:e8e8e4 trim:b9b1a2 low1:panel-1f1f20 glazed g4.2 | f AJQSrtSmjjSjL2JgEy7MjCPM | 1255 Wellington Street West
w237956068 | brick:8a4c38 L2 b2.6 w1.5x1.9 fr:9a2c30 trim:b3a48c cornice:b3a48c | f r0guyA4ZfDgh4Q4orPnvVxNQ | the old fire station, 424 Parkdale
w381169724 | stone:77746c L3 b3.6 w1.1x1.9 fr:d7d7d2 roof:a3acb0 | f atvrICrELC4q82HG9NwX4DHH | Magee House, 1119 Wellington Street West
w441865440 | stone:a8a39b L2 b2.4 w.7x1.9 roof:6f7276 | f XMt3QSYLbCubYgtbgwBuwye5 | 111 Breezehill North
w460449454 | panel:222224 L2 b4 w2x1.2 glazed g4 | f tHvrWcTkgqxwLscFtsomp57z | Santini Gallery, 422 1/2 Preston
w330554301 | brick:a04830 L2 b3.6 w1.3x1.6 fr:33423a roof:4a4a4c | f JbdWllmdL27To9p70y39XMFb | 3 Kent (Gatineau)
w128240048 | concrete:c9c6be L2 b5 w4.6x2.2 p4x2 fr:1f2022 cap:3a3a3a | f r3owHRgMUo4AeGVAmp9ja3wx | 60 Boteler
w294778074 | brick:7c362d L2 b3.2 w1.5x2.2 arch fr:e4e2dc cornice:c9c3b6 low1:stone-b3a690 glazed g4.4 | f MbvI9JAjAxRBEnG4I74SnOFV | 251 Dalhousie
w295422565 | stone:8e8680 L3 b4.4 w3.4x1.6 p4x2 fr:e3ddcb trim:e3ddcb roof:86b59d | f kV6n8LtgxNR9LARpc82lXDTR | 260 St. Patrick
w453416078 | stucco:cdc8ba L2 b2.4 w1x1.6 fr:7a4c30 trim:8a5a3a roof:55504a | f DHBGSbyyvvyJaGpkOO1PHk0A | 305 St. Patrick
w454069412 | brick:b0623f L2 b2.6 w1.2x2 arch fr:33353a trim:2c3036 cornice:26282c | f ZVWem8MU1O2n96qX2TtE9OIT | 129 York
w456963667 | siding:e2e0d8 L2 b2.2 w1.4x1.7 fr:f0f0ec roof:45474a porch | f W2MQoyLA8NHynFApBtHeRkFw | 166 St. Patrick
w584077719 | siding:e2d9a8 L2 b2.6 w1x1.7 fr:eeeadc roof:3a3c40 | f w43YH21AOMPXYi56SOibiT0G | 123 Dalhousie
w619344285 | brick:9a4434 L2 b2.8 w1.2x2 fr:e4e4e0 trim:2a2c2f roof:33353a porch | f NOxibxNWp0rVKXfXP3p8qYpg | 121 York
w68657504 | buff:b48a54 L2 b5 w3.4x1.4 p4x1 cap:4a5a68 | f eDFRxSbo4Dc7IFsR6vytKyMh | 175 Richmond Road
w152128866 | panel:cfcfc8 L1 plain cornice:565a58 | f vTI0D8pX7PRsPXTF8aoAFyIm | the supermarket at 345 Carleton Avenue
w155286901 | siding:555a62 L2 b3 w1.8x1.6 fr:dcdedc roof:3c3f45 porch | f KBH1ot9d5UkHAlhFIxVa9uJB | 1391 Wellington Street West
w155286938 | brick:9a3e30 L2 b3 w1.4x1.5 roof:3a3a3e glazed g3.6 | f gCKnuQbXB3ovRawZper9xMqG | 1385 Wellington Street West
w153007076 | stucco:d2ccbd L2 b4.5 w2.2x1.6 glazed g4 | f gyAol1jtrBFowNgcSWAL4IMq | 1343 Wellington Street West
w236476514 | brick:6e3029 L2 b4.6 w2.6x1.5 p3x1 fr:efeee9 trim:e6e1d3 roof:3d3a3c | f 2GaKz9ViXaoIxttPsGTmqOGn | 1276 Wellington Street West
w238121407 | brick:a04e36 L2 b3 w1.5x1.4 fr:3d3a40 roof:5c5660 porch | f TBSqI7qDGHKisifFL6CKnjJb | 166 Huron North
w68586772 | stucco:cdbd9e L1 plain cap:7d8588 | f 7JaB6z3yvuMXySavq79PDH8Q | Billings Bridge shopping centre, 2277 Riverside
w153234055 | stucco:d8cba8 L2 b3.4 w1.7x1.4 fr:4a4a4c low1:concrete-b8b2a4 glazed g4 | f yyTKeATMoyeVYyVf5JWnIlMf | 1247 Wellington Street West
w380482020 | siding:6e4a3a L2 b5 w4.4x2.6 p3x1 fr:2a2a2b glazed g4 | f K3SbVl2Jq8DsBArySMcQD1WO | 18 Holland
w303677865 | stone:6b6157 L2 b3 w1.8x1.4 fr:e8e8e4 up2:siding-e6e6e0 roof:3c3e44 | f xpANhMoUK772QJLHxNNC1TII | 73 Laurier (Gatineau)
w477886771 | stucco:e2e0da L2 b3 w1.2x1.3 fr:e8e8e4 roof:3e3431 | f I7COV5NBJvq9GxdnRkMvMxJ2 | 257 Laurier (Gatineau)
w477886852 | stucco:d5cbb4 L2 b2.6 w1.1x1.9 fr:5a3a36 trim:5a3a36 roof:4c3c38 porch | f uuOWeRhEoExMNNAGJYn2mxpK | 77 Laurier (Gatineau)
w262901796 | buff:bd9b63 L2 b3.4 w1.9x2.1 fr:e4e2da low1:panel-4a2230 glazed g4 | f MeVJpsHMclWgE1PSac54XKyM | yellow-brick shops in the ByWard Market
w294778071 | brick:6a3c30 L2 b3 w1.1x1.9 fr:3a3a3a trim:c14a3c cornice:c14a3c porch | f 7bFy7lH4JcCyxELibWvcXiYe | 175 Dalhousie
w459469009 | brick:a85a3a L2 b2.4 w1x1.9 fr:26282b trim:bd9a62 roof:4a4a4e | f eEiGDKYa4gPnSRkinARAL7jp | 127 York
w640560911 | siding:d9d4c2 L1 b4 w2.4x1.6 fr:1c1c1c | f aoSi3DcNN0ENhbbv28HKfHbF | 330 Cumberland
w236320174 | brick:bdb8ae L2 b4.5 w3.6x3 p4x3 fr:1f2022 glazed g4 | f qi3u1T6jGWp4RkWv5PQIqTBS | 270 Richmond Road
w309857093 | buff:b79c74 L1 b4 w2.6x2.4 fr:4a6a58 cornice:9a7a58 | f Wr10RqV4uHEUs36qIH2OLxhD | 222 Richmond Road
w1436272971 | stucco:e4e4e2 L1 b4.5 w2.6x2.4 fr:2a2a2a | f V4uJojWwN3DgyKCM1Mvg2ebk | low white restaurant behind Richmond Road
w167834835 | brick:6a3a30 L2 b3 w1.1x1.5 fr:e2e2de low1:brick-6a3a30 glazed g3.6 | f I20letxWxX4vIiFWFRioGUkU | 60 Harmer North
w241187698 | brick:a05a38 L1 b4 w2x1.6 fr:3a3c40 roof:3a3c40 | f TWnBP7A5XZLYj5O10vdDods0 | 111 Sherwood
w68661166 | brick:9a4a38 L1 b5 w3.6x1 fr:4a4c4c | f vosJ7XtX1AbfYQtUk5Me0E9X | Canadian Bank Note, 975 Gladstone
w84072609 | brick:8e4c3a L2 plain | f IcpkP3tWra7Df5zZtfokwTpd | red-brick entrance between two apartment buildings
w155029015 | brick:6a4036 L2 b3 w1.8x1.8 p3x2 fr:232325 low1:brick-6a4036 glazed g3.8 | f cgSk0NrDAH6UyjqK7SbjuU7R | 157 Huron North
w237315380 | siding:9aa88a L2 b2.4 w1.1x1.8 fr:efefea trim:e6dfae roof:5a5c5e | f XvE1KMvG5fk5w30BMwHAIoQS | 77 Holland
w252465377 | brick:8c6a4a L2 b4.4 w3.6x1.6 p2x2 fr:5a564c low1:buff-b39a64 glazed g4 | f bACU39h5ZBd4PdwRv9cPKkDp | 1226 Wellington Street West
w252507132 | brick:7d3c30 L2 b3 w1.1x1.7 fr:e8e8e4 low1:brick-7d3c30 glazed g3.6 | f 0LNO03HvauHCyrUziqb1szqU | The Merry Dairy, 102 Fairmont
w380483454 | siding:cdb98e L2 b2.8 w1.2x1.4 fr:efefe9 roof:4a505c porch | f u3KmHiRrZBLV2O8OX2EVNsvc | 78 Holland
w380490932 | brick:a5705c L2 b3.4 w2.4x1.8 fr:1d1f22 | f jwxAjWrIJeMOwuQ4mZ52ZVFz | 260 Armstrong
w1372703545 | panel:d3d4d3 L6 b3 w1.4x2 fr:2a2e34 in:dcb887 low1:panel-4a4c4e | f mDcj4XrTaT7BGkelpDmwmrLZ | new apartments, number 171
w183036327 | brick:9a4634 L2 b3 w1.2x1.9 arch fr:2a2c2a low1:panel-1f1f20 glazed g4 | f WgPhwo1QDGGd6Lo5s1hCvtXw | 9 Aubry (Gatineau)
w315256103 | brick:5c4432 L2 b3.4 w1.2x1.8 fr:eeeeea trim:e6e4dc cornice:e6e4dc | f FKClbdYqWQNcsv46a58SmEnU | brick house with a white cornice, Laurier (Gatineau)
w459083562 | brick:8a4334 L2 b3 w1.2x1.9 fr:eaeae6 porch | f 9ciXMBH7toOdpWYTG7hp3DID | 59 Laval (Gatineau)
w294778070 | buff:a3947c L2 b3 w2x1.6 fr:6a4a38 in:7a5440 | f 7dRQvHvp2tTU02Uio3L3IndJ | two-storey office at Dalhousie
w379230658 | stucco:d0c052 L2 b2.4 w1x1.5 fr:f0f0ec trim:f0f0ec roof:6a6a6a | f UgyGDx0s0uZtTVgEIjdU4mkR | 157 York
w581627353 | stucco:d0c052 L2 b2.4 w1x1.5 fr:f0f0ec trim:f0f0ec roof:6a6a6a | f YRCEdwpmmEJGAc8Q71Hem667 | 159 York
w581627354 | stucco:d0c052 L2 b2.4 w1x1.5 fr:f0f0ec trim:f0f0ec roof:6a6a6a | f gBsUhWniveEzDRsqFeMb7f52 | 161 York
w581627355 | stucco:d0c052 L2 b2.4 w1x1.5 fr:f0f0ec trim:f0f0ec roof:6a6a6a | f Z52XPIG5FLEwV405wtWHjrjB | 153 York
w459470564 | panel:dcd8cc L2 b4 w3x2.4 fr:2a2a2c low1:panel-dcd8cc glazed g4 ends:brick-9a8478 | f 6gCwk5igwDEPJoR5RtDzgwxk | 34 Clarence
w485437735 | brick:e6e5e0 L2 b2.6 w1.1x1.9 fr:2a2a2c trim:2a2a2c cornice:232326 | f yupMPt6ihgYouHWQCYDMu5Xj | 308 Cumberland
w584078059 | brick:e6e5e0 L2 b2.6 w1.1x1.9 fr:2a2a2c trim:2a2a2c cornice:232326 | f yupMPt6ihgYouHWQCYDMu5Xj | 310 Cumberland
w155034928 | siding:cfc9b8 L2 b4 w2x1.2 low1:brick-c9bfa8 glazed g3.6 | f 93HgEm5rYxZjjR7EqWk8nnMp | 81 Richmond Road
w155285169 | brick:8a3f33 L2 b4 w2x1.4 fr:eef0f0 trim:7a8a98 roof:5a5c62 | f zDotb2iaQsHAr6mCWlII96B1 | 1400 Wellington Street West
w155425178 | brick:7a4434 L2 b3 w1.6x1.4 up2:siding-d2cdbf roof:4a4c50 porch | f vKLEPFyiH5MyzB6slrf8LDDq | 181 Richmond Road
w155986812 | stucco:b7aba0 L1 b6 w3.6x3 fr:2c3a3c trim:c9c1b2 | f jTVUyjFDbh1LSDvpXNRTWjgT | 205 Richmond Road
w155986813 | stucco:b7aba0 L1 b6 w3.6x3 fr:2c3a3c trim:c9c1b2 | f 7qKnb8clfgrGOWcJiJ2RDarf | 108 Richmond Road
w236320237 | stone:8f8c86 L2 b4.6 w1.2x1.7 fr:2a2a30 trim:2a2a30 roof:a9b5c2 | f hl3XInuEfm3kPDnxIg2Rckzt | Aylen-Heney House, 150 Richmond Road
w787268391 | siding:2c2c2c L1 b2.4 w1.4x1.4 fr:b33a2c | f 6gKJYwUw7d1rwCjKK0qY2Fqv | The Corner, by 181 Richmond Road
w153007782 | brick:7c4434 L1 b4 w3x2.2 cornice:e3c533 glazed | f DfVlDrDDERRoCEBcbDN7oN52 | 1317 Wellington Street West
w386102600 | siding:4a4d55 L4 b3 w1.9x1.8 fr:202226 bal:x.x rail:glass | f IaS8RSyF7JrNBiG4EvrtTYIm | 157 Holland
w68657618 | brick:a5532f L1 b5 w2.6x2.6 cap:6a5a4a | f KCbzNBd9Nf2IoRC7NSRbxtTa | Postal Station C, 409 Parkdale
w68661043 | brick:e6e5e1 L1 b4 w2x1.7 p3x2 fr:2a2a2c cornice:4a4c4e | f 3DQsvToar2NflYENgFuljaLK | 131 Loretta North
w68661129 | brick:9d8e78 L1 b5 w3.6x2.2 glazed | f GuFawnUUQ93kMeehFCBjD1bL | Gladstone Centre
w153024570 | siding:d8d8d4 L1 b3 w2.8x2.6 cornice:3a6fae glazed g4 | f g1wIeeKGBE438ZsSuINORPV2 | 1273 Wellington Street West
w155195580 | buff:a98a5a L1 b3 w2.4x1.8 fr:2b2b2d roof:3b3e46 | f j0Tdkyli860IeqWmAuWUmLY3 | restaurant on Wellington Street West
w237315360 | siding:7c5238 L2 b2.6 w1.1x1.7 fr:ececea roof:55585c | f qPrJlfpxmlg44r2JAAeVLQaz | 93 Holland
w244431685 | brick:bdb6a8 L1 b5 w3.6x3 fr:2c5c9a | f zhWP2pbOcEcauCcqh2qCIA1A | 1150 Gladstone
w384131243 | brick:e4e4e2 L3 b3 w1.5x1.9 fr:26262a bal:x. rail:glass ends:panel-2a2b2e | f 6PJbL5to3g3pqV2Js6HgzAOW | 72 Armstrong
w674577094 | metal:a9aeb2 L1 b7 w4.6x4 p3x3 fr:2a2a2c in:4a3a36 | f j3d0pRRucsWTZFNfjg8GQ5FM | 73 Breezehill North
w1504087596 | metal:2c3d58 L4 b4 w1.6x1.8 fr:20242a low1:metal-8c939b | f AQF8TkipS9MuRBwgJmeMy87p | 52 Garland
w456966050 | siding:e6e6e2 L1 b2.6 w1.1x1.5 fr:b06a2c roof:8e979c | f CkwMjor5xLLFmKJTcxYhGrzl | Rochon House, 138 St. Patrick
w68657451 | stucco:b9a996 L1 b6 w3.6x2.4 trim:c9c1b2 | f PQFop971MsHw2Jyu0mZI0hRc | 205 Richmond Road, long building
w153104004 | brick:5a4a40 L1 b4 w2.8x2 cornice:8a8d90 glazed | f lZs2nRPzGvMfyU2hGr1F5QxE | 256 Richmond Road
w478970317 | brick:a9583a L3 b3 w1.7x1.9 fr:222326 up3:metal-54585e bal:x.x rail:bars | f BCfgQpM4xeNDMlLRCZ7YYduS | 370 Athlone
w1213165314 | brick:4a4245 L4 b3.4 w1.8x2 fr:1f2023 bal:..x rail:glass low1:panel-3a3530 glazed | f YD8B228b8WupIXzT86JgfZyH | The Livmore Westboro Village, 300 McRae
w153024872 | brick:9a4632 L1 b4 w3.2x2.4 glazed g4 | f DhJfs9gYoF0d5unHFQeYGuHM | 1275 Wellington Street West
w154808143 | brick:e6e6e6 L1 b3 w2.7x2.6 fr:2a2c2c cornice:2f9a3c glazed | f bmLGnUk8sPvpuNlO6Be39cRz | 1236 Wellington Street West
w167837249 | stucco:e2e2de L1 b5 w3x2.4 fr:4a4a4a | f ky61Jaano67mayYiSWEFj5i6 | 65B Holland
w237120174 | brick:63382e L1 b4.6 w3.8x2 fr:26282c | f UgXu7aXRefLPV8tchlgS6wV8 | 29 Bayswater
w238117483 | brick:4a3a34 L1 b4 w3x2.2 cornice:c02c3a glazed | f Z9oKI8uLRBJJDKa9mk6gIU7C | 255 Parkdale
w238121191 | brick:7c4736 L1 b8 w1x2 fr:232323 | f g0czgJH8AQ9M8KNZg4UYjA7x | 1546 Scott
w549260018 | brick:c9c4b4 L1 b4 w1.8x1.2 fr:3a3c3c | f qDtWCHUtrT5qNksGCbxhvPji | 129 Loretta North
w234911878 | stone:a39684 L1 b5 w1.2x.9 fr:2a2a2a cornice:4a403a | f aCzNRfYXNlJjv8bSK5b5MlL8 | Rideau Falls power station, 1 John
w153009883 | panel:b7a882 L1 b5 w3.4x2.8 fr:7a7a78 | f PdH9QkhoAcoPWFKuRn6uWq0y | 369 Island Park Drive
w153026075 | brick:e2e0da L1 b4.4 w3.4x2.6 p4x3 fr:4a4a4a cornice:c9c9c5 | f XZQzYOGhF2cEio5lOxqLQ4lS | 77 Richmond Road
w155196114 | metal:b3a88a L1 b5 w3.4x2.8 fr:33343a cornice:3c3d40 | f gl4i5ONABf9AmRvwtgGOiUlm | 1380 Wellington Street West
w155293900 | concrete:a89f8e L1 b3.6 w2.8x1.8 p3x3 fr:cfd6da cornice:55595f | f 8X2reAZ5E76grvmvKWLOBNyL | 1440 Wellington Street West
w133893353 | brick:6a4a3c L1 b4 w3x2.2 glazed | f ixd97aP5BCBxe1AHcW5BOEFF | row of shops with brown brick
w153008604 | panel:35373a L1 b4 w3.4x2.4 glazed | f CsmtZwRBw9JzJEVhhvFjVGoc | 1310 Wellington Street West
w397540027 | stucco:c3b79a L1 b4 w3x2.2 fr:3a3a3a | f VW1pH0GSgQ68aDCB3MFtPPyf | 899 Carling
w171964060 | stucco:28573c L1 b4 w3.4x2.4 fr:c9ccc8 glazed | f Q7dTrNF6HWMVaLQmxLP6QarH | 1050 Somerset Street West
w174769203 | panel:4a4b50 L1 b4 w3x2.4 fr:b5303a glazed | f 1vdt1R4NCeKUAc29fM8TKHwx | 1096 Wellington Street West
w238117647 | stucco:e4e6e8 L1 b4 w3x2 cornice:232c48 | f RSDsVq0ET0AN10hH9mCdgM9z | 1480 Scott
w252507130 | brick:8a6a54 L1 b4 w3x2.2 cornice:5f86a8 roof:5f86a8 | f 4m8wBrPYTSwHVJ0wGvNoqj2S | 1112 Gladstone
w465221463 | stucco:dedcd6 L1 b4 w3.4x2.2 glazed | f hqhFZkwmHRH3QDucZ03ASks5 | 1013 Wellington Street West
w167692074 | siding:6a5d4e L1 b3.4 w2x1.8 cornice:8d9396 | f NqCCaMZwIHdKDMRnOPkaS7ZV | 34 Murray
w255396635 | siding:8a8c8c L1 b3 w2.6x2.2 fr:232323 low1:panel-2b2c2e glazed roof:3a3230 | f 5eXHbG7jGU1ReBPE4ObC7jGl | 190 Dalhousie
w1248962235 | panel:e6e3dc L2 b2.2 w1.6x2 fr:3a4248 | f X09t5EyuyK2HI1Gz5CDBZ5tP | British High Commission, 140 Sussex
w231835267 | siding:6a2c2c L1 b3 w1.6x1.4 cornice:2a2a2a | f XO6teQ0TlqSyIM2FKmc1w6B2 | 991 Wellington Street West
w128572067 | siding:c9b98e L1 plain roof:7c7468 | f WlL1KYX3rhIPYz32M7c9GFCv | park pavilion with a metal roof
w1144573701 | brick:6a5546 L27 b2.7 w1.7x2 fr:3a3634 low6:brick-b58f5c trim:cfc0a0 | https://www.condodork.com/en/ottawa/180-metcalfe-st | 180 Metcalfe Street, after the architects' drawing
w1335967351 | brick:45464b L17 b3.3 w1.8x1.8 bal:.xx. rail:bars slab:b9bcc0 fr:d5d8da low3:panel-dedfe0 | https://allthingshome.ca/?p=32417 | The Clemow, 275 Carling
w1056537122 | brick:a5503f L9 b3.6 w2.4x2 fr:26272a bal:..x rail:bars | https://www.rew.ca/rentals/6290352/36-robinson-avenue-ottawa-on | Recital, 36 Robinson
w975128320 | panel:cfcdc6 L6 b3.5 w1.5x1.5 fr:2a2a2c low2:brick-8b5a50 | https://glebeannex.ca/archives/3428 | John Howard Society, 289 Carling
w1206600094 | brick:a0492f L6 b3.5 w2x2 fr:26272a up6:panel-2d3036 | https://www.csv.ca/residential-market/project-three-sng7y-xrge2 | The Posthouse, 377 Winona
w1594180065 | stone:b9b0a2 L22 b3 w1.6x2 bal:..x rail:glass fr:2b2c2e low5:brick-7d5a45 | https://bpa.ca/projects/126-york-street-hotel-and-apartments/ | behind the Major building, 126 York, after the drawing
w714846766 | glass:5f8790 L7 bands b3 fr:c9cbc8 low3:panel-c4c5c0 g4.5 glazed | https://groupeheafey.com/actifs/ | An office of blue-green glass bands over three light grey storeys, 60 rue Laval
w1245392339 | panel:3b3d40 L13 grid b3.4 bal:.x.x rail:glass g4.5 glazed low1:brick-8d4a38 | https://groupeheafey.com/actifs/ | Dark grey panels and glass over a brick ground storey, Le W/E, after the owner's drawing
w1318134560 | panel:d6d7d6 L29 bands b3.4 glass:3c4a55 slab:e6e6e4 bal:x..x rail:glass g4.5 glazed | https://groupeheafey.com/actifs/ | Pale slabs with dark glass, Le W/E's tower, after the owner's drawing
w314036101 | panel:c3c5c4 L2 piers b2.6 glass:39434a low1:brick-3f4042 | https://groupeheafey.com/actifs/ | A light grey block with upright dark windows over a dark ground storey, 165 rue Wellington
w583840442 | buff:d6c197 L15 b3 w1.5x1.6 bal:.x.x rail:bars up12:panel-dcdddd fr:4a4a4a low1:stone-d9d4c6 | https://www.cima.ca/en/project/les-terrasses-francesca/ | Buff brick with white panels on top, Les Terrasses Francesca, after the architects' drawing
w293729617 | brick:4b4643 L9 b3.2 w1.7x1.8 fr:2a2a2c g4.8 glazed cornice:3a3a3a up8:panel-8f8f8d | https://www.condodork.com/en/ottawa/westboro-connection-phase-2-1960-scott-st | Dark brick over shop windows, Westboro Connection, after the developer's drawing
w68665305 | brick:8f4a36 L2 b5.6 w4.4x1.7 fr:c9ccca glass:b9c6c6 cornice:3c4248 low1:brick-8f4a36 | https://www.capitalmodern.ca/modern-places/200-wilbrod | Red brick with bands of glass blocks, 200 Wilbrod Street
w131639149 | stucco:e3dcc4 L13 b5.6 w4.6x1.9 bal:xx rail:panel slab:ece7d6 low2:brick-7a5640 g3.4 columns | https://www.capitalmodern.ca/modern-places/263-maclaren | Pale balconies across the whole front, 263 MacLaren Street
w264545491 | render:d9d6c4 L8 b4.6 w3.6x1.9 bal:xx rail:bars slab:e2dfd0 columns | https://www.capitalmodern.ca/modern-places/artista-flats | Eight storeys of open balconies on columns, Artista Flats, 341 Flora Street
w319808831 | buff:6f5344 L3 b3.8 w2.9x1.4 fr:e8e6e0 cornice:3a3532 blank:sw | https://www.capitalmodern.ca/modern-places/bronson-terrace | Brown brick with white panels between the windows, Bronson Terrace, 212 Bronson Avenue
w68665166 | brick:9c5a3a L4 b4.4 w1.5x2.4 d.3 fr:2c2c2c low1:brick-9c5a3a | https://www.capitalmodern.ca/modern-places/ecole-secondaire-publique-de-la-salle | Orange-red brick with arches at street level, De La Salle school
w131639117 | stone:b9aa94 L6 b3.3 w1.9x1.9 d.25 fr:3b3a38 cornice:a99a84 g4.8 glazed | https://www.capitalmodern.ca/modern-places/empire-building | Carved limestone with shops below, the Empire Building, 124 O'Connor Street
w131639563 | buff:d8d5cc L5 piers b4 w1.7x2.4 fr:4a5560 glass:6d8291 columns cornice:3d3f42 | https://www.capitalmodern.ca/modern-places/halifax-building | White brick with upright strips of glass, the Halifax Building, 309 Cooper Street
w789366444 | concrete:c3bcac L2 bands b3.2 glass:4b4a44 fr:3a3833 columns | https://www.capitalmodern.ca/modern-places/jock-turcot-university-centre | Concrete bands on columns, the Jock Turcot University Centre
w68665260 | brick:94553f L4 b3.4 w1.5x1.6 fr:c8c8c4 cornice:cfc3ab | https://www.capitalmodern.ca/modern-places/leblanc-residence | Red brick, the Leblanc residence
w264398854 | brick:8a4632 L18 b3.1 w2.2x1.5 fr:d5d2ca blank9 cornice:5b4437 | https://www.capitalmodern.ca/modern-places/marchand-residence | Red brick slabs with a window strip between them, the Marchand residence
w264236214 | concrete:b0a596 L10 grid b2.7 w2x2.4 d.4 glass:3f4649 top1 cornice:7c4b40 g5 glazed blank:sw ends:brick-6e5449 | https://www.capitalmodern.ca/modern-places/montreal-trust-building | A grid of concrete with dark windows, the Montreal Trust Building, 100 Sparks Street
w264223326 | concrete:dcd8cd L27 piers b4.2 w2.2x2 p2x1 glass:4a4f52 in:8d6c4c fr:6b4f38 columns | https://www.capitalmodern.ca/modern-places/the-carlisle | The Carlisle, 221 Lyon Street: white fins and brown bay windows over a colonnade
w308499604 | stone:b8ab93 L2 b6 w1.6x3.2 s1.4 fr:4b4f52 blank6 | https://www.capitalmodern.ca/modern-places/the-royal-canadian-legion-kent-st | Rough stone, the Royal Canadian Legion, 330 Kent Street
w153234461 | buff:d3bd7f L5 b4.2 w3.4x2 fr:4d6476 cornice:c7b074 g4.6 glazed low1:stone-d8d6cf | https://www.capitalmodern.ca/modern-places/wesley-building | Yellow brick with large windows round the corner, the Wesley Building, 120 Holland Avenue
w167409820 | stone:b3a994 L6 b5 w3.4x1.8 p2x1 fr:3b3733 cornice:c9c1ae g4.4 glazed | https://www.capitalmodern.ca/modern-places/copeland-building | Grey-beige stone with paired windows, the Copeland Building, 294 Albert Street
w167409816 | stone:b9ae9b L10 piers b3 w2.7x1.6 in:4d7489 low2:stone-b9ae9b up10:stone-b9ae9b fr:c9c6bd | https://www.capitalmodern.ca/modern-places/concord-building | Blue panels under the windows, the Concord Building, 280 Albert Street
w131639118 | granite:a2694c L13 piers b3 w2x2.4 d.5 g4.6 glazed | https://www.capitalmodern.ca/modern-places/the-national-building | Orange-brown granite, the National Building, 130 Slater Street
w237736167 | panel:8ba6c4 L9 b3.6 w1.8x1.6 bal:..x rail:bars | https://www.capitalmodern.ca/modern-places/holland-court | Pale blue panels, Holland Court, 199 Holland Avenue
w55411140 | buff:c5c5c0 L11 piers b3 w1.5x2 in:41464a g4.5 glazed low1:granite-3a3a3c | https://www.capitalmodern.ca/modern-places/elgar-building | Pale grey brick with upright strips of windows, the Elgar Building, 200 Elgin Street
w68588408 | concrete:9a8d7b L22 b1.6 w1x2 d.4 | https://www.capitalmodern.ca/modern-places/jeanne-mance-building | Jeanne Mance Building, 200 Eglantine Driveway
w68999467 | brick:85503f L3 b4.4 w1x2 | https://www.capitalmodern.ca/modern-places/st-patricks-building | St. Patrick's Building, Carleton University
w231262166 | panel:46484b L11 grid b2.5 w1.4x2 d.25 fr:2a2b2d g5 glazed | https://www.capitalmodern.ca/modern-places/the-trebla-building | Dark grey since it became apartments, the Trebla Building, 473 Albert Street
w66923914 | concrete:b09f88 L20 grid b2.9 w2x2.1 d.7 | https://www.capitalmodern.ca/modern-places/275-slater | 275 Slater Street
w480692666 | panel:cdc8bd L10 b1.9 w1.4x1.5 low1:stone-565a60 g5.5 | https://www.capitalmodern.ca/modern-places/place-du-portage-iv | Pale panels over a dark ground storey, Place du Portage IV, 140 Promenade du Portage
w68588374 | brick:8f4c38 L13 b3.8 w2.6x2.2 p2x1 bal:x.. rail:glass fr:3a4644 | https://www.capitalmodern.ca/modern-places/40-boteler | Orange-red brick with balconies at the corners, 40 Boteler Street
w68588592 | brick:7d5145 L3 b2.4 w.9x1.6 | https://www.capitalmodern.ca/modern-places/embassy-of-japan-in-canada | Embassy of Japan, 255 Sussex Drive
w68999437 | brick:ae7549 L4 b3.4 w1.4x1.5 | https://www.capitalmodern.ca/modern-places/renfrew-house | Orange brick, Renfrew House, Carleton University
w68999413 | brick:80493a L12 piers b3.2 w1.8x1.6 in:d6d2c8 slab:dcdad2 | https://www.capitalmodern.ca/modern-places/glengarry-house | Red brick in a white frame, Glengarry House, Carleton University
w31813259 | brick:8a5c48 L11 b3.4 w2x1.5 blank:nw bal:x.. rail:panel rc:b9bab8 g4.4 glazed | https://www.capitalmodern.ca/modern-places/embassy-hotel | The Embassy Hotel, 25 Cartier Street
w255223531 | buff:cfc9bb L6 piers b4.2 w3.4x1.5 in:41597a fr:c8c9c6 | https://www.capitalmodern.ca/modern-places/the-summit | White brick with blue panels under the windows, The Summit, 286 Wilbrod Street
w31813255 | buff:857b72 L20 b4 w2.8x2 bal:xx. rail:panel | https://www.capitalmodern.ca/modern-places/ann-manor | Grey-brown brick, Ann Manor, 71 Somerset Street West
w68709953 | concrete:cbc3b2 L5 bands b6 w6x1.6 fr:46515a | https://www.capitalmodern.ca/modern-places/marion-hall | Rows of windows between pale concrete, Marion Hall
w638327787 | concrete:d8d4c8 L1 b3.4 w2.8x2.2 fr:4a4a48 | https://www.capitalmodern.ca/modern-places/academic-writing-help-centre | Academic Writing Help Centre
w232951505 | buff:b08a66 L8 b2.2 w1.7x1.4 trim:d3ccbd slab:d3ccbd | https://www.capitalmodern.ca/modern-places/geological-survey-of-canada-building | Golden brick with a white ledge under every row of windows, 615 Booth Street
w232951506 | buff:b08a66 L8 b2.2 w1.7x1.4 trim:d3ccbd slab:d3ccbd | https://www.capitalmodern.ca/modern-places/geological-survey-of-canada-building | Golden brick with a white ledge under every row of windows, 601 Booth Street
w232951503 | buff:aa8562 L8 b2.6 w1.1x1.3 | https://www.capitalmodern.ca/modern-places/surveys-and-mapping-building | Golden brick, the older wing of the Geological Survey, 601 Booth Street
w674571688 | buff:b28e61 L5 b3.6 w2.6x1.6 p3x1 trim:c9c4b6 | https://www.capitalmodern.ca/modern-places/chemical-radioactive-ores-building | Golden brick, 555 Booth Street
w68660888 | buff:a8855a L4 b3 w1.2x1.6 | https://www.capitalmodern.ca/modern-places/administration-building-booth-street | Golden brick, 588 Booth Street
w55439781 | concrete:958066 L11 grid b1.9 w1.1x2.6 d.5 | https://www.capitalmodern.ca/modern-places/royal-trust-building | Brown concrete, the Royal Trust Building, 116 Albert Street
w264538968 | concrete:96786c L12 grid b2.9 w2x2.2 d.8 | https://www.capitalmodern.ca/modern-places/public-service-alliance-of-canada-building | The round tower of the Public Service Alliance, 233 Gilmour Street
w481367056 | brick:7d4c3e L3 b4.4 w1.7x2 fr:8c3034 trim:b8ae9b | https://www.capitalmodern.ca/modern-places/canadian-nurses-association-headquarters | Brown brick with bay windows of rough concrete, the Canadian Nurses Association, 50 The Driveway
w68710235 | metal:303134 L2 curtain b1.8 glass:3c4248 trim:26272a | https://www.capitalmodern.ca/modern-places/power-plant | Black steel and glass, the power plant, 720 King Edward Avenue
w68609342 | brick:6f4b3e L2 b3.6 w1.6x2.4 fr:e4e6e2 cornice:e9eae6 slab:e9eae6 | https://www.capitalmodern.ca/modern-places/centre-jules-leger | Brown brick in a white frame, the Centre Jules-Léger, 281 Lanark Avenue
w10320309 | concrete:b9b3a8 L4 b1.5 w1.35x2.8 p1x3 fr:cfd0cc trim:cfd0cc low1:stone-a59f94 | https://www.capitalmodern.ca/modern-places/national-printing-bureau | A wall of tall glazing in pale metal over a stone base, the National Printing Bureau
w258269796 | panel:d8d1c1 L2 piers b2.6 w1.8x1.6 fr:6a5a4c glass:7fa6bd ends:brick-7c5040 cornice:5d5046 g4 glazed low1:brick-7c5040 | https://www.capitalmodern.ca/modern-places/prescott-realty-building | Pale panels between brick ends, the Prescott Realty Building, 427 Preston Street
w264390047 | brick:7d5a50 L3 b5 w3x1.8 g5 glazed | https://www.capitalmodern.ca/modern-places/inn-of-the-provinces | Brown brick, the foot of the Inn of the Provinces, 361 Queen Street
w131639101 | stone:b9b09f L10 b3 w2.3x2 p2x1 fr:3c3f41 cornice:8a8377 low2:granite-565250 g5 glazed | c Blackburn Building - 01.jpg | Pale stone with arches on the top storeys, the Blackburn Building, 85 Sparks Street
w1213165315 | panel:d5cfc4 L26 b3 w1.7x1.8 bal:.xx. rail:bars fr:3a3a3a low6:panel-b08a5a g5 glazed | https://renx.ca/gwlra-ready-to-take-its-fourth-livmore-in-ottawa-to-market | A pale tower on a bronze foot, Livmore Westboro, 300 McRae Avenue, after the owner's drawing
w1519953783 | panel:d6d7d5 L24 grid b3 w1.9x2 d.2 fr:26282b low2:siding-8a4232 g5 glazed | https://obj.ca/developer-mixes-hotel-apartment-units-in-24-storey-tower-proposed-for-rideau-street | A white grid over a red-brown foot, the AC Hotel, 201 Rideau Street, after the developer's drawing
w131639112 | buff:8f6450 L18 piers b4 w2.8x1.9 in:a98c78 g5 | r 60_13021 | Carleton Tower (Sheraton Hotel), 150 Albert St
w131908844 | brick:84503c L3 b2.3 w1.1x1.7 lintel cornice:4a3b33 trim:b5a690 | r 60_17056 | Wendell/Windsor Arms Apartments, 110 Gloucester St
w167817026 | brick:8a4a38 L2 b2.4 w1.5x1.8 p2x2 fr:3a2a26 cornice:4a5a66 | r 60_16898 | 150 Gloucester St
w266680069 | brick:7a463c L3 b3.4 w1.1x1.7 trim:d6c8ac ends:buff-c2a27c cap:5a4a3c | r 60_17054 | Desmond Apartments, 214 Gloucester St
w481816908 | brick:a0513c L3 b2.6 w1x1.7 lintel cornice:8d5040 bal:.xx. rail:bars rc:e8e6e0 bd1.6 balon:w | r 60_17117 | 15 Macdonald St
w167410333 | buff:c79d88 L6 b4.2 w3x1.9 p3x1 fr:5a6870 low1:panel-4a6070 cap:3a3f44 | r 60_16542 | 171 Nepean St
w131908860 | brick:8a523c L3 b2.6 w1.3x1.6 trim:c9b597 cornice:6a4a3a | r 60_16541 | 155 O'Connor St
w211819541 | brick:98492f L3 piers b3.4 w2.5x2.2 p4x3 in:98492f trim:c9b99a cornice:c9b99a fr:3c4650 | r 60_12821 | 88 Slater St
w142846054 | buff:d6d4ce L3 b2.6 w1x1.7 cornice:2e3033 trim:2e3033 bal:.xx. rail:bars rc:2e3033 bd1.6 balon:n | r 60_16615 | 480 Cooper St
w132680053 | buff:c3b08a L3 b2.9 w1.3x1.6 p2x2 trim:d8cdb4 cap:8a7d66 | r 60_17053 | 290 Gloucester St
w482238181 | brick:7a3a30 L3 b2.4 w1x1.7 bal:.x. rail:bars rc:3a3c3e bd1.4 balon:se cornice:2e2c2c | r 60_16493 | 255 Nepean St
w308499605 | brick:8a4c38 L3 b3 w1.2x1.6 bal:xx rail:bars rc:d9cba0 bd1.8 balon:s up3:buff-a58a66 cornice:5a4a38 | r 60_17221 | 447 Somerset St W
w584818054 | brick:94493a L2 b2.6 w1x1.9 arch cornice:3a3f3c | r 60_17102 | 270 Lyon St N
w319808704 | brick:9a4434 L2 b3.4 w1.7x1.3 p3x2 cap:6a3a30 | r 60_17243 | 326 Lyon St N
w481266877 | brick:9a4c38 L3 b2.6 w1x1.6 bal:xxx rail:bars rc:e6e3d8 bd2 balon:se cornice:d9d3c4 | r 60_16650 | 77 Florence St
w244441762 | brick:6f3f30 L3 b2.8 w1.2x1.7 arch bal:x.x rail:bars rc:d9d2c2 bd1.4 balon:nw cap:3a2a24 | r 60_12698 | 470 Albert St
w313341421 | buff:c49a62 L2 bands b3.6 w3x1.9 p3x1 g3.8 trim:d8c39a cap:e0d8c4 | r 60_16973 | 205 Catherine St
w628364478 | buff:d6c49c L2 b2.4 w.95x1.6 trim:6a3f34 cornice:6a3f34 | r 60_412 | 285 King Edward Ave
w479751961 | brick:7c4434 L3 b2.8 w1.7x1.5 p3x2 trim:c8b89c cap:9a8a74 | r 60_17172 | 575 MacLaren St
w481266938 | brick:7a4a3a L3 b2.4 w1.2x1.6 trim:c4b69c cornice:4a3a32 | r 60_16669 | 441 McLeod St
w319809960 | brick:83353a L3 b2.4 w1.2x1.7 trim:d8d6d0 cornice:7a2f30 | r 262_262 | 253 York St
w458188092 | brick:6f3f38 L2 b3 w1.2x1.8 trim:9a8f86 cornice:3f6a5a | r 262_419 | 300 Clarence St
w479043840 | brick:a04f36 L2 b2.6 w1.1x1.6 cornice:cfc6b4 trim:8d4632 | r 60_16776 | 185 Flora St
w585752211 | brick:6c332c L2 b2.6 w1.1x1.4 glazed trim:3f7a68 cornice:3f7a68 | r 60_556 | 94 Hawthorne Ave
w628364464 | brick:84392f L3 b2.6 w1.1x1.9 arch glazed cornice:6a302a | r 60_386 | 193 King Edward Ave
w460215287 | stucco:d8ccaa L1 b3.5 w2.4x2 roof:c98a80 low1:stucco-d8ccaa | r 60_14579 | 60 Main St
w379359545 | brick:7c4236 L2 b3 w1.2x1.5 glazed trim:6a7a84 cornice:8d9a8a | r 60_509 | 62-64 Main St
w460215288 | brick:7c4236 L2 b3 w1.2x1.5 glazed trim:6a7a84 cornice:8d9a8a | r 60_509 | 62-64 Main St
w388177485 | brick:8a4036 L3 b2.4 w1.1x1.6 bal:.x. rail:bars rc:e8e6e0 bd1.7 balon:ne cornice:7a3a32 | r 262_468 | 46 Nelson St
w482253455 | brick:6d3a31 L3 b3 w1.4x1.7 lintel cornice:d6d0c2 trim:cfc8b8 | r 60_465 | 418 Rideau St
w479043882 | brick:9a4a42 L3 b3 w1x1.6 trim:d8cfc4 cornice:cfc8bc | r 60_16821 | 236 Arlington Ave
w237123746 | brick:8a4433 L2 b3.2 w1.2x2 trim:cfc6b4 cornice:cfc6b4 | r 262_19073 | Fire Hall No. 7, 58 Arthur St
w392830872 | brick:8f4634 L2 b2.6 w1.5x1.8 glazed fr:e8e6e0 trim:cfc6b4 cornice:3f4a46 | r 60_12737 | 581-587 Bank St
w300674816 | brick:8f4a38 L3 b2.8 w1.8x1.8 glazed fr:e4e2dc in:6f736f cornice:5f625f | r 60_12735 | 588-590 Bank St
w481439860 | brick:94553f L3 b2.9 w1.7x1.7 p2x1 fr:e8e6e0 trim:cfc6b4 cornice:cfc6b4 | r 60_16912 | Kert Apartments, 433 Besserer St
w479751937 | brick:7a3f33 L3 b3.4 w1.7x1.6 p2x1 fr:dedbd4 trim:a89888 cornice:3c3634 | r 262_12790 | 334 Bronson Ave
w366852330 | brick:7f4638 L1 b4 w3x2 glazed trim:cfc6b4 | r 60_16764 | 473 Bronson Ave
w68588557 | stone:8f8e88 L7 b3.3 w2x1.8 p2x1 fr:e2e2de in:77777a s.9 cornice:9f9e98 / s.se.sw buff:c8a368 b3.3 w1.6x1.8 p2x1 fr:e8e8e4 | r 60_13055 | Saint-Vincent Hospital, 60 Cambridge St N
w264545480 | brick:8d4a3c L1 b4.2 w3.4x1.5 p2x1 trim:b8b2a6 | r 60_12567 | 288 Catherine St
w319808244 | brick:8c4838 L2 b3 w1.1x1.5 trim:d8d2c6 | r 60_16820 | 335 Catherine St
w479521544 | brick:7d4238 L2 b4 w2.2x1.6 p2x1 fr:e8e6e0 trim:c9b48c cornice:2e2c2c | r 262_243 | 410 Chapel St
w481439915 | brick:8f4038 L3 b2.8 w1.4x1.7 bal:x.. rail:bars rc:2c2c2e bd1.5 balon:ne trim:a89c90 cornice:e4e0d8 | r 262_383 | Esther, 122 Cobourg St
w481439927 | brick:8f4038 L3 b2.8 w1.4x1.7 bal:x.. rail:bars rc:2c2c2e bd1.5 balon:ne trim:a89c90 cornice:e4e0d8 | r 262_384 | 124 Cobourg St
w481439962 | brick:8a4636 L3 b3 w1.5x1.7 bal:.x. rail:bars rc:d8d2c4 bd1.4 balon:ne trim:d0c2a4 cornice:cfc2a6 | r 60_374 | Park View, 126 Cobourg St
w68710253 | brick:8f4230 L3 b4.4 w3.6x2.1 p4x3 fr:2f3234 trim:c9bda6 cornice:c9bda6 | r 60_507 | 20 Graham Ave
w68710109 | brick:8f4230 L3 b4.4 w3.6x2.1 p4x3 fr:3a4a5a trim:c9bda6 cornice:c9bda6 | r 262_506 | 88 Main St
w68588573 | stone:9a9484 L1 b5 w1.1x1.7 arch cornice:dcdcb8 | r 60_12578 | Hydro Ottawa Generating Station No. 4, 149 Middle St
w456275329 | brick:94452f L3 b3.6 w1.8x1.6 p2x1 fr:e8e6e0 trim:d6ccb4 cornice:3a3634 | r 262_13070 | 11 Primrose Ave E
w107452021 | granite:4f5454 L1 b4 w3x2 glass:4f6f6a fr:33564e | r 60_13202 | 700 Somerset St W
w107452025 | brick:9a4a34 L2 b3.6 w2x2.2 glazed fr:2f5a48 cornice:2f5a48 trim:2f5a48 | r 60_12796 | 711 Somerset St W
w460115544 | brick:8f4438 L2 b3.4 w1.6x1.9 bal:x. rail:panel rc:eceae4 bd1.6 balon:se trim:d8cfbc cornice:8a8d90 | r 262_402 | 259 St. Andrew St
w460115539 | brick:8f452f L3 b3 w1x1.7 trim:d8cfbc cornice:c9b8a0 | r 262_19124 | 279 St. Andrew St
w392830950 | stone:857762 L3 b3.2 w1.2x1.6 trim:a89a80 cornice:a89a80 | r 60_12954 | 222 Strathcona Ave
w481439930 | brick:8a4438 L3 b2.8 w1.3x1.7 bal:.x. rail:bars rc:d8d0bc bd1.4 balon:n trim:d8cdb4 cornice:dcd4c0 | r 60_326 | The McCullough, 8 Tormey St
w68710420 | brick:9a4a34 L4 b3 w1.2x1.6 trim:d8d4c8 up4:brick-9a4a34 cornice:d8dad8 low1:stone-a39a88 | r 262_17755 | Sisters of the Sacred Heart of Jesus Convent, 15 des Oblats Ave
w481793872 | brick:7f4030 L3 b3.4 w1.2x1.6 trim:cfc2a6 cornice:3c342e | r 262_12824 | 265 Booth St
w302727453 | brick:844436 L3 b3 w1.2x1.6 trim:cfc6b4 cornice:4a5a54 | r 262_12584 | Dukes of Cambridge, 327 Cambridge St N
w584077673 | brick:4a68a4 L2 b2.4 w1x1.8 arch house porch1 paint:e8e6e0 heads:arch cornice:4a68a4 | r 60_398 | 252 and 254 St. Andrew St
w264415448 | concrete:cbc6bc L20 b3.4 w1.4x1.5 bal:x..x rail:panel rc:b3a48d bd1.6 fr:4a4a48 | https://property.ca/ottawa/400-stewart-street-ottawa | Rio Vista, 400 Stewart Street
w1248960857 | brick:9b5138 L9 b2.9 w1.9x2 bal:x.. rail:glass rc:2c2d30 inset g5 glazed fr:2c2d30 up7:panel-d8d6d0 | https://obj.ca/minto-proposes-nine-storey-mixed-use-building-in-vanier-north | 88 Beechwood Avenue, after the developer's drawing
w68710071 | panel:a9b6c2 L9 b2.5 w.9x1.6 p1x1 g4.6 glazed fr:e4e8ea in:5d6a78 cornice:5b9a76 | https://www.uottawa.ca/campus-life/housing/45-mann | 45 Mann Avenue, University of Ottawa
w361986653 | brick:8c3a30 L2 b3 w1.1x1.7 arch glazed fr:4a2a26 cornice:7e3a32 | r 60_13030 | 792 1/2 Somerset St W
w584484128 | brick:964636 L2 b3.6 w2.2x1.8 p3x1 glazed fr:3a3e3c trim:7e3a30 cornice:3a3e3c | r 60_12720 | 774-780 Bank St
w584484124 | brick:8a5f3e L2 b3.2 w1.6x1.8 lintel glazed fr:2f5a4c trim:cfc4ae cornice:3a3634 | r 60_12545 | 779 Bank St
w584484707 | brick:8c4030 L2 b3.2 w1x1.8 arch glazed fr:4a3a34 cornice:55382f | r 60_12322 | 791-795 Bank St
w197584249 | brick:7a4032 L2 b3.2 w2x1.9 p3x1 glazed fr:3a3432 cornice:33302f | r 60_12336 | 809-817 Bank St
w584484211 | buff:c2b8a8 L2 b3.8 w2.6x1.9 p3x1 glazed fr:e8e4da trim:d8cfc0 cornice:e0d8c8 | r 60_12334 | 840-844 Bank St
w300676288 | brick:8c6a44 L3 b3.6 w2x1.7 p2x1 glazed fr:e4e0d4 trim:d2c8b0 cornice:d2c8b0 | r 60_12315 | Newland Block, 846-850 Bank St
w367654386 | brick:95492f L3 b2.8 w1.2x2 arch fr:e6e2da trim:b8a890 | r 60_12206 | 427 Booth St
w481446462 | brick:7c4436 L3 b3.4 w2x1.6 p4x1 bal:x.x rail:bars rc:3a3230 bd1.2 balon:n fr:33292a trim:a8988a | r 262_331 | Eileen Apartments, 468 Clarence St E
w264546084 | brick:8a4c38 L3 b3.6 w3x2.2 p3x2 bands fr:c8d0d2 trim:cfc6b4 cornice:cfc6b4 | r 60_12827 | 44 Eccles St
w292444561 | brick:a07c5a L3 b3.2 w1.9x1.6 p2x1 bal:x.x rail:bars rc:4a2e26 bd1 balon:se fr:4a3a30 trim:cfc2a6 cornice:d8ccb4 | r 60_12700 | Grenville Apartments, 149 Fifth Ave
w68661109 | brick:7e3f36 L2 b4.4 w2.2x1.8 p3x1 fr:e6e4dc trim:cfc4ae cornice:3f5a4c | r 60_12522 | Logan-Vencta Hall, 174 First Ave
w474458041 | brick:7e3f36 L2 b4.4 w2.2x1.8 p3x1 fr:e6e4dc trim:cfc4ae cornice:3f5a4c | r 60_12522 | Logan-Vencta Hall, 174 First Ave
w292444894 | brick:93503c L3 b3.2 w1.2x1.8 bal:.x. rail:bars rc:e8e6e0 bd1.8 balon:sw fr:e8e6e0 trim:d4cab8 cornice:e4e0d6 | r 60_12431 | 30 Fourth Ave
w474457827 | brick:90553f L2 b3.4 w2x1.8 p2x2 fr:3a3634 trim:a89a86 cornice:2f4f44 | r 60_12364 | 115-117 Holmwood Ave
w584481560 | brick:90553f L2 b3.4 w2x1.8 p2x2 fr:3a3634 trim:a89a86 cornice:2f4f44 | r 60_12364 | 115-117 Holmwood Ave
w598637403 | brick:7c4032 L2 b4.4 w3x1.6 p4x1 glazed fr:d8b85a trim:7c4032 cornice:9a3a34 | r 60_12575 | 204 Lebreton St N
w481446433 | brick:7d5f47 L3 b3 w2.4x1.4 p4x1 fr:8a2f2c trim:8c6e54 | r 60_458 | 99 Lower Charlotte St
w250695395 | brick:7c392f L3 b3 w1.1x1.8 fr:e2ded4 trim:cfc6b4 cornice:3a4a42 | r 60_13069 | 38 Monk St
w479797698 | brick:8f4838 L4 b2.9 w1.7x1.8 p2x1 bal:.x.. rail:bars rc:e4e2da bd1.2 fr:e4e4e0 trim:cfc6b4 cornice:3a3432 | r 60_12435 | The Prince Rupert, 585 O'Connor St
w479797704 | brick:97543e L3 b3 w1.3x1.6 bal:..x.. rail:bars rc:e6e2d8 bd1.4 balon:sw fr:e4e0d6 trim:cfc2a6 cornice:35302e | r 60_12742 | 591 O'Connor St
w474458545 | brick:8f5038 L4 b3.2 w1.7x1.7 p2x1 fr:e6e4de trim:cfc0a4 cornice:3f5a4c | r 60_13281 | 33 Regent St
w272265896 | brick:6f3a2e L2 b3 w1.1x1.7 arch glazed fr:e2e0da trim:9a9284 cornice:2e2a2a | r 60_12152 | 802-806 Somerset St W
w617440686 | brick:7a3a30 L2 b3.2 w1.2x1.8 arch glazed fr:e0dcd4 trim:b8ac9a cornice:2e2a2a | r 60_12159 | 820-824 Somerset St W
w481260094 | brick:7a3a30 L2 b3.2 w1.2x1.8 arch glazed fr:e0dcd4 trim:b8ac9a cornice:2e2a2a | r 60_12159 | 820-824 Somerset St W
w617440685 | brick:7a3a30 L2 b3.2 w1.2x1.8 arch glazed fr:e0dcd4 trim:b8ac9a cornice:2e2a2a | r 60_12159 | 820-824 Somerset St W
w620209981 | brick:a85c3a L2 b3 w1.1x1.7 arch glazed fr:4a4642 trim:a89c8a cornice:33302f | r 60_13035 | 836 Somerset St W
w481791767 | brick:84473a L3 b3 w1.2x1.6 bal:.x. rail:bars rc:d8d2c8 bd1.6 balon:se fr:e4e2dc trim:cbb898 cornice:5a4438 | r 60_12590 | 887 Somerset St W
w68853776 | stone:b09a72 L1 b4 w1.6x3 arch fr:3f3a36 cornice:a08c68 | r 60_328 | National Research Council Laboratories Hydro Station, 100 Sussex Dr
w481446457 | brick:93492f L3 b3.4 w1.4x1.8 p2x2 fr:e8e6e0 trim:d8d0c0 cornice:e4e0d8 | r 262_456 | 96 Wurtemburg St
w475309113 | brick:96713f L3 b3.6 w1.2x1.7 fr:e8e6de trim:ddd6c2 low1:brick-96713f cornice:c9c0aa | r 60_13110 | Fifth Avenue Apartments, 344 Fifth Ave
w475309119 | brick:96713f L3 b3.6 w1.2x1.7 fr:e8e6de trim:ddd6c2 cornice:d8d2c0 | r 60_13116 | Lakeview Apartments, 346 Fifth Ave
w618836659 | stucco:d9d2bc L3 b3 w1.8x1.4 p3x1 fr:55524c trim:d9d2bc cornice:cfc8b4 | r 262_12298 | 234 Rideau Terr
w478631553 | stucco:d9d2bc L3 b3 w1.8x1.4 p3x1 fr:55524c trim:d9d2bc cornice:cfc8b4 | r 262_11995 | 236 Rideau Terr
w213855963 | brick:9c4c36 L3 b3 w1.1x1.7 bal:.x. rail:bars rc:d8cfae bd1.4 balon:w up2:stucco-d3c9a6 fr:8d9092 trim:c9bfa0 cornice:5a463c | r 60_12889 | 71 Spadina Ave
w236799449 | brick:a04f34 L2 b2.8 w1x1.7 arch low1:panel-dedcd4 glazed fr:3f5a4c trim:a04f34 cornice:4f6a50 | r 60_12874 | 978-992 Wellington St W
w68586026 | buff:c9b994 L2 b3.2 w2.4x1.4 p3x1 fr:e2ded2 trim:d8cfb6 cornice:c9b994 | r 60_13042 | Mont-Saint-Joseph Convent, 50, rle Maple Ln
w257861388 | siding:dcdcd6 L1 b3.4 w1.4x1.2 fr:e8e8e4 trim:3f6a4c roof:47664c | r 60_13106 | Elmdale Lawn Bowling Club, 1 MacFarlane Ave
w312872769 | brick:9a7650 L3 b3.1 w1.9x1.5 fr:e6e4de trim:9a7650 cornice:4a4038 | r 262_12646 | 290 Mona Ave
w312872770 | brick:9a7650 L3 b3.1 w1.9x1.5 fr:e6e4de trim:9a7650 cornice:4a4038 | r 262_12647 | 296 Mona Ave
w68657707 | brick:84402f L7 b2.6 w1.1x1.7 fr:e2ded4 trim:cfc4ae low1:stone-c4b8a0 cornice:cfc4ae | r 60_12817 | Parkdale Clinic, 737 Parkdale Ave
w478859075 | brick:a23c2e L2 b3.4 w1.2x1.7 glazed fr:e4e2dc trim:a23c2e cornice:4c5f52 | r 60_705 | 42 Seneca St
w478859089 | brick:7c4035 L2 b3 w1.4x1.3 glazed fr:e6e4de trim:d6cfc0 cornice:dcd8ce | r 60_707 | 431 Sunnyside Ave
w615419392 | brick:7c4035 L2 b3.4 w1.6x1.4 glazed fr:e6e4de trim:d6cfc0 cornice:e2ded4 | r 262_708 | 432 Sunnyside Ave
w155028237 | brick:804a3a L3 b3.2 w1.7x1.7 fr:e6e4de trim:c9bfa8 cornice:3f6a58 | r 262_12202 | 1270 Wellington St W
w312872766 | brick:9a7650 L3 b3.1 w1.9x1.5 fr:e6e4de trim:9a7650 cornice:4a4038 | r 262_12648 | 320 de Montréal Rd
w264225735 | glass:5f7f88 L12 curtain b1.6 fr:3a4448 low2:metal-33291f g5 glazed | https://avisonyoung.ca/properties/81-metcalfe-street | Fuller Building, 81 Metcalfe Street
w1058391002 | brick:45423f L10 b3.1 w2x2 fr:26282a g4.8 glazed up10:metal-b4b9bb | https://taggart.ca/?p=127 | 46 Flora Street, at Bank Street
w264399924 | glass:2c4058 L14 curtain b1.5 fr:a05a3c g6.5 glazed | c Heritage Place, 155 Queen Street, Ottawa.jpg | Heritage Place, 155 Queen Street
w481367050 | stucco:e3dab6 house porch2 wide paint:e3dab6 gable:e3dab6 roof:8a3f36 dormer:h crossgable heads:plain | c Armenia, Ottawa.JPG | Embassy of Armenia, 7 Delaware Avenue
w474459035 | brick:964438 house porch1 wide paint:ecebe6 gable:964438 dormer:g crossgable heads:plain | c Benin, Ottawa.JPG | Embassy of Benin, 58 Glebe Avenue
w474458024 | brick:97795a house porch1 wide paint:c8bba2 dormer:h crossgable heads:plain | c Cameroon, Ottawa.JPG | High Commission of Cameroon, 170 Clemow Avenue
w239932387 | brick:a3382c house porch1 peak paint:efece4 gable:a3382c dormer:g crossgable heads:stone roof:3c3e46 | c Czech Republic, Ottawa.JPG | Embassy of the Czech Republic, 251 Cooper Street
w474668056 | brick:8a4434 house up2:stucco-cfc6b6 porch1 paint:43302c dormer:h heads:plain | c Ivory Coast, Ottawa.JPG | Embassy of Côte d'Ivoire, 9 Marlborough Avenue
w358905377 | stone:dcd8c9 L3 punch b3.5 w1.3x1.6 fr:4a5058 cornice:5c636c trim:5c636c | c German Embassy in Ottawa.jpg | Embassy of Germany, 1 Waverley Street
w481825640 | stucco:e0ddd4 house porch1 wide paint:8a4230 heads:plain | c Ghana, Ottawa.jpg | High Commission of Ghana, 1 Clemow Avenue
w481440028 | brick:7d4a3c house up2:stucco-dcd9d0 porch0 paint:2e2a2a gable:dcd9d0 crossgable heads:plain | c Ambassade de Guinée à Ottawa.jpg | Embassy of Guinea, 483 Wilbrod Street
w319341080 | buff:8f7c66 L5 punch b4.6 w1.8x1.3 fr:3a3c40 g4.4 closed | c India, Ottawa.jpg | High Commission of India, 10 Springfield Road
w131639205 | brick:a94e2e L4 punch b3.3 w1.5x1.5 fr:cfc6b8 cap:4a4640 | c Iran, Ottawa.jpg | Embassy of Iran, 245 Metcalfe Street
w251191106 | concrete:a89f90 L2 piers b1.3 w.6x2.6 fr:3a3b3a g4.4 | c Iraq, Ottawa.jpg | Embassy of Iraq, 215 McLeod Street
w474458699 | brick:8c3e30 house porch1 paint:e8e4dc dormer:h crossgable heads:stone roof:8e3f34 | c Lebanon, Ottawa.jpg | Embassy of Lebanon, 640 Lyon Street South
w474667951 | stucco:c9aa62 house porch1 peak paint:33302c dormer:h crossgable heads:plain | c Pakistan, Ottawa.jpg | High Commission of Pakistan, 10 Range Road
w474618312 | brick:a2483a house up2:stucco-cdc9be porch1 paint:6a4238 dormer:h crossgable heads:plain | c Senegal, Ottawa.JPG | Embassy of Senegal, 57 Marlborough Avenue
w289199822 | brick:a5523c L3 punch b3.4 w1.2x1.9 p1x2 fr:2c2e30 trim:cdbf9c cornice:cdbf9c | c Trinidad, Ottawa.JPG | High Commission of Trinidad and Tobago, 200 First Avenue
w481439855 | brick:a3503c house porch1 wide peak paint:e8e4dc dormer:h crossgable heads:stone | c Sudan, Ottawa.JPG | Embassy of Sudan, 354 Stewart Street
w152674551 | stucco:dcd8cc house porch0 paint:2c2628 gable:dcd8cc crossgable roof:8c3c36 heads:plain | c Turkey, Ottawa.JPG | Turkish Embassy, 197 Wurtemburg Street
w460215289 | stone:b3b0a6 house up2:brick-7a5340 porch0 paint:e8e6e0 heads:plain | c Kazakhstan-56 Hawthorn-Ottawa.JPG | 56 Hawthorne Avenue
w482248219 | brick:93483a house heads:plain paint:e4e0d6 | c Afghan Embassy Ottawa.jpg | Embassy of Afghanistan, 240 Argyle Avenue
w264546076 | brick:8f8f93 L3 punch b2.7 w1.3x1.7 low1:brick-8a4030 fr:6e4436 | c Embassy of Madagascar in Ottawa.jpg | Embassy of Madagascar, 3 Raymond Street
w584077820 | stucco:d5ccb6 house porch1 wide paint:3c3230 gable:d5ccb6 dormer:g crossgable heads:plain | c Austrian embassy in Canada (January 2005).jpg | Embassy of Austria, 445 Wilbrod Street
w264397804 | brick:84492f L11 punch b3 w1.7x1.4 d.2 fr:3a302a g4.4 glazed trim:d8d0be cornice:d8d0be up11:stone-d8d0be | https://chartwell.com/on/ottawa/lord-lansdowne | Chartwell Lord Lansdowne, 920 Bank Street
w264692042 | brick:a5462e L10 punch b3.6 w2.5x1.7 p2x1 fr:e4e6e4 in:dcdedc roof:a8ccb8 cornice:e2e2dc low1:stone-dcd8cc | https://chartwell.com/on/ottawa/rockcliffe | Chartwell Rockcliffe, 100 Island Lodge Road
w474458848 | brick:8b6a58 L2 b5 w3x2 g3.6 glazed fr:3a3634 | https://chartwell.com/on/ottawa/lord-lansdowne | 901 Bank Street
w358282102 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306483 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306485 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306487 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306489 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306490 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306492 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306493 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306495 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306496 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584306516 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481541 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481542 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481543 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481544 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481545 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481546 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481547 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481548 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481549 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481550 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w584481551 | panel:c6c8c8 L3 punch b3.5 w2.2x2 bal:.x rail:glass fr:2e2e30 up4:panel-6b6660 | https://chartwell.com/on/ottawa/lord-lansdowne | Holmwood Avenue, townhouses at Lansdowne
w474667957 | stucco:e2e0da house porch1 peak paint:4a2c2c dormer:h crossgable gable:e2e0da heads:plain roof:5a5450 | c Togolese embassy to Canada (January 2005).jpg | Embassy of Togo, 12 Range Road
w543217675 | brick:8a4c3c house paint:cfcac0 dormer:g crossgable heads:plain | c Consular Section of the Embassy of Ukraine in Canada (Ottawa) 1.jpg | Consular section of Ukraine, 331 Metcalfe Street
w481046433 | stucco:d2c8b6 house porch1 peak paint:3e322c heads:plain | c 132 Stanley Avenue.jpg | Embassy of Mongolia, 132 Stanley Avenue
w255324494 | brick:a03c30 house porch1 wide peak paint:e8e6e0 dormer:h crossgable heads:stone roof:2e3440 | c Bulgarian Embassy in Ottawa-1, 2021-11-14.jpg | Embassy of Bulgaria, 325 Stewart Street
w474668041 | stucco:e0d8c4 house porch0 paint:b4c0cc gable:e0d8c4 roof:4c3c34 heads:plain | c Embassy of Mali in Canada.jpg | Embassy of Mali, 50 Goulburn Avenue
w474618308 | stone:8e9288 house porch0 paint:3a3c3c roof:50504e heads:plain | c Embassy of Morocco in Canada.jpg | Embassy of Morocco, 38 Range Road
w373623526 | brick:8a5a3c house porch1 paint:ece8e0 dormer:h heads:plain | c Tanzania High Commission in Canada.jpg | High Commission of Tanzania, 50 Range Road
w373623527 | brick:52382f house porch1 peak paint:eceae4 dormer:h heads:stone | c Embassy of Burkina Faso.jpg | Embassy of Burkina Faso, 48 Range Road
w131639208 | concrete:b9ada1 L4 bands b6 w5.4x1.5 fr:2c2e34 cap:5a4c4a | c High Commission of Nigeria in Canada 2018.jpg | High Commission of Nigeria, 295 Metcalfe Street
w152680857 | buff:c8b68c house porch1 wide paint:cdbfa0 heads:plain | c Embassy of Poland in Ottawa (2023).jpg | Embassy of Poland, 443 Daly Avenue
w152684434 | stone:b89a6e house porch1 peak paint:8a4038 dormer:h crossgable heads:stone roof:a5503e | c Algeria, Ottawa.JPG | Embassy of Algeria (Fleck-Paterson House), 500 Wilbrod Street
w239929939 | buff:a99e80 L3 b2.7 w1.1x1.9 fr:e4e0d2 cornice:b0a68a roof:6c675e | c Panet House.JPG | Panet House, 189 Laurier Avenue East
w474668023 | brick:6e3c32 house porch0 paint:3c2c28 gable:dcd6c8 crossgable heads:stone | c Gabon, Ottawa.jpg | Embassy of Gabon, 4 Range Road
w481439901 | brick:8a3c2e L2 b3.4 w1.2x1.7 fr:ece8e2 cap:e0dcd4 | c Uganda, Ottawa.jpg | High Commission of Uganda, 231 Cobourg Street
w482238227 | panel:b9b6aa L3 b4 w2.4x2.2 fr:2e3032 in:3a3c3c | c 293, rue Lyon, Ottawa.jpg | 293 Lyon Street
w460841742 | siding:b8b2a6 house porch2 paint:e6e2d8 gable:cfcabe | c 93, rue James, Ottawa.jpg | 93 James Street
w441865482 | siding:d9ba6a house porch1 wide paint:e8e8e4 gable:d9ba6a | c Ottawa, Ontario - 101 Bayswater Avenue.jpg | 101 Bayswater Avenue
w478858716 | siding:e8d596 house porch1 wide paint:e8e6e0 gable:e8d596 | c Ottawa, Ontario - 149 Hopewell Avenue.jpg | 149 Hopewell Avenue
w474458363 | stucco:e4e4e1 house porch0 paint:2a2c2e roof:9a4c3a heads:plain | c Ottawa, Ontario - 26 Clemow Avenue.jpg | 26 Clemow Avenue
w481825584 | stone:9a968c house up2:stucco-cfcac0 porch0 paint:2c2e38 gable:cfcac0 crossgable roof:5c6068 heads:plain | c Ottawa, Ontario - 18 Clemow Avenue.jpg | 18 Clemow Avenue
w474458159 | brick:6a5440 house porch1 wide paint:3a302a roof:7a4a3c heads:plain | c Ottawa, Ontario - 20 Clemow Avenue.jpg | 20 Clemow Avenue
w481825684 | stucco:e4e4e2 house porch0 paint:3a3e40 dormer:h roof:39484c heads:plain | c Ottawa, Ontario - 29 Clemow Avenue.jpg | 29 Clemow Avenue
w474458311 | brick:6c5642 house porch1 paint:ddd6c8 roof:6e3c3a heads:plain | c Ottawa, Ontario - 24 Clemow Avenue.jpg | 24 Clemow Avenue
w481825561 | brick:7e382c house porch2 paint:b9ad98 dormer:h heads:stone | c Ottawa, Ontario - 202 Patterson Avenue.jpg | 202 Patterson Avenue
w584500192 | brick:9a4030 house porch1 peak paint:b8b096 dormer:o crossgable gable:c9c0aa heads:stone | c Ottawa, Ontario - 212 Patterson Avenue.jpg | 212 Patterson Avenue
w584500195 | brick:9a4434 house porch0 paint:d8ccb4 gable:d8ccb4 crossgable heads:plain | c Ottawa, Ontario - 220 and 222 Patterson Avenue.jpg | 220 and 222 Patterson Avenue
w481825616 | brick:9a4434 house porch1 peak paint:d0ccc0 heads:plain | c Ottawa, Ontario - 224 and 226 Patterson Avenue.jpg | 224 and 226 Patterson Avenue
w481825679 | brick:8e4032 house up2:siding-d8c4c2 porch1 peak paint:6a2c34 gable:d8c4c2 crossgable heads:plain | c Ottawa, Ontario - 216 Patterson Avenue.jpg | 216 Patterson Avenue
w481825557 | buff:c2ac74 house porch0 paint:3a302c dormer:s roof:8a4a40 heads:plain | c Ottawa, Ontario - 11 Clemow Avenue.jpg | 11 Clemow Avenue
w481825643 | stone:d2cfc4 house porch0 paint:e8e6e0 heads:stone | c Ottawa, Ontario - 15 Clemow Avenue.jpg | 15 Clemow Avenue
w620210023 | brick:9a4a3a house porch1 wide peak paint:5a3a32 heads:stone | c Ottawa, Ontario - 15-19 Lorne Avenue.jpg | 15-19 Lorne Avenue
w481366981 | buff:d9a93e house up2:buff-e4e2d8 porch1 wide paint:3f7a72 gable:e4e2d8 heads:plain | c Clarke House Ottawa, Ontario - 43 Gilmour Street.jpg | Clarke House, 43 Gilmour Street
w585000648 | brick:94442f house porch1 wide paint:3c3230 roof:6c6e70 heads:stone | c Ottawa, Ontario - 29 Somerset Street West.jpg | 29 Somerset Street West
w485206976 | brick:a2553c house porch0 crossgable paint:cfc8ba heads:stone | c Ottawa, Ontario - 112 Daly Avenue.jpg | 112 Daly Avenue
w460374521 | brick:a35a42 house porch2 paint:e6e2d8 gable:e6e2d8 | c Ottawa, Ontario - 183 Wilbrod Street.jpg | 183 Wilbrod Street
w460374522 | brick:b0654a house porch0 paint:5a5a58 gable:b0654a heads:arch | c Ottawa, Ontario - 193-195 Wilbrod Street.jpg | 193-195 Wilbrod Street
w460374525 | brick:9c2c2e house porch1 wide paint:eceae6 gable:9c2c2e heads:arch | c Ottawa, Ontario - 205 Wilbrod Street.jpg | 205 Wilbrod Street
w459471180 | brick:7c4434 house porch2 peak paint:5a3a32 dormer:h heads:stone roof:6a5248 | c Ottawa, Ontario - 209 Wilbrod Street.jpg | 209 Wilbrod Street
w485206980 | brick:8a3c30 house porch2 paint:d0ccc4 gable:8e9a98 heads:stone | c Ottawa, Ontario - 114 Daly Avenue.jpg | 114 Daly Avenue
w585009262 | brick:a85a40 house porch1 peak paint:8a7a68 roof:5c6068 heads:stone | c Ottawa, Ontario - 122 Daly Avenue.jpg | 122 Daly Avenue
w584078124 | stone:9a8c80 house porch0 paint:7a3a30 dormer:g roof:6c6a68 heads:plain | c Ottawa, Ontario - 174-176 King Edward Avenue.jpg | 174-176 King Edward Avenue
w619344278 | brick:a04836 house porch2 paint:d8d0b0 heads:arch | c Ottawa, Ontario - 204-210 St. Patrick Street - Résidence Brousseau.jpg | Résidence Brousseau, 204-210 St. Patrick Street
w460115549 | siding:e0d8a8 house porch0 paint:e8e4d4 dormer:g roof:6c665e heads:plain | c 276 Bruyere St, Ottawa.jpg | 276 Bruyère Street
w479797960 | siding:dcd08c house porch0 paint:5a5448 dormer:s roof:7a706a heads:plain | c Ottawa, Ontario - 96 Southern Drive - 5.jpg | 96 Southern Drive
w481825577 | brick:8e5040 house porch2 paint:e4dfca gable:e4dfca crossgable heads:plain | c Ottawa, Ontario - 52 Glebe Avenue.jpg | 52 Glebe Avenue
w481825533 | brick:8a4234 house porch1 wide paint:8a8690 dormer:g roof:3a3e46 heads:stone | c Ottawa, Ontario - 50 Glebe Avenue.jpg | 50 Glebe Avenue
w481825572 | brick:8a4436 house up2:stucco-dcd8cc porch1 peak paint:e8e6e0 gable:dcd8cc crossgable heads:plain | c Ottawa, Ontario - 54 Glebe Avenue.jpg | 54 Glebe Avenue
w474458702 | brick:8a4638 house porch2 paint:dfe0dc dormer:g heads:stone | c Ottawa, Ontario - 66 Glebe Avenue.jpg | 66 Glebe Avenue
w474458708 | brick:8e3a32 house porch0 paint:e4e2da gable:8e3a32 heads:plain | c Ottawa, Ontario - 68 Glebe Avenue.jpg | 68 Glebe Avenue
w474458727 | brick:8a4438 house porch2 paint:e6e6e2 dormer:g heads:stone | c Ottawa, Ontario - 74 and 76 Glebe Avenue.jpg | 74 and 76 Glebe Avenue
w474458768 | brick:8a4638 house porch2 wide paint:e6e4dc dormer:h heads:stone | c Ottawa, Ontario - 80 Glebe Avenue.jpg | 80 Glebe Avenue
w228255918 | brick:8e4a3a b3 w1.1x1.7 bal:.x. rail:bars fr:e8e6e0 roof:7c4038 | c Ottawa, Ontario - 84 Glebe Avenue.jpg | 84 Glebe Avenue
w481825570 | stucco:e4e4e2 house porch0 paint:4a3c34 roof:b0523a heads:plain | c Ottawa, Ontario - 85 Glebe Avenue - 5.jpg | 85 Glebe Avenue
w474458797 | stucco:d2c6b6 house porch0 paint:e0dcd4 roof:b0523a heads:plain | c Ottawa, Ontario - 89 Glebe Avenue.jpg | 89 Glebe Avenue
w481825630 | stone:a8a294 house porch0 paint:e0dcd2 roof:4a7a68 heads:stone | c Ottawa, Ontario - 515 O'Connor Street.jpg | Embassy of Tunisia, 515 O'Connor Street
w481825681 | brick:6e4a3c house porch1 wide paint:3c3430 roof:6a625a heads:plain | c Ottawa, Ontario - 517 O'Connor Street.jpg | 517 O'Connor Street
w481825580 | buff:9c7a48 house porch0 paint:3a3a36 dormer:s roof:5c5a58 heads:plain | c Ottawa, Ontario - 7 Clemow Avenue.jpg | High Commission of Malawi, 7 Clemow Avenue
w481825621 | siding:d8dad8 L2 b4 w3.2x2.2 fr:2e3234 | c Ottawa, Ontario - 5 Clemow Avenue.jpg | 5 Clemow Avenue
w482251209 | brick:7c3e34 house porch1 wide paint:6a3a34 gable:7c3e34 crossgable heads:stone | c Ottawa, Ontario - 190 Bronson Avenue.jpg | 190 Bronson Avenue
w244441763 | brick:9a5040 house porch1 peak paint:b0a48c dormer:g roof:4c4240 heads:stone | c Ottawa, Ontario - 494 Albert Street.jpg | 494 Albert Street
w482251201 | stone:8e8a84 house up2:stucco-d0c4a8 porch0 paint:d0c4a8 dormer:h roof:5a4c4a heads:plain | c Ottawa, Ontario - 504 Albert Street.jpg | 504 Albert Street
w485107392 | brick:ae3a40 house porch0 paint:cfc4a8 dormer:g gable:ae3a40 crossgable heads:arch roof:7a6a62 | c Ottawa, Ontario - 77 Gloucester Street.jpg | 77 Gloucester Street
w458004870 | brick:9c4a34 house porch1 paint:3f6a6c gable:3f6a6c crossgable heads:stone roof:4e565e | c Ottawa, Ontario - 301 Metcalfe Street.jpg | 301 Metcalfe Street
w485206988 | siding:e4e4e2 house porch1 wide paint:e8e8e4 gable:e4e4e2 | c Ottawa, Ontario - 65 Stewart Street.jpg | 65 Stewart Street
w459471168 | brick:9a4438 house porch2 paint:a89a84 dormer:g crossgable gable:9a4438 heads:stone roof:3c424a | c Ottawa, Ontario - 66 Stewart Street.jpg | 66 Stewart Street
w630092776 | siding:cfd2d4 house porch0 paint:e6e6e4 gable:cfd2d4 crossgable dormer:s roof:34383e | c Ottawa, Ontario - 540 King Edward Avenue.jpg | 540 King Edward Avenue
w321748371 | siding:d8d4d4 house porch0 paint:9a8a78 heads:plain | c Ottawa, Ontario - 499 Cumberland Street.jpg | 499 Cumberland Street
w620515963 | stucco:c8c0a4 house porch0 paint:3a3430 dormer:h roof:6a5a50 heads:plain | c Ottawa, Ontario - 76-78 Stewart Street.jpg | 76-78 Stewart Street
w459471172 | brick:8e4236 house porch0 paint:e4e2da heads:stone | c Ottawa, Ontario - 86 Stewart Street.jpg | 86 Stewart Street
w459245054 | siding:e2e2e0 house porch1 wide paint:2c2e30 gable:e2e2e0 | c Ottawa, Ontario - 42 Bolton Street.jpg | 42 Bolton Street
w458181618 | siding:3a3438 house porch1 wide paint:cfc4ae dormer:g heads:plain | c Ottawa, Ontario - 188 St. Andrew Street - Foisey House.jpg | Foisey House, 188 St. Andrew Street
w1334848838 | metal:27292c L30 grid b3 w2.3x2.3 bal:x... rail:glass slab:5a5c60 glass:58707c fr:17181a glazed | c Soho Italia March 2024.jpg | Soho Italia, 500 Preston Street
w258479296 | render:c2c0c4 L7 b3.4 w1.8x1.5 bal:.x rail:bars fr:e8e6e4 | c Soho Italia March 2024.jpg | Sidney Towers Co-op, 7 Sidney Street
w633050360 | glass:94a5a5 L32 grid b3 w2.4x2.4 bal:xx.. rail:glass slab:dfe0dc fr:56666a low2:stone-dedad0 / ends brick:a4896c b3.2 w1.8x1.8 bal:...x rail:glass slab:dfe0dc fr:56666a up28:panel-dedad0 | c The Dale Tower 1 August 2024.jpg | The Dale, 121 Parkdale Avenue
w1298616534 | glass:94a5a5 L29 grid b3 w2.4x2.4 bal:xx.. rail:glass slab:dfe0dc fr:56666a low2:stone-dedad0 / ends brick:a4896c b3.2 w1.8x1.8 bal:...x rail:glass slab:dfe0dc fr:56666a up25:panel-dedad0 | c The Dale Tower 2 August 2024.jpg | The Dale, 99 Parkdale Avenue
w68609616 | brick:857c6e L26 b3 w1.7x1.6 bal:..x. rail:panel rc:a49a88 fr:e0dcd4 slab:a49a88 | c Island Park Towers.jpg | Island Park Towers, 200 Clearview Avenue
w68609634 | brick:938a7a L24 b3 w1.7x1.6 bal:..x. rail:panel rc:b0a694 fr:e0dcd4 slab:b0a694 | c Island Park Towers.jpg | Island Park Towers, 195 Clearview Avenue
w68609358 | brick:857c6e L13 b3 w1.9x1.6 bal:.x. rail:panel rc:a49a88 fr:e0dcd4 slab:a49a88 | c Island Park Towers.jpg | Island Park Towers, 185 Clearview Avenue
w1426126716 | concrete:cdbfa9 L18 b3.4 w2.4x1.4 bal:xx.. rail:glass rc:7f9a96 slab:b4a68e fr:e6e4de ends:concrete-a3988a | c Highrise Apartment Building at Somerset and Bayswater Ave. - from a nearby laneway (51142744252).jpg | 71 Oak Street
w993680644 | buff:cbb994 L15 b3.4 w2x2 bal:xx. rail:glass slab:d8d2c2 fr:3a3c3e glazed | c Aalto building.jpg | Aalto, Zibi
w68710394 | concrete:c6bfab L29 bands b3 w2.8x1.9 fr:6a6a66 | c The Classics at Riviera.jpg | The Classics at Riviera, 1480 Riverside Drive
w264848273 | concrete:a8977c L24 b3.2 w1.6x1.5 bal:.xx. rail:panel rc:b8a88c | c Castleview and Frobisher Place at night, Ottawa.jpg | Castleview, 1541 Riverside Drive
w1011572421 | render:d9d7d0 L14 b3.4 w2.4x2.2 bal:.xx. rail:bars fr:3a3c3e low3:brick-6a3630 | https://allthingshome.ca/new-homes/tips/article/the-charlotte-condo-launches-along-the-edge-of-sandy-hill/ | The Charlotte, 560 Rideau Street (builder's drawing)
w1204414068 | panel:4d5057 L8 b3.2 w2.4x2 g5.5 glazed fr:2a2c30 bal:..x. rail:bars rc:2e3034 cap:34363b / ends panel:5a5c62 b3.2 w2.2x2 fr:2a2c30 bal:x.x. rail:bars rc:2e3034 slab:a89a84 | https://allthingshome.ca/new-homes/rental-developments/ballantyne-at-greystone-village-old-ottawa-east | Ballantyne, 10 Oblats Avenue
w1204414069 | panel:4a5163 L9 b3 w1.5x1.9 g4 glazed fr:2c2e32 bal:....xx rail:glass slab:ecebe8 cap:efeeec / ends brick:8f8678 b3 w1.8x1.9 fr:2c2e32 bal:x.. rail:glass slab:ecebe8 cap:efeeec | https://allthingshome.ca/new-homes/articles/article/eq-homes-launches-the-spencer-at-greystone-village/ | The Spencer, 170 Hazel Street (builder's drawing)
w248018398 | glass:6d8b99 L8 curtain b1.6 g4.6 top1.6 trim:c4c9ca cap:d6d7d4 | https://obj.ca/lrt-totally-changing-ottawas-east-end-office-landscape-broker-says | 395 Terminal Avenue
w200363762 | concrete:8d867c L3 bands b6 w6x1.7 d.5 columns | c Embassy of Cuba in Canada (April 2005).jpg | Embassy of Cuba, 388 Main Street
w458599281 | siding:7e8a86 house porch1 peak paint:dcdad4 heads:plain | c Ottawa, Ontario - 221-223 St. Andrew Street - Maison Odillon Archambault.jpg | Maison Odillon Archambault, 221-223 St. Andrew Street
w584078119 | siding:7e8a86 house porch1 peak paint:dcdad4 heads:plain | c Ottawa, Ontario - 221-223 St. Andrew Street - Maison Odillon Archambault.jpg | Maison Odillon Archambault, 221-223 St. Andrew Street
w68710313 | brick:a04e3a L3 b3.4 w1.6x2.1 lintel trim:d8cfc0 low1:brick-a04e3a cornice:dcd8ce fr:e6e2da | c First Avenue PS.JPG | First Avenue Public School
w68588532 | buff:b7a184 L4 b3.2 w.8x1.9 fr:2c2c2e | c 240 Catherine Street.jpg | 240 Catherine Street (photographed at night)
w171701683 | stucco:cfc3ad house porch1 paint:4a3a34 crossgable dormer:g heads:plain | c 200 rue Metcalfe, Ottawa.jpg | 200 Metcalfe Street (photographed at night)
w481786829 | brick:95543a house porch2 paint:3b3836 dormer:h heads:arch | c 334 MacLaren Street.jpg | 334 MacLaren Street (photographed at dusk)
w481786808 | brick:95543a house porch2 paint:3b3836 dormer:h heads:arch | c 336 MacLaren Street.jpg | 336 MacLaren Street (photographed at dusk)
w481786805 | brick:84493a house porch1 paint:3b3836 crossgable heads:stone | c 340-342 MacLaren Street.jpg | 340-342 MacLaren Street (photographed at dusk)
w584999232 | brick:95543a house porch1 paint:4a4038 crossgable gable:5a4c3e dormer:g heads:stone | c 352 MacLaren Street.jpg | 352 MacLaren Street (photographed at dusk)
w481786821 | brick:95543a house porch2 paint:55524e crossgable gable:5a4c3e heads:stone | c 356 MacLaren Street.jpg | 356 MacLaren Street (photographed at dusk)
w460440201 | stucco:98958f L2 b3.4 w2.4x1.8 fr:1f1f20 cap:2a2a2c trim:3a3634 | c 37 Flora Street.jpg | Flora Hall Brewing, 37 Flora Street
w481816951 | siding:dcd8cc house porch1 wide paint:e8e6de heads:plain | c 35 Somerset Street.jpg | 35 Somerset Street West (photographed at night)
w264164463 | brick:9a5040 house porch2 wide paint:d8d4c8 heads:arch | c 81 Somerset Street West.jpg | 81 Somerset Street West (photographed at night)
w482248228 | brick:a4502f house porch1 wide peak paint:e8e4dc heads:arch | c 473-477 Kent St, Ottawa.jpg | 473 Kent Street
w482248247 | siding:66686b house porch1 wide paint:e4e2dc gable:5a5c5f heads:plain | c 473-477 Kent St, Ottawa.jpg | 475 Kent Street
w482248187 | siding:66686b house porch1 wide paint:e4e2dc gable:5a5c5f heads:plain | c 473-477 Kent St, Ottawa.jpg | 477 Kent Street
w460109607 | brick:b0503a L1 b3.4 w1.6x1.8 fr:3a3230 | c 365-377 Bank Street.jpg | 365 Bank Street
w264392480 | panel:c8beb4 L15 bands b3 w3x1.7 top3 cap:efefec / s.sw glass:4d6f80 curtain b1.6 top1.2 cap:efefec | c DowntownGatineauAug2022.jpg | the office tower beside Terrasses de la Chaudière, Gatineau
w264404032 | glass:5f8a8a L14 curtain b1.6 trim:dfe5e3 top1.4 cap:e6e8e6 | c DowntownGatineauAug2022.jpg | 30 Victoria, Gatineau
w139560472 | panel:dfded8 L14 b3.2 w1.7x1.4 bal:.xx. rail:panel rc:303234 | c DowntownGatineauAug2022.jpg | 89 Rue Vaudreuil, Gatineau
w670737037 | render:d4d8d4 L10 b3.2 w2.4x1.5 in:3f8270 bal:x.. rail:bars slab:c9cec9 | c Marina Hull Gatineau Skyline (41114203992).jpg | Best Western Plus, 131 Rue Laurier, Gatineau
w40788794 | concrete:b3b0a8 L13 grid b1.9 w1.2x1.6 d.3 top3 | c Marina Hull Gatineau Skyline (41114203992).jpg | Édifice Crémazie, 70 Rue Crémazie, Gatineau
w264851736 | glass:626d76 L6 curtain b1.8 top1.6 cap:7c8688 / ends stone:a48b7f plain cap:7c8688 | c Edward Drake Bldng front 1500 Riverside Ottawa.jpg | Edward Drake Building, 1500 Bronson Avenue
w17677547 | concrete:b0aca3 L3 bands b6 w5x1.4 columns fr:3c4a68 | c Ottawa Stadium exterior baseball Raymond Chabot Grant Thornton Park.jpg | Ottawa Stadium, 300 Coventry Road
w481367175 | brick:964a34 house porch1 paint:ece8e0 up3:stucco-eceae2 crossgable gable:eceae2 roof:55555a heads:plain | c Ottawa, Ontario - 6 McLoed Street.jpg | 6 McLeod Street
w221090932 | stucco:a4392e L1 b4 w2.6x1.6 fr:dccb9c trim:dccb9c glazed | c Newport Restaurant Ottawa.jpg | Newport Restaurant, 322 Churchill Avenue North
w482251203 | brick:9a6450 L2 b3 w1.4x1.4 fr:efeee8 | c Downtown Ottawa 2022.jpg | seen from the air, near Albert and Bronson
w167820948 | buff:b08a64 L3 b3.2 w1.8x1.5 fr:efeee8 | c Downtown Ottawa 2022.jpg | seen from the air, near Slater and Bronson
w167825373 | buff:a8744a L4 b2.6 w1.3x1.5 fr:efeee8 | c Downtown Ottawa 2022.jpg | seen from the air, near Laurier and Bronson
w482251196 | brick:9a5238 L3 b3 w1.6x1.4 roof:6a4a3c | c Downtown Ottawa 2022.jpg | seen from the air, near Slater and Bronson
w620516563 | brick:9a4a38 house porch1 roof:7a5a44 paint:d8cfc0 | c Downtown Ottawa 2022.jpg | seen from the air, Cambridge Street North
w481793810 | render:cfc8ba L3 b4 w2.4x1.5 fr:4a4846 bal:x. rail:panel rc:c9c2b4 blank:e.se | c Downtown Ottawa 2022.jpg | seen from the air, Cambridge Street North
w584817944 | brick:a04c36 house porch1 crossgable gable:e0ddd6 roof:6a4a40 | c Downtown Ottawa 2022.jpg | seen from the air, near Slater and Bronson
w242714748 | render:e4e0d8 L10 b3 w1.6x1.5 / s.sw buff:a07c4e b2.4 w1.8x1.5 fr:e8e6e0 | c Downtown Ottawa 2022.jpg | Bronson Ridge
w242714408 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656139 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656140 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656141 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656142 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656143 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656144 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656145 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656146 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656147 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656148 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656149 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656150 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656151 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656152 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656153 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656154 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656155 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656156 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656157 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w242714436 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w242714439 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656162 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656161 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656160 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656159 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656158 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656163 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656164 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656165 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656167 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656168 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656170 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656171 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w242714435 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w549656173 | brick:a55a3c house porch0 roof:82766a crossgable gable:ecebe6 paint:ecebe6 | c Downtown Ottawa 2022.jpg | row houses behind the Bronson Centre, seen from the air
w479751989 | siding:e6e8e8 house porch0 roof:8a97a0 paint:f0f0ee | c Downtown Ottawa 2022.jpg | seen from the air, behind the Bronson Centre
w479752181 | brick:8a5a48 house porch0 roof:75574a dormer:g paint:ecebe6 | c Downtown Ottawa 2022.jpg | seen from the air, Bronson Avenue
w445919262 | siding:dadbd8 house porch0 roof:6c7f6c | c Downtown Ottawa 2022.jpg | seen from the air, near Percy Street
w245008874 | brick:7c4030 house porch0 roof:75544a | c Downtown Ottawa 2022.jpg | seen from the air, near Percy Street
w245008875 | brick:7c4030 house porch0 roof:75544a | c Downtown Ottawa 2022.jpg | seen from the air, near Percy Street
w479751956 | siding:a5392f house porch0 roof:6c7c7c | c Downtown Ottawa 2022.jpg | seen from the air, near Percy Street
w482003448 | brick:b06a44 L2 b3 w1.4x1.5 cap:50687a fr:efeee8 | c Downtown Ottawa 2022.jpg | seen from the air, beside McNabb school
w258419488 | brick:94503c house porch0 roof:7a6e64 crossgable gable:d8d5ce | c Downtown Ottawa 2022.jpg | seen from the air, near Gloucester and Percy
w375186329 | siding:d6d8da house porch0 roof:75716c crossgable gable:d6d8da | c Downtown Ottawa 2022.jpg | seen from the air, near Gloucester and Percy
w244374377 | brick:9a5f3e L2 plain | c Downtown Ottawa 2022.jpg | Lisgar transformer station
w258418931 | brick:7d4a3a L3 b3 w1.8x1.4 cap:e8e8e4 | c Downtown Ottawa 2022.jpg | seen from the air, near Gloucester and Bay
w132680051 | brick:8a4a38 house porch0 roof:7c685a | c Downtown Ottawa 2022.jpg | seen from the air, beside St Patrick's Basilica
w132680052 | brick:8a4a38 house porch0 roof:7c685a | c Downtown Ottawa 2022.jpg | seen from the air, beside St Patrick's Basilica
w132680054 | brick:8a4a38 house porch0 roof:7c685a | c Downtown Ottawa 2022.jpg | seen from the air, beside St Patrick's Basilica
w132680055 | brick:8a4a38 house porch0 roof:7c685a | c Downtown Ottawa 2022.jpg | seen from the air, beside St Patrick's Basilica
w258418992 | brick:8a4a38 house porch0 roof:7c685a | c Downtown Ottawa 2022.jpg | seen from the air, beside St Patrick's Basilica
w266679516 | brick:8e4a38 L3 b3 w1.4x1.5 | c Downtown Ottawa 2022.jpg | Kent Place
w1594175942 | metal:cc5838 L36 piers b2.9 w1.25x2.9 fr:23272a glass:2f3a40 up33:metal-a9bcc4 low4:concrete-b5b0a6 g5 glazed roof:8f9291 | c Downtown Ottawa Aug 2026.jpg | Odenak, western tower
w1594175941 | metal:cc5838 L31 piers b2.9 w1.25x2.9 fr:23272a glass:2f3a40 up28:metal-a9bcc4 low4:concrete-b5b0a6 g5 glazed roof:8f9291 | c Downtown Ottawa Aug 2026.jpg | Odenak, eastern tower
w1271833261 | stone:b8b0a2 L6 bands b3 w3x1.8 fr:3a3f42 glass:4b5a62 g6 glazed cornice:efece6 roof:edebe6 | c Downtown Ottawa Aug 2026.jpg | Ādisōke, the central library
w628103241 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103237 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103240 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103238 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w250270684 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103239 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103246 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103247 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w628103248 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w250270683 | siding:b9ab92 L3 b3 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | row houses near Albert and Empress, seen from the air
w481793697 | siding:b3a68e L3 b3.4 w1.3x1.2 fr:efece4 low1:brick-93503e roof:7c5c4e | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793690 | brick:a9573f house porch1 crossgable roof:7c5648 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210012 | brick:a9573f house porch1 crossgable roof:7c5648 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793733 | brick:a34c3a L2 b2.8 w1.1x1.7 fr:e8e4dc roof:c4c8ca | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210013 | brick:a34c3a L2 b2.8 w1.1x1.7 fr:e8e4dc roof:c4c8ca | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793735 | brick:a0564a house porch1 roof:8d9a90 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793873 | siding:e2dcd8 house porch1 roof:7d5f56 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793860 | siding:e2cb7c house porch1 roof:b9bfc4 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793711 | brick:9c4b3a L2 b2.8 w1.1x1.6 fr:e8e4dc roof:6d7074 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210045 | brick:9c4b3a L2 b2.8 w1.1x1.6 fr:e8e4dc roof:6d7074 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793751 | siding:dcd9cf L2 b2.8 w1.1x1.5 fr:f0eee8 roof:8d8a84 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210046 | siding:dcd9cf L2 b2.8 w1.1x1.5 fr:f0eee8 roof:8d8a84 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793723 | brick:8a4f3a L2 b2.8 w1.1x1.6 fr:e8e4dc roof:cfd2d0 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793721 | brick:8f5038 L2 b3 w1.2x1.5 fr:efece4 roof:6a5a52 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793728 | brick:96503e house porch1 roof:6c6a69 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210031 | brick:96503e house porch1 roof:6c6a69 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210033 | render:b3a78f L3 b2.6 w1.2x1.5 fr:f0efea up3:siding-e6e4de roof:7a5a4e | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793871 | render:b3a78f L3 b2.6 w1.2x1.5 fr:f0efea up3:siding-e6e4de roof:7a5a4e | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793838 | siding:c2bbab L3 b3 w1.1x1.5 fr:efece4 roof:9a9a98 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793835 | siding:eceae4 house porch0 roof:6e6c6a | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210015 | brick:9a5a48 house porch0 roof:86604f | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793858 | brick:9a5a48 house porch0 roof:86604f | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793877 | buff:b08a6c house porch0 roof:86604f | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793861 | brick:8e4a3a house porch1 crossgable roof:6a4a42 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793687 | siding:ecebe6 L2 b2.8 w1.2x1.4 roof:8a8985 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793826 | siding:eeeeea L2 b2.8 w1.2x1.4 roof:c9cbc8 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w704920012 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7f5c4e | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w481793839 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7f5c4e | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w704920013 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7f5c4e | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w620210028 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7f5c4e | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w620210027 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7f5c4e | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w620210026 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:b9bdbe | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w620210025 | brick:9c5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:b9bdbe | c Downtown Ottawa Aug 2026.jpg | row on Empress Avenue North, seen from the air
w481793734 | brick:96503e L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7c7a78 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210029 | brick:8f5642 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:5f5f62 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210030 | brick:a04a3c L2 b2.7 w1.1x1.7 fr:e8e4dc roof:5b5d61 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793850 | brick:9a5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7d594d | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w620210024 | brick:9a5040 L2 b2.7 w1.1x1.7 fr:e8e4dc roof:6b5a56 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793708 | brick:a04e3e L2 b2.7 w1.1x1.7 fr:e8e4dc roof:7d5a4f | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w250270690 | brick:94503f L2 b2.8 w1.1x1.7 fr:d8d2c8 cornice:5a4a44 roof:6f6d6a | c Downtown Ottawa Aug 2026.jpg | Albert Street, seen from the air
w620210022 | brick:94503f L2 b2.8 w1.1x1.7 fr:d8d2c8 cornice:5a4a44 roof:6f6d6a | c Downtown Ottawa Aug 2026.jpg | Albert Street, seen from the air
w620210021 | brick:94503f L2 b2.8 w1.1x1.7 fr:d8d2c8 cornice:5a4a44 roof:6f6d6a | c Downtown Ottawa Aug 2026.jpg | Albert Street, seen from the air
w481793686 | brick:96503f house porch0 roof:7c4f42 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793837 | brick:8e4a3c house porch1 crossgable gable:b8b5ae roof:5d6064 | c Downtown Ottawa Aug 2026.jpg | seen from the air, near Albert and Empress
w481793865 | brick:8c4a3a house porch1 crossgable roof:7a5a50 | c Downtown Ottawa Aug 2026.jpg | beside the hospital, seen from the air
w620210011 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w620210010 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w620210009 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w481793806 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w620210008 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w481793780 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
w620210016 | brick:8a4636 L4 b3.4 w2.3x2.3 fr:17191b glass:3a444a up4:metal-26282b roof:9a9c9e | c Downtown Ottawa Aug 2026.jpg | apartments that replaced a row of houses on Empress Avenue North
r19545068 | concrete:b9b4aa L4 bands b5.4 w5x1.9 d.6 glass:26282a fr:8f8d88 same | f sopJyZeWhFBtnzIRGuxLxdJ0 | Parking garage of the new Civic hospital, Dows Lake
w68665274 | buff:8a6c50 L21 b3.2 w1.7x1.6 bal:xx. rail:bars rc:9c5348 slab:b5a68c fr:ded9cc / ends siding:d6d0c2 b5 w1.3x1.4 fr:ded9cc | https://www.cbc.ca/news/canada/ottawa/donald-street-fire-1.4942309 | 251 Donald Street
w264549128 | concrete:e2e0d9 L7 piers b4.6 w3.6x1.6 p2x1 in:a59d91 fr:ecebe6 bal:..x rail:panel rc:85827a slab:d5d2ca | https://www.ctvnews.ca/ottawa/article/firefighters-extinguish-fire-on-sandy-hill-balcony/ | Sandy Hill Manor, 225 Wilbrod Street
w1204686454 | metal:d3d6d9 L15 b3 w1.9x1.8 fr:e8eaec bal:xx.. rail:glass rc:d8dcdf g4.6 low2:brick-a04a34 / s.sw brick:a04a34 b3 w1.3x1.8 fr:dfe2e4 bal:...x rail:glass rc:d8dcdf | f 6suZ91BXCxNn2xgW8cmvZSL1 | Éléonore, 225 rue Laurier
w1431502841 | panel:dcdcd8 L13 b3.2 w1.9x2 fr:3a3c40 bal:x.. rail:glass rc:c5cacd slab:b8b8b5 low2:panel-2f343c up13:panel-4a4038 | f 6suZ91BXCxNn2xgW8cmvZSL1 | Le Champlain, behind the Éléonore on the same photograph
w1204686455 | panel:bdb4a5 L12 grid b3.4 w2.6x2 d.4 fr:3a3632 bal:x.. rail:glass g4.5 glazed | https://gatineau.ca/upload/avis_publics/2021921125526_-372869132_16_-_401__rue_champlain.pdf | Loggia sur le Parc, 401 rue Champlain, after the drawing in the City of Gatineau's notice
w1581345349 | buff:e6e2d8 L6 b3.2 w1.5x1.9 fr:6a6a68 g4.4 glazed low1:panel-8a5a40 / ends glass:8fa09c L6 b1.6 fr:8a5a40 | https://www.gatineau.ca/upload/avis_publics/20241029135146_1329229801_259_et_279__boulevard_alexandre-tach%C3%A9.pdf | Student residence of the Université du Québec, after the drawing in the City of Gatineau's notice
w1271829097 | panel:dcdedc L25 grid b3.6 w2.9x2.3 d.3 fr:2e3336 bal:.x. rail:glass inset | https://ottawa.ctvnews.ca/leasing-now-open-for-zibi-rental-building-in-ottawa-1.6683034 | Voda, Zibi's tower on Chaudière Island
w1271829098 | metal:8c3a40 L5 b3.2 w1.3x3.3 s.2 fr:2a2628 g4.6 glazed cap:2a2628 | https://teeplearch.com/?p=5433 | Zibi Block 207, dark red metal over a glass foot
w1126535585 | buff:6e6862 L11 b3 w1.8x1.8 fr:2c2c2e bal:.x.x rail:glass g4.4 glazed | https://renx.ca/index.php/zibi-continues-to-grow-two-more-res-towers-to-lease-up | Aalto II, Zibi, after the builder's drawing
w637642711 | panel:44484c L6 b3 w1x2.2 fr:d8dadc bal:..xx rail:glass g4.8 glazed cap:c4552e | https://allthingshome.ca/about/article/zibi-launches-on-the-gatineau-side/ | O, Zibi, after the builder's drawing
w853574817 | brick:96523c L6 b3.4 w2.4x1.8 p2x1 fr:33363a bal:..x inset rail:bars g4.8 glazed low1:stone-b9ab98 up6:panel-4a4e54 | https://regionalgroup.com/?p=4411 | Milieu, 6 Oblats Avenue
w1089949779 | panel:42464c L10 b2.6 w1.5x2.3 fr:26282c low3:brick-8c4a3a g4.6 glazed cap:e4e4e0 | https://ebcinc.com/?p=5745 | 545 Rideau Street, after the builder's drawing
w1056537121 | siding:8f4b3a L5 piers b4.6 w2.3x1.7 p2x1 in:8d847c fr:2a2a2c low1:stone-d0cabf | https://property.ca/ottawa/29-robinson-avenue-ottawa | Recital, 19 Robinson Avenue, after the builder's drawing
w1056536866 | siding:8f4b3a L5 piers b4.6 w2.3x1.7 p2x1 in:8d847c fr:2a2a2c low1:stone-d0cabf | https://property.ca/ottawa/29-robinson-avenue-ottawa | Recital, 29 Robinson Avenue, after the builder's drawing
w1585721303 | siding:8f4b3a L5 piers b4.6 w2.3x1.7 p2x1 in:8d847c fr:2a2a2c low1:stone-d0cabf | https://property.ca/ottawa/29-robinson-avenue-ottawa | Recital, 134 Robinson Avenue, after the builder's drawing
w1298616591 | panel:403c3b L1 plain cap:6a6a68 roof:66704a | f nnJCPm9jBS5LgLi5FQuLXCAS | Tunney's Pasture Energy Centre: dark slopes under a garden
w1282487454 | metal:54483f L1 plain roof:8c8e8a | https://www.stantec.com/en/news-media/2026/ottawa-district-energy-modernization-celebrates-ribbon-cutting.html | Cliff Energy Centre: a curtain of dark metal under a terrace
w591281537 | buff:c7a956 L2 b3 w2.6x1.9 p1x2 in:7391ab fr:e6e6e2 | f Sm5byDkzUnK5lWFPzF3xG0ax | École Louise-Arbour, 175 Beech Street
w237109086 | stucco:75604e house porch1 wide paint:3a3630 gable:75604e | f 2qUTCL7KVWuW0dop15YzDxzE | Golden Ox, 422 Preston Street
w380490934 | brick:9a969f L2 b3 w1x1.7 cornice:98a5ae fr:d8dce0 | f WN8PEnba0FaCYyFUY8m90gCc | 69 Holland Avenue
w380490910 | siding:b7c6d0 L2 b2.6 w1x1.9 fr:e4e8ea cornice:c8d4db | f WN8PEnba0FaCYyFUY8m90gCc | 71 Holland Avenue
w380490942 | brick:7c3c38 L3 b3.6 w2.3x1.2 fr:e6e6e2 | f WN8PEnba0FaCYyFUY8m90gCc | 75 Holland Avenue
w1263351308 | buff:e4e3df L11 b2.6 w1.3x2.2 in:26282e fr:1e2024 bal:...x rail:bars rc:55585c | https://gatineau.ca/upload/avis_publics/20201221194520_1591382136_11_-_304-310__boulevard_saint-joseph.pdf | Bloome, 308 boulevard Saint-Joseph, after the drawing in the City of Gatineau notice
w1519226082 | stone:cdc6bc L14 b3.2 w2.1x2 fr:2a2c30 bal:..x. rail:glass bd1.6 low1:stone-b9b0a4 / n.s panel:33363c b3 w2.4x2.2 bal:.x. rail:glass | https://www.districtrealty.com/residential-leasing/the-lennox-90-champagne-ave/ | The Lennox, 90 Champagne Avenue South, after the owner's drawing
w1338938023 | stone:d2cabb L1 plain blank:n.e.s.w roof:7d8f5f | https://www.constructioncanada.net/?p=72877 | Gatineau Energy Centre, mostly below ground, after the drawing
w264397147 | concrete:b7b0a2 L12 b4 w3x2.1 bal:x rail:bars rc:3c3a38 slab:cfcabc bd1.6 fr:2c2a28 low2:stone-cdc3ae g5 | https://paramountapts.com/location/the-carson/ | The Carson, 141 Cooper Street
w68587095 | render:e6dfca L12 b4.2 w3.4x2 bal:x rail:panel rc:e9ebf0 slab:bdb8ae bd1.6 fr:3a3a3c low1:brick-3c3c44 g4 glazed | https://paramountapts.com/location/rideau-park-apartments/ | Rideau Park Towers, 1801 Frobisher Lane
w167468118 | concrete:bdb8ac L20 bands b5.2 w4.6x1.5 p4x1 bal:xx.. rail:panel rc:c6c2b8 fr:2e2a28 bd1.4 | https://paramountapts.com/location/centretown-place/ | Centretown Place, 400 Slater Street
w321903566 | brick:96492f L3 b4 w2.6x1.4 p3x1 trim:d8d4c8 cornice:e6e6e2 fr:e8e8e4 same | https://paramountapts.com/location/acadia-apartments/ | Acadia Apartments, 374 Lafontaine Avenue
w458000567 | stucco:c4b7a0 L2 house porch1 paint:3f4456 fr:3f5668 gable:c4b7a0 | https://taggart.ca/offices-for-lease/ | 444 MacLaren Street
w131639111 | buff:cfa869 L8 piers b3 w1.8x1.9 in:403e3c fr:4a4c50 cornice:b38e54 low1:stone-cdc8bc g4.6 glazed | https://www.capitalmodern.ca/modern-places/savoy-hotel | ARC The Hotel, 140 Slater Street, once the Savoy
w59377356 | concrete:b9ad97 L14 grid b2.9 w1.6x1.8 d.5 fr:2c2a28 g5 glazed | https://www.capitalmodern.ca/modern-places/219-laurier-ave-west | 219 Laurier Avenue West
w258419395 | concrete:d6ccb6 L5 grid b3 w1.6x1.6 d.4 fr:2e2e30 g4.6 columns | https://www.capitalmodern.ca/modern-places/kent-medical | Kent Medical Building, 381 Kent Street
w40836248 | stone:cfc4ad L6 b3.2 w1.6x2.5 p2x2 fr:5e4844 trim:ddd4c0 cornice:d9d0bb | https://www.capitalmodern.ca/modern-places/wellington-building-addition | Wellington Building, 180 Wellington Street
w167816507 | concrete:c0b5a3 L4 grid b3.3 w2x2.7 d.5 fr:34343a g5.4 columns | https://www.capitalmodern.ca/modern-places/podium-building | Podium Building, 300 Sparks Street
w68710212 | concrete:c6b99d L7 bands b6 w5.4x1.1 p4x1 s1.3 fr:2e2a28 | https://www.capitalmodern.ca/modern-places/colonel-by-hall | Colonel By Hall, University of Ottawa
w55411723 | render:e4e4e1 L7 piers b5.4 w4.8x1.8 p4x1 in:62656c fr:e0e0dd g4.4 | https://www.capitalmodern.ca/modern-places/116-lisgar | 116 Lisgar Street
w257836314 | brick:8c4c30 L13 b4 w2.4x1.8 bal:x rail:panel rc:dad7cc slab:d0ccc0 fr:4a3c34 / ends brick:8c4c30 b7 w.9x1.2 | https://www.capitalmodern.ca/modern-places/the-elphin | The Elphin, 370 Metcalfe Street
w264388282 | stone:aaa291 L3 piers b3.2 w2.2x2.6 p2x2 in:8e9088 fr:33393a cornice:b0a897 g5 glazed | c 109 Bank - Albert - 04.jpg | 109 Bank Street, once Ottawa Hydro
w264535157 | brick:bdb9b0 L4 b2.4 w1.1x1.9 p1x2 arch fr:3c3a38 trim:d6d3ca cornice:c9c6bd glazed | c 109-117 Bank St, Ottawa.jpg | 111 to 117 Bank Street
w584817954 | brick:a3543a L3 b2.3 w1x1.8 arch fr:33302e cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w584817955 | brick:a3543a L3 b2.3 w1x1.8 arch fr:33302e cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w249207941 | brick:a8563a L3 b2.5 w1.1x1.9 arch fr:33302e cornice:8f8a82 glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w584817956 | brick:b0603e L3 b2.3 w1x1.8 lintel fr:e4e2dc cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w584817957 | brick:b0603e L3 b2.3 w1x1.8 lintel fr:e4e2dc cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w584817958 | brick:a85a3c L3 b2.3 w1x1.8 lintel fr:33302e cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w584817959 | brick:a85a3c L3 b2.3 w1x1.8 lintel fr:33302e cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w265138075 | brick:8c4a38 L3 b2.3 w1x1.8 lintel fr:33302e cornice:3e302a glazed | c 131-157 Bank Street.jpg | 133 to 157 Bank Street
w249207712 | brick:a64c36 L3 b3.6 w1.1x1.8 arch fr:6f7478 trim:9c4a34 cornice:a04a34 low1:panel-4a3a34 glazed | c 132 Bank - Slater.jpg | 132 Bank Street
w264789614 | render:cfcfca L4 b6.6 w5.4x2.2 p4x2 fr:4a4c4e trim:c4c4be glazed | c 200 Sparks St, Ottawa - 03.jpg | 200 Sparks Street
w264389422 | render:cfcdc8 L2 b2.2 w1.8x1.5 fr:44464a glazed | c 203-209 Bank Street.jpg | 203 Bank Street
w244374662 | brick:6a4438 L3 b3 w1x1.8 lintel fr:dcdcd8 trim:8a6a5c cornice:4a322a glazed | c 211 Bank Street.jpg | 211 Bank Street
w617651266 | brick:8a4736 L2 b3.8 w1.1x1.9 fr:dcdcd8 cornice:3a2e2a glazed | c 219 Bank St.jpg | 213 Bank Street
w131908854 | brick:ae6440 L3 b3.6 w2.4x2.4 p3x2 arch fr:4c5054 trim:c4bfb2 cornice:c9c4b8 glazed | c 219 Bank St.jpg | 217 Bank Street
w765258650 | render:dcdbd6 L3 b2 w.9x2 fr:3a3a3c cornice:2e2e30 glazed | c 219 Bank St.jpg | 219 to 227 Bank Street
w131908846 | render:dcdbd6 L3 b2 w.9x2 fr:3a3a3c cornice:2e2e30 glazed | c 219 Bank St.jpg | 219 to 227 Bank Street
w264388285 | stone:b8af9c L5 b3.2 w1.5x1.6 p3x1 fr:e0ded6 trim:55565a cornice:b4ab98 g4.6 glazed | c 220 Sparks St, Ottawa.jpg | 220 Sparks Street, at Bank Street
w131908191 | brick:9c4c36 L3 b3.2 w1.3x2 fr:46545a trim:8a4232 cornice:33282a glazed | c 243-249 Bank St.jpg | 243 to 249 Bank Street
w131908188 | panel:72737c L7 bands b4.4 w3.8x1.4 p5x1 fr:e2e2e2 g4.4 glazed blank:nw.se | c 243-249 Bank St.jpg | Imperial Building, 251 Bank Street
w131639574 | concrete:d0cbc0 L11 b5 w3.8x2 bal:x rail:panel rc:4c5259 slab:d2cec4 bd1.6 fr:3a3a3c / ends concrete:d0cbc0 plain | c 250-252 Lisgar St, Ottawa.jpg | 258 Lisgar Street
w131639131 | brick:6c7379 L4 bands b5 w4.4x1.5 p4x1 fr:d4d4d4 glazed | c 271-277 Bank St.jpg | 271 Bank Street
w310452098 | brick:a5583a L2 house porch1 gable:a5583a heads:arch paint:7a4a34 | c 287 Lisgar St, Ottawa.jpg | 281 Lisgar Street
w131639135 | brick:8c4a34 L1 piers b4 w1.9x3.8 p2x3 s1.4 in:a8946f trim:c0a87e cornice:c0a87e fr:4a463e same | c 294 Bank Street.jpg | 294 Bank Street, once the Bank of Montreal
w585000496 | buff:a87f55 L2 b2.6 w1.5x2.2 fr:cfd6dc trim:8a3b33 cornice:7e322c g4.6 glazed | c 301-305 Bank Street.jpg | 301 to 305 Bank Street
w131639134 | brick:8a4c38 L2 b2.6 w1.5x2 fr:2c2c2e trim:b89a6a cornice:b89a6a g4.6 glazed | c 301-305 Bank Street.jpg | 307 Bank Street
w460109608 | render:9ea1a3 L2 b6 w5x1.4 p3x1 fr:2c3238 low1:panel-26313c glazed | c 323 Bank Street - 02.jpg | 323 Bank Street, north part
w305170192 | brick:a8653e L2 b11 w4.6x2.8 p3x2 s1.6 arch fr:8f6236 trim:d0a080 cornice:d3aa90 g4.5 glazed | c 323 Bank Street - 04.jpg | Barrymore's, 323 Bank Street
w305170066 | buff:b39a6c L2 b2.6 w1.2x2 fr:35616a cornice:4a4038 low1:stone-cfccc4 glazed / se stucco:e3d3ac b3.4 w1.2x1.9 fr:3a7f8c | c 359-363 Bank Street.jpg | 359 to 363 Bank Street
w458001162 | brick:b04a30 L2 b4.6 w2.2x2.2 p2x2 arch fr:2c2a28 cornice:5c3028 low1:panel-2e2e32 glazed | c 365-375 Bank Street.jpg | 365 to 375 Bank Street
w460109610 | panel:b4bcc0 L2 bands b6 w5x1.5 p3x1 fr:3a3c40 glazed | c 391 Bank Street - 03.jpg | 391 Bank Street
w460109611 | brick:7e4034 L1 cornice:2e2e30 glazed | c 395 Bank Street.jpg | 395 Bank Street
w460440205 | brick:a8553a L2 b3.4 w1.2x1.6 arch fr:e4e0d8 cornice:33302e low1:panel-33363c glazed | c 425 Bank Street.jpg | 425 Bank Street
w313342274 | stucco:c8875c L3 b3 w1.1x1.9 fr:dcdce2 roof:4a342c low1:panel-2c2c32 glazed | c 430 Bank St, Ottawa.jpg | 434 Bank Street
w375748979 | brick:5e302b L3 b5 w2.4x2.2 p3x2 arch fr:e4e4e0 trim:6a3a32 cornice:7a6a5c glazed | c 430 Bank St, Ottawa.jpg | 432 Bank Street
w621042829 | brick:b8362c L4 b2.3 w1.3x1.8 fr:cfdfe8 trim:d8867a cornice:2c2426 glazed | c 430 Bank St, Ottawa.jpg | 428 Bank Street
w460440206 | metal:b3a98c L1 cornice:a89e82 glazed | c 455 Bank Street - 01.jpg | 451 Bank Street
w460440207 | panel:d2d2d0 L2 b5.2 w4.6x2 p4x1 fr:5a5c60 glazed | c 455 Bank Street - 01.jpg | 455 Bank Street
w257710222 | buff:7a5f3c L4 b4.6 w1.6x2 p2x2 fr:ecece8 trim:c8c0b0 lintel same | c CFMS DSC 0005 (4980925251).jpg | The Wallace, Elgin Street
w257836095 | brick:a5553c L3 b3.4 w1.4x2.1 fr:e6e4dc trim:b9b2a4 lintel bal:...x rail:bars rc:d8cdb4 slab:d8cdb4 same | c CFMS DSC 0006 (4980922995).jpg | Queen Mary Apartments, Elgin Street
w257710776 | brick:8f4a3c L3 b3 w1.3x1.8 fr:e8e8e6 trim:c4a894 cornice:c8c4ba same | c CFMS DSC 0066 (4981428198).jpg | The Waverley, Elgin Street
w257710775 | brick:6c3c38 L2 b4 w1.4x2.2 p2x2 fr:eaeae6 trim:2c6a48 cornice:cdb08c glazed | c CFMS DSC 0066 (4981428198).jpg | 336 Elgin Street
w31813278 | concrete:dedcd6 L12 b4 w2.8x2 bal:x rail:panel rc:e4e2dc slab:e0ded6 fr:4c4c4c | c CFMS DSC 0059 (4981441014).jpg | The Business Inn, 180 MacLaren Street
w257711073 | brick:96523e L3 b2.8 w1.2x2 fr:e4e4e0 trim:bdae9a lintel same | c CFMS DSC 0068 (4981421154).jpg | 351 to 361 Elgin Street
w257711134 | stone:a9a7a2 L1 piers b3.6 w1.8x3.8 p2x3 s1.2 in:8f8d88 cornice:b0aea8 same | c CFMS DSC 0070 (4980811763).jpg | 366 Elgin Street, once a bank
w257711172 | brick:5f4336 L2 b3.6 w1.7x1.7 fr:dcdcd8 glazed | c CFMS DSC 0071 (4981416858).jpg | 340 Elgin Street
w257711178 | brick:5c3d33 L2 b3 w1.7x1.6 p2x1 fr:2e2a28 glazed | c CFMS DSC 0071 (4981416858).jpg | 342 to 346 Elgin Street
w257835795 | buff:8a7452 L4 b3.4 w1.4x1.9 p2x2 fr:e8e8ea trim:cfc8b8 cornice:d8d2c4 lintel same | c CFMS DSC 0048 (4981465350).jpg | Annedale Court, Elgin Street
w257845745 | buff:5f4a38 L4 b3.6 w1.6x2 fr:e8e8e4 trim:bdb4a2 lintel low1:stone-b4ac9e same | c CFMS DSC 0014 (4981515498).jpg | Park Square, Elgin Street
w257836096 | brick:8a4238 L3 b3.2 w1.3x2 fr:d8d2c4 trim:a89e90 lintel same | c CFMS DSC 0041 (4981474332).jpg | beside Queen Mary Apartments, Elgin Street
w257697575 | brick:52403a L1 cap:cfd0cc glazed | c CFMS DSC 0082 (4980792953).jpg | the bank at Elgin and Somerset
w257845746 | brick:74463a L3 b3 w1.1x1.7 fr:e8e8e4 porch2 paint:8d97a6 roof:4a4b4f same | c Elgin - Argyle.jpg | 437 to 443 Elgin Street
w543217643 | brick:74463a L3 b3 w1.1x1.7 fr:e8e8e4 porch2 paint:8d97a6 roof:4a4b4f same | c Elgin - Argyle.jpg | 437 to 443 Elgin Street
w543217644 | brick:74463a L3 b3 w1.1x1.7 fr:e8e8e4 porch2 paint:8d97a6 roof:4a4b4f same | c Elgin - Argyle.jpg | 437 to 443 Elgin Street
w543217645 | brick:74463a L3 b3 w1.1x1.7 fr:e8e8e4 porch2 paint:8d97a6 roof:4a4b4f same | c Elgin - Argyle.jpg | 437 to 443 Elgin Street
w257845744 | brick:a85c3e L3 b3.4 w1.2x1.7 fr:e4e0d8 trim:b09a84 roof:2c2c2e same | c Elgin - Argyle.jpg | the row at Elgin and Argyle
w543217638 | brick:a85c3e L3 b3.4 w1.2x1.7 fr:e4e0d8 trim:b09a84 roof:2c2c2e porch2 paint:c8b498 same | c Elgin - Argyle.jpg | the row at Elgin and Argyle
w543217639 | brick:a85c3e L3 b3.4 w1.2x1.7 fr:e4e0d8 trim:b09a84 roof:2c2c2e porch2 paint:c8b498 same | c Elgin - Argyle.jpg | the row at Elgin and Argyle
w543217640 | brick:a85c3e L3 b3.4 w1.2x1.7 fr:e4e0d8 trim:b09a84 roof:2c2c2e porch2 paint:c8b498 same | c Elgin - Argyle.jpg | the row at Elgin and Argyle
w543217641 | brick:a85c3e L3 b3.4 w1.2x1.7 fr:e4e0d8 trim:b09a84 roof:2c2c2e porch2 paint:c8b498 same | c Elgin - Argyle.jpg | the row at Elgin and Argyle
w257845927 | brick:8a3f36 L3 b3.6 w2.2x1.9 p3x1 fr:eceae4 trim:b8a48c bal:.x.. rail:bars rc:8a5048 same | c Elgin Street, Ottawa 20130907 112749.jpg | Holbrook, Elgin Street
w131639532 | brick:8f4434 L2 plain cornice:5d7f86 g4.6 glazed | c Elgin Street, Ottawa 20130907 112944.jpg | The Elgin, once a cinema, 216 Elgin Street
w131639531 | brick:8f4434 L2 plain cornice:5d7f86 g4.6 glazed | c Elgin Street, Ottawa 20130907 112944.jpg | The Elgin, once a cinema, 216 Elgin Street
w617647298 | brick:9a5a40 L2 b3 w1x1.7 fr:3a3a3a trim:a8664c low1:render-c9c0ae | c Food truck Lisgar Bank - 01.jpg | Lisgar Street, behind Bank Street
w249207943 | buff:b3935e L3 b5.4 w4.8x2.4 p4x1 fr:4a443c trim:d0b98c cornice:a58852 g5 glazed | c Jack Layton Building - 03.jpg | Jack Layton Building, 161 Bank Street
w264198624 | render:d9d8d4 L2 b5.6 w5x3 p4x2 fr:6a6e70 g5 glazed | c L esplanade Laurier - podium.jpg | L'Esplanade Laurier, the lower part on Bank Street
w87372258 | stone:b9b6ae L3 b7 w3x1 p3x1 s2 fr:4c463c trim:c4c4c2 same | c Lisgar Collegiate Institute South's Building.jpg | Lisgar Collegiate, South's Building
w68588412 | stone:8b8373 L4 b4 w2x2.4 p2x2 arch fr:3a3a3a trim:a89e88 roof:b5b3ac same | c Lisgar Collegiate Institute east wing Ottawa.jpg | Lisgar Collegiate Institute
w239931353 | brick:8a4038 L3 house porch1 gable:93a7b8 paint:e8ece8 heads:arch roof:3c4048 | c Magee House.jpg | HMCS Bytown officers' mess, 78 Lisgar Street
w167815887 | panel:c9d0d0 b3.2 w2.6x2.2 bal:x.. rail:glass slab:dfe4e4 fr:7c8688 | c Metcalfe - Lisgar.jpg | Tribeca, 91 Nepean Street
w264527835 | panel:d9dbdb L3 b5.4 w4.2x2.2 p4x1 fr:7fa3b8 g5.2 glazed | c Metcalfe - Lisgar.jpg | Lofts at Tribeca, 197 Lisgar Street
w584817994 | brick:96402f L3 b3.4 w1.4x2.4 p1x2 fr:cfcac0 trim:8c5a48 cornice:6f8078 g4.6 glazed | c Somerset House - 01.jpg | Somerset House, 352 Somerset Street West
w258419363 | brick:a04e38 L3 b3 w1.2x1.8 arch fr:3c3834 trim:8a4232 cornice:a83a34 low1:panel-b8322e glazed | c Staples - 403 Bank Street.jpg | 403 Bank Street
w249206854 | buff:ae8756 L3 b3 w1.4x2.2 p2x2 fr:3a2c2a trim:c9a874 cornice:5e302c g4.8 glazed | c Sunburst Building - 01.jpg | Sunburst Building, 125 Bank Street
w55448969 | stone:c9ae82 L9 b3.6 w2.8x2 p2x1 fr:3a3d42 trim:bfa57c low1:stone-9c9da0 glazed cornice:bfa57c | c -4058 - 165 Sparks Street Booth Building (3).jpg | Booth Building, 165 Sparks Street
w264882552 | brick:c0834f L3 b2.8 w1.5x2.6 arch fr:3f7f80 trim:7a2f33 cornice:7a2f33 g4.6 glazed | c Ottawa Dover Building.jpg | Dover Building, 185 Sparks Street
w264882553 | brick:ad5a38 L3 b2.05 w1.25x2.2 arch fr:2f2a28 trim:8a4a34 cornice:3a2624 g4.6 glazed | c Ottawa Brouse Building.jpg | Brouse Building, 181 Sparks Street
w264882554 | buff:c79c60 L3 b2.65 w1.7x2.2 fr:2b2b2c trim:b98d58 cornice:1f5650 g4.6 glazed | c Ottawa Slater Building.jpg | Slater Building, 177 Sparks Street
w167464007 | stone:cdc7ba L4 piers b4.4 w2x2.1 d.7 fr:4d5a5c cornice:c5beb0 same | c Canadian Bank of Commerce Building, Ottawa.jpg | Canadian Bank of Commerce, 119 Sparks Street: its columns are ribs here
w167464013 | stone:cfc8ba L3 b5 w2x3 d.5 fr:2c2e30 trim:c4bcac cornice:c4bcac same | c OT AWA, Sparks - 01.jpg | Bank of Nova Scotia, 125 Sparks Street
w167464011 | stone:cdbf9e L3 b2.5 w1.4x2.2 arch fr:47787a cornice:27524a low1:granite-2c4540 glazed | c Ottawa Bate Building.jpg | 115 Sparks Street
w167464009 | buff:c0a772 L6 b3.3 w2.3x2 fr:2d3135 trim:8f8a7c cornice:272b30 low2:stone-b3afa4 g4.6 glazed | c Ottawa Bate Building.jpg | Bates Building, 109-111 Sparks Street
w167464015 | buff:8f7a60 L8 piers b2.8 w1.7x1.9 in:5f7079 fr:4d5a60 cornice:8a7458 low1:stone-c9a58a g5.4 glazed | c -7391 - 107 Sparks Street Birks Building (1).jpg | Birks Building, 107 Sparks Street
w264885395 | stone:b5a27a L3 b2.7 w1.3x2.2 arch fr:4a2f26 trim:c0ae88 cornice:d6d3cc low1:stone-c8bda2 g4.8 glazed roof:868b90 | c -4640 - 93 Sparks Street Canada's Four Corners Building (1).jpg | Canada's Four Corners Building, 93 Sparks Street
w264885396 | brick:93432f L4 b2.5 w1.2x2.2 arch fr:3a2a26 trim:a85a42 cornice:a04c38 | c -4640 - 93 Sparks Street Canada's Four Corners Building (1).jpg | Red brick behind the Four Corners Building, 90 Wellington Street
w264882551 | brick:9c5049 L3 b1.75 w1.05x2.4 arch fr:4b7270 trim:c2ac8a cornice:2a3a3a low1:stone-6f7a76 g4.8 glazed | c 156 Sparks - 01.jpg | 156 Sparks Street
w264789616 | buff:b8794a L3 b3.2 w2.4x1.8 p2x1 fr:6d5f55 trim:a86a40 cornice:8f5c3c low1:stone-d5cfc2 glazed | c CBC - Sparks.jpg | CBC's front on Sparks Street
w264789617 | brick:9f5338 L4 b2.9 w1.2x2 arch fr:4f8a90 cornice:3c5a50 low1:stucco-d9b878 glazed | c CBC - Sparks.jpg | Red brick beside the gymnasium, Sparks Street
w264882555 | brick:b5784a L4 b2.4 w1.3x1.9 cornice:7a3f2c glazed | c 152 Sparks St, Ottawa.jpg | 148 Sparks Street
w264885394 | stone:b7a070 L3 b3.3 w1.5x2.3 fr:33363a trim:a8915f cornice:a8915f g5.4 same | c Union Bank Building Sep 29, 2018.jpg | Union Bank, 128 Wellington Street
w264692941 | panel:b0b7bb L14 bands b4.5 w4.5x2.3 p3x1 glass:6a8796 fr:8f979c low2:granite-9a9a98 g5 glazed / nw panel:b0b7bb punch b3.7 w2.2x2 fr:4a5f60 low4:stone-cfc8bc | https://obj.ca/feds-to-acquire-queen-street-office-tower/ | Glass bands over a stone colonnade on Queen Street, stone fronts on Sparks
w222906204 | brick:5b473e L5 b3 w1.9x1.6 p3x1 fr:e2ded2 trim:b9ae9a cornice:b9ae9a | c Windsor Arms Apartments, Ottawa, Ontario - Primary elevation (north).jpg | Windsor Arms, 150 Argyle Avenue
w264198641 | brick:8d4a39 L9 piers b3.5 w1.8x1.5 in:b3b1ab fr:d9d9d6 low1:concrete-a8a297 up9:concrete-d8d4c8 | https://villagiaintheglebe.com | Villagia in the Glebe, 480 Metcalfe Street
w1594177564 | buff:c3ae8e L12 b2.9 w1.5x2 fr:32363b bal:x..... rail:glass low3:stone-b6a68f | https://artefactonargyle.com | Artefact, 100 Argyle Avenue
w585752208 | brick:7a4b3a L6 grid b3.8 w2.9x2.2 fr:29292b up6:panel-cfcdc8 low1:concrete-cfccc6 / ends panel:4a4644 b4 w1.4x1.6 | https://condos.ca/ottawa/18-hawthorne-avenue-ottawa | The Mia, 18 Hawthorne Avenue
w481825671 | stone:b6ae9b house porch0 peak gable:7c4c38 paint:5b3c2b roof:5a4c42 | c Powell House, 27 Clemow.jpg | Powell House, 27 Clemow Avenue
w485206989 | stucco:706961 house porch0 paint:ecebe6 roof:5f8a6c dormer:g heads:plain | c Ottawa, Ontario - 75 Daly avenue - 1.jpg | 75 Daly Avenue
w458600455 | stone:9a948a house porch0 paint:2f5246 dormer:g roof:6c6a68 heads:plain | c 174-176 King Edward Ave, Ottawa.jpg | 176 King Edward Avenue
w460841747 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 103 James Street
w460841748 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 105 James Street
w460841749 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 107 James Street
w460841750 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 109 James Street
w460841751 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 111 James Street
w460841752 | brick:b1583a house porch0 paint:e6e2da roof:55606a heads:arch | c Hollywood-Parade-1.jpg | Hollywood Parade, 113 James Street
w584485075 | brick:b4603e house porch2 paint:e9e8e2 roof:7f8c85 heads:plain | c Queale Terrace - image 1.jpg | Queale Terrace, 304 Queen Elizabeth Driveway
w584485074 | brick:b4603e house porch2 paint:e9e8e2 roof:7f8c85 heads:plain | c Queale Terrace - image 1.jpg | Queale Terrace, 306 Queen Elizabeth Driveway
w584485073 | brick:b4603e house porch2 paint:e9e8e2 roof:7f8c85 heads:plain | c Queale Terrace - image 1.jpg | Queale Terrace, 308 Queen Elizabeth Driveway
w584485072 | brick:b4603e house porch2 paint:e9e8e2 roof:7f8c85 heads:plain | c Queale Terrace - image 1.jpg | Queale Terrace, 310 Queen Elizabeth Driveway
w481678180 | brick:b4603e house porch2 paint:e9e8e2 roof:7f8c85 heads:plain | c Queale Terrace - image 1.jpg | Queale Terrace, 312 Queen Elizabeth Driveway
w68709925 | buff:86694a L4 b3.6 w1.3x1.9 p1x2 fr:e8e8e4 trim:c9c2b2 cornice:5f7a68 | c Imaculata, Ottawa.jpg | Immaculata High School, 140 Main Street
r12400217 | brick:5d3b2f L2 b4.6 w2.7x2.2 p3x2 fr:e6e4de trim:c9bd9a cornice:c9bd92 low1:brick-5d3b2f roof:7a3036 | c Mutchmor School Ottawa.jpg | Mutchmor Public School, 185 Fifth Avenue
w68586234 | brick:a04c36 L3 b3.4 w2.1x2.6 p2x2 fr:e8e8e6 trim:d8d4c8 cornice:e6e4de low1:stone-b5b0a4 g2.6 same | c Crichton St School.JPG | Former Crichton Street School, 200 Crichton Street
w110560917 | metal:2e2f31 L2 bands b2.6 w2.5x2.8 fr:232427 g4.6 glazed cap:26272a trim:26272a | c Ottawa train station 2013 2.jpg | Ottawa Train Station, 200 Tremblay Road: black steel and glass, without its roof trusses
w68586385 | brick:70403a L3 b3 w1.3x1.8 p2x2 fr:e6e6e2 trim:c8bfae roof:5f6266 | c AshburyFront.JPG | Ashbury College, 362 Mariposa Avenue
w68588545 | brick:6a564b L3 b3.2 w1.3x1.9 fr:3a3a3c trim:b7ab9c cornice:b7ab9c | c Université du Québec en Outaouais, Lucien-Brault.jpg | Université du Québec en Outaouais, Lucien-Brault: without the blue glass over its entrance
r2169135 | buff:cdb98e L3 b3 w2.4x2.4 p3x3 fr:36484e trim:d9caa2 cornice:d9caa2 | c UQO1.jpg | Université du Québec en Outaouais, Alexandre-Taché: without its curved glass corners
r4496956 | stone:cbbf9f L4 b3.6 w2.2x1.9 p2x2 fr:5a6670 trim:b5a98c cornice:b5a98c | c Université Saint-Paul.jpg | Saint Paul University, 223 Main Street
w68586959 | brick:8c5a48 L2 b7 w4x1.4 p3x1 fr:dcdcd8 cornice:c9bfae mask:..x | c Ra center ottawa.jpg | RA Centre, 2451 Riverside Drive
w68657640 | brick:9c6248 L2 bands b3 w2.7x1.8 p3x2 fr:e6e6e2 trim:cfc9bc cornice:b9a894 | c TP - Standards Bldg.jpg | Standards Building, 151 Tunney's Pasture Driveway
w86332480 | panel:9c9b9b L3 b4.2 w2.2x2 fr:6f8585 glass:7fa5a2 cap:8f8b86 | c Laboratory Centre for Disease Control.jpg | Laboratory Centre for Disease Control, 100 Eglantine Driveway
w215611160 | concrete:b7ac9e L9 grid b4.2 w3.4x2.3 d.8 p3x1 glass:6fa3a0 g4.8 columns / ne glass:5f9490 curtain b1.6 fr:b9bcc0 | c 105, rue de l Hotel-de-Ville.jpg | 105 rue de l'Hôtel-de-Ville
w477371936 | buff:c2a878 L2 b2.6 w1.2x1.9 fr:5a2f3a trim:5f7d98 cornice:4f6a84 roof:6f8fa8 | c 163-165 promenade du Portage.jpg | 163-165 promenade du Portage
w477371964 | brick:9c5a3c L3 b2.2 w1.1x2 arch fr:e6e6e2 cornice:3f5a50 glazed | c 169 - 175 promenade du Portage.jpg | 175 promenade du Portage
w232951504 | buff:b08a66 L5 b2.2 w1.7x1.4 trim:d3ccbd slab:d3ccbd | c Geological Survey of Canada.JPG | Geological Survey of Canada, the lower building between 601 and 615 Booth Street
w68609423 | stone:a9a79f L2 b3.6 w1.2x1.9 fr:e8e8e4 trim:b8b5ac roof:8f8f8b | c Hull, Québec, Château Monsarrat - 0.JPG | Château Monsarrat, 100 rue du Château
w68588654 | stone:a4a39d L2 b3.4 w1.4x1.8 fr:e8e8e4 trim:b5b3ac roof:8d9092 | c Gatineau, Québec - maison Wright-Scott.jpg | Maison Wright-Scott, 28 boulevard Alexandre-Taché
w68588551 | buff:d3aa79 L2 b3.4 w2.2x1.7 fr:e6e6e2 trim:b4553d cornice:b4553d | c Gatineau Mosque .IMG 4651.jpg | Centre islamique de l'Outaouais, 4 rue Lois (drawn by js/more-churches.js)
w116622289 | brick:9c402c L2 b3.4 w2x2.6 fr:3a3c3e trim:cdbf9f cornice:cdbf9f | c Banque de Montreal - 40 promenade du Portage.jpg | former Banque de Montréal, 40 promenade du Portage
w161995086 | stone:a39d8e L3 b3 w1.4x2.1 fr:ddd8c4 trim:c0b9a2 roof:4a4b4e | c Conservatoire de musique de Gatineau.JPG | Conservatoire de musique de Gatineau, 430 boulevard Alexandre-Taché: without its pointed gables
w477371929 | stone:8f8b82 L3 b3 w1.1x1.6 fr:e8e8e4 trim:a39e93 roof:3e3f42 | c Maison Basile-Carriere - 01.jpg | Maison Basile-Carrière, 85 rue Victoria
w477371969 | brick:a34436 L4 b3.8 w1.8x1.4 fr:e6e6e2 trim:7e3038 roof:56585b | c 95, rue Victoria.jpg | 95 rue Victoria
w477886877 | siding:e4e6e6 L2 b2.8 w1x1.5 fr:ecece8 roof:9a9d9e porch | c 243-245, rue Champlain.jpg | 243-245 rue Champlain
w79880277 | brick:7d4a40 L2 b4 w2.4x2.4 arch fr:3a3c3e trim:cfc4b0 roof:7f9f94 | c Ottawa Mosque.jpg | Ottawa Mosque, 251 Northwestern Avenue (drawn by js/more-churches.js)
w237124266 | concrete:a9a596 L9 b3.8 w3x1.4 fr:d6d6d0 bal:x rail:panel rc:aaa598 slab:b4b0a4 bd1.8 balon:sw.ne | k 55946306 | apartments at 116 Empress Avenue, with the Chinese Christian Church in the building
w637672996 | glass:9fb2b8 L2 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Hurdman - 01.jpg | Hurdman station
r21864577 | glass:9fb2b8 L2 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Tunney's Pasture Station 2386.jpg | Tunney's Pasture station
w668491621 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Bayview Station 7840.jpg | Bayview station, the hall of Line 1
w668491623 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Bayview new.jpg | Bayview station, the platforms of Line 2
w1267718231 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Bayview new.jpg | Bayview station, the newer platform
w668486968 | panel:a9aaab L3 b8 w1.3x3.4 p1x3 fr:4c5154 low1:stone-aaa69d cap:c3c6c8 roof:b4b8bb | c Pimisi - 01.jpg | Pimisi station
w9933590 | panel:a9aaab L3 b8 w1.3x3.4 p1x3 fr:4c5154 low1:stone-aaa69d cap:c3c6c8 roof:b4b8bb | c Pimisi Station 2314.jpg | Pimisi station, the entrance on Booth Street
w415389923 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c UOttawa - 01.jpg | uOttawa station
w407674267 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Lees Station 3652.jpg | Lees station
w407674239 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Q7832872 Tremblay Station 01.jpg | Tremblay station
w1267721874 | glass:9fb2b8 L1 curtain b1.5 trim:a4adb0 cap:c3c7c9 roof:b9bdc0 | c Corso Italia station.jpg | Corso Italia station
`;
export const SEEN = new Map(LINES.trim().split('\n').filter(Boolean).map((l) => { const [id, look, source, what = ''] = l.split('|').map((s) => s.trim()); return [id, { look, source, what }]; }));
