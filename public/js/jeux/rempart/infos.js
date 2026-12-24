/* Les bulles d'explication : ce que fait une tour, ce que change une amélioration, comment battre un ennemi. Les chiffres viennent du moteur, pour rester vrais quand on règle l'équilibre. */
import { ELITES, ENNEMIS, PALIERS, TOURS } from './donnees.js';
import { combien, envois, nombres, prixEnvoi, prixHausse } from './moteur.js';

const POUR = {   // [fort contre, faible contre]
  viseur: ['Les ennemis isolés et les Invisibles.', 'Les gros groupes.'], enceinte: ['Les groupes serrés, dans un virage.', 'Un gros ennemi seul.'], ventilo: ['Tout le monde : les autres tours ont plus de temps.', 'Seul, il ne bat presque personne.'],
  rallonge: ['Les groupes et les Captchas.', 'Un gros ennemi seul.'], neon: ['Les longues files, au bout d’une ligne droite.', 'Les Bots, trop rapides.'], colis: ['Les groupes ralentis par un Ventilo.', 'Ce qui passe juste à côté.'],
  modo: ['Les costauds arrivés trop près du serveur.', 'Les boss, qu’il ne peut pas renvoyer.'], relais: ['Le milieu de plusieurs tours.', 'Tout seul, il ne sert à rien.'], canon: ['Ce que tes tours ont laissé passer.', 'Plusieurs côtés à la fois.'],
};
const CONTRE = {
  spam: 'Une Enceinte ou des Colis : ils touchent tout le groupe.', bot: 'Un Ventilo pour le freiner, puis des Viseurs.', lag: 'Des tours à plusieurs endroits du chemin, car il saute d’un bout à l’autre.', pub: 'Une Enceinte juste après, pour les deux petites.', mini: 'Une Enceinte ou une Rallonge.',
  troll: 'De gros dégâts : Néon, Colis ou Longue vue.', invisible: 'Un Viseur à portée : lui seul le montre aux autres tours.', maj: 'À battre en premier : règle tes tours sur « Le plus costaud ».', cheval: 'Garde une Enceinte plus loin pour les Spams cachés.',
  captcha: 'Des tours qui frappent souvent : Viseur en Rafale, Rallonge.', pirate: 'Des tours qui tirent de loin, pour le battre avant qu’il approche.', lundi: 'Garde Bé-Ku pour lui, et des tours loin du chemin. Le Modo ne peut rien.',
};
const f = (n) => (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('fr-FR'), allure = (v) => v >= 1.8 ? 'Très rapide' : v >= 1.1 ? 'Rapide' : v >= .9 ? 'Normale' : 'Lente', parS = (s) => s.degats / s.cadence * 10;

/* les mesures d'une tour, dans les mots du jeu */
function mesures(k, s) {
  const l = []; if (k === 'ventilo') l.push(['Ralentit de', f((1 - s.lent) * 100) + ' %']);
  if (k === 'modo') l.push(['Agit toutes les', f(s.cadence / 10) + ' s'], ['Ennemis à la fois', f(s.nombre)]); else if (k === 'relais') l.push(['Tours voisines', f((1 / s.aide - 1) * 100) + ' % plus rapides']);
  else l.push(['Dégâts par seconde', f(parS(s))], ['Dégâts par coup', f(s.degats)]);
  if (s.sauts) l.push(['Ennemis par éclair', f(s.sauts)]); if (s.zone) l.push(['Largeur de l’explosion', f(s.zone * 2) + ' cases']); l.push(['Portée', f(s.portee) + ' cases']); return l;
}
const table = (l) => `<dl>${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, bulle = (titre, texte, reste = '') => `<strong>${titre}</strong>${texte ? `<p>${texte}</p>` : ''}${reste}`, conseil = (a, b) => `<p><b>${a}</b> ${b}</p>`;

/* une tour à acheter */
export function tour(k, j) { const [p, c] = POUR[k]; return bulle(TOURS[k].nom, TOURS[k].texte, table(mesures(k, nombres({ k, n: 1, b: -1 }, j))) + conseil('Forte contre :', p) + conseil('Moins bonne contre :', c) + conseil('Au niveau 4, au choix :', TOURS[k].branches.map((b) => b.nom).join(' ou ') + '.')); }
/* une tour déjà posée */
export function posee(t, nom) { const b = TOURS[t.k], z = t.b >= 0 && b.branches[t.b]; return bulle(z ? z.nom : b.nom, z ? z.texte : b.texte, table([['Niveau', `${t.n} sur 4`], ...mesures(t.k, t.s)]) + (t.aide ? '<p>Accélérée par un Relais.</p>' : '') + (nom ? conseil('À', nom + '.') : conseil('Forte contre :', POUR[t.k][0]))); }
/* ce que change l'amélioration : seulement les lignes qui bougent */
export function change(t, j, branche) {
  const aide = t.s.cadence / nombres(t, j).cadence, a = mesures(t.k, t.s), b = new Map(mesures(t.k, nombres({ ...t, n: t.n + 1, b: branche ?? -1 }, j, aide))), l = [];
  for (const [n, v] of a) if (b.get(n) !== v && b.has(n)) l.push([n, v, b.get(n)]); for (const [n, v] of b) if (!a.some((x) => x[0] === n)) l.push([n, '', v]); return l;
}
export function hausse(t, j, branche) {
  const z = branche >= 0 ? TOURS[t.k].branches[branche] : null, l = change(t, j, branche);
  return bulle(z ? z.nom : `${TOURS[t.k].nom}, niveau ${t.n + 1}`, z ? z.texte : 'La même tour, plus forte.', table(l.map(([n, a, b]) => [n, a ? `<span>${a}</span> puis ${b}` : b])) + (z ? '<p>Ce choix est définitif pour cette tour.</p>' : t.n === 2 ? '<p>Ensuite, tu choisiras une spécialité.</p>' : '') + conseil('Prix :', prixHausse(t, j) + ' pièces.'));
}
/* un ennemi sur le terrain */
export function ennemi(v, n) {
  const b = ENNEMIS[v.k], etats = [v.fige > n && 'étourdi', v.lf > n && 'ralenti', v.feu > n && 'en feu', v.marque > n && 'fragilisé', !v.vu && 'invisible'].filter(Boolean);
  return bulle(b.nom + (v.el ? `, ${ELITES[v.el].nom.toLowerCase()}` : ''), b.texte, (v.el ? `<p>${ELITES[v.el].texte}</p>` : '') + table([['Vie', `${f(Math.max(1, Math.ceil(v.pv)))} sur ${f(Math.ceil(v.pm))}`], ['Vitesse', allure(b.vitesse)], ['Au serveur, il enlève', b.cout + (b.cout > 1 ? ' vies' : ' vie')], ...(etats.length ? [['En ce moment', etats.join(', ')]] : [])]) + conseil('Pour le battre :', CONTRE[v.k]));
}
/* un ennemi à envoyer, ou son amélioration */
export function envoi(m, j, k, achat) {
  const b = ENNEMIS[k], n = j.envoi[k] || 0, boss = m.mode === 'boss', prix = prixEnvoi(m, j, k), futur = { ...j, envoi: { ...j.envoi, [k]: n + 1 } };
  if (achat && n) { const [a, c] = [combien(m, j, k), combien(m, futur, k)]; return bulle(`${b.nom}, niveau ${n + 1}`, PALIERS[n + 1].texte + '.', table([...(a !== c ? [['Envoyés à la fois', `<span>${a}</span> puis ${c}`]] : []), ...(PALIERS[n + 1].pv ? [['Vie de chacun', `${Math.round((PALIERS[n + 1].pv - 1) * 100)} % en plus`]] : [])]) + conseil('Prix :', prix + ' pièces, une seule fois.')); }
  return bulle(b.nom, b.texte, table([['Envoyés à la fois', combien(m, n ? j : futur, k)], ['Vitesse', allure(b.vitesse)], ['Chacun enlève', b.cout + (b.cout > 1 ? ' vies' : ' vie')], ['Coûte à l’envoi', `${envois(m)[k].prix} ${boss ? 'd’énergie' : envois(m)[k].prix > 1 ? 'renvois' : 'renvoi'}`]]) + (n ? '' : conseil('Débloquer :', prix + ' pièces, une seule fois.')));
}
export const libre = (t) => { const [a, ...b] = t.split('|'); return bulle(a, b.join('|')); };
