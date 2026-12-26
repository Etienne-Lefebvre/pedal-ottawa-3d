// Monuments that the ride draws in a plain form: a standing figure in bronze on a plinth of stone, a bust, a cross, an upright slab or a boulder. Where they stand is OpenStreetMap's, and that they are of this
// kind is its tag or their name; the figures themselves aren't modelled, and how high a plinth is, is assumed. Left out: seated and riding figures, groups, sculptures and totem poles, which nobody would know again like that.
// id: [what, the height of the plinth in metres, how many figures]
const P = 2.6, V = 1.1, S = 1.5; // Parliament Hill, the Valiants Memorial, elsewhere
export const MONUMENTS = {
  w309495052: ['figure', P], w1282583150: ['figure', 3.4], w1282583148: ['figure', P], w1282583168: ['figure', P], w1282583167: ['figure', P], w1282583149: ['figure', P], w309495058: ['figure', 3.4], w309495043: ['figure', 4.2], w514015714: ['figure', P, 2], // Laurier, Macdonald, Mackenzie, Borden, King, Diefenbaker, McGee, Victoria, Baldwin and LaFontaine
  n4414020189: ['figure', 2], n1676174386: ['figure', S], n7142007583: ['figure', 2.2], n7283468663: ['figure', 2.2], n5629071493: ['figure', S], n5155559383: ['figure', S], n473263782: ['figure', S], n5015738130: ['figure', .6], n4851615122: ['figure', S], n5676165157: ['figure', S], n2801290326: ['figure', 3.6], // John By, Gault, Duhamel, Guigues, Bolívar, Gandhi, Maurice Richard, Frank Clair, Shevchenko, Sri Chinmoy, the South African War Memorial
  n4953799661: ['figure', V], n6499864177: ['figure', V], n6499864176: ['figure', V], n6499864183: ['figure', V], n6499864184: ['figure', V], // the five figures of the Valiants Memorial, and its nine busts
  n6499864178: ['bust', V], n6499864179: ['bust', V], n6499864180: ['bust', V], n6499864181: ['bust', V], n6499864182: ['bust', V], n6499864385: ['bust', V], n6499864386: ['bust', V], n6499864387: ['bust', V], n6499864388: ['bust', V],
  n4907758721: ['bust', S], n6080485478: ['bust', S], n12610233801: ['bust', S], // Karsh, San Martín, Dante
  n4851854582: ['cross', .5], n11807051833: ['cross', .4], n3723857025: ['slab', .2], n1658243662: ['slab', .5], n2801290362: ['slab', .3], n6765426216: ['slab', .4], w1394407064: ['slab', .3], n6386082865: ['slab', .6],
  n1735093008: ['boulder', 0], n5146098366: ['boulder', 0], n5731274921: ['boulder', 0], n6080485479: ['boulder', 0], n7027498513: ['boulder', 0], n7040869830: ['boulder', 0], n9253835272: ['boulder', 0]
};
