/* Ce que les robots de Mutinerie peuvent porter : couleurs, morceaux et ensembles. Sert au serveur et au vestiaire ; les formes sont dans robots.js. */
export const COULEURS = [
  ['blanc', 'Blanc', '#e9e8ea'], ['rouge', 'Rouge', '#e0182c'], ['bleu', 'Bleu', '#2f6bff'], ['jaune', 'Jaune', '#f5bd1f'], ['vert', 'Vert', '#28b463'], ['orange', 'Orange', '#f0761a'],
  ['violet', 'Violet', '#8b5cf0'], ['cyan', 'Cyan', '#25c3d8'], ['rose', 'Rose', '#f277b0'], ['gris', 'Gris', '#6d7482'], ['marron', 'Marron', '#8a5532'], ['menthe', 'Menthe', '#9be8c0'],
];
export const COSMETIQUES = {
  tete: { nom: 'Tête', choix: { rien: 'Rien', hautdeforme: 'Haut-de-forme', halo: 'Halo', casquette: 'Casquette', couronne: 'Couronne', question: 'La question', cornes: 'Cornes', bonnet: 'Bonnet', cone: 'Cône de chantier', casque: 'Casque de chantier', audio: 'Casque audio', helice: 'Hélice', toque: 'Toque', pousse: 'Petite pousse', crete: 'Crête', mortier: 'Toque de diplômé', etanche: 'Cagoule étanche', bocal: 'Bocal spatial', antennes: 'Antennes', cafetiere: 'Cafetière', capuche: 'Capuche de lune', tricorne: 'Tricorne', stetson: 'Chapeau de cow-boy', dino: 'Capuche dino', moto: 'Casque de moto', canard: 'Canard de bain', frites: 'Cornet de frites', nuage: 'Nuage d’orage', ampoule: 'Bonne idée', palmier: 'Île déserte', parapluie: 'Parapluie' } },
  yeux: { nom: 'Yeux', choix: { ronds: 'Tranquilles', malins: 'Malins', heureux: 'Heureux', fatigues: 'Fatigués', cyclope: 'Cyclope', coeurs: 'Cœurs', etoiles: 'Étoiles', pixels: 'Pixels', colere: 'En colère', lunettes: 'Lunettes noires', intello: 'Lunettes rondes', radioactifs: 'Radioactifs', troisyeux: 'Trois yeux', jauges: 'Jauges', lueurs: 'Lueurs', genes: 'Gênés', borgne: 'Cache-œil', reptile: 'Reptile', spirale: 'Sonnés', jackpot: 'Jackpot', larmes: 'En larmes', clin: 'Clin d’œil' } },
  haut: { nom: 'Haut', choix: { rien: 'Rien', bq: 'T-shirt BQ', mariniere: 'Marinière', chantier: 'Gilet de chantier', cuir: 'Blouson', smoking: 'Smoking', blouse: 'Blouse de labo', echarpe: 'Écharpe', sport: 'Veste de sport', plastron: 'Plastron', losanges: 'Pull à losanges', etanche: 'Combinaison étanche', cosmonaute: 'Combinaison spatiale', soucoupe: 'Soucoupe', baron: 'Cuirasse du baron', lambeaux: 'Tunique en lambeaux', carton: 'Carton', pirate: 'Veste de pirate', poncho: 'Poncho', bouee: 'Bouée', pull: 'Pull de Noël', cravate: 'Juste une cravate', tonneau: 'Tonneau', baignoire: 'Baignoire', sapin: 'Sapin' } },
  bas: { nom: 'Bas', choix: { rien: 'Rien', jean: 'Jean et baskets', jogging: 'Jogging', short: 'Short de bain', costume: 'Pantalon chic', chantier: 'Pantalon de travail', kilt: 'Kilt', palmes: 'Palmes', armure: 'Jambières', ecolier: 'Short et chaussettes', etanche: 'Bottes en caoutchouc', lune: 'Bottes de Lune', baron: 'Bottes du baron', brume: 'Brume', bouffant: 'Culotte bouffante', eperons: 'Bottes à éperons', dino: 'Pattes de dino', rollers: 'Patins à roulettes', charentaises: 'Pyjama et chaussons', ressorts: 'Ressorts' } },
  dos: { nom: 'Dos', choix: { rien: 'Rien', ange: 'Ailes d’ange', demon: 'Ailes de chauve-souris', cape: 'Cape', fusee: 'Réacteur dorsal', escargot: 'Coquille', cle: 'Clé mécanique', cartable: 'Cartable', bouteilles: 'Bouteilles d’air', survie: 'Sac spatial', col: 'Grand col', perroquet: 'Perroquet', queue: 'Queue de dino', guitare: 'Guitare', ballons: 'Ballons', pizza: 'Sac à pizzas' } },
  mains: { nom: 'Mains', choix: { rien: 'Rien', griffes: 'Griffes', boxe: 'Gants de boxe', pinces: 'Pinces', moufles: 'Moufles', crochet: 'Crochet', caoutchouc: 'Gants en caoutchouc', spatiaux: 'Gants spatiaux', ventouses: 'Tentacules', lanterne: 'Lanterne', lasso: 'Lasso', pattes: 'Griffes de dino', moto: 'Gants de moto', mousse: 'Main en mousse' } },
  forme: { nom: 'Transformations', choix: { rien: 'Robot', fantome: 'Fantôme', poulet: 'Poulet', cactus: 'Cactus', grillepain: 'Grille-pain', requin: 'Requin', poulpe: 'Poulpe', disco: 'Boule disco', dragon: 'Dragon' } },
};
export const TENUE = { couleur: 'blanc', tete: 'rien', yeux: 'ronds', haut: 'rien', bas: 'rien', dos: 'rien', mains: 'rien', forme: 'rien' };
/* ce qui se gagne en jouant à Mutinerie, et à quel niveau : une partie finie = un niveau. Tout le reste est là dès le début */
export const NIVEAUX = {
  tete: { etanche: 2, antennes: 3, dino: 5, bocal: 7, tricorne: 9, capuche: 11, cafetiere: 13 }, yeux: { radioactifs: 2, troisyeux: 3, reptile: 5, borgne: 9, lueurs: 11, jauges: 13 }, haut: { etanche: 2, soucoupe: 3, cosmonaute: 7, pirate: 9, lambeaux: 11, baron: 13 },
  bas: { etanche: 2, dino: 5, lune: 7, bouffant: 9, brume: 11, baron: 13 }, dos: { bouteilles: 2, queue: 5, survie: 7, perroquet: 9, col: 13 }, mains: { caoutchouc: 2, ventouses: 3, pattes: 5, spatiaux: 7, lanterne: 11 },
  forme: { fantome: 4, poulet: 6, cactus: 8, grillepain: 10, requin: 12, poulpe: 14, disco: 16, dragon: 18 },
};
export const niveauDe = (k, id) => NIVEAUX[k]?.[id] || 1, niveauTenue = (o) => Math.max(1, ...Object.entries(o).map(([k, id]) => niveauDe(k, id)));
/* remplace par la valeur simple tout ce qui n'existe pas, ou que ce niveau n'ouvre pas encore */
export const tenueValable = (t, niveau = Infinity) => { const o = { couleur: COULEURS.some(([c]) => c === t?.couleur) ? t.couleur : TENUE.couleur }; for (const k in COSMETIQUES) o[k] = Object.hasOwn(COSMETIQUES[k].choix, t?.[k]) && niveauDe(k, t[k]) <= niveau ? t[k] : TENUE[k]; return o; };

/* Des ensembles entiers, de la tête aux pieds : un clic et tout est mis. Le joueur garde sa couleur. */
export const ENSEMBLES = {
  soiree: ['Grande soirée', { tete: 'hautdeforme', yeux: 'malins', haut: 'smoking', bas: 'costume', dos: 'rien', mains: 'rien' }],
  ange: ['Ange', { tete: 'halo', yeux: 'heureux', haut: 'blouse', bas: 'rien', dos: 'ange', mains: 'rien' }],
  demon: ['Démon', { tete: 'cornes', yeux: 'colere', haut: 'cuir', bas: 'costume', dos: 'demon', mains: 'griffes' }],
  chantier: ['Chantier', { tete: 'casque', yeux: 'fatigues', haut: 'chantier', bas: 'chantier', dos: 'rien', mains: 'moufles' }],
  chevalier: ['Chevalier', { tete: 'couronne', yeux: 'ronds', haut: 'plastron', bas: 'armure', dos: 'cape', mains: 'rien' }],
  gamer: ['Gamer', { tete: 'audio', yeux: 'pixels', haut: 'bq', bas: 'jogging', dos: 'rien', mains: 'rien' }],
  plage: ['Plage', { tete: 'casquette', yeux: 'lunettes', haut: 'rien', bas: 'short', dos: 'rien', mains: 'rien' }],
  mer: ['Fruit de mer', { tete: 'bonnet', yeux: 'cyclope', haut: 'mariniere', bas: 'palmes', dos: 'escargot', mains: 'pinces' }],
  boxeur: ['Boxeur', { tete: 'crete', yeux: 'colere', haut: 'sport', bas: 'jogging', dos: 'rien', mains: 'boxe' }],
  jouet: ['Jouet mécanique', { tete: 'helice', yeux: 'etoiles', haut: 'echarpe', bas: 'jean', dos: 'cle', mains: 'rien' }],
  classe: ['Premier de la classe', { tete: 'mortier', yeux: 'intello', haut: 'losanges', bas: 'ecolier', dos: 'cartable', mains: 'rien' }],
  fuite: ['Alerte à la centrale', { tete: 'etanche', yeux: 'radioactifs', haut: 'etanche', bas: 'etanche', dos: 'bouteilles', mains: 'caoutchouc' }],
  cosmonaute: ['Cosmonaute', { tete: 'bocal', yeux: 'ronds', haut: 'cosmonaute', bas: 'lune', dos: 'survie', mains: 'spatiaux' }],
  visiteur: ['Visiteur', { tete: 'antennes', yeux: 'troisyeux', haut: 'soucoupe', bas: 'rien', dos: 'rien', mains: 'ventouses' }],
  baron: ['Baron Cafetière', { tete: 'cafetiere', yeux: 'jauges', haut: 'baron', bas: 'baron', dos: 'col', mains: 'rien' }],
  veilleur: ['Veilleur de nuit', { tete: 'capuche', yeux: 'lueurs', haut: 'lambeaux', bas: 'brume', dos: 'rien', mains: 'lanterne' }],
  carton: ['Tout nu dans un carton', { tete: 'rien', yeux: 'genes', haut: 'carton', bas: 'rien', dos: 'rien', mains: 'rien' }],
  pirate: ['Pirate', { tete: 'tricorne', yeux: 'borgne', haut: 'pirate', bas: 'bouffant', dos: 'perroquet', mains: 'crochet' }],
  cowboy: ['Cow-boy', { tete: 'stetson', yeux: 'malins', haut: 'poncho', bas: 'eperons', dos: 'rien', mains: 'lasso' }],
  dino: ['Dino', { tete: 'dino', yeux: 'reptile', haut: 'rien', bas: 'dino', dos: 'queue', mains: 'pattes' }],
};
