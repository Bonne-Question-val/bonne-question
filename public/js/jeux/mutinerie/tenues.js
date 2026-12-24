/* Ce que les robots de Mutinerie peuvent porter : couleurs, morceaux et ensembles. Sert au serveur et au vestiaire ; les formes sont dans robots.js. */
export const COULEURS = [
  ['blanc', 'Blanc', '#e9e8ea'], ['rouge', 'Rouge', '#e0182c'], ['bleu', 'Bleu', '#2f6bff'], ['jaune', 'Jaune', '#f5bd1f'], ['vert', 'Vert', '#28b463'], ['orange', 'Orange', '#f0761a'],
  ['violet', 'Violet', '#8b5cf0'], ['cyan', 'Cyan', '#25c3d8'], ['rose', 'Rose', '#f277b0'], ['gris', 'Gris', '#6d7482'], ['marron', 'Marron', '#8a5532'], ['menthe', 'Menthe', '#9be8c0'],
];
export const COSMETIQUES = {
  tete: { nom: 'Tête', choix: { rien: 'Rien', hautdeforme: 'Haut-de-forme', halo: 'Halo', casquette: 'Casquette', couronne: 'Couronne', question: 'La question', cornes: 'Cornes', bonnet: 'Bonnet', cone: 'Cône de chantier', casque: 'Casque de chantier', audio: 'Casque audio', helice: 'Hélice', toque: 'Toque', pousse: 'Petite pousse', crete: 'Crête' } },
  yeux: { nom: 'Yeux', choix: { ronds: 'Tranquilles', malins: 'Malins', heureux: 'Heureux', fatigues: 'Fatigués', cyclope: 'Cyclope', coeurs: 'Cœurs', etoiles: 'Étoiles', pixels: 'Pixels', colere: 'En colère', lunettes: 'Lunettes noires' } },
  haut: { nom: 'Haut', choix: { rien: 'Rien', bq: 'T-shirt BQ', mariniere: 'Marinière', chantier: 'Gilet de chantier', cuir: 'Blouson', smoking: 'Smoking', blouse: 'Blouse de labo', echarpe: 'Écharpe', sport: 'Veste de sport', plastron: 'Plastron' } },
  bas: { nom: 'Bas', choix: { rien: 'Rien', jean: 'Jean et baskets', jogging: 'Jogging', short: 'Short de bain', costume: 'Pantalon chic', chantier: 'Pantalon de travail', kilt: 'Kilt', palmes: 'Palmes', armure: 'Jambières' } },
  dos: { nom: 'Dos', choix: { rien: 'Rien', ange: 'Ailes d’ange', demon: 'Ailes de chauve-souris', cape: 'Cape', fusee: 'Réacteur dorsal', escargot: 'Coquille', cle: 'Clé mécanique' } },
  mains: { nom: 'Mains', choix: { rien: 'Rien', griffes: 'Griffes', boxe: 'Gants de boxe', pinces: 'Pinces', moufles: 'Moufles', crochet: 'Crochet' } },
};
export const TENUE = { couleur: 'blanc', tete: 'rien', yeux: 'ronds', haut: 'rien', bas: 'rien', dos: 'rien', mains: 'rien' };
/* remplace par la valeur simple tout ce qui n'existe pas */
export const tenueValable = (t) => { const o = { couleur: COULEURS.some(([c]) => c === t?.couleur) ? t.couleur : TENUE.couleur }; for (const k in COSMETIQUES) o[k] = Object.hasOwn(COSMETIQUES[k].choix, t?.[k]) ? t[k] : TENUE[k]; return o; };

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
};
