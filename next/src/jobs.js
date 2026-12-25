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
];
/** The time for gold, in seconds: a brisk ride of so many metres, and a little for the lights. */
export const par = len => Math.round(len / 9 + 12);
/** 3 gold, 2 silver, 1 bronze: later than that is still delivered, and still bronze the first time. */
export const medal = (t, gold) => t <= gold ? 3 : t <= gold * 1.3 ? 2 : t <= gold * 1.7 ? 1 : 0;
