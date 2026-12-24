/* Tout ce qui se règle dans le tower defense : tours, ennemis, terrains, vagues, cartes bonus, défis du jour. Commun au serveur et au navigateur.
   Unités : la case et le « pas » (un dixième de seconde). Le moteur (moteur.js) tourne à l'identique des deux côtés : ici, ni hasard ni heure. */
export const PAS = 10;   // pas par seconde
export const VAGUES = 20, ENTRE = 420;   // vagues à tenir, pas entre deux vagues

export const MODES = {
  envoyeur: { nom: 'Retour à l’envoyeur', phrase: 'Chacun son terrain. Tes ennemis battus repartent chez les autres.', but: 'Le dernier serveur debout gagne.' },
  rempart: { nom: 'Dernier rempart', phrase: 'Un fort, plusieurs côtés. Tu tires toi-même et tu construis.', but: 'Tenez 20 vagues, tous ensemble.' },
  boss: { nom: 'Le Boss', phrase: 'Un joueur envoie les ennemis, les autres défendent. Puis on tourne.', but: 'Le meilleur total de points gagne.' },
  marathon: { nom: 'Marathon', phrase: 'Un seul terrain, seul ou ensemble. De plus en plus dur.', but: 'Tenez 20 vagues, puis le plus loin possible.' },
  jour: { nom: 'Défi du jour', phrase: 'Le même terrain et la même règle bizarre pour tout le monde, jusqu’à demain.', but: 'Tenez 20 vagues.' },
};

/* portee en cases, cadence en pas entre deux tirs, degats par tir. Une branche se choisit au niveau 3 et remplace le niveau 4 : ses nombres multiplient ceux de la tour, le reste est lu par le moteur. */
export const TOURS = {
  viseur: { nom: 'Viseur', prix: 50, portee: 2.6, cadence: 6, degats: 10, texte: 'Une cible à la fois. Repère les Invisibles.',
    branches: [{ nom: 'Longue vue', texte: 'Tire très loin et très fort, mais lentement.', degats: 5, cadence: 2.4, plus: 2.6 }, { nom: 'Rafale', texte: 'Deux fois et demie plus rapide.', degats: 1.15, cadence: .4 }] },
  enceinte: { nom: 'Enceinte', prix: 80, portee: 1.75, cadence: 12, degats: 9, texte: 'Touche tout le monde autour d’elle.',
    branches: [{ nom: 'Grosses basses', texte: 'Un coup sur quatre étourdit les ennemis.', degats: 1.35, sonne: 7 }, { nom: 'Concert', texte: 'Porte plus loin et frappe plus fort.', degats: 1.7, plus: .9 }] },
  ventilo: { nom: 'Ventilo', prix: 60, portee: 2, cadence: 5, degats: 1.5, texte: 'Ralentit tous ceux qui passent.', lent: .62,
    branches: [{ nom: 'Climatisation', texte: 'Ralentit deux fois plus, et de plus loin.', lent: .34, plus: .6 }, { nom: 'Tornade', texte: 'Repousse les ennemis de temps en temps.', souffle: 45, degats: 5 }] },
  rallonge: { nom: 'Rallonge', prix: 95, portee: 2.2, cadence: 9, degats: 9, texte: 'L’éclair saute sur trois ennemis.', sauts: 3,
    branches: [{ nom: 'Court-circuit', texte: 'L’éclair saute sur huit ennemis.', sauts: 8, degats: 1.4 }, { nom: 'Surtension', texte: 'Frappe très fort, surtout les costauds.', degats: 2.1, costaud: 2 }] },
  neon: { nom: 'Néon', prix: 110, portee: 3.6, cadence: 15, degats: 21, texte: 'Un rayon qui traverse toute la file.',
    branches: [{ nom: 'Laser', texte: 'Beaucoup plus long et plus puissant.', degats: 1.9, plus: 2.4 }, { nom: 'Stroboscope', texte: 'Les ennemis touchés prennent 30 % de dégâts en plus.', degats: 1.25, marque: 25 }] },
  colis: { nom: 'Colis', prix: 120, portee: 4.4, mini: 1.2, cadence: 26, degats: 27, texte: 'Lance un colis qui explose. Ne tire pas de près.', zone: .95,
    branches: [{ nom: 'Colis piégé', texte: 'Explosion plus large, qui brûle 3 secondes.', degats: 1.35, large: 1.45, brule: 30 }, { nom: 'Livraison express', texte: 'Deux fois plus de colis.', degats: 1.1, cadence: .45 }] },
  modo: { nom: 'Modo', prix: 100, portee: 2.3, cadence: 75, degats: 12, texte: 'Renvoie un ennemi au départ. Pas les boss.',
    branches: [{ nom: 'Admin', texte: 'Deux ennemis d’un coup, et plus souvent.', nombre: 2, cadence: .6 }, { nom: 'Bannissement', texte: 'Supprime l’ennemi pour de bon.', efface: true, cadence: .85 }] },
  relais: { nom: 'Relais', prix: 90, portee: 1.6, cadence: 50, degats: 0, texte: 'Les tours voisines tirent plus vite.', aide: .8,
    branches: [{ nom: 'Fibre', texte: 'Aide plus de tours, et bien plus.', aide: .6, plus: .9 }, { nom: 'Sponsor', texte: 'Rapporte aussi 6 pièces toutes les 5 secondes.', paie: 6, aide: .78 }] },
  canon: { nom: 'Ta tourelle', prix: 70, cachee: true, portee: 7.5, cadence: 4, degats: 9, texte: 'Tu vises, elle tire.',
    branches: [{ nom: 'Perforant', texte: 'Traverse tous les ennemis sur la ligne.', degats: 1.35, perce: true }, { nom: 'Explosif', texte: 'Chaque tir explose.', degats: 1.1, zone: .8 }] },
};
export const CONSTRUIRE = Object.keys(TOURS).filter((k) => !TOURS[k].cachee);
export const FORCE = [0, 1, 1.75, 3, 3.6];   // dégâts selon le niveau
export const HAUSSE = [0, 0, .85, 1.5, 2.8];   // prix pour atteindre ce niveau, par rapport au prix de la tour
export const PRIORITES = { premier: 'Le plus avancé', costaud: 'Le plus costaud', proche: 'Le plus proche' };

/* vitesse en cases par seconde, cout : vies perdues s'il passe, gain : pièces */
export const ENNEMIS = {
  spam: { nom: 'Spam', pv: 22, vitesse: 1.25, gain: 3, cout: 1, texte: 'Seul, il ne vaut rien. Il ne vient jamais seul.' },
  bot: { nom: 'Bot', pv: 15, vitesse: 2.1, gain: 3, cout: 1, texte: 'Fragile, mais très rapide.' },
  lag: { nom: 'Lag', pv: 38, vitesse: .75, gain: 5, cout: 1, texte: 'S’arrête, puis réapparaît plus loin.' },
  pub: { nom: 'Pub', pv: 46, vitesse: 1.05, gain: 5, cout: 2, texte: 'Fermée, elle en ouvre deux petites.' },
  mini: { nom: 'Petite pub', pv: 16, vitesse: 1.5, gain: 2, cout: 1, petit: true, texte: 'Il en reste toujours une.' },
  troll: { nom: 'Troll', pv: 130, vitesse: .8, gain: 10, cout: 3, gros: true, texte: 'Les tours proches ne visent plus que lui.' },
  invisible: { nom: 'Invisible', pv: 40, vitesse: 1.2, gain: 6, cout: 2, texte: 'Seul un Viseur le montre aux autres tours.' },
  maj: { nom: 'Mise à jour', pv: 95, vitesse: .85, gain: 9, cout: 2, gros: true, texte: 'Répare tous ceux qui l’entourent.' },
  cheval: { nom: 'Cheval de Troie', pv: 170, vitesse: .7, gain: 9, cout: 3, gros: true, texte: 'Un beau cadeau. Cinq Spams se cachent dedans.' },
  captcha: { nom: 'Captcha', pv: 42, vitesse: .95, gain: 7, cout: 2, bouclier: 7, texte: 'Annule les 7 premiers coups. Il faut frapper souvent.' },
  pirate: { nom: 'Pirate', pv: 85, vitesse: 1, gain: 9, cout: 2, texte: 'Éteint la tour la plus proche sur son passage.' },
  lundi: { nom: 'Lundi matin', pv: 950, vitesse: .55, gain: 70, cout: 10, gros: true, boss: true, texte: 'Quand il sonne, les tours proches s’arrêtent.' },
};

/* une vague : [ennemi, combien, pas entre deux]. Les vagues d'après la vingtième reprennent les dernières, en plus fort. */
export const LISTE = [
  [['spam', 8, 11]], [['spam', 13, 9]], [['bot', 11, 8]], [['spam', 9, 9], ['lag', 6, 13]], [['troll', 2, 40], ['spam', 11, 8]],
  [['pub', 8, 16]], [['captcha', 6, 16], ['bot', 9, 8]], [['lag', 9, 11], ['invisible', 5, 18]], [['cheval', 2, 45], ['spam', 14, 8]], [['spam', 12, 9], ['lundi', 1, 10]],
  [['bot', 26, 5]], [['pirate', 5, 26], ['pub', 9, 13]], [['troll', 6, 22], ['maj', 3, 36]], [['captcha', 12, 11], ['invisible', 9, 12]], [['maj', 4, 28], ['lundi', 1, 10], ['pub', 6, 16]],
  [['invisible', 15, 9], ['bot', 14, 7]], [['cheval', 7, 26], ['pirate', 5, 24]], [['troll', 10, 15], ['captcha', 14, 9]], [['spam', 30, 4], ['pirate', 8, 16], ['maj', 5, 26]], [['lundi', 3, 55], ['cheval', 6, 24]],
];
export const force = (n) => 1 + .15 * (n - 1) + .03 * (n - 1) * (n - 1) + (n > VAGUES ? .5 * (n - VAGUES) * (n - VAGUES) : 0);   // points de vie selon la vague

/* chemins : des coins de cases. fin : le serveur à défendre. hors : cases où l'on ne construit pas */
const MIROIR = (w, h, l) => l.map((c) => c.map(([x, y]) => [w - 1 - x, h - 1 - y]));
const NORD = [[[5, 0], [5, 2], [8, 2], [8, 4]], [[13, 0], [13, 1], [10, 1], [10, 4]]], OUEST = [[[0, 4], [3, 4], [3, 6], [6, 6]], [[0, 11], [2, 11], [2, 8], [6, 8]]];
const FORT = []; for (let y = 5; y < 10; y++) for (let x = 7; x < 12; x++) FORT.push([x, y]);
export const CARTES = {
  zigzag: { nom: 'Le couloir', w: 11, h: 7, chemins: [[[0, 1], [8, 1], [8, 3], [2, 3], [2, 5], [10, 5]]] },
  peigne: { nom: 'Le peigne', w: 11, h: 7, chemins: [[[0, 5], [2, 5], [2, 1], [5, 1], [5, 5], [8, 5], [8, 1], [10, 1]]] },
  escargot: { nom: 'L’escargot', w: 11, h: 7, chemins: [[[0, 0], [10, 0], [10, 6], [1, 6], [1, 2], [8, 2], [8, 4], [4, 4]]] },
  fourche: { nom: 'La fourche', w: 13, h: 7, chemins: [[[0, 1], [4, 1], [4, 3], [9, 3], [9, 1], [12, 1]], [[0, 5], [7, 5], [7, 3], [9, 3], [9, 1], [12, 1]]] },
  fort: { nom: 'Le fort', w: 19, h: 15, chemins: [...NORD, ...MIROIR(19, 15, OUEST), ...MIROIR(19, 15, NORD), ...OUEST], hors: FORT, fort: true },
};
export const COTES = [{ nom: 'Nord', x: 9, y: 4.75 }, { nom: 'Est', x: 11.25, y: 7 }, { nom: 'Sud', x: 9, y: 9.25 }, { nom: 'Ouest', x: 6.75, y: 7 }];   // les bastions, dans l'ordre des chemins (deux par côté)

/* ce qu'on envoie chez les autres : achat, prix en pièces pour avoir le droit de l'envoyer (0 : tout le monde l'a) ; il s'améliore ensuite deux fois.
   Retour à l'envoyeur : n ennemis pour prix renvois. Le Boss : n ennemis pour prix en énergie. */
export const RENVOIS = { spam: { n: 7, prix: 1, achat: 0 }, bot: { n: 7, prix: 1, achat: 40 }, lag: { n: 4, prix: 1, achat: 55 }, pub: { n: 3, prix: 1, achat: 75 }, captcha: { n: 4, prix: 1, achat: 85 }, invisible: { n: 4, prix: 1, achat: 95 }, pirate: { n: 2, prix: 1, achat: 120 }, troll: { n: 2, prix: 2, achat: 110 }, cheval: { n: 2, prix: 2, achat: 140 }, maj: { n: 2, prix: 2, achat: 150 }, lundi: { n: 1, prix: 4, achat: 320 } };
export const JEU_BOSS = { spam: { n: 6, prix: 2, achat: 0 }, bot: { n: 6, prix: 3, achat: 0 }, lag: { n: 4, prix: 3, achat: 45 }, pub: { n: 3, prix: 4, achat: 60 }, captcha: { n: 4, prix: 4, achat: 70 }, invisible: { n: 4, prix: 4, achat: 80 }, pirate: { n: 3, prix: 5, achat: 100 }, troll: { n: 2, prix: 5, achat: 90 }, cheval: { n: 2, prix: 6, achat: 120 }, maj: { n: 2, prix: 5, achat: 120 }, lundi: { n: 1, prix: 10, achat: 260 } };
export const PALIERS = [null, { achat: 1, texte: 'Débloqué' }, { achat: 1.3, nombre: 1.45, texte: 'Presque moitié plus nombreux' }, { achat: 2, nombre: 1.45, pv: 1.5, texte: 'Et moitié plus solides' }];   // le palier 1 débloque
export const MANCHE = 2700, ENERGIE = 10, RAGE = 6, PANNE = 5;   // durée d'une manche du Boss, énergie maximale, prix de la colère et de la panne

/* les cartes bonus, trois au choix toutes les trois vagues. Les nombres multiplient ou s'ajoutent aux réglages du joueur (voir ajoute() dans moteur.js) */
export const BONUS = {
  cafe: { nom: 'Café serré', texte: 'Tes tours tirent 10 % plus vite.', cad: .9 },
  muscle: { nom: 'Mise au point', texte: 'Tes tours font 12 % de dégâts en plus.', deg: 1.12 },
  lunettes: { nom: 'Lunettes neuves', texte: 'Toutes tes tours portent un peu plus loin.', por: .25 },
  soldes: { nom: 'Soldes', texte: 'Constructions et améliorations 10 % moins chères.', prix: .9 },
  pourboire: { nom: 'Pourboire', texte: 'Une pièce de plus par ennemi battu.', gain: 1 },
  salaire: { nom: 'Augmentation', texte: '30 pièces de plus à chaque vague.', paie: 30 },
  prime: { nom: 'Prime immédiate', texte: '180 pièces, tout de suite.', cash: 180 },
  viseurs: { nom: 'Club de tir', texte: 'Tes Viseurs font 35 % de dégâts en plus.', tour: ['viseur', 1.35] },
  sono: { nom: 'Volume à fond', texte: 'Tes Enceintes font 35 % de dégâts en plus.', tour: ['enceinte', 1.35] },
  tubes: { nom: 'Tubes neufs', texte: 'Tes Néons font 35 % de dégâts en plus.', tour: ['neon', 1.35] },
  prises: { nom: 'Multiprise', texte: 'Tes Rallonges font 35 % de dégâts en plus.', tour: ['rallonge', 1.35] },
  carton: { nom: 'Gros cartons', texte: 'Tes Colis font 35 % de dégâts en plus.', tour: ['colis', 1.35] },
  chasse: { nom: 'Chasse au gros', texte: '25 % de dégâts en plus sur les costauds et les boss.', gros: 1.25 },
  critique: { nom: 'Coup de chance', texte: 'Un tir sur dix fait trois fois plus de dégâts.', crit: .1 },
  froid: { nom: 'Courant d’air', texte: 'Tes tours ralentissent un peu ce qu’elles touchent.', froid: 1 },
  beku: { nom: 'Bé-Ku motivé', texte: 'Bé-Ku revient deux fois plus vite.', beku: .5 },
  soin: { nom: 'Sauvegarde', texte: 'Le serveur récupère 4 vies.', soin: 4 },
};
export const BEKU = { attente: 900, degats: 90, rayon: 1.7, sonne: 25 };

/* la règle du jour. Les clés sont lues par le moteur */
export const DEFIS = [
  { nom: 'Silence dans la salle', texte: 'Pas d’Enceinte ni de Colis.', sans: ['enceinte', 'colis'] },
  { nom: 'Heure de pointe', texte: 'Deux fois plus d’ennemis, deux fois moins solides.', foule: 2, pv: .5 },
  { nom: 'Fin de mois', texte: 'Tu commences avec beaucoup de pièces, puis presque plus rien.', pieces: 900, gain: .4 },
  { nom: 'Tout le monde est pressé', texte: 'Les ennemis vont 25 % plus vite, mais rapportent plus.', vitesse: 1.25, gain: 1.35 },
  { nom: 'Panne de Viseurs', texte: 'Pas de Viseur. Bonne chance avec les Invisibles.', sans: ['viseur'], pv: .85 },
  { nom: 'Une seule vie', texte: 'Le moindre passage, et c’est fini. Les ennemis sont plus fragiles.', vies: 1, pv: .75 },
  { nom: 'Petits moyens', texte: 'Huit tours maximum. Améliore-les bien.', tours: 8 },
];

/* la difficulté, pour les modes sans affrontement. elite : un ennemi sur tant est renforcé, dès cette vague ; surprises : les vagues à surprise */
export const NIVEAUX = {
  facile: { nom: 'Facile', texte: '30 vies, plus de pièces, des ennemis fragiles. Ni élites ni surprises.', pv: .72, gain: 1.15, vies: 1.5, vitesse: .95, elite: 0, surprises: 0 },
  moyen: { nom: 'Moyen', texte: '20 vies. Quelques élites, une surprise toutes les 5 vagues.', pv: 1, gain: 1, vies: 1, vitesse: 1, elite: 13, des: 8, surprises: 5 },
  dur: { nom: 'Dur', texte: '14 vies, moins de pièces, des ennemis plus rapides. Beaucoup d’élites, une surprise toutes les 3 vagues.', pv: 1.12, gain: .93, vies: .7, vitesse: 1.08, elite: 6, des: 4, surprises: 3 },
};
export const ELITES = { blinde: { nom: 'Blindé', texte: 'Prend deux fois moins de dégâts tant qu’il a plus de la moitié de sa vie.' }, presse: { nom: 'Pressé', texte: 'Moitié plus rapide.' }, increvable: { nom: 'Increvable', texte: 'Se relève une fois.' } };
export const SURPRISES = {
  coupure: { nom: 'Coupure de courant', texte: 'Une tour sur trois s’éteint au début de la vague.' },
  brouillard: { nom: 'Brouillard', texte: 'Les tours voient moins loin pendant cette vague.' },
  foule: { nom: 'Lien partagé partout', texte: 'Un tiers d’ennemis en plus.' },
  cadeau: { nom: 'Pluie de pièces', texte: 'Pour une fois, une bonne nouvelle : 80 pièces chacun.' },
};
