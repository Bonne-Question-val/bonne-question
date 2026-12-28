/* Apéro Party : les jeux, les niveaux, les réglages et les cartes. Les questions sont dans apero-questions.js. */
export const NIVEAUX = { soft: 'Soft', epice: 'Épicé', hard: 'Hard', gaming: 'Gaming' };
export const JEUX_APERO = {
  mix: { nom: 'Méli-mélo', phrase: 'Les quatre jeux de questions, mélangés au hasard.' },
  never: { nom: 'Je n’ai jamais', phrase: 'Ceux qui l’ont déjà fait boivent.' },
  likely: { nom: 'Le plus susceptible de', phrase: 'Tout le monde pointe du doigt, le plus désigné boit.' },
  prefer: { nom: 'Tu préfères', phrase: 'Deux choix, tout le monde vote. La minorité boit.' },
  truth: { nom: 'Vérité ou gorgées', phrase: 'Un joueur au hasard répond, ou il boit.' },
  bus: { nom: 'L’autoroute', phrase: 'Plus haute ou plus basse ? Chaque carte vaut une gorgée de plus, et au milieu, un péage.' },
  rois: { nom: 'Cercle des rois', phrase: 'Une carte, une règle. Gare au quatrième roi.' },
  roulette: { nom: 'Roulette', phrase: 'Le hasard dit qui boit, et combien.' },
};
/* les réglages. niv : niveaux cochés. min, max : gorgées. cul : chances de cul sec, en %. n : cartes de l'autoroute. reprise : l'autoroute repart du début après une erreur */
export const REGLAGES = { niv: ['soft', 'epice'], min: 1, max: 5, cul: 10, n: 8, reprise: false };
export const BORNES = { min: [1, 10], max: [1, 15], cul: [0, 50], n: [3, 12] };
export const gorgees = (n) => n ? `${n}\u00a0gorgée${n > 1 ? 's' : ''}` : 'cul sec';
export const VALEURS = ['As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi'];
export const ROIS = [
  ['Cascade', 'Tout le monde boit à la suite. Personne ne s’arrête avant son voisin.'], ['Toi', 'Tu désignes quelqu’un qui boit.'], ['Moi', 'Tu bois.'],
  ['Sol', 'Le dernier à toucher le sol boit.'], ['Pouce', 'Pose ton pouce sur la table quand tu veux. Le dernier à t’imiter boit.'],
  ['Catégorie', 'Choisis une catégorie. Chacun son tour cite un mot, le premier qui sèche boit.'], ['Ciel', 'Le dernier à lever la main boit.'],
  ['Binôme', 'Choisis quelqu’un : il boit à chaque fois que tu bois, jusqu’au prochain 8.'], ['Rime', 'Dis un mot, chacun son tour trouve une rime. Qui sèche boit.'],
  ['Jamais', 'Dis « Je n’ai jamais… ». Ceux qui l’ont fait boivent.'], ['Règle', 'Invente une règle, valable jusqu’à la fin de la partie.'],
  ['Questions', 'Jusqu’à ton prochain tour, qui répond à tes questions boit.'], ['Verre central', 'Verse un peu de ta boisson dans le verre du milieu. Le quatrième roi le boit.'],
];
