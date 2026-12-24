/* Câble rouge : ce que le serveur et la page partagent. Les phrases de la notice et leur sens sont ici, côte à côte, pour qu'ils ne puissent pas se contredire. */
export const EPREUVES = { cables: 'Câbles', symboles: 'Symboles', jauge: 'Jauge', leviers: 'Leviers', mots: 'Mots', cadenas: 'Cadenas', sol: 'Sol piégé' };
export const MACHINES = [1, 2, 2, 3, 3];   // nombre d'épreuves de chaque machine
export const ERREURS = 3;
export const RYTHMES = { tranquille: 1.5, normal: 1, expert: .65 };
export const temps = (epreuves, rythme) => Math.round([0, 90, 150, 210][epreuves] * RYTHMES[rythme]);   // secondes pour une machine
export const COULEURS = ['rouge', 'blanc', 'bleu', 'jaune'];
export const VOYANTS = ['triangle', 'rond', 'croix'];
export const SYMBOLES = 12, ZONES = 6, COTE = 5;   // COTE : le sol piégé fait 5 cases sur 5
export const FAMILLES = [['vert', 'verre', 'ver', 'vers'], ['sans', 'cent', 'sang', 'sent'], ['seau', 'saut', 'sot', 'sceau'], ['mer', 'mère', 'maire'], ['foie', 'fois', 'foi'], ['pain', 'pin', 'peint'], ['compte', 'conte', 'comte']];

/* f, les faits d'une machine : { serie: '0317', voyants: [vrai ou faux, trois fois], nombre: épreuves, cables: [{ c: couleur, r: rayé }] } */
const chiffres = (f) => [...f.serie].map(Number), allumes = (f) => f.voyants.filter(Boolean).length;
const de = (f, c) => f.cables.flatMap((x, i) => x.c === c ? [i] : []), rayes = (f) => f.cables.flatMap((x, i) => x.r ? [i] : []);
const rang = (k) => k ? `${k + 1}e` : 'premier';
/* une condition est rangée en [nom, valeur] */
export const CONDITIONS = {
  pair: [() => 'le numéro de série finit par un chiffre pair', (f) => chiffres(f)[3] % 2 === 0],
  impair: [() => 'le numéro de série finit par un chiffre impair', (f) => chiffres(f)[3] % 2 === 1],
  grand: [() => 'le dernier chiffre du numéro de série est plus grand que 4', (f) => chiffres(f)[3] > 4],
  chiffre: [(d) => `le numéro de série contient au moins un ${d}`, (f, d) => chiffres(f).includes(d)],
  voyant: [(i) => `le voyant ${VOYANTS[i]} est allumé`, (f, i) => f.voyants[i]],
  eteint: [(i) => `le voyant ${VOYANTS[i]} est éteint`, (f, i) => !f.voyants[i]],
  allumes: [() => 'au moins deux voyants sont allumés', (f) => allumes(f) > 1],
  aucun: [(c) => `il n’y a aucun câble ${c}`, (f, c) => !de(f, c).length],
  deux: [(c) => `il y a au moins deux câbles ${c}s`, (f, c) => de(f, c).length > 1],
  premier: [(c) => `le premier câble est ${c}`, (f, c) => f.cables[0].c === c],
  nombre: [(n) => `il y a exactement ${n} câbles`, (f, n) => f.cables.length === n],
  rayes: [() => 'il y a au moins deux câbles rayés', (f) => rayes(f).length > 1],
};
export const COUPES = {
  rang: [(k) => `le ${rang(k)} câble`, (f, k) => k],
  fin: [() => 'le tout dernier câble', (f) => f.cables.length - 1],
  debutDe: [(c) => `le premier câble ${c}`, (f, c) => de(f, c)[0]],
  finDe: [(c) => `le dernier câble ${c}`, (f, c) => de(f, c).at(-1)],
  debutRaye: [() => 'le premier câble rayé', (f) => rayes(f)[0]],
  finRaye: [() => 'le dernier câble rayé', (f) => rayes(f).at(-1)],
};
export const CHIFFRES = {
  allumes: [() => 'le nombre de voyants allumés', allumes],
  nombre: [() => 'le nombre d’épreuves sur la machine, celle-ci comprise', (f) => f.nombre],
  serie: [(k) => `le ${['premier', '2e', '3e', 'dernier'][k]} chiffre du numéro de série`, (f, k) => chiffres(f)[k]],
  max: [() => 'le plus grand chiffre du numéro de série', (f) => Math.max(...chiffres(f))],
  min: [() => 'le plus petit chiffre du numéro de série', (f) => Math.min(...chiffres(f))],
  fixe: [(d) => `toujours ${d}`, (f, d) => d],
};
export const dit = (table, [nom, v]) => table[nom][0](v);
export const vaut = (table, [nom, v], f) => table[nom][1](f, v);

/* l'aiguille va et vient d'un bout à l'autre du cadran. t : heure du serveur ; rend sa place, de 0 à 1 */
const VOYAGE = 4200;
export function aiguille(t, depart) { const x = ((t - depart) / VOYAGE % 2 + 2) % 2; return x > 1 ? 2 - x : x; }
export const zone = (place) => Math.min(ZONES - 1, Math.floor(place * ZONES)) + 1;
/* la case voisine, ou -1 au bord */
export function voisine(k, sens) { const x = k % COTE, y = Math.floor(k / COTE); return { haut: y ? k - COTE : -1, bas: y < COTE - 1 ? k + COTE : -1, gauche: x ? k - 1 : -1, droite: x < COTE - 1 ? k + 1 : -1 }[sens] ?? -1; }
export const SENS = ['haut', 'gauche', 'bas', 'droite'];
export const nomCase = (k) => 'ABCDE'[Math.floor(k / COTE)] + (k % COTE + 1);
