/* Tout l'équilibre du zoo : prix, durées (en secondes), niveaux. Aucun code ici, on peut régler sans risque. */
export const L = 52, H = 40;   // taille du terrain, en cases
export const REGIONS = {
  ferme: { nom: 'La ferme', x: 16, y: 20, l: 20, h: 20, niv: 1, prix: 0 },
  foret: { nom: 'La forêt', x: 0, y: 20, l: 16, h: 20, niv: 6, prix: 1500, dit: 'La forêt est à nous. Le premier qui grimpe au sapin a gagné. C’est moi.' },
  savane: { nom: 'La savane', x: 36, y: 20, l: 16, h: 20, niv: 10, prix: 6000, dit: 'Des lions ? Je leur tire la queue ou j’attends demain ?' },
  banquise: { nom: 'La banquise', x: 26, y: 0, l: 26, h: 20, niv: 14, prix: 14000, dit: 'Il fait moins douze. Je mets mon slip en laine.' },
  jungle: { nom: 'La jungle', x: 0, y: 0, l: 26, h: 20, niv: 18, prix: 30000, dit: 'La jungle, c’est chez moi. Enfin, c’était, avant qu’on me mette dehors.' },
};
/* objets : prix de vente à l'unité */
export const OBJETS = {
  foin: ['Foin', 2], carotte: ['Carotte', 3], ble: ['Blé', 4], mais: ['Maïs', 6], fraise: ['Fraise', 8], citrouille: ['Citrouille', 12], pasteque: ['Pastèque', 15], tournesol: ['Tournesol', 14], bambou: ['Bambou', 18], banane: ['Banane', 22],
  oeuf: ['Œufs', 10], laine: ['Laine', 12], truffe: ['Truffe', 18], lait: ['Lait', 20], poisson: ['Poisson', 12], miel: ['Miel', 24],
  farine: ['Farine', 12], croquettes: ['Croquettes', 11], echarpe: ['Écharpe', 58], popcorn: ['Pop-corn', 22], jus: ['Jus', 38], fromage: ['Fromage', 62], glace: ['Glace', 56], gateau: ['Gâteau', 85], tarte: ['Tarte', 62], engrais: ['Engrais', 5],
};
/* cultures : une case donne 3 unités */
export const CULTURES = {
  foin: { niv: 1, duree: 14, cout: 1, xp: 1 }, carotte: { niv: 1, duree: 28, cout: 2, xp: 2 }, ble: { niv: 2, duree: 40, cout: 3, xp: 2 }, mais: { niv: 4, duree: 60, cout: 5, xp: 3 }, fraise: { niv: 5, duree: 80, cout: 7, xp: 4 },
  citrouille: { niv: 8, duree: 110, cout: 10, xp: 6 }, tournesol: { niv: 10, duree: 100, cout: 12, xp: 6 }, pasteque: { niv: 12, duree: 120, cout: 13, xp: 7 }, bambou: { niv: 18, duree: 100, cout: 15, xp: 8 }, banane: { niv: 19, duree: 140, cout: 19, xp: 10 },
};
/* animaux : attrait, ce qu'ils mangent (le premier est le préféré), ce qu'ils donnent et tous les combien */
export const ESPECES = {
  mouton: { nom: 'Mouton', r: 'ferme', niv: 1, prix: 40, attrait: 4, mange: ['foin'], donne: ['laine', 55] },
  poule: { nom: 'Poule', r: 'ferme', niv: 2, prix: 60, attrait: 4, mange: ['ble', 'mais'], donne: ['oeuf', 45] },
  cochon: { nom: 'Cochon', r: 'ferme', niv: 3, prix: 110, attrait: 6, mange: ['carotte', 'citrouille'], donne: ['truffe', 75] },
  vache: { nom: 'Vache', r: 'ferme', niv: 5, prix: 180, attrait: 7, mange: ['foin', 'mais'], donne: ['lait', 70] },
  titou: { nom: 'Titou', r: '*', niv: 7, prix: 300, attrait: 14, mange: ['fraise', 'banane'], donne: ['surprise', 90], info: 'Petit singe gobelin, espèce unique au monde. Toute la famille est comme lui.' },
  cerf: { nom: 'Cerf', r: 'foret', niv: 6, prix: 260, attrait: 11, mange: ['foin', 'carotte'] },
  raton: { nom: 'Raton laveur', r: 'foret', niv: 7, prix: 320, attrait: 13, mange: ['mais', 'poisson'] },
  renard: { nom: 'Renard', r: 'foret', niv: 8, prix: 420, attrait: 16, mange: ['croquettes', 'oeuf'] },
  ours: { nom: 'Ours brun', r: 'foret', niv: 9, prix: 600, attrait: 21, mange: ['miel', 'fraise'] },
  zebre: { nom: 'Zèbre', r: 'savane', niv: 10, prix: 800, attrait: 24, mange: ['foin', 'ble'] },
  girafe: { nom: 'Girafe', r: 'savane', niv: 11, prix: 1100, attrait: 30, mange: ['tournesol', 'mais'] },
  elephant: { nom: 'Éléphant', r: 'savane', niv: 12, prix: 1500, attrait: 37, mange: ['pasteque', 'citrouille'] },
  lion: { nom: 'Lion', r: 'savane', niv: 13, prix: 2000, attrait: 44, mange: ['croquettes'] },
  manchot: { nom: 'Manchot', r: 'banquise', niv: 14, prix: 2400, attrait: 48, mange: ['poisson'] },
  renne: { nom: 'Renne', r: 'banquise', niv: 15, prix: 2900, attrait: 54, mange: ['carotte', 'foin'] },
  phoque: { nom: 'Phoque', r: 'banquise', niv: 16, prix: 3500, attrait: 62, mange: ['poisson'] },
  polaire: { nom: 'Ours polaire', r: 'banquise', niv: 17, prix: 4300, attrait: 72, mange: ['croquettes', 'poisson'] },
  flamant: { nom: 'Flamant rose', r: 'jungle', niv: 18, prix: 5200, attrait: 80, mange: ['mais', 'ble'] },
  panda: { nom: 'Panda', r: 'jungle', niv: 19, prix: 6500, attrait: 95, mange: ['bambou'] },
  paresseux: { nom: 'Paresseux', r: 'jungle', niv: 20, prix: 8000, attrait: 108, mange: ['banane', 'bambou'] },
  tigre: { nom: 'Tigre', r: 'jungle', niv: 21, prix: 10000, attrait: 125, mange: ['croquettes'] },
};
/* couleurs rares à la naissance : chance de base, valeur de l'animal */
export const VARIANTES = { normal: { nom: 'Classique', x: 1 }, pastel: { nom: 'Pastel', chance: .16, x: 1.5 }, nuit: { nom: 'Nuit', chance: .08, x: 2.2 }, neon: { nom: 'Néon', chance: .035, x: 3.5 }, or: { nom: 'Doré', chance: .012, x: 6 } };
export const ENCLOS = { prix: { ferme: 80, foret: 300, savane: 900, banquise: 2600, jungle: 5500 }, places: [3, 4, 6, 8], monte: [2, 5, 12] };   // monte : prix du niveau suivant, en fois le prix de l'enclos
/* bâtiments : taille n, prix ; recettes : { résultat : [ingrédients, durée, quantité, niveau] } */
export const BATIMENTS = {
  grange: { nom: 'Grange', n: 3, unique: true, info: 'Garde tes récoltes. Agrandis-la quand elle déborde.' },
  accueil: { nom: 'Accueil', n: 3, unique: true, info: 'C’est ici qu’on engage l’équipe du zoo.' },
  camion: { nom: 'Camion de livraison', n: 2, unique: true, info: 'Livre les commandes du village.' },
  boutique: { nom: 'Boutique', n: 2, niv: 2, prix: 120, attire: 1, info: 'Les visiteurs y achètent tes produits, plus cher que le village.' },
  moulin: { nom: 'Moulin', n: 2, niv: 3, prix: 150, recettes: { farine: [{ ble: 2 }, 16, 1, 3] } },
  tissage: { nom: 'Tissage', n: 2, niv: 4, prix: 220, recettes: { echarpe: [{ laine: 3 }, 40, 1, 4] } },
  four: { nom: 'Fournil', n: 2, niv: 4, prix: 260, recettes: { popcorn: [{ mais: 2 }, 20, 1, 4], gateau: [{ farine: 1, oeuf: 2, fraise: 2 }, 50, 1, 6], tarte: [{ farine: 1, citrouille: 2 }, 40, 1, 8] } },
  toilettes: { nom: 'Toilettes', n: 2, niv: 3, prix: 100, confort: 12, info: 'Un visiteur soulagé reste plus longtemps.' },
  presse: { nom: 'Pressoir', n: 2, niv: 5, prix: 320, recettes: { jus: [{ fraise: 2, carotte: 2 }, 30, 1, 5] } },
  etang: { nom: 'Étang', n: 3, niv: 6, prix: 400, source: ['poisson', 16, 8], info: 'Des poissons, tout seuls.' },
  laiterie: { nom: 'Laiterie', n: 2, niv: 6, prix: 450, recettes: { fromage: [{ lait: 2 }, 40, 1, 6], glace: [{ lait: 1, fraise: 2 }, 35, 1, 7] } },
  veto: { nom: 'Vétérinaire', n: 2, niv: 7, prix: 500, info: 'Les animaux malades sont soignés tout seuls, gratuitement.' },
  cuisine: { nom: 'Cuisine des bêtes', n: 2, niv: 7, prix: 550, recettes: { croquettes: [{ mais: 2, poisson: 1 }, 24, 4, 7] } },
  ruches: { nom: 'Ruches', n: 2, niv: 8, prix: 650, source: ['miel', 24, 6], info: 'Du miel, tout seul. Ne tape pas dessus.' },
  manege: { nom: 'Manège', n: 3, niv: 9, prix: 1500, attire: 34, billet: 6 },
  reserve: { nom: 'Réserve naturelle', n: 3, niv: 11, prix: 2500, info: 'Un animal remis en liberté rapporte deux fois plus, et les couleurs rares naissent deux fois plus souvent.' },
  gare: { nom: 'Gare du petit train', n: 3, niv: 13, prix: 6000, attire: 70, billet: 14, info: 'Le petit train fait le tour du zoo, avec des visiteurs à bord.' },
  roue: { nom: 'Grande roue', n: 3, niv: 16, prix: 14000, attire: 120, billet: 28 },
};
export const DECOS = {
  parterre: ['Fleurs rouges', 12, 1, 1], lavande: ['Lavande', 14, 1, 1], buisson: ['Buisson', 15, 1, 1], chene: ['Chêne', 25, 2, 1], pommier: ['Pommier', 30, 2, 1], banc: ['Banc', 25, 2, 2, 2], poubelle: ['Poubelle', 20, 1, 2, 2], lampadaire: ['Lampadaire', 40, 3, 2], epouvantail: ['Épouvantail', 45, 3, 3], bottes: ['Bottes de foin', 35, 2, 2], brouette: ['Brouette', 40, 3, 3],
  sapin: ['Sapin', 45, 3, 5], rocher: ['Rocher', 30, 2, 5], fougere: ['Fougère', 30, 2, 5], cerisier: ['Cerisier', 90, 5, 6], ballons: ['Ballons', 80, 4, 6], cactus: ['Cactus', 120, 6, 10], acacia: ['Acacia', 160, 7, 10], rochersavane: ['Rocher rouge', 140, 6, 10], sapinneige: ['Sapin enneigé', 220, 8, 14], rocherneige: ['Rocher enneigé', 200, 7, 14], palmier: ['Palmier', 300, 10, 16],
  fontaine: ['Fontaine', 1200, 30, 9, 0, 2], statue: ['Statue de Titou', 4000, 70, 12, 0, 2],
};   // nom, prix, beauté, niveau, confort, taille
export const EQUIPE = {
  jardinier: { nom: 'Jardinière', niv: 5, prix: [350, 1800, 9000], info: 'Récolte et replante la même chose.' },
  soigneur: { nom: 'Soigneur', niv: 6, prix: [450, 2200, 11000], info: 'Remplit les mangeoires avec ta grange. Au niveau 2, il ramasse aussi laine, œufs et lait.' },
  balayeur: { nom: 'Balayeur', niv: 7, prix: [400, 2000, 10000], info: 'Nettoie les enclos et en fait de l’engrais.' },
};
export const JOUR = 240, SAISONS = [['Printemps', 'Tout pousse plus vite.'], ['Été', 'Plus de visiteurs.'], ['Automne', 'Une unité de plus par récolte.'], ['Hiver', 'Les visiteurs sont généreux.']];
export const xpPour = (n) => Math.round(44 * n ** 1.41);   // pour passer du niveau n au suivant
export const grange = (n) => 80 + 60 * n, prixGrange = (n) => Math.round(90 * 1.75 ** n);

/* missions, dans l'ordre. but : [compteur, nombre] ; les compteurs sont dans moteur.js (compte) */
export const MISSIONS = [
  ['Récolte le foin', 'recolte.foin', 4, 'Moi c’est Titou. On m’appelle Sale gosse, je vois pas pourquoi. Glisse le doigt sur le foin mûr.'],
  ['Nourris les moutons', 'nourri', 1, 'Ils bêlent depuis ce matin. Touche la bulle au-dessus de l’enclos.'],
  ['Sème 4 cases', 'seme', 4, 'Touche une case vide, choisis une graine, et glisse. Je n’ai mangé que la moitié du sac.'],
  ['Ramasse de la laine', 'ramasse.laine', 1, 'Un mouton tout nu, c’est mon moment préféré.'],
  ['Livre une commande', 'commande', 1, 'Le camion rouge. J’ai déjà klaxonné douze fois.'],
  ['Achète un mouton', 'achat.mouton', 1, 'Un copain de plus à embêter. Touche l’enclos.'],
  ['Atteins le niveau 2', 'niveau', 2, 'Tu montes de niveau, moi je monte sur le toit.'],
  ['Construis un enclos', 'pose.enclos', 1, 'Au bord d’un chemin, sinon personne ne le voit.'],
  ['Adopte une poule', 'achat.poule', 1, 'Si un œuf disparaît, c’est pas moi.'],
  ['Construis une boutique', 'pose.boutique', 1, 'Je peux tenir la caisse ? Non ? D’accord.'],
  ['Nettoie 5 crottes', 'crotte', 5, 'Celle du milieu, c’est la mienne.'],
  ['Attrape Titou', 'titou', 1, 'Je t’ai piqué un truc. Touche-moi trois fois, si t’es cap.'],
  ['Construis un moulin', 'pose.moulin', 1, 'Je veux faire un tour sur les ailes.'],
  ['Fais naître un bébé', 'naissance', 1, 'Deux adultes heureux, de la place, quelques cœurs. Me demande pas les détails.'],
  ['Vends 5 produits en boutique', 'vente', 5, 'J’en ai vendu un aussi. À moi-même. À crédit.'],
  ['Construis un fournil', 'pose.four', 1, 'Pop-corn. POP-CORN.'],
  ['Pose 8 décorations', 'pose.deco', 8, 'Mets des fleurs, ça cachera mes trous.'],
  ['Livre 8 commandes', 'commande', 8, 'Le facteur ne me salue plus. Je me demande bien pourquoi.'],
  ['Engage quelqu’un à l’accueil', 'engage', 1, 'Enfin quelqu’un d’autre à embêter.'],
  ['Ouvre la forêt', 'region', 2, 'Touche le panneau, à gauche de la ferme.'],
  ['Adopte un Titou', 'achat.titou', 1, 'C’est mon cousin. Il est pire.'],
  ['Adopte 3 espèces de la forêt', 'especes.foret', 3, 'Le raton fouille les poubelles. On va bien s’entendre.'],
  ['Prépare des croquettes', 'fabrique.croquettes', 4, 'J’ai goûté. C’est meilleur que la cantine.'],
  ['Une naissance de couleur rare', 'rare', 1, 'Mets-les de bonne humeur, ça aide. Moi je suis rare de naissance.'],
  ['Atteins 60 visiteurs en un jour', 'journee', 60, 'Plus il y a de monde, plus il y a de poches.'],
  ['Installe un manège', 'pose.manege', 1, 'Je suis resté dessus hier. Quatre heures.'],
  ['Ouvre la savane', 'region', 3, 'À droite de la ferme. Prends de la crème.'],
  ['Adopte une girafe', 'achat.girafe', 1, 'Parfait pour regarder chez les voisins.'],
  ['Adopte 4 espèces de la savane', 'especes.savane', 4, 'Le lion fait sa star. Je lui ai fait des couettes.'],
  ['Pose une statue de Titou', 'pose.statue', 1, 'Je dis ça, je dis rien. Mais je le redis demain.'],
  ['Fais rouler le petit train', 'pose.gare', 1, 'C’est qui le conducteur ? C’est pas moi. Pas encore.'],
  ['Ouvre la banquise', 'region', 4, 'Tout au nord. Les manchots marchent comme mon oncle.'],
  ['Livre 40 commandes', 'commande', 40, 'Le camion a 200 000 bornes. Dont 80 000 par moi.'],
  ['Adopte 4 espèces de la banquise', 'especes.banquise', 4, 'Le phoque jongle mieux que moi. Ça m’énerve.'],
  ['Construis la grande roue', 'pose.roue', 1, 'De là-haut, on voit tous les potagers. Pour information.'],
  ['Ouvre la jungle', 'region', 5, 'Ça sent la maison. Ça sent pas bon, mais ça sent la maison.'],
  ['Adopte 4 espèces de la jungle', 'especes.jungle', 4, 'Le paresseux m’a dit bonjour mardi. Il a fini jeudi.'],
  ['Fais naître un animal doré', 'dore', 1, 'Un doré. Brillant. Comme mon avenir.'],
  ['Trouve 40 couleurs pour l’album', 'album', 40, 'Tous dans l’album. Moi j’ai dessiné une moustache à chacun.'],
  ['Atteins le niveau 30', 'niveau', 30, 'T’es devenu fort. Presque aussi fort que moi. Presque.'],
];
