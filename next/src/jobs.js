// Deliveries by bike between real places. Plain numbers and texts. item: a model from goods.js, carried on the front rack.
// from, to: name, French name, metres east and south of Laurier and Elgin. The stories are made up; the places are not.
export const JOBS = [
  { id: 'plans', item: 'rolls', name: 'Plans for City Hall', fr: 'Des plans pour l’hôtel de ville', from: ['Sparks Street', 'Rue Sparks', -430, -110], to: ['City Hall', 'Hôtel de ville', 235, -118],
    go: 'Rolled up, signed, and due at noon.', va: 'Roulés, signés et attendus à midi.', end: 'Unrolled on a desk. One of them is upside down.', fin: 'Déroulés sur un bureau. L’un d’eux est à l’envers.' },
  { id: 'poutine', item: 'poutine', name: 'Poutine for the orchestra', fr: 'Une poutine pour l’orchestre', from: ['Elgin and Somerset', 'Elgin et Somerset', 209, 355], to: ['National Arts Centre', 'Centre national des Arts', -92, -192],
    go: 'Ten minutes between two pieces of music. Cheese curds don’t wait.', va: 'Dix minutes entre deux morceaux. Le fromage en grains n’attend pas.', end: 'Eaten in time. The violins are a little greasy.', fin: 'Mangée à temps. Les violons sont un peu gras.' },
  { id: 'coffee', item: 'coffee', name: 'Four coffees, no lids', fr: 'Quatre cafés sans couvercle', from: ['Bank and Somerset', 'Bank et Somerset', -102, 534], to: ['Parliament Hill', 'Colline du Parlement', -420, -205],
    go: 'The debate will run late. Mind the bumps.', va: 'Le débat va s’éterniser. Attention aux bosses.', end: 'Not a drop lost. The debate goes on.', fin: 'Pas une goutte perdue. Le débat continue.' },
  { id: 'books', item: 'books', name: 'Overdue books', fr: 'Des livres en retard', from: ['Lisgar Collegiate', 'Lisgar Collegiate', 400, -15], to: ['Tabaret Hall', 'Pavillon Tabaret', 520, -330],
    go: 'Borrowed from the university, read by a whole class. Over the canal and up the hill.', va: 'Empruntés à l’université, lus par toute une classe. De l’autre côté du canal, en haut de la côte.', end: 'Returned. Nobody mentioned the fine.', fin: 'Rendus. Personne n’a parlé de l’amende.' },
  { id: 'skates', item: 'skates', name: 'One pair of skates', fr: 'Une paire de patins', from: ['ByWard Market', 'Marché By', 60, -733], to: ['the canal at Somerset', 'le canal à Somerset', 632, 95],
    go: 'Left under a table at the market. Their owner is waiting by the canal.', va: 'Oubliés sous une table du marché. Leur propriétaire attend au bord du canal.', end: 'They still fit. Now for some ice.', fin: 'Ils vont encore. Il ne manque que la glace.' },
  { id: 'tulips', item: 'tulips', name: 'Tulips across town', fr: 'Des tulipes à travers la ville', from: ['Major’s Hill Park', 'Parc Major’s Hill', -250, -700], to: ['Museum of Nature', 'Musée de la nature', 338, 850],
    go: 'The long way south, with flowers that dislike wind.', va: 'Loin vers le sud, avec des fleurs qui n’aiment pas le vent.', end: 'Still standing. The museum has found a vase.', fin: 'Encore debout. Le musée a trouvé un vase.' },
  { id: 'coins', item: 'strongbox', name: 'From the Mint to the Bank', fr: 'De la Monnaie à la Banque', from: ['Royal Canadian Mint', 'Monnaie royale canadienne', -420, -1130], to: ['Bank of Canada', 'Banque du Canada', -766, -45],
    go: 'A small box, heavier than it looks. Don’t tell anybody.', va: 'Une petite boîte, plus lourde qu’il n’y paraît. N’en parlez à personne.', end: 'Counted twice. Nothing is missing.', fin: 'Compté deux fois. Il ne manque rien.' },
  { id: 'syrup', item: 'syrup', name: 'Syrup for breakfast', fr: 'Du sirop pour le déjeuner', from: ['ByWard Market', 'Marché By', 60, -733], to: ['Drill Hall', 'Manège militaire', 300, -170],
    go: 'The pancakes are on the table already.', va: 'Les crêpes sont déjà sur la table.', end: 'Poured. Nobody has said a word since.', fin: 'Versé. Plus personne ne dit un mot.' },
  { id: 'parcel', item: 'parcel', name: 'A parcel for the Château', fr: 'Un colis pour le Château', from: ['Elgin and Gladstone', 'Elgin et Gladstone', 440, 750], to: ['Château Laurier', 'Château Laurier', -112, -440],
    go: 'A guest left one shoe behind, all the way down Elgin.', va: 'Une personne de passage a oublié une chaussure, tout au bout d’Elgin.', end: 'It fits. No pumpkin in sight.', fin: 'Elle va parfaitement. Aucune citrouille en vue.' },
  // longer ones, beyond the centre
  { id: 'maps', item: 'rolls', name: 'Old maps, new wall', fr: 'Vieilles cartes, nouveau mur', from: ['Museum of History', 'Musée de l’histoire', -1368, -702], to: ['War Museum', 'Musée de la guerre', -1692, 502],
    go: 'On loan from one museum to the other, over the river. Keep them dry.', va: 'Prêtées par un musée à l’autre, de l’autre côté de la rivière. Gardez-les au sec.', end: 'Hung straight at the third try.', fin: 'Accrochées droit, au troisième essai.' },
  { id: 'espresso', item: 'coffee', name: 'Espresso, quickly', fr: 'Des espressos, et vite', from: ['Little Italy', 'Petite Italie', -1491, 1809], to: ['Flora Footbridge', 'Passerelle Flora', 985, 1825],
    go: 'Someone on the bridge swears nobody can bring it hot from Preston Street.', va: 'Quelqu’un sur la passerelle jure que personne ne peut l’apporter chaud de la rue Preston.', end: 'Still hot. A bet has been lost.', fin: 'Encore chaud. Un pari est perdu.' },
  { id: 'chapter', item: 'books', name: 'The last chapter', fr: 'Le dernier chapitre', from: ['Carleton University', 'Université Carleton', -617, 4636], to: ['Library and Archives', 'Bibliothèque et Archives', -1140, 200],
    go: 'Written overnight, printed at dawn, due before the doors close.', va: 'Écrit de nuit, imprimé à l’aube, attendu avant la fermeture.', end: 'Stamped and filed. Go and sleep.', fin: 'Tamponné et classé. Au lit, maintenant.' },
  { id: 'laces', item: 'skates', name: 'Skates on the wrong chair', fr: 'Des patins sur la mauvaise chaise', from: ['Hintonburg', 'Hintonburg', -2427, 1810], to: ['Dow’s Lake', 'Lac Dow', -1100, 2753],
    go: 'Forgotten in a kitchen. The rest of the family is on the ice already.', va: 'Oubliés dans une cuisine. Le reste de la famille est déjà sur la glace.', end: 'Laced up. Last one across the lake buys the hot chocolate.', fin: 'Lacés. La dernière personne à traverser le lac paie le chocolat chaud.' },
  { id: 'bulbs', item: 'tulips', name: 'Flowers for the front table', fr: 'Des fleurs pour la grande table', from: ['Dow’s Lake', 'Lac Dow', -1167, 2588], to: ['Rideau Hall', 'Rideau Hall', 90, -2560],
    go: 'From one end of the city to the other. The guests arrive tonight.', va: 'D’un bout à l’autre de la ville. Les convives arrivent ce soir.', end: 'In the middle of the table, as if they had grown there.', fin: 'Au milieu de la table, comme si elles y avaient poussé.' },
  { id: 'brunch', item: 'syrup', name: 'Brunch in the park', fr: 'Un brunch au parc', from: ['Old Hull', 'Vieux-Hull', -2087, -460], to: ['Strathcona Park', 'Parc Strathcona', 1543, -910],
    go: 'Good syrup crosses rivers. So do you.', va: 'Le bon sirop traverse les rivières. Vous aussi.', end: 'The blanket is sticky and everybody is happy.', fin: 'La couverture colle et tout le monde est content.' },
];
/** The time for gold, in seconds: a brisk ride of so many metres, and a little for the lights. */
export const par = len => Math.round(len / 9 + 12);
/** 3 gold, 2 silver, 1 bronze: later than that is still delivered, and still bronze the first time. */
export const medal = (t, gold) => t <= gold ? 3 : t <= gold * 1.3 ? 2 : t <= gold * 1.7 ? 1 : 0;
