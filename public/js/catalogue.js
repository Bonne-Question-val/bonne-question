/* Ce qui est commun au site et au serveur : les jeux, les points, les niveaux, les badges et les tenues.
   Pour ajouter une borne : une entrée ici et une image dans dessins.js. */

/* joueurs : [minimum, maximum]. ouvert : true, tout le monde peut le lancer ; 'essai', seulement dans la version d'essai (npm run jouer) ; false, pas encore construit.
   records : meilleures valeurs du jeu, envoyées par le serveur à la fin d'une partie. petit : la plus petite valeur gagne.
   reglage : un choix laissé à l'hôte dans le salon, transmis au moteur du jeu. */
export const JEUX = [
  { id: 'mutinerie', nom: 'Mutinerie', joueurs: [3, 10], genre: '3 à 10 joueurs', duree: 'environ 10 minutes', ouvert: true,
    phrase: 'Tout l’équipage travaille, sauf les mutins, qui éliminent en douce. Votez bien.', regles: ['Dans la salle d’accueil, choisis ta tenue. L’hôte choisit la map et les règles.', 'L’équipage finit ses missions. Les mutins sabotent et éliminent sans se faire voir.', 'Une épave trouvée ? On se réunit, on discute, on vote. Trompez-vous, et les mutins se rapprochent de la victoire.'],
    records: [{ cle: 'eliminations', titre: 'Meilleur mutin', unite: 'éliminations' }, { cle: 'votes', titre: 'Meilleur détective', unite: 'bons votes' }] },
  { id: 'gribouille', nom: 'Gribouille', joueurs: [3, 8], genre: '3 à 8 joueurs', duree: 'environ 10 minutes', ouvert: true,
    phrase: 'Une phrase, un dessin, une phrase. À la fin, plus rien n’a de sens.', regles: ['Écris une phrase.', 'Dessine celle d’un autre, puis décris le dessin suivant.', 'À la fin, on regarde ce que chaque phrase est devenue, et on vote pour le meilleur dessin.'],
    reglage: { titre: 'Temps pour dessiner', choix: [['vif', '60 secondes'], ['normal', '90 secondes'], ['tranquille', '2 minutes']], defaut: 'normal' },
    records: [] },
  { id: 'quiz', nom: 'La Bonne Question', joueurs: [2, 8], genre: '2 à 8 joueurs', duree: 'environ 10 minutes', ouvert: false, vedette: true,
    phrase: 'Le quiz du serveur. Les questions, c’est vous qui les écrivez.', regles: ['Une question s’affiche pour tout le monde.', 'Réponds juste, et vite.', 'Le meilleur total gagne la partie.'],
    records: [{ cle: 'bonnes', titre: 'Meilleure partie', unite: 'bonnes réponses' }] },
  { id: 'cable', nom: 'Câble rouge', joueurs: [2, 2], genre: '2 joueurs, coop', duree: '5 à 10 minutes', ouvert: true,
    phrase: 'L’un voit la machine, l’autre a la notice. Il faut se parler.', regles: ['Un joueur voit la machine, l’autre lit la notice. Parlez-vous sur le vocal.', 'Décrivez, écoutez, coupez. À la troisième erreur, tout saute.', 'Cinq machines à désamorcer, et vous échangez les rôles à chaque fois.'],
    reglage: { titre: 'Temps par machine', choix: [['tranquille', 'Tranquille'], ['normal', 'Normal'], ['expert', 'Expert, sans machine de rechange']], defaut: 'normal' },
    records: [{ cle: 'temps', titre: 'Meilleur temps', unite: 'temps', petit: true }] },
  { id: 'rempart', nom: 'Sauvez le serveur', joueurs: [1, 8], genre: 'Seul ou jusqu’à 8', duree: 'environ 15 minutes', ouvert: true,
    phrase: 'Un tower defense en cinq modes. Défendez le serveur contre le Spam, les Trolls et Lundi matin.', regles: ['Pose des tours au bord du chemin, améliore-les, spécialise-les.', 'Joue seul, tous ensemble, ou les uns contre les autres : l’hôte choisit le mode.', 'Si le serveur tombe, c’est fini.'],
    records: [{ cle: 'vagues', titre: 'Plus longue défense du fort', unite: 'vagues' }, { cle: 'marathon', titre: 'Meilleur marathon', unite: 'vagues' }, { cle: 'envoyes', titre: 'Plus gros casse-pieds', unite: 'ennemis envoyés' }] },
  { id: 'radeau', nom: 'Prout qui peut', joueurs: [1, 8], genre: 'Seul ou jusqu’à 8', duree: '2 à 15 minutes', ouvert: true,
    phrase: 'Des lamantins, un radeau, et un seul moteur : le vôtre. Pétez du bon côté, ensemble.', regles: ['Chacun a sa part du bord du radeau et s’y déplace.', 'Pète : le radeau part à l’opposé. Trop longtemps, et c’est l’accident.', 'Jusqu’à 4 par radeau. À plusieurs radeaux, c’est la course.'],
    records: [{ cle: 'bain', titre: 'La grande baignoire', unite: 'temps', petit: true }, { cle: 'riviere', titre: 'Rivière Haricot', unite: 'temps', petit: true }, { cle: 'egouts', titre: 'Les égouts', unite: 'temps', petit: true }, { cle: 'banquise', titre: 'La banquise', unite: 'temps', petit: true }, { cle: 'port', titre: 'Le port de nuit', unite: 'temps', petit: true }, { cle: 'volcan', titre: 'Le volcan', unite: 'temps', petit: true }] },
  { id: 'ferraille', nom: 'Ferraille', joueurs: [2, 8], genre: '2 à 8 joueurs', duree: '10 à 30 minutes', ouvert: 'essai',
    phrase: 'Survie et construction : récolte, bâtis ta base, arme-toi, et garde tout ça debout.', regles: ['Frappe les arbres, les rochers et les filons pour récolter.', 'Au marteau, construis ta base puis renforce-la en pierre ou en métal.', 'Fabrique des armes. Qui tombe laisse tout son butin par terre.'],
    reglage: { titre: 'Durée', choix: [['courte', '10 minutes'], ['moyenne', '20 minutes'], ['longue', '30 minutes']], defaut: 'moyenne' },
    records: [{ cle: 'eliminations', titre: 'Meilleur survivant', unite: 'éliminations' }] },
  { id: 'aim', nom: 'BQ Aim Trainer', enseigne: 'Aim Trainer', joueurs: [1, 1], genre: 'Seul', duree: 'parties courtes', ouvert: true, aPart: true, adresse: 'https://bq-aim-trainer.aimtrainer-fr.workers.dev/',
    phrase: 'Neuf modes de visée, ta sensibilité Valorant, tes skins.', regles: ['Choisis un mode de visée.', 'Touche les cibles, le centre rapporte le plus.', 'Débloque des skins en montant de niveau.'], records: [] },
];
/* Les jeux solo, ceux de NEON GAMES repris par outils/jeux.mjs et ceux écrits ici : un dossier dans jeux/ et une image dans jeux/images/ chacun. Ni salon, ni points.
   classe : le jeu a un classement, qui mêle les anciens scores du site NEON GAMES et ceux faits ici. */
export const SOLO = [
  { id: 'gelee', debout: true, nom: 'Bubble Merge', classe: true, phrase: 'Lâche les gelées et fusionne les jumelles jusqu’à 2048.', regles: ['Glisse pour viser, relâche pour lâcher.', 'Deux gelées du même nombre fusionnent.', 'Ne laisse pas la pile dépasser la ligne.'] },
  { id: 'genesis', nom: 'Genesis', phrase: 'Élève des créatures, croise leurs gènes et envoie-les combattre.', regles: ['Produis des ressources dans ton laboratoire.', 'Crée des créatures et modifie leur ADN.', 'Envoie ton escouade dans les donjons.'] },
  { id: 'ligne', nom: 'Ligne', classe: true, phrase: 'Cours sur les rails le plus loin possible.', regles: ['Change de voie, saute, glisse.', 'Ramasse les pièces.', 'Dépense-les dans la boutique.'] },
  { id: 'slime', debout: true, nom: 'Slime Saga', phrase: 'Une équipe de slimes contre des vagues d’ennemis.', regles: ['Tes slimes se battent tout seuls.', 'Compose l’équipe selon les éléments.', 'Améliore-les pour passer les zones.'] },
  { id: 'ruban', nom: 'Ruban', phrase: 'Grandis, coupe la route aux autres, ne touche personne.', regles: ['Dirige ton ruban vers les orbes.', 'Le turbo sert à couper la route.', 'Toucher un autre ruban, c’est fini.'] },
  { id: 'brasier', debout: true, nom: 'Dépasse le Soleil', phrase: 'Nourris ton feu jusqu’à ce qu’il devienne plus grand que le Soleil.', regles: ['Souffle sur le feu pour gagner de la chaleur.', 'Pose du combustible sur les hexagones.', 'Débloque l’arbre et vise le cosmos.'] },
  { id: 'particules', debout: true, nom: 'Particle World', phrase: 'Un bac à sable où le sable, l’eau et le feu réagissent entre eux.', regles: ['Choisis une matière.', 'Dessine avec.', 'Regarde ce qui brûle, fond ou explose.'] },
  { id: 'nuance', nom: 'Nuance', phrase: 'Mémorise une couleur, puis retrouve-la.', regles: ['Une couleur s’affiche quelques secondes.', 'Retrouve-la de mémoire.', 'Plus tu es proche, plus tu marques.'] },
  { id: 'decharge', nom: 'Vider la décharge', phrase: 'Débarrasse-toi de tout. Enfin, essaie.', regles: ['Clique sur un objet pour le jeter.', 'Lis bien ce qu’on te répond.', 'Va jusqu’au bout.'] },
  { id: 'appel', debout: true, nom: 'Dernier Appel', phrase: 'Fais tourner ton aéroport et remplis les avions.', regles: ['Les voyageurs passent au guichet, au contrôle, puis embarquent.', 'Chaque avion plein rapporte : améliore ce qui bouchonne.', 'Ouvre de nouvelles villes pour gagner plus.'] },
];
/* La salle Soirée : jeux d'alcool et de casino seulement, jamais les jeux de l'arcade.
   ici : une page du site ; adresse : chez NEON GAMES, où sont les salles à plusieurs téléphones. */
const NEON = 'https://tomlancereau1-design.github.io/';
export const SOIREE = [
  { id: 'apero', nom: 'Apéro Party', genre: 'Un seul téléphone pour tous', phrase: 'Huit jeux à boire et près de 400 questions, du plus soft au plus hard.', regles: ['Entre le nom des joueurs.', 'Choisis le niveau des questions et le jeu, ou laisse faire le hasard.', 'Passez-vous le téléphone.'], ici: 'apero', adresse: NEON + 'Jeu%20d%27alcool/index.html' },
  { id: 'casino', nom: 'Casino Duel', genre: 'À partir de 2 joueurs', phrase: 'Poker, blackjack, bataille et roulette, avec des jetons pour de faux.', regles: ['Connecte-toi avec un pseudo et un code PIN.', 'Crée une salle et choisis le jeu.', '10 jetons offerts chaque jour.'], adresse: NEON + 'Jeu%20de%20cartes/casino-duel.html' },
];
export const jeu = (id) => JEUX.find((j) => j.id === id);
/* les bornes où l'on ouvre une partie. aPart : l'aim training, un simple lien ; son rang, ses niveaux et ses skins restent chez lui */
export const BORNES = JEUX.filter((j) => !j.aPart);

/* Chaque partie rapporte des points, même perdue. Le même total sert au niveau (à vie) et au classement (par mois). */
export const POINTS = { partie: 10, victoire: 15 };
const cout = (n) => 50 + 25 * (n - 1);   // points pour passer du niveau n au suivant
export function niveau(points) {
  let n = 1, reste = Math.max(0, points | 0);
  while (reste >= cout(n)) reste -= cout(n++);
  return { niveau: n, dans: reste, sur: cout(n) };
}

export const TENUES = [
  { id: 'armure', nom: 'Armure rouge', niveau: 1 },
  { id: 'gamer', nom: 'Casque de gamer', auto: true },   // mise toute seule pendant une partie
  { id: 'echarpe', nom: 'Écharpe rouge', niveau: 10 },
  { id: 'veste', nom: 'Veste d’arcade', niveau: 15 },
];
export const tenuePermise = (id, points) => TENUES.some((t) => t.id === id && !t.auto && niveau(points).niveau >= t.niveau);

/* deLui : badge donné par le jeu lui-même. Les autres se calculent à partir de l'historique du joueur. */
export const BADGES = [
  { id: 'premiere', nom: 'Première victoire', aide: 'Gagner une partie' },
  { id: 'tous', nom: 'Tous les jeux essayés', aide: 'Une partie de chaque', sur: BORNES.filter((j) => j.ouvert !== 'essai').length },   // un jeu encore à l'essai ne compte pas
  { id: 'mutin', nom: 'Mutin parfait', aide: 'Gagner sans être soupçonné', deLui: 'mutinerie' },
  { id: 'picasso', nom: 'Picasso', aide: 'Dessin reconnu du premier coup', deLui: 'gribouille' },
  { id: 'question', nom: 'Bonne question', aide: 'Perdre 5 parties d’affilée', sur: 5 },
  { id: 'soirees', nom: '10 soirées jouées', aide: 'Jouer 10 soirs différents', sur: 10 },
  { id: 'tard', nom: 'Couche-tard', aide: 'Jouer après 3 h du matin' },
];

/* « 72 » en « 1:12 » pour un temps, « 4 sabotages » sinon */
export const valeur = (r, v) => r.unite === 'temps' ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : `${v} ${r.unite}`;
